import { z } from "zod"

/**
 * Le format MOTION DESIGN : l'agent envoie une courte liste de scènes (type + textes), le moteur
 * faceless/kit/moteur-motion.js fait la mise en page, les animations, les transitions, les sons
 * d'image et le calage sur la voix. Une vidéo d'une minute tient en 10 à 20 lignes de données.
 */
export const FORMAT_MOTION = "motion-design"

/** Miroir de STYLES dans faceless/kit/moteur-motion.js : à garder identique. */
export const STYLES_MOTION: Record<string, string> = {
  papier: "Papier", suisse: "Affiche suisse", nuit: "Présentation nuit", tableau: "Tableau noir",
  neon: "Néon", editorial: "Magazine", plan: "Plan technique", pop: "Pop",
}

/** Miroir de TYPES dans le moteur : pour chaque scène, ce qui est obligatoire (et le reste). */
export const SCENES_MOTION = {
  titre: "texte ; sur?, sous?",
  mot: "texte (2 à 6 mots, un par un, en très grand)",
  chiffre: "valeur (nombre) ; unite?, avant? (ex. ×), texte?",
  liste: "points [2 à 5 textes] ; titre?",
  etapes: "etapes [2 à 5 textes ou {t, sous}] ; titre?",
  comparaison: "gauche {titre, valeur?, texte?}, droite {titre, valeur?, texte?} ; titre?",
  barres: "donnees [2 à 6 {nom, valeur}] ; unite?, titre?",
  courbe: "points [3 à 40 nombres] ; debut?, fin?, etiquette?, titre?",
  anneau: "valeur (0 à 100, en %) ; texte?, titre?",
  schema: "centre, noeuds [2 à 6 textes courts] ; titre?",
  frise: "dates [2 à 5 {date, texte}] ; titre?",
  citation: "texte ; auteur?",
  fin: "texte ; sous? (bouton)",
} as const
type TypeScene = keyof typeof SCENES_MOTION

const court = z.string().max(140)
const cote = z.object({ titre: court, valeur: z.union([z.string().max(24), z.number()]).optional(), texte: court.optional() })
export const sceneMotionSchema = z.object({
  t: z.number().min(0).describe("début, en secondes : celui d'une phrase de la voix"),
  type: z.enum(Object.keys(SCENES_MOTION) as [TypeScene, ...TypeScene[]]),
  titre: court.optional(), texte: court.optional(), sur: court.optional(), sous: court.optional(),
  valeur: z.number().optional(), unite: z.string().max(12).optional(), avant: z.string().max(6).optional(),
  points: z.array(z.union([court, z.number()])).max(40).optional(),
  etapes: z.array(z.union([court, z.object({ t: court, sous: court.optional() })])).max(5).optional(),
  gauche: cote.optional(), droite: cote.optional(),
  donnees: z.array(z.object({ nom: z.string().max(40), valeur: z.number() })).max(6).optional(),
  debut: z.string().max(24).optional(), fin: z.string().max(24).optional(), etiquette: z.string().max(12).optional(),
  centre: z.string().max(40).optional(), noeuds: z.array(z.string().max(40)).max(6).optional(),
  dates: z.array(z.object({ date: z.string().max(16), texte: court })).max(5).optional(),
  auteur: z.string().max(60).optional(),
  transition: z.enum(["volet", "glisse", "zoom", "rideau", "coupe"]).optional(),
})
export type SceneMotion = z.infer<typeof sceneMotionSchema>

const entre = (l: unknown[] | undefined, a: number, b: number) => !!l && l.length >= a && l.length <= b
const COMPLET: Record<TypeScene, (s: SceneMotion) => boolean> = {
  titre: (s) => !!s.texte, mot: (s) => !!s.texte, citation: (s) => !!s.texte, fin: (s) => !!s.texte,
  chiffre: (s) => s.valeur != null,
  liste: (s) => entre(s.points, 2, 5) && s.points!.every((x) => typeof x === "string"),
  etapes: (s) => entre(s.etapes, 2, 5),
  comparaison: (s) => !!s.gauche && !!s.droite,
  barres: (s) => entre(s.donnees, 2, 6),
  courbe: (s) => entre(s.points, 3, 40) && s.points!.every((x) => typeof x === "number"),
  anneau: (s) => s.valeur != null && s.valeur >= 0 && s.valeur <= 100,
  schema: (s) => !!s.centre && entre(s.noeuds, 2, 6),
  frise: (s) => entre(s.dates, 2, 5),
}

/** Ce qui empêche de fabriquer la vidéo. Vide = prête. */
export function verifierScenes(scenes: SceneMotion[], duree: number) {
  const pb: string[] = []
  if (!scenes.length) return ["aucune scène"]
  if (scenes[0].t > .5) pb.push(`la première scène commence à ${scenes[0].t} s : elle doit commencer à 0`)
  scenes.forEach((s, i) => {
    if (!COMPLET[s.type](s)) pb.push(`scène « ${s.type} » à ${s.t} s, il faut : ${SCENES_MOTION[s.type]}`)
    if (s.t >= duree) { pb.push(`scène à ${s.t} s : après la fin (${duree} s)`); return }
    const long = (scenes[i + 1]?.t ?? duree) - s.t
    if (long < 1) pb.push(`scène à ${s.t} s : ${long.toFixed(1)} s seulement (1 s au moins)`)
    if (long > 12) pb.push(`scène à ${s.t} s : ${Math.round(long)} s, trop long (12 s au plus)`)
  })
  return pb
}

type VoixLue = { phrases?: { d: number; f: number; t: string }[]; blocs?: { d: number; f: number }[] } | null

/** Ce que dit la voix, une ligne par phrase : « début | phrase ». C'est là que commencent les scènes. */
export function reperesVoix(voix: VoixLue): string[] {
  if (voix?.phrases?.length) return voix.phrases.map((x) => `${x.d} | ${x.t}`)
  return (voix?.blocs ?? []).map((x) => `${x.d} | (la voix parle jusqu'à ${x.f})`)
}

/** Le style choisi dans le projet (nom affiché ou identifiant) → style du moteur. */
export function styleMotion(style?: string | null): string {
  const nu = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim()
  const s = nu(style ?? "")
  if (!s) return "papier"
  const exact = Object.entries(STYLES_MOTION).find(([id, nom]) => s === id || s === nu(nom))
  return (exact ?? Object.entries(STYLES_MOTION).find(([, nom]) => s.includes(nu(nom))))?.[0] ?? "papier"
}

export const GUIDE_MOTION = {
  regle: "N'écris PAS de page ni de code. UN SEUL appel : ecrire_plan avec scenes (toute la vidéo) et rendre: true.",
  methode: "Regroupe les phrases de la voix en scènes de 2 à 8 s ; t = début exact d'une phrase, la première à 0. "
    + "Choisis la scène qui MONTRE l'idée : un nombre → chiffre, une évolution → courbe, deux choses → comparaison, un ordre → etapes ; « titre » seulement quand rien d'autre ne convient. "
    + "Varie : jamais deux fois le même type de suite. Textes très courts, avec les mots de la voix (chaque élément apparaît quand elle le dit). "
    + "*mot* = couleur d'accent, un par scène. Les sous-titres sont automatiques : ne recopie pas la voix. "
    + "Chiffres : seulement ceux de la voix ou vérifiés, jamais inventés.",
  scenes: SCENES_MOTION,
  exemple: [{ t: 0, type: "chiffre", valeur: 71, unite: "%", texte: "de la Terre, c'est de l'*eau*" }, { t: 3.4, type: "comparaison", gauche: { titre: "Eau salée", valeur: "97 %" }, droite: { titre: "Eau douce", valeur: "3 %" } }],
}
