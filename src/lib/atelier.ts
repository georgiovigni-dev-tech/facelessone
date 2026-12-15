import "server-only"
import fs from "node:fs"
import path from "node:path"
import { chercher, enregistrer, hacherDonnees, oublier } from "./empreintes"
import { execFile } from "node:child_process"
import { promisify } from "node:util"

/**
 * Atelier local : les fichiers de production restent rangés comme avant sur le disque
 * (projets/<dossier>/, audio/, sorties/, <références>/lots/), pour que les agents et les scripts
 * de rendu continuent de fonctionner. Ce module les lit et les écrit pour le studio.
 */
export const RACINE = process.cwd()
const run = promisify(execFile)

/**
 * Espace de fichiers d'un compte. L'administrateur (propriétaire) garde les dossiers historiques à la racine ;
 * chaque autre compte a son espace isolé : espaces/<id>/ (projets, audio, sorties, références).
 */
export function espaceDe(compte: { id: string; role: string }) {
  const base = compte.role === "admin" ? RACINE : path.join(RACINE, "espaces", compte.id)
  // En ligne, le disque est en lecture seule : on n'y crée rien, et l'absence de dossier
  // veut simplement dire « aucun fichier local ». Les fichiers vivent alors sur R2.
  try { fs.mkdirSync(base, { recursive: true }) } catch {}
  return base
}

/** Chemin sûr à l'intérieur d'un dossier (refuse « ../ »). */
export function dedans(base: string, rel: string) {
  const b = path.resolve(base), f = path.resolve(b, rel)
  return f.startsWith(b + path.sep) ? f : null
}

export type EtatLocal = {
  audio: boolean
  sortie: boolean
  voix: { fichier: string; duree?: number | null; nom?: string } | null
  rendu: { fait: number; total: number; image: string | null } | null
}

/** État des fichiers d'un projet : voix reçue, vidéo finale, rendu en cours (images déjà capturées). */
export function etatLocal(dossier: string, base: string): EtatLocal {
  const audio = fs.existsSync(path.join(base, "audio", `${dossier}.mp3`))
  const sortie = fs.existsSync(path.join(base, "sorties", `${dossier}.mp4`))
  let voix: EtatLocal["voix"] = audio ? { fichier: `${dossier}.mp3` } : null
  const vj = path.join(base, "projets", dossier, "voix.json")
  if (fs.existsSync(vj)) {
    try { const j = JSON.parse(fs.readFileSync(vj, "utf8")); voix = { fichier: `${dossier}.mp3`, duree: j.duree, nom: j.nom } } catch {}
  }
  let rendu: EtatLocal["rendu"] = null
  const fr = path.join(base, "projets", dossier, "build", "frames"), tl = path.join(base, "projets", dossier, "build", "timeline.js")
  if (!sortie && fs.existsSync(fr) && fs.existsSync(tl)) {
    const m = fs.readFileSync(tl, "utf8").slice(0, 200).match(/"duration":\s*([\d.]+)/)
    if (m) {
      const fait = fs.readdirSync(fr).length, total = Math.ceil(parseFloat(m[1]) * 30)
      rendu = { fait, total, image: fait > 2 ? `/api/medias/apercu/${dossier}/f${String(fait - 2).padStart(5, "0")}.jpg` : null }
    }
  }
  return { audio, sortie, voix, rendu }
}

/** Écrit projets/<dossier>/projet.json (même forme que l'ancien studio). */
export function ecrireProjetJson(base: string, p: {
  dossier: string; titre: string; chaine: string; format: string; reglages: Record<string, string>; notes?: string | null; etapes?: Record<string, boolean>; cree?: Date
}) {
  const d = path.join(base, "projets", p.dossier)
  fs.mkdirSync(d, { recursive: true })
  const f = path.join(d, "projet.json")
  const ancien = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}
  fs.writeFileSync(f, JSON.stringify({
    ...ancien, dossier: p.dossier, titre: p.titre, chaine: p.chaine, format: p.format, reglages: p.reglages,
    notes: p.notes ?? ancien.notes ?? "", cree: ancien.cree ?? (p.cree ?? new Date()).toISOString(), etapes: p.etapes ?? ancien.etapes ?? {},
  }, null, 2))
}

/**
 * Voix off d'un projet : original du dernier envoi gardé dans audio/originaux/,
 * voix utilisée convertie en vrai MP3 dans audio/<dossier>.mp3.
 * AUCUNE ancienne voix n'est conservée : les précédentes sont supprimées du disque.
 */
export async function recevoirVoix(base: string, dossier: string, nom: string, donnees: Buffer) {
  const A = path.join(base, "audio")
  const O = path.join(A, "originaux")
  fs.mkdirSync(O, { recursive: true })
  // Une seule voix par projet sur le disque : on efface les envois précédents de ce dossier.
  for (const n of fs.readdirSync(O)) if (n.startsWith(`${dossier}-`)) fs.rmSync(path.join(O, n), { force: true })
  const st = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14)
  const ext = (path.extname(nom) || ".mp3").toLowerCase().replace(/[^.a-z0-9]/g, "")
  const orig = path.join(O, `${dossier}-${st}${ext}`)
  fs.writeFileSync(orig, donnees)
  const dest = path.join(A, `${dossier}.mp3`)
  fs.rmSync(dest, { force: true })
  await run("ffmpeg", ["-v", "error", "-y", "-i", orig, "-vn", "-ar", "44100", "-ac", "2", "-b:a", "192k", dest])
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dest])
  const info = { fichier: `audio/${dossier}.mp3`, original: path.relative(base, orig).split(path.sep).join("/"), nom, duree: Math.round(parseFloat(stdout) * 10) / 10 || null, recu: new Date().toISOString() }
  fs.mkdirSync(path.join(base, "projets", dossier), { recursive: true })
  fs.writeFileSync(path.join(base, "projets", dossier, "voix.json"), JSON.stringify(info, null, 2))
  return info
}

/* ---------------- Références (lots à analyser) ---------------- */

export type Lot = { id: string; nom: string; demande: string; cree: string; dossier: string; fichiers: { nom: string; taille: number; type: "image" | "video" | "audio" | "autre" }[] }
export const typeDe = (n: string): Lot["fichiers"][number]["type"] => /\.(png|jpe?g|webp|gif|avif)$/i.test(n) ? "image" : /\.(mp4|mov|webm|mkv|m4v)$/i.test(n) ? "video" : /\.(mp3|wav|m4a|ogg|aac)$/i.test(n) ? "audio" : "autre"
const IGNORES = new Set(["lot.json", "DEMANDE.md"])

export function listerLots(base: string, dossierRefs: string): Lot[] {
  const L = path.join(base, dossierRefs, "lots")
  if (!fs.existsSync(L)) return []
  return fs.readdirSync(L).filter((n) => fs.statSync(path.join(L, n)).isDirectory()).map((id) => {
    const d = path.join(L, id), m = path.join(d, "lot.json")
    const meta = fs.existsSync(m) ? JSON.parse(fs.readFileSync(m, "utf8")) : {}
    const fichiers = fs.readdirSync(d).filter((n) => !IGNORES.has(n) && !n.endsWith(".part") && fs.statSync(path.join(d, n)).isFile())
      .map((n) => ({ nom: n, taille: fs.statSync(path.join(d, n)).size, type: typeDe(n) as Lot["fichiers"][number]["type"] }))
    return { id, nom: meta.nom ?? id, demande: meta.demande ?? "", cree: meta.cree ?? fs.statSync(d).mtime.toISOString(), dossier: `${dossierRefs}/lots/${id}`, fichiers }
  }).sort((a, b) => b.cree.localeCompare(a.cree))
}

export function creerLot(base: string, dossierRefs: string, chaineNom: string, nom: string, demande: string) {
  const z = (n: number) => String(n).padStart(2, "0"), d = new Date()
  const slug = nom.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "analyse"
  const id = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}-${slug}`
  const dir = path.join(base, dossierRefs, "lots", id)
  fs.mkdirSync(dir, { recursive: true })
  const meta = { id, nom, demande, cree: d.toISOString(), dossier: `${dossierRefs}/lots/${id}` }
  fs.writeFileSync(path.join(dir, "lot.json"), JSON.stringify(meta, null, 2))
  fs.writeFileSync(path.join(dir, "DEMANDE.md"), `# Demande d'analyse : ${nom}\n\nChaîne : ${chaineNom}\nDate : ${meta.cree}\n\n${demande || "(pas de consigne : analyser les fichiers du lot)"}\n`)
  return meta
}

/** Supprime les audios déjà présents dans un lot : on ne garde jamais d'ancienne voix sur le disque. */
function supprimerAudiosDuLot(dir: string, base: string) {
  const vieux = fs.readdirSync(dir).filter((n) => !IGNORES.has(n) && fs.statSync(path.join(dir, n)).isFile() && typeDe(n) === "audio")
  for (const n of vieux) {
    fs.rmSync(path.join(dir, n), { force: true })
    oublier(base, path.join(dir, n)) // sinon le registre refuserait un futur renvoi de ce son
  }
  return vieux
}

/**
 * Ajoute un fichier à un lot, SI son contenu n'est pas déjà dans le projet.
 *
 * `surveilles` = tous les dossiers de références du compte (toutes les chaînes) et les
 * dossiers de médias déjà analysés. Le contrôle porte sur le CONTENU, pas sur le nom, et
 * il regarde partout : un fichier déjà envoyé dans un autre lot, ou sur une autre chaîne,
 * est refusé en silence : rien n'est écrit, donc aucune deuxième copie n'entre dans le
 * projet, et l'envoi des fichiers suivants continue.
 *
 * `remplacer` : les audios déjà dans le lot sont SUPPRIMÉS avant l'ajout (une seule voix par lot, rien d'archivé).
 */
export async function ajouterAuLot(
  base: string, dossierRefs: string, id: string, nom: string, donnees: Buffer,
  remplacer = false, surveilles: string[] = [dossierRefs],
) {
  const L = path.join(base, dossierRefs, "lots"), dir = dedans(L, id)
  if (!dir || !fs.existsSync(dir)) throw new Error("lot introuvable")
  const empreinte = hacherDonnees(donnees)
  const deja = await chercher(base, surveilles, empreinte)
  if (deja) return { doublon: true as const, deja }
  // Suppression seulement après le contrôle de doublon : sinon un renvoi du même fichier laisserait le lot sans voix.
  const remplaces = remplacer ? supprimerAudiosDuLot(dir, base) : []
  const propre = path.basename(nom).replace(/[<>:"/\\|?*]/g, "_")
  let f = path.join(dir, propre), i = 2
  while (fs.existsSync(f)) f = path.join(dir, propre.replace(/(\.[^.]+)?$/, (m) => ` (${i++})${m}`))
  fs.writeFileSync(f, donnees)
  enregistrer(base, f, empreinte)
  return { doublon: false as const, fichier: path.basename(f), remplaces }
}

/**
 * Supprime un lot sans aucun média : tous les fichiers envoyés étaient déjà dans le
 * projet. Sans ça le studio garderait un lot vide et l'agent serait lancé pour rien.
 */
export function supprimerLotSiVide(base: string, dossierRefs: string, id: string) {
  const dir = dedans(path.join(base, dossierRefs, "lots"), id)
  if (!dir || !fs.existsSync(dir)) return false
  if (fs.readdirSync(dir).some((n) => !IGNORES.has(n) && !n.endsWith(".part"))) return false
  fs.rmSync(dir, { recursive: true, force: true })
  return true
}

/* ---------------- Prompts ChatGPT par format ---------------- */

export type PromptFormat = { etapes: { id: string; titre: string; aide: string; texte: string; variable?: string; exemple?: string }[]; apres: string[] }
export function lirePrompts(): Record<string, PromptFormat> {
  const f = path.join(RACINE, "formats", "prompts.json")
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}
}

/** Chemin de l'image d'un format (/assets/x.jpg dans les JSON) servie par l'application. */
export function imageFormat(image: string | null | undefined) {
  if (!image) return null
  // Une URL complète (R2, par exemple) part telle quelle vers le navigateur.
  if (/^https?:\/\//.test(image)) return image
  return `/api/medias/formats/${path.basename(image)}`
}
