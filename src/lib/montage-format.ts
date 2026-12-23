import { z } from "zod"
import ALLURES_STYLES from "../../formats/styles-allures.json"
import { MAINS_2D } from "@/lib/dessin2d"
import { RENDUS_3D } from "@/lib/plan-3d"
import { STYLES_MOTION, type TypeScene, TYPES_SCENE } from "@/lib/plan-motion"

/**
 * LA RÈGLE GÉNÉRALE : un format, ce sont des données, jamais du code.
 *
 * Chaque format peut porter un champ « montage » (formats/formats.json → formats.options) qui dit
 * comment le moteur commun le joue. Un format SANS ce champ marche quand même : son allure est
 * déduite des mots de ses styles (« Fond bleu nuit, accents jaunes »). Un style de la bibliothèque
 * a son allure dans formats/styles-allures.json (tools/allures_styles.py) et s'applique à tout format.
 *
 * Mode d'emploi pour ajouter un format : docs/ajouter-un-format.md.
 */

const hexa = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const police = z.tuple([z.string().regex(/^[a-z0-9-]+$/), z.number()])
export const MATIERES = ["uni", "grain", "craie", "grille", "quadrillage", "points", "trame", "halo", "neon", "filets", "cercle", "lignes", "relief", "ondes", "etoiles", "hypno"] as const

/** La main qui dessine : miroir de MANIERES (faceless/kit/manieres.js). */
export const MANIERES = ["craie", "feutre", "crayon", "gravure", "aquarelle", "decoupe", "relief", "verre", "ecran", "aplat", "comic", "trame", "pixel", "neon", "hologramme", "plan", "silhouette", "pellicule", "instrument"] as const

/** Une allure : des couleurs, deux polices, une matière de fond, une façon de dessiner et d'écrire les titres. */
export const allureSchema = z.object({
  base: z.string().optional(),
  fond: hexa, encre: hexa, accent: hexa, second: hexa, doux: hexa,
  surAccent: hexa, cartePost: hexa, encrePost: hexa, tampon: hexa, surligne: hexa, surSurligne: hexa, cadre: hexa, surTotal: hexa,
  titre: police, corps: police, motif: z.enum(MATIERES), maniere: z.enum(MANIERES),
  entree: z.enum(["monte", "machine", "main", "rebond"]),
  trace: hexa, traitPerso: z.number(), traitIcone: z.number(),
  rayon: z.number(), trait: z.number(), grand: z.number(), serre: z.number(),
  lueur: z.boolean(), ombre: z.boolean(), capitales: z.boolean(), mono: z.boolean(), formes: z.boolean(),
  /** Les scènes dessinées : la main qui dessine, le décor (absent, plein, ton sur ton) et d'où viennent les couleurs. */
  main: z.enum(MAINS_2D), decor: z.enum(["aucun", "plein", "ton"]), palette: z.enum(["nature", "style"]),
  /** La phrase dite, écrite à la façon de la référence, à la place des sous-titres du bas. */
  legende: z.object({
    forme: z.enum(["phrase", "mot", "capitales", "pastille"]), y: z.number(), sol: z.number(), taille: z.number(), serre: z.number(), rayon: z.number(), police,
    couleurs: z.array(hexa).max(8), surligne: hexa, vif: hexa, contour: hexa, fond: hexa, encre: hexa, capitales: z.boolean(), trace: z.boolean(),
  }).partial().extend({ forme: z.enum(["phrase", "mot", "capitales", "pastille"]) }),
  transitions: z.array(z.enum(["volet", "glisse", "zoom", "rideau", "coupe"])),
}).partial()
export type Allure = z.infer<typeof allureSchema>

export const MUSIQUES_FOND = ["douce", "espoir", "energie", "tension", "claire", "aucune"] as const

export const montageSchema = z.object({
  /** motion : plan de scènes, sans code. blocs : histoire 3D en blocs. page : l'agent écrit la page. */
  moteur: z.enum(["motion", "blocs", "page"]).optional(),
  /** Moteur « page » : ce qui empêche le plan (3D, vraies images…), dit à l'agent. */
  pourquoi: z.string().optional(),
  allure: allureSchema.optional(),
  /** Une allure par style du format, au nom exact du style ; elle complète « allure ». */
  allures: z.record(z.string(), allureSchema).optional(),
  /** Les scènes propres à ce format, la principale en premier. */
  scenes: z.array(z.enum(TYPES_SCENE)).optional(),
  /** Le déroulé type, en une ou deux phrases. */
  deroule: z.string().optional(),
  sous_titres: z.union([z.literal(false), z.enum(["bas", "centre"])]).optional(),
  progression: z.boolean().optional(),
  sans_voix: z.boolean().optional(),
  /** La musique de fond, fabriquée par le serveur (faceless/kit/son.js). */
  musique: z.enum(MUSIQUES_FOND).optional(),
  /** Le rendu des scènes 3D : mannequins d'argile, vêtus, dessin animé, ou croquis au trait. */
  rendu3d: z.enum(RENDUS_3D).optional(),
  /** Un rendu 3D par style du format, au nom exact du style. */
  rendus3d: z.record(z.string(), z.enum(RENDUS_3D)).optional(),
  /** L'agent peut donner les couleurs et polices relevées sur une vidéo de référence (ecrire_plan, « allure »). */
  allure_libre: z.boolean().optional(),
})
export type Montage = z.infer<typeof montageSchema>

type LigneFormat = { slug: string; nom?: string | null; accroche?: string | null; technique?: string | null; options?: unknown }
export type MontageFormat = Montage & { moteur: "motion" | "blocs" | "page"; deduit?: boolean; stylesPropres: string[] }

const nu = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim()

/** Un format ajouté sans profil : ces mots de son nom ou de sa technique disent quelles scènes montrer en premier. */
const EN_3D = /\b3d\b|\bmannequins?\b/
const EN_VIDEO = /\b(vraies?|vrais) (images?|videos?)\b|\bvideos? reelles?\b|\bextraits?\b/
const DESSINE = /\bdessins? animes?\b|\bcartoon\b|\btoon\b|\bbande dessinee\b/

/** Comment se monte ce format : son profil, sinon la règle par défaut. */
export function montageDuFormat(f: LigneFormat): MontageFormat {
  const o = (f.options ?? {}) as { montage?: unknown; styles?: unknown }
  const stylesPropres = Array.isArray(o.styles) ? o.styles.filter((x): x is string => typeof x === "string") : []
  const lu = montageSchema.safeParse(o.montage ?? {})
  const m = lu.success ? lu.data : {}
  if (f.slug === "histoire-blocs") return { ...m, moteur: "blocs", stylesPropres }
  if (m.moteur) return { ...m, moteur: m.moteur, stylesPropres }
  const mots = nu([f.nom, f.accroche, f.technique, ...stylesPropres].filter(Boolean).join(" "))
  const scenes = m.scenes ?? [...(EN_VIDEO.test(mots) ? ["extrait"] : []), ...(EN_3D.test(mots) ? ["scene3d", "coupe3d", "podium3d", "carte3d", "produit3d"] : [])] as NonNullable<Montage["scenes"]>
  return { ...m, moteur: "motion", deduit: true, stylesPropres, ...(scenes.length ? { scenes: m.scenes ?? [...scenes, "titre", "chiffre", "fin"] } : {}), ...(DESSINE.test(mots) && !m.rendu3d ? { rendu3d: "toon" as const } : {}) }
}

/* ---------- Allures ---------- */

const COULEURS: [RegExp, string][] = [
  [/vert menthe|vert pale|vert clair|menthe/, "#c9ecd9"], [/bleu ciel|bleu pale|bleu clair/, "#dceaf7"], [/rose pale|rose clair/, "#fbdfe8"],
  [/bleu nuit|bleu marine|bleu fonce/, "#0e1b3d"], [/gris noir|anthracite/, "#1c1c1e"], [/creme|beige|sable|papier/, "#f6efe4"], [/kraft/, "#d9b98a"],
  [/noire?s?\b|sombre|nuit|dark/, "#0d0d12"], [/blanc(he)?s?\b|clair/, "#ffffff"], [/gris/, "#e8e9ec"], [/bleue?s?\b/, "#2563eb"], [/rouges?\b/, "#e5383b"],
  [/verte?s?\b/, "#16a34a"], [/jaunes?\b|dores?\b|\bor\b/, "#ffd23f"], [/oranges?\b/, "#f08a24"], [/violette?s?\b|mauve/, "#7c4dff"], [/roses?\b/, "#ff4f9a"], [/turquoise|cyan/, "#17c3ce"], [/marron|brun/, "#6b4226"],
]
const clarte = (h: string) => [.2126, .7152, .0722].reduce((s, k, i) => s + k * (parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0)
const melange = (a: string, b: string, k: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")
const contraste = (a: string, b: string) => { const [x, y] = [clarte(a), clarte(b)].sort((p, q) => p - q); return (y + .05) / (x + .05) }

/**
 * L'allure écrite dans le nom d'un style. « fond … », « encre … » (ou « texte … »), « accent … » disent le rôle
 * de chaque couleur ; sans ces mots, la première couleur est le fond et les suivantes les accents.
 */
export function allureDesMots(texte: string): Allure {
  const t = nu(texte)
  const base = /neon/.test(t) ? "neon" : /craie|tableau noir|ardoise/.test(t) ? "tableau" : /plan technique|blueprint/.test(t) ? "plan" : /magazine|journal|livre/.test(t) ? "editorial" : ""
  const dessin = /feutre|main|croquis|dessin|bonshommes?|crayon/.test(t)
  const vues = COULEURS.flatMap(([re, h]) => { const i = t.search(re); return i < 0 ? [] : [{ i, h }] }).sort((a, b) => a.i - b.i).map((x) => x.h).filter((h, i, l) => l.indexOf(h) === i)
  const role = (mot: string) => { const suite = new RegExp(`\\b(?:${mot}) ([a-z ]+)`).exec(t)?.[1]; return suite && COULEURS.find(([re]) => suite.search(re) === 0)?.[1] }
  const fond = role("fond") || vues[0]
  if (!fond) return { base: base || "papier" }
  if (base && vues.length < 2) return { base }
  const voulue = role("encre|texte|ecriture"), lisible = voulue && contraste(voulue, fond) > 4.5
  const encre = lisible ? voulue : clarte(fond) > .3 ? "#15161a" : "#f6f6f8"
  const dite = role("accents?"), suite = vues.filter((h) => h !== fond && h !== encre && contraste(h, fond) > 1.7)
  const [accent, second] = dite && suite.includes(dite) ? [dite, ...suite.filter((h) => h !== dite)] : suite
  // Un accent sert aussi à écrire : on le fonce (ou l'éclaircit) jusqu'à ce qu'il se lise sur le fond.
  const lisibleSur = (h: string) => { let x = h; for (let i = 0; i < 12 && contraste(x, fond) < 3.2; i++) x = melange(x, clarte(fond) > .3 ? "#000000" : "#ffffff", .1); return x }
  const a = lisibleSur(accent ?? (clarte(fond) > .3 ? "#e4572e" : "#ffd23f"))
  return {
    base: base || (clarte(fond) > .8 ? "suisse" : clarte(fond) > .3 ? "papier" : "nuit"),
    fond, encre, doux: melange(fond, encre, clarte(fond) > .3 ? .08 : .13), accent: a, second: second ?? melange(encre, fond, .35),
    surAccent: clarte(a) > .3 ? "#15161a" : "#ffffff", rayon: 24,
    ...(dessin ? { titre: ["patrick-hand", 400] as [string, number], corps: ["patrick-hand", 400] as [string, number], grand: 1.15, serre: 0, entree: "main" as const, motif: "uni" as const } : {}),
  }
}

const POLICES = [...new Set(Object.values(ALLURES_STYLES as unknown as Record<string, Allure>).flatMap((a) => [a.titre?.[0], a.corps?.[0]]).filter((x): x is string => !!x))].sort()

/** Ce que l'agent peut relever sur une référence, dit seulement aux formats qui l'acceptent. */
export const GUIDE_ALLURE = {
  champs: "fond, encre, accent, second, doux, surAccent (tous #rrggbb ; fond et encre obligatoires), titre et corps ([police, graisse]), motif, maniere (la façon de dessiner), entree, rayon (0 à 60), capitales, transitions",
  motifs: MATIERES.join(", "), manieres: MANIERES.join(", "), entrees: "monte, machine, main, rebond", transitions: "volet, glisse, zoom, rideau, coupe", polices: POLICES.join(", "),
}

/** L'allure relevée par l'agent : valide et lisible, ou la raison du refus. */
export function lireAllure(brut: unknown): { allure: Allure } | { erreur: string } {
  const lu = allureSchema.safeParse(brut)
  if (!lu.success) return { erreur: lu.error.issues.slice(0, 4).map((i) => `${i.path.join(".")} : ${i.message}`).join(" ; ") }
  const a = lu.data
  if (!a.fond || !a.encre) return { erreur: "fond et encre sont obligatoires (#rrggbb)" }
  if (contraste(a.fond, a.encre) < 4) return { erreur: `texte ${a.encre} illisible sur le fond ${a.fond} : prends une encre plus ${clarte(a.fond) > .3 ? "sombre" : "claire"}` }
  for (const x of [a.titre?.[0], a.corps?.[0]]) if (x && !POLICES.includes(x)) return { erreur: `police « ${x} » absente ; la plus proche parmi : ${POLICES.join(", ")}` }
  const clair = clarte(a.fond) > .3
  return { allure: { base: clair ? "suisse" : "nuit", motif: "uni", doux: melange(a.fond, a.encre, .1), ...(a.accent ? { surAccent: clarte(a.accent) > .3 ? "#15161a" : "#ffffff" } : {}), ...a } }
}

/**
 * Un style de la bibliothèque dans un format dessiné : le style donne ses couleurs, ses polices et sa main ;
 * le format garde la place de la phrase et du sol, donc sa mise en page.
 */
function suiteDuFormat(m: MontageFormat): Allure {
  const l = m.allure?.legende
  return { palette: "style", ...(l ? { legende: { forme: l.forme === "mot" ? "capitales" : l.forme, ...(l.forme !== "mot" && l.y ? { y: l.y } : {}), ...(l.sol ? { sol: l.sol } : {}), ...(l.forme === "phrase" && l.taille ? { taille: l.taille } : {}) } } : {}) }
}

export type AllureChoisie = { allure: Allure; nom: string; source: "bibliotheque" | "format" | "commun" | "defaut" }

/**
 * Le style choisi va jusqu'à l'image. Dans l'ordre : un style de la bibliothèque (« Nom (slug) »),
 * un style du format, un style commun du moteur, sinon l'allure par défaut du format.
 * La structure (scènes, sous-titres, déroulé) reste toujours celle du format.
 */
export function allurePour(m: MontageFormat, style?: string | null): AllureChoisie {
  const s = (style ?? "").trim()
  const slug = /\(([a-z0-9-]+)\)\s*$/.exec(s)?.[1] ?? s
  const biblio = (ALLURES_STYLES as unknown as Record<string, Allure>)[slug]
  if (biblio) return { allure: { ...biblio, ...suiteDuFormat(m) }, nom: s.replace(/\s*\([a-z0-9-]+\)\s*$/, ""), source: "bibliotheque" }
  const n = nu(s)
  if (n) {
    const cles = [...new Set([...Object.keys(m.allures ?? {}), ...m.stylesPropres])]
    const propre = cles.find((x) => nu(x) === n) ?? cles.find((x) => nu(x).includes(n) || n.includes(nu(x)))
    if (propre) {
      const a = m.allures?.[propre]
      const id = Object.entries(STYLES_MOTION).find(([, x]) => nu(x) === nu(propre))?.[0]
      return { allure: a ? { ...m.allure, ...a } : id ? { base: id } : { ...allureDesMots(propre), ...m.allure }, nom: propre, source: "format" }
    }
    const commun = Object.entries(STYLES_MOTION).find(([id, nom]) => n === id || n === nu(nom)) ?? Object.entries(STYLES_MOTION).find(([, nom]) => n.includes(nu(nom)))
    if (commun) return { allure: { base: commun[0] }, nom: commun[1], source: "commun" }
    const mots = allureDesMots(s)
    if (mots.fond) return { allure: { ...m.allure, ...mots }, nom: s, source: "commun" }
  }
  // Le 1er style du format est son style par défaut : on ne saute au suivant que si rien ne le décrit.
  const un = m.stylesPropres[0]
  const premier = un && (m.allures?.[un] || m.allure) ? un : m.stylesPropres.find((x) => m.allures?.[x]) ?? un
  if (premier && m.allures?.[premier]) return { allure: { ...m.allure, ...m.allures[premier] }, nom: premier, source: "defaut" }
  if (m.allure) return { allure: m.allure, nom: premier ?? "allure du format", source: "defaut" }
  return { allure: premier ? allureDesMots(premier) : { base: "papier" }, nom: premier ?? "Papier", source: "defaut" }
}

/** Ce que reçoit le moteur commun : même chose sur le serveur, en local et au banc d'essai. */
export function donneesMoteur(m: MontageFormat, al: AllureChoisie, o: { largeur: number; hauteur: number; duree: number; scenes: unknown[]; mots: unknown[]; musique?: string | null }) {
  return {
    largeur: o.largeur, hauteur: o.hauteur, duree: o.duree, style: al.allure,
    ...(m.sous_titres !== undefined ? { sous_titres: m.sous_titres } : {}),
    musique: o.musique ?? m.musique ?? "douce",
    // Un style de bande dessinée ou de papier découpé change aussi la 3D : personnages dessinés, à plat.
    rendu3d: m.rendus3d?.[al.nom] ?? (al.source === "bibliotheque" && /comic|decoupe|crayon|feutre/.test(al.allure.maniere ?? "") && m.rendu3d !== "croquis" ? "toon" : m.rendu3d ?? "argile"),
    ...(m.progression ? { progression: true } : {}),
    scenes: o.scenes, mots: o.mots,
  }
}

/** La page rendue en vidéo : un moteur, des données, rien d'autre. */
export function pageMoteur(moteur: string, titre: string, donnees: unknown) {
  const json = JSON.stringify(donnees).replace(/</g, "\\u003c")
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre.replace(/[<&]/g, "")}</title></head><body>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}</script>
<script>window.READY=false</script>
<script type="module">import { lancer } from ${JSON.stringify(moteur)}; lancer(${json});</script>
</body></html>`
}

/** Les scènes à montrer à l'agent : celles du format d'abord, puis quelques communes ; les autres restent permises. */
export function scenesDuFormat(m: MontageFormat): TypeScene[] {
  const communes: TypeScene[] = ["scene", "titre", "mot", "chiffre", "liste", "etapes", "comparaison", "barres", "courbe", "anneau", "schema", "frise", "citation", "dessin", "fin"]
  return m.scenes?.length ? [...new Set(m.scenes)] : communes
}
