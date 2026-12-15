import "server-only"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { eq } from "drizzle-orm"
import { db, projets } from "@/db"
import { cleDepuisUrl, deposerSurR2, effacerSurR2, reglagesR2 } from "@/lib/r2"
import { secrets } from "@/lib/secrets"
import { noter } from "@/lib/journal"
import { dureeDepuisFfmpeg, ffmpeg } from "@/lib/rendu-serveur/outils"

/**
 * Voix off d'un projet, rangée sur R2 (le disque du serveur est en lecture seule en ligne).
 *
 * Faceless One ne fabrique pas de voix : l'utilisateur l'importe. Le serveur la convertit en MP3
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

export async function recevoirVoix(compteId: string, projet: { id: string; dossier: string; voix: { url: string } | null }, nom: string, donnees: Buffer) {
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
    const [url, transcription] = await Promise.all([
      deposerSurR2(r2.r2, `voix/${compteId}/${projet.dossier}-${st}.mp3`, mp3, "audio/mpeg"),
      transcrire(mp3).catch(async (e) => {
        // La voix reste utilisable ; l'absence de transcription est signalée et l'agent le saura.
        await noter(compteId, "probleme.signale", { nom: "transcription de la voix échouée", extrait: `${projet.dossier} : ${String((e as Error)?.message ?? e)}`.slice(0, 1000) })
        return null
      }),
    ])
    const info = { url, nom, duree, recu: new Date().toISOString(), ...(transcription ?? { texte: null }) }
    await db.update(projets).set({ voix: info, majLe: new Date() }).where(eq(projets.id, projet.id))
    const ancienne = projet.voix?.url ? cleDepuisUrl(r2.r2, projet.voix.url) : null
    if (ancienne) await effacerSurR2(r2.r2, ancienne).catch(() => {})
    return { fichier: `${projet.dossier}.mp3`, url, nom, duree, recu: info.recu, transcrite: !!transcription }
  } finally {
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}
