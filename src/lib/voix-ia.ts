import "server-only"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import catalogue from "../../formats/voix.json"
import { reglagesR2 } from "@/lib/r2"
import { dureeDepuisFfmpeg, ffmpeg } from "@/lib/rendu-serveur/outils"

/**
 * La voix off créée par le site : OmniVoice dans notre espace Hugging Face privé
 * (services/voix/huggingface), carte graphique gratuite limitée à quelques minutes par jour.
 * Les voix sont copiées d'un extrait rangé sur R2 (voix-modeles/<id>.wav) et de son texte exact.
 */
const ESPACE = "https://georgiovignizogbin-faceless-voix.hf.space"

type Voix = { nom: string; moteur: string; preferee?: boolean; extrait?: string }
/** Les voix que le site sait créer (Supertonic ne tourne que sur le PC, avec tools/voix.py). */
export const VOIX_DU_SITE = Object.fromEntries(
  Object.entries(catalogue as Record<string, Voix>).filter(([, v]) => v.moteur === "omnivoice" && v.extrait),
) as Record<string, Voix & { extrait: string }>

/** La voix préférée de l'utilisateur (celle de « Dans ce village, chaque mot coûte un franc ») : prise quand rien n'est choisi. */
export const VOIX_PAR_DEFAUT = "homme-age"
/** Les voix proposées dans « Créer », la préférée en premier. */
export const NOMS_DES_VOIX = [VOIX_PAR_DEFAUT, ...Object.keys(VOIX_DU_SITE).filter((x) => x !== VOIX_PAR_DEFAUT)].map((x) => VOIX_DU_SITE[x].nom)

/** Le choix fait dans « Créer » ou par l'agent (« Jeune femme », « homme-grave »…) → une voix du site ; sinon la préférée. */
export function voixPourReglage(reglage?: string | null): string {
  const nu = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), s = nu(reglage ?? "").trim()
  const exacte = Object.entries(VOIX_DU_SITE).find(([id, v]) => id === s || nu(v.nom) === s)
  if (exacte) return exacte[0]
  if (/femme|feminin/.test(s)) return "femme-jeune"
  return /grave/.test(s) ? "homme-grave" : VOIX_PAR_DEFAUT
}

export const voixDuSiteActive = () => !!process.env.HF_TOKEN

/** La limite gratuite du jour est atteinte, ou l'espace ne répond pas : l'agent propose autre chose. */
export class VoixIndisponible extends Error {}

/** Coupe aux fins de phrase, pour qu'un texte long reste régulier. */
export function morceauxDeTexte(texte: string, max = 900) {
  const l: string[] = []
  for (const p of texte.replace(/\s+/g, " ").trim().split(/(?<=[.!?…])\s+/)) {
    if (l.length && l[l.length - 1].length + p.length < max) l[l.length - 1] += ` ${p}`
    else l.push(p)
  }
  return l
}

async function dire(texte: string, voix: string, urlR2: string): Promise<Buffer> {
  const entetes = { authorization: `Bearer ${process.env.HF_TOKEN}`, "content-type": "application/json" }
  const extrait = { path: `${urlR2}/voix-modeles/${voix}.wav`, url: `${urlR2}/voix-modeles/${voix}.wav`, meta: { _type: "gradio.FileData" } }
  const r = await fetch(`${ESPACE}/gradio_api/call/parler`, {
    method: "POST", headers: entetes, signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({ data: [texte, "", extrait, VOIX_DU_SITE[voix].extrait, 1, 32] }),
  })
  if (!r.ok) throw new VoixIndisponible(`espace de voix : HTTP ${r.status}`)
  const { event_id } = await r.json() as { event_id: string }
  const flux = await fetch(`${ESPACE}/gradio_api/call/parler/${event_id}`, { headers: entetes, signal: AbortSignal.timeout(200_000) })
  const recu = await flux.text()
  const fini = recu.match(/event: complete\s*\ndata: (.+)/)
  if (!fini) throw new VoixIndisponible(`voix non créée : ${(recu.match(/event: error\s*\ndata: (.+)/)?.[1] ?? "sans réponse").slice(0, 200)}`)
  const url = (JSON.parse(fini[1]) as { url: string }[])[0].url
  const son = await fetch(url, { headers: { authorization: entetes.authorization }, signal: AbortSignal.timeout(60_000) })
  if (!son.ok) throw new VoixIndisponible(`voix illisible : HTTP ${son.status}`)
  return Buffer.from(await son.arrayBuffer())
}

/**
 * Lit le texte et rend un WAV. Si une durée est visée, la voix est accélérée ou ralentie
 * légèrement (10 % au plus, sans changer sa hauteur) pour tomber juste.
 */
export async function creerVoix(texte: string, voix: string, dureeVisee?: number | null): Promise<Buffer> {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`stockage non configuré (${r2.manque.join(", ")})`)
  const dossier = await mkdtemp(path.join(tmpdir(), "voix-ia-"))
  try {
    const parts = morceauxDeTexte(texte), fichiers: string[] = []
    for (let i = 0; i < parts.length; i++) {
      const f = path.join(dossier, `${i}.wav`)
      await writeFile(f, await dire(parts[i], voix, r2.r2.urlPublique)); fichiers.push(f)
    }
    const entier = path.join(dossier, "entier.wav"), sortie = path.join(dossier, "voix.wav")
    // Silences de début et de fin retirés, puis un quart de seconde entre deux morceaux.
    const nets = fichiers.map((_, i) => `[${i}:a]silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,aresample=44100${i < fichiers.length - 1 ? ",apad=pad_dur=0.28" : ""}[a${i}]`)
    const journal = await ffmpeg([...fichiers.flatMap((f) => ["-i", f]), "-filter_complex",
      `${nets.join(";")};${fichiers.map((_, i) => `[a${i}]`).join("")}concat=n=${fichiers.length}:v=0:a=1[o]`, "-map", "[o]", entier])
    void journal
    const duree = dureeDepuisFfmpeg(await ffmpeg(["-i", entier, "-f", "null", "-"]))
    const rapport = duree && dureeVisee ? duree / (dureeVisee - .4) : 1
    const tempo = rapport >= .85 && rapport <= 1.15 ? rapport : 1
    await ffmpeg(["-i", entier, "-af", `${tempo !== 1 ? `atempo=${tempo.toFixed(4)},` : ""}loudnorm=I=-16:TP=-1.5:LRA=11`, "-ar", "44100", sortie])
    return await readFile(sortie)
  } finally {
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}

/** Sans service de transcription : le texte est connu, ses mots se posent sur les moments parlés. */
export function calerTexte(texte: string, blocs: { d: number; f: number }[]) {
  const phrases = texte.replace(/\s+/g, " ").trim().split(/(?<=[.!?…])\s+/).map((t) => t.split(" "))
  const poids = (m: string) => m.length + 2, total = phrases.flat().reduce((n, m) => n + poids(m), 0)
  const parle = blocs.reduce((n, b) => n + b.f - b.d, 0)
  /** Instant où une fraction du texte a été dite, en sautant les pauses. */
  const instant = (part: number, fin: boolean) => {
    let reste = part * parle
    for (const b of blocs) { const l = b.f - b.d; if (reste < l - 1e-6 || (fin && reste <= l + 1e-6)) return Math.round((b.d + reste) * 100) / 100; reste -= l }
    return blocs[blocs.length - 1].f
  }
  let vu = 0
  const calees = phrases.map((p) => p.map((m) => { const d = instant(vu / total, false); vu += poids(m); return [m, d, instant(vu / total, true)] as [string, number, number] }))
  return {
    texte, mots: calees.flat(),
    phrases: calees.map((p, i) => ({ d: p[0][1], f: p[p.length - 1][2], t: phrases[i].join(" ") })),
  }
}
