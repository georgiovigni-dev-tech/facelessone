import { readFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { STYLES_LEMO } from "@/lib/styles-lemo"

/**
 * Le style des images choisi dans le studio, mis en consigne pour le modèle.
 *
 * Le réglage arrive sous la forme « Aquarelle au pinceau (watercolor) » : on y lit le slug.
 * La fiche complète (STYLE.md) est lue À LA VOLÉE dans la bibliothèque installée sur la
 * machine du worker, jamais copiée dans le dépôt ni en base (licence CC BY-NC : on s'en sert
 * pour produire, on ne la redistribue pas). Sans bibliothèque, on se contente du nom.
 */
const DOSSIER = process.env.LEMO_STYLES_DIR
  ?? path.join(os.homedir(), ".claude", "plugins", "marketplaces", "lemolab", "styles")

// Les parties utiles pour dessiner : l'essence, la matière, la couleur, le mouvement, les pièges.
const PARTIES = /^##\s*(1|2|3|5|9)\./

async function extraitFiche(slug: string) {
  try {
    const md = await readFile(path.join(DOSSIER, slug, "STYLE.md"), "utf8")
    const blocs = md.split(/\n(?=##\s)/)
    return blocs.filter((b) => PARTIES.test(b.trim())).join("\n").trim() || null
  } catch {
    return null
  }
}

export async function consigneStyle(reglages?: Record<string, string> | null) {
  const brut = reglages?.style ?? ""
  const slug = brut.match(/\(([a-z0-9-]+)\)\s*$/)?.[1]
  const s = STYLES_LEMO.find((x) => x.slug === slug)
  if (!s) return null
  const fiche = await extraitFiche(s.slug)
  return [
    `Style choisi : « ${s.nom} » (${s.nomEn}), famille « ${s.famille} ».`,
    `TOUT ce qui se voit est dans ce style : fond, couleurs, matière, trait, personnages, décor, texte.`,
    `Reproduis-le avec HTML, CSS et SVG (dégradés, opacités, filtres SVG feTurbulence / feDisplacementMap pour la matière…).`,
    `Si les règles du format imposent une couleur, un fond, une forme de personnage ou un trait, c'est CE STYLE qui l'emporte.`,
    `Le format garde le propos, le découpage, la durée et le rythme.`,
    s.eviter ? `À ne pas faire dans ce style : ${s.eviter}.` : "",
    fiche ? `\nLa fiche du style :\n\n${fiche}` : "",
  ].filter(Boolean).join("\n")
}
