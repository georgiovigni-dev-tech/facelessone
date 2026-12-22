/* eslint-disable @typescript-eslint/no-explicit-any -- lit les JSON du projet, sans schéma */
/**
 * Monte une vidéo ICI, sans écrire de page : même système que le serveur (format + style + scènes).
 *
 *   npx tsx scripts/monter-plan.ts <dossier>      puis : tools/faire_video.sh <dossier>
 *
 * Il faut dans projets/<dossier>/ :
 *   projet.json  « format » et, si voulu, « reglages.style » (style du format, ou « Nom (slug) » de la bibliothèque)
 *   mots.json    les mots de la voix (tools/mots.py) ; absent pour un format sans voix
 *   plan.json    { "scenes": [{ "t": 0, "type": "titre", … }], "duree"?: secondes (sans voix), "allure"?: { … } (format qui copie une référence) }
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { allurePour, donneesMoteur, lireAllure, montageDuFormat, pageMoteur } from "../src/lib/montage-format"
import { dureeDuReleve } from "../src/lib/plan-3d"
import { lireScenes, pictosInconnus, verifierScenes } from "../src/lib/plan-motion"

const RACINE = path.resolve(__dirname, "..")
const lire = (p: string) => JSON.parse(fs.readFileSync(path.join(RACINE, p), "utf8"))

async function main() {
  const dossier = process.argv[2]
  if (!dossier) throw new Error("Usage : npx tsx scripts/monter-plan.ts <dossier>")
  const d = `projets/${dossier}`, projet = lire(`${d}/projet.json`), slug = projet.format as string
  const f = (lire("formats/formats.json") as Record<string, any>)[slug]
  if (!f) throw new Error(`Format « ${slug} » absent de formats/formats.json`)
  const m = montageDuFormat({ slug, nom: f.nom, accroche: f.accroche, technique: f.format, options: f })
  if (m.moteur === "blocs") throw new Error("Ce format utilise le moteur en blocs, pas un plan de scènes.")
  const plan = lire(`${d}/plan.json`), relevee = plan.allure ? lireAllure(plan.allure) : null
  if (relevee && "erreur" in relevee) throw new Error(`allure : ${relevee.erreur}`)
  const al = relevee ? { allure: relevee.allure, nom: "relevé sur la référence", source: "format" as const } : allurePour(m, projet.reglages?.style)
  const { scenes, erreurs } = lireScenes(plan.scenes)
  const brut = fs.existsSync(path.join(RACINE, d, "mots.json")) ? lire(`${d}/mots.json`) : [], liste = (Array.isArray(brut) ? brut : brut.mots) as any[]
  const mots = liste.map((x) => (Array.isArray(x) ? x : [x.m, +x.a, +x.b])) as [string, number, number][]
  const son = path.join(RACINE, "audio", `${dossier}.mp3`)
  const duree = fs.existsSync(son)
    ? +(+execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", son]).toString()).toFixed(2)
    : mots.length ? +(mots.at(-1)![2] + .6).toFixed(2) : dureeDuReleve(scenes) ?? (Number(plan.duree) || 0)
  if (!duree) throw new Error("Durée inconnue : ajoute audio/<dossier>.mp3, ou « duree » dans plan.json")
  const inconnus = await pictosInconnus(scenes)
  const pb = [...erreurs, ...verifierScenes(scenes, duree), ...(inconnus.length ? [`pictogrammes inconnus : ${inconnus.join(", ")}`] : [])]
  if (pb.length) throw new Error(pb.join("\n"))
  const horizontal = projet.reglages?.orientation ? /16/.test(String(projet.reglages.orientation).split(":")[0]) : /^\s*16\s*:\s*9/.test(f.format)
  fs.writeFileSync(path.join(RACINE, d, "scene.html"), pageMoteur("/faceless/kit/moteur-motion.js", projet.titre ?? dossier,
    donneesMoteur(m, al, { largeur: horizontal ? 1920 : 1080, hauteur: horizontal ? 1080 : 1920, duree, scenes, mots })))
  console.log(`${d}/scene.html : ${scenes.length} scènes, ${duree} s, style « ${al.nom} »`)
}
main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
