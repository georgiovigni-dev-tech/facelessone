import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { eq } from "drizzle-orm"
import { db, projets } from "@/db"
import { cleDepuisUrl, deposerSurR2, effacerSurR2, reglagesR2 } from "@/lib/r2"
import { secrets } from "@/lib/secrets"
import { noter } from "@/lib/journal"
import { dureeDepuisFfmpeg, ffmpeg } from "@/lib/rendu-serveur/outils"
import { calerTexte } from "@/lib/voix-ia"

/**
 * Voix off d'un projet, rangée sur R2 (le disque du serveur est en lecture seule en ligne).
 *
 * L'utilisateur l'importe, ou le site la crée (src/lib/voix-ia.ts). Le serveur la convertit en MP3
 * puis la TRANSCRIT (texte, phrases, mots, avec leurs temps) : l'agent découpe ensuite le montage
 * sur ce qui est dit, au lieu de monter dans le vide. Une seule voix par projet.
 */

export type Transcription = { texte: string; phrases: { d: number; f: number; t: string }[]; mots: [string, number, number][] }

const r1 = (n: number) => Math.round(n * 100) / 100

/**
 * Whisper avec le temps de chaque mot : Groq d'abord (rapide, peu cher), OpenAI en secours.
 * Les clés sont celles des fournisseurs d'IA, posées dans /admin/cles.
 */
export async function transcrire(mp3: Buffer): Promise<Transcription> {
  const s = await secrets("GROQ_API_KEY", "OPENAI_API_KEY")
  const services = [
    s.GROQ_API_KEY && { nom: "Groq", url: "https://api.groq.com/openai/v1/audio/transcriptions", cle: s.GROQ_API_KEY, modele: "whisper-large-v3-turbo" },
    s.OPENAI_API_KEY && { nom: "OpenAI", url: "https://api.openai.com/v1/audio/transcriptions", cle: s.OPENAI_API_KEY, modele: "whisper-1" },
  ].filter(Boolean) as { nom: string; url: string; cle: string; modele: string }[]
  if (!services.length) throw new Error("aucune clé de transcription (GROQ_API_KEY ou OPENAI_API_KEY dans /admin/cles)")

  const erreurs: string[] = []
  for (const sv of services) {
    try {
      const corps = new FormData()
      corps.append("file", new Blob([new Uint8Array(mp3)], { type: "audio/mpeg" }), "voix.mp3")
      corps.append("model", sv.modele)
      corps.append("response_format", "verbose_json")
      corps.append("timestamp_granularities[]", "word")
      corps.append("timestamp_granularities[]", "segment")
      const r = await fetch(sv.url, { method: "POST", headers: { authorization: `Bearer ${sv.cle}` }, body: corps, signal: AbortSignal.timeout(90_000) })
      if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
      const j = await r.json() as { text?: string; segments?: { start: number; end: number; text: string }[]; words?: { word: string; start: number; end: number }[] }
      return {
        texte: (j.text ?? "").trim(),
        phrases: (j.segments ?? []).map((x) => ({ d: r1(x.start), f: r1(x.end), t: x.text.trim() })),
        mots: (j.words ?? []).map((w) => [w.word.trim(), r1(w.start), r1(w.end)] as [string, number, number]),
      }
    } catch (e) {
      erreurs.push(`${sv.nom} : ${String((e as Error)?.message ?? e)}`)
    }
  }
  throw new Error(erreurs.join(" ; "))
}

export type BlocDeParole = { d: number; f: number }

/**
 * Sans transcription, les moments où la voix parle, entre deux pauses : ffmpeg seul, gratuit,
 * aucune clé. L'agent connaît le script (il l'a écrit) : il répartit ses phrases sur ces blocs.
 */
export async function blocsDeParole(chemin: string, duree: number | null): Promise<BlocDeParole[]> {
  const journal = await ffmpeg(["-i", chemin, "-af", "silencedetect=noise=-35dB:d=0.25", "-f", "null", "-"])
  const fin = duree ?? dureeDepuisFfmpeg(journal) ?? 0
  const blocs: BlocDeParole[] = []
  let debut = 0
  for (const m of journal.matchAll(/silence_(start|end):\s*([\d.]+)/g)) {
    const t = r1(+m[2])
    if (m[1] === "start") { if (t - debut > 0.15) blocs.push({ d: debut, f: t }) } else debut = t
  }
  if (fin - debut > 0.15) blocs.push({ d: debut, f: r1(fin) })
  return blocs
}

/** Même chose pour une voix déjà rangée sur R2 (voix importées avant ce calcul). */
export async function blocsDeParoleDepuisUrl(url: string, duree: number | null) {
  const r = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (!r.ok) throw new Error(`voix illisible (HTTP ${r.status})`)
  const dossier = await mkdtemp(path.join(tmpdir(), "blocs-"))
  try {
    const f = path.join(dossier, "voix.mp3")
    await writeFile(f, Buffer.from(await r.arrayBuffer()))
    return await blocsDeParole(f, duree)
  } finally {
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}

export async function recevoirVoix(compteId: string, projet: { id: string; dossier: string; voix: { url: string } | null }, nom: string, donnees: Buffer, texteLu?: string) {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`stockage non configuré (${r2.manque.join(", ")})`)
  const dossier = await mkdtemp(path.join(tmpdir(), "voix-"))
  try {
    const ext = (path.extname(nom) || ".mp3").toLowerCase().replace(/[^.a-z0-9]/g, "")
    const entree = path.join(dossier, `original${ext}`), sortie = path.join(dossier, "voix.mp3")
    await writeFile(entree, donnees)
    const journal = await ffmpeg(["-i", entree, "-vn", "-ar", "44100", "-ac", "2", "-b:a", "192k", sortie])
    const duree = dureeDepuisFfmpeg(journal)
    const mp3 = await readFile(sortie)
    const st = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14)
    // Dépôt et transcription en même temps : la base est loin, la transcription aussi.
    const [url, transcription, blocs] = await Promise.all([
      deposerSurR2(r2.r2, `voix/${compteId}/${projet.dossier}-${st}.mp3`, mp3, "audio/mpeg"),
      transcrire(mp3).catch(async (e) => {
        // La voix reste utilisable : l'agent cale son script sur les blocs de parole.
        // Pas de clé posée = choix de la plateforme, pas une panne : rien à signaler.
        const msg = String((e as Error)?.message ?? e)
        if (!msg.startsWith("aucune clé")) await noter(compteId, "probleme.signale", { nom: "transcription de la voix échouée", extrait: `${projet.dossier} : ${msg}`.slice(0, 1000) })
        return null
      }),
      blocsDeParole(sortie, duree).catch(() => null),
    ])
    // Voix créée ici : le texte est connu, il sert de calage si la transcription manque.
    const calage = transcription ?? (texteLu && blocs?.length ? calerTexte(texteLu, blocs) : { texte: null })
    const info = { url, nom, duree, recu: new Date().toISOString(), ...calage, ...(blocs ? { blocs } : {}) }
    await db.update(projets).set({ voix: info, majLe: new Date() }).where(eq(projets.id, projet.id))
    const ancienne = projet.voix?.url ? cleDepuisUrl(r2.r2, projet.voix.url) : null
    if (ancienne) await effacerSurR2(r2.r2, ancienne).catch(() => {})
    return { fichier: `${projet.dossier}.mp3`, url, nom, duree, recu: info.recu, transcrite: !!calage.texte }
  } finally {
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}

/* ---------- Dépôt de la voix par l'agent (sans passer par le site) ---------- */

/** Validité d'un lien de dépôt : le temps que l'utilisateur ait son MP3. */
export const DEPOT_VOIX_MINUTES = 60

function signatureDepot(projetId: string, expire: number) {
  const s = process.env.AUTH_SECRET
  if (!s) throw new Error("AUTH_SECRET manquant.")
  return createHmac("sha256", s).update(`depot-voix:${projetId}:${expire}`).digest("hex")
}

/** Chemin signé, propre à un projet, valable une heure : l'agent y envoie le fichier brut. */
export function cheminDepotVoix(projetId: string) {
  const expire = Math.floor(Date.now() / 1000) + DEPOT_VOIX_MINUTES * 60
  return `/api/voix-agent/${projetId}?exp=${expire}&sig=${signatureDepot(projetId, expire)}`
}

export function depotVoixValide(projetId: string, exp: string | null, sig: string | null) {
  const expire = Number(exp)
  if (!sig || !Number.isFinite(expire) || expire < Date.now() / 1000) return false
  const a = Buffer.from(signatureDepot(projetId, expire)), b = Buffer.from(sig)
  return a.length === b.length && timingSafeEqual(a, b)
}
