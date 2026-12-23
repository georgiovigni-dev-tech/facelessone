import "server-only"
import { STYLES_LEMO, type StyleLemo } from "@/lib/styles-lemo"

/**
 * Les styles, côté MCP. Deux sortes :
 *  - la bibliothèque (Lemo-Opuscar et explainer-video), ouverte par un format qui le permet ;
 *  - les styles propres d'un format (ses options « styles », décrits dans ses règles).
 * ⚠ Licence : on cite les noms et nos propres résumés (bon / à éviter), jamais la fiche
 * STYLE.md. Le serveur la lui donne avec lire_style (table fiches_styles) : rien à installer.
 */

type LigneFormat = { slug: string; nom: string; options: unknown }
type Options = { styles?: unknown; catalogueStyles?: unknown; stylesAutorises?: unknown; stylesInterdits?: unknown }

const liste = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])
const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()

export function stylesDuFormat(f: LigneFormat) {
  const o = (f.options ?? {}) as Options
  const autorises = Array.isArray(o.stylesAutorises) ? liste(o.stylesAutorises) : null
  return {
    propres: liste(o.styles),
    bibliotheque: !!o.catalogueStyles || !!autorises,
    autorises,
    interdits: liste(o.stylesInterdits),
  }
}

/** Le format accepte-t-il ce style de la bibliothèque ? Liste blanche d'abord, sinon toute la bibliothèque moins les refusés. */
export function accepteLemo(f: LigneFormat, slug: string) {
  const s = stylesDuFormat(f)
  if (!s.bibliotheque) return false
  return s.autorises ? s.autorises.includes(slug) : !s.interdits.includes(slug)
}

/** Retrouve un style de la bibliothèque par slug, « Nom (slug) », nom français ou anglais. */
export function trouverLemo(saisie: string | undefined | null): StyleLemo | undefined {
  if (!saisie) return undefined
  const slug = /\(([a-z0-9-]+)\)\s*$/.exec(saisie)?.[1] ?? saisie.trim().toLowerCase()
  const n = sansAccent(saisie)
  return STYLES_LEMO.find((x) => x.slug === slug)
    ?? STYLES_LEMO.find((x) => sansAccent(x.nom) === n || sansAccent(x.nomEn) === n)
}

/** Retrouve un style propre au format (correspondance souple, sans accents ni casse). */
export function trouverPropre(f: LigneFormat, saisie: string | undefined | null) {
  if (!saisie) return undefined
  const n = sansAccent(saisie)
  const propres = stylesDuFormat(f).propres
  return propres.find((x) => sansAccent(x) === n) ?? propres.find((x) => sansAccent(x).includes(n) || n.includes(sansAccent(x)))
}

/** Le format à prendre quand on part d'un style seul : « 99 styles » d'abord, sinon le premier qui l'accepte. */
export function formatPourLemo<F extends LigneFormat>(fs: F[], slug: string) {
  const ok = fs.filter((f) => accepteLemo(f, slug))
  return ok.find((f) => f.slug === "lemo-studio") ?? ok[0]
}

/** Le style demandé, vérifié pour ce format : son nom complet, ou l'explication à rendre à l'agent. */
export function choisirStyle(f: LigneFormat, saisie: string | undefined | null): { style?: string; erreur?: string } {
  if (!saisie) return {}
  const lemo = trouverLemo(saisie), propre = trouverPropre(f, saisie), st = stylesDuFormat(f)
  if (lemo && accepteLemo(f, lemo.slug)) return { style: libelleLemo(lemo) }
  if (propre || (!lemo && !st.propres.length)) return { style: propre ?? saisie }
  return { erreur: `Style « ${lemo?.nom ?? saisie} » impossible avec ${f.slug}.${st.propres.length ? ` Styles du format : ${st.propres.join(" ; ")}` : ""}${st.bibliotheque ? " — ou un style de lister_styles." : "."}` }
}

export const libelleLemo = (s: StyleLemo) => `${s.nom} (${s.slug})`

/** Qui décide de quoi : le même arbitrage que le worker. */
export const PRIORITE_STYLE =
  "Le style décide de TOUTE l'allure des images : fond, couleurs, matière, trait, personnages, décor, texte à l'écran. "
  + "Si les règles du format imposent une couleur ou un trait, le style l'emporte. "
  + "Le format garde le reste : le propos, le découpage en scènes, la durée, le rythme, la voix."

/** La fiche complète du style (STYLE.md), servie depuis la table fiches_styles. */
export const FICHE_LEMO = (contenu: string | null) => contenu
  ? {
      contenu,
      a_lire: ["l'essence du style", "la matière", "les couleurs", "le mouvement", "les pièges"],
      regle: "Lis cette fiche en entier AVANT d'écrire la première scène, et applique-la sur chaque image. "
        + "Elle sert à fabriquer : ne la recopie pas telle quelle à l'utilisateur.",
    }
  : {
      contenu: null,
      regle: "La fiche complète de ce style manque sur le serveur (problème signalé à l'équipe). "
        + "Applique le style d'après son nom, sa famille, bon_pour et a_eviter ci-dessus.",
    }

/** Format monté par plan : le serveur applique le style lui-même, la fiche n'a pas à être lue. */
export const STYLE_AUTOMATIQUE =
  "Le serveur applique ce style tout seul (couleurs, polices, matière, animations) : rien à lire ni à décrire. "
  + "Mets-le seulement dans les réglages du projet. Il ne refait pas les dessins ni la 3D de son film d'exemple."

export const METHODE_STYLE = [
  "1. Lis la fiche du style (ou, pour un style propre, la section qui le décrit dans lire_format).",
  "2. Écris la palette exacte (codes couleur), la matière et le trait AVANT le storyboard.",
  "3. Fabrique d'abord UNE image clé, compare-la à la fiche, corrige, puis seulement les autres.",
  "4. Garde le même style sur toutes les scènes : pas de scène « neutre » ni de retour au style par défaut du format.",
  "5. Vérifie sur images fixes (une par scène) avant le rendu final : chaque image doit être reconnaissable comme ce style.",
]

export function resumeLemo(s: StyleLemo, detail = false) {
  return detail
    ? { slug: s.slug, num: s.num, nom: s.nom, nomEn: s.nomEn, famille: s.famille, bon_pour: s.bon, a_eviter: s.eviter || undefined }
    : { slug: s.slug, nom: s.nom, famille: s.famille }
}
