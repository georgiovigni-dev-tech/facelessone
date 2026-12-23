import { z } from "zod"
import { adressePublique } from "../../faceless/kit/extraits.js"
import { champs2d, complete2d, noms2d, SCENE_2D } from "@/lib/dessin2d"
import { champs3d, COMPLET_3D, LONGUES_3D, noms3d, SCENES_3D } from "@/lib/plan-3d"

/**
 * Le PLAN DE SCÈNES : l'agent envoie une courte liste (type + textes), le moteur commun
 * faceless/kit/moteur-motion.js fait la mise en page, les animations, les transitions, les sons
 * d'image et le calage sur la voix. Une vidéo d'une minute tient en 10 à 20 lignes de données.
 * Quel format utilise ce plan, et avec quelle allure : src/lib/montage-format.ts.
 */

/** Miroir de STYLES dans faceless/kit/moteur-motion.js : à garder identique. */
export const STYLES_MOTION: Record<string, string> = {
  papier: "Papier", suisse: "Affiche suisse", nuit: "Présentation nuit", tableau: "Tableau noir",
  neon: "Néon", editorial: "Magazine", plan: "Plan technique", pop: "Pop",
}

/** Miroir de TYPES et de scenesPlus dans le moteur : pour chaque scène, ce qui est obligatoire (et le reste). */
export const SCENES_MOTION = {
  scene: SCENE_2D,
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
  dessin: "dessins [1 à 4 {icone (nom Lucide en anglais, ex. brain, piggy-bank) OU personnage (debout, marche, court, joie, pense, triste, montre, pousse, assis), nom?, fort?}] ; texte? (mot fort), sur? (petite ligne)",
  photo: "url (vraie photo libre de droits, https) ; texte?",
  calcul: "lignes [2 à 6 {nom, valeur}] ; total? {nom, valeur}, unite?, titre?",
  sms: "nom (l'interlocuteur), messages [2 à 24 {moi: true|false, t}] ; t = les mots exacts lus par la voix, sans prénom",
  post: "pseudo (inventé), texte ; valeur? (votes), points? [1 à 4 arguments courts], verdict? (VRAI, FAUX, ÇA DÉPEND)",
  quiz: "question, choix [2 à 4], bonne (numéro de la bonne, à partir de 1) ; numero?, sur_total?, explication?, revele? (s après t ; sinon après « trois, deux, un »)",
  choix: "a {texte, valeur? (%), icone?}, b {idem} ; revele? (comme quiz)",
  rang: "rang (nombre), nom ; valeur?, unite?, texte?",
  recit: "rien : le fond et les sous-titres",
  ...SCENES_3D,
} as const
export type TypeScene = keyof typeof SCENES_MOTION
export const TYPES_SCENE = Object.keys(SCENES_MOTION) as [TypeScene, ...TypeScene[]]
const PERSONNAGES = ["debout", "marche", "court", "joie", "pense", "triste", "montre", "pousse", "assis"] as const

const court = z.string().max(140)
const cote = z.object({ titre: court, valeur: z.union([z.string().max(24), z.number()]).optional(), texte: court.optional() })
const icone = z.string().regex(/^[a-z0-9-]{2,40}$/)
const option = z.object({ texte: z.string().max(80), valeur: z.number().min(0).max(100).optional(), icone: icone.optional() })
const ligne = z.object({ nom: z.string().max(40), valeur: z.number(), unite: z.string().max(12).optional() })
export const sceneMotionSchema = z.object({
  t: z.number().min(0),
  type: z.enum(TYPES_SCENE),
  titre: court.optional(), texte: z.string().max(280).optional(), sur: court.optional(), sous: court.optional(),
  valeur: z.number().optional(), unite: z.string().max(12).optional(), avant: z.string().max(6).optional(),
  points: z.array(z.union([court, z.number()])).max(40).optional(),
  etapes: z.array(z.union([court, z.object({ t: court, sous: court.optional() })])).max(5).optional(),
  gauche: cote.optional(), droite: cote.optional(),
  donnees: z.array(ligne).max(6).optional(),
  debut: z.string().max(24).optional(), fin: z.string().max(24).optional(), etiquette: z.string().max(12).optional(),
  centre: z.string().max(40).optional(), noeuds: z.array(z.string().max(40)).max(6).optional(),
  dates: z.array(z.object({ date: z.string().max(16), texte: court })).max(5).optional(),
  auteur: z.string().max(60).optional(),
  dessins: z.array(z.object({ icone: icone.optional(), personnage: z.enum(PERSONNAGES).optional(), nom: z.string().max(40).optional(), fort: z.boolean().optional() })).max(4).optional(),
  url: z.string().max(600).regex(/^https:\/\//).optional(),
  lignes: z.array(ligne).max(6).optional(), total: ligne.optional(),
  nom: z.string().max(60).optional(), messages: z.array(z.object({ moi: z.boolean().default(false), t: z.string().max(200) })).max(24).optional(),
  pseudo: z.string().max(30).optional(), verdict: z.string().max(14).optional(),
  question: court.optional(), choix: z.array(z.string().max(60)).max(4).optional(), bonne: z.number().int().optional(),
  numero: z.number().int().optional(), sur_total: z.number().int().optional(), explication: court.optional(), revele: z.number().min(0).optional(),
  a: option.optional(), b: option.optional(), rang: z.number().int().min(1).max(12).optional(),
  chapitre: z.string().max(40).optional(), source: z.string().max(90).optional(), tampon: z.string().max(14).optional(),
  transition: z.enum(["volet", "glisse", "zoom", "rideau", "coupe"]).optional(),
  ...champs2d,
  ...champs3d,
})
export type SceneMotion = z.infer<typeof sceneMotionSchema>

/**
 * Ce que l'outil ecrire_plan annonce à l'agent : volontairement court (la liste des outils est relue
 * à chaque message). Le détail de chaque scène est donné par demarrer_rendu, et vérifié ici.
 */
export const sceneEntreeSchema = z.looseObject({ t: z.number().min(0), type: z.string() })

/** Lit les scènes envoyées ; chaque erreur dit la scène et le champ, pour une correction en un appel. */
export function lireScenes(brut: unknown[]): { scenes: SceneMotion[]; erreurs: string[] } {
  const scenes: SceneMotion[] = [], erreurs: string[] = []
  brut.forEach((x, i) => {
    const r = sceneMotionSchema.safeParse(x)
    if (r.success) { scenes.push(r.data); return }
    const s = x as { t?: unknown; type?: unknown }
    const type = String(s?.type)
    erreurs.push(type in SCENES_MOTION
      ? `scène ${i + 1} (${type}, ${s.t} s) : ${r.error.issues.slice(0, 2).map((e) => `${e.path.join(".")} ${e.message}`).join(", ")} ; il faut : ${SCENES_MOTION[type as TypeScene]}`
      : `scène ${i + 1} : type « ${type} » inconnu (${TYPES_SCENE.join(", ")})`)
  })
  return { scenes, erreurs }
}

const entre = (l: unknown[] | undefined, a: number, b: number) => !!l && l.length >= a && l.length <= b
const COMPLET: Record<TypeScene, (s: SceneMotion) => boolean> = {
  scene: complete2d,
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
  dessin: (s) => entre(s.dessins, 1, 4) && s.dessins!.every((x) => x.icone || x.personnage),
  photo: (s) => !!s.url,
  calcul: (s) => entre(s.lignes, 2, 6),
  sms: (s) => !!s.nom && entre(s.messages, 2, 24),
  post: (s) => !!s.pseudo && !!s.texte && (!s.points || (entre(s.points, 1, 4) && s.points.every((x) => typeof x === "string"))),
  quiz: (s) => !!s.question && entre(s.choix, 2, 4) && !!s.bonne && s.bonne >= 1 && s.bonne <= s.choix!.length,
  choix: (s) => !!s.a && !!s.b,
  rang: (s) => !!s.rang && !!s.nom,
  recit: () => true,
  ...COMPLET_3D,
}
/** Durée maximale d'une scène : 12 s, sauf celles qui vivent d'elles-mêmes. */
const LONGUES: Partial<Record<TypeScene, number>> = { scene: 9, sms: 90, post: 45, recit: 150, quiz: 25, choix: 25, rang: 15, ...LONGUES_3D }

/** Ce qui empêche de fabriquer la vidéo. Vide = prête. */
export function verifierScenes(scenes: SceneMotion[], duree: number) {
  const pb: string[] = []
  if (!scenes.length) return ["aucune scène"]
  if (scenes[0].t > .5) pb.push(`la première scène commence à ${scenes[0].t} s : elle doit commencer à 0`)
  scenes.forEach((s, i) => {
    if (!COMPLET[s.type](s)) pb.push(`scène « ${s.type} » à ${s.t} s, il faut : ${SCENES_MOTION[s.type]}`)
    if (s.t >= duree) { pb.push(`scène à ${s.t} s : après la fin (${duree} s)`); return }
    const long = (scenes[i + 1]?.t ?? duree) - s.t, max = LONGUES[s.type] ?? 12
    if (long < 1) pb.push(`scène à ${s.t} s : ${long.toFixed(1)} s seulement (1 s au moins)`)
    if (long > max) pb.push(`scène à ${s.t} s : ${Math.round(long)} s, trop long (${max} s au plus)`)
  })
  return pb
}

/** Les pictogrammes demandés qui n'existent pas : mieux vaut le dire que laisser un trou à l'image. */
export async function pictosInconnus(scenes: SceneMotion[]): Promise<string[]> {
  const noms = [...new Set(scenes.flatMap((s) => [...(s.dessins ?? []), ...(s.choses ?? []), s.a, s.b, ...(s.objets ?? []), ...(s.parties ?? []).map((p) => (typeof p.objet === "object" ? p.objet : undefined))].flatMap((x) => (x?.icone ? [x.icone] : []))))]
  const etats = await Promise.all(noms.map((n) =>
    fetch(`https://cdn.jsdelivr.net/npm/lucide-static@1.95.0/icons/${n}.svg`, { method: "HEAD", signal: AbortSignal.timeout(8000) }).then((r) => r.status !== 404).catch(() => true)))
  return noms.filter((_, i) => !etats[i])
}

/** Les vidéos « extrait » que le serveur ne pourra pas lire : dit tout de suite, pas après dix minutes de rendu. */
export async function videosRefusees(scenes: SceneMotion[]): Promise<string[]> {
  const urls = [...new Set(scenes.flatMap((s) => (s.type === "extrait" && s.url ? [s.url] : [])))]
  const etats = await Promise.all(urls.map(async (u) => {
    if (!(await adressePublique(u))) return "adresse non publique"
    try {
      const r = await fetch(u, { headers: { range: "bytes=0-1023" }, redirect: "error", signal: AbortSignal.timeout(12_000) })
      await r.body?.cancel()
      const type = r.headers.get("content-type") ?? ""
      return !r.ok ? `erreur ${r.status}` : /^video\/|octet-stream/.test(type) ? "" : `ce n'est pas un fichier vidéo (${type.split(";")[0]})`
    } catch { return "ne répond pas, ou renvoie vers une autre adresse" }
  }))
  return urls.flatMap((u, i) => (etats[i] ? [`${u.slice(0, 120)} : ${etats[i]}`] : []))
}

type VoixLue = { phrases?: { d: number; f: number; t: string }[]; blocs?: { d: number; f: number }[] } | null

/** Ce que dit la voix, une ligne par phrase : « début | phrase ». C'est là que commencent les scènes. */
export function reperesVoix(voix: VoixLue): string[] {
  if (voix?.phrases?.length) return voix.phrases.map((x) => `${x.d} | ${x.t}`)
  return (voix?.blocs ?? []).map((x) => `${x.d} | (la voix parle jusqu'à ${x.f})`)
}

/** Les noms à employer dans les scènes de ce format, donnés une seule fois. */
export const nomsPermis = (scenes: readonly string[]) => ({ ...(scenes.includes("scene") ? noms2d() : {}), ...noms3d(scenes) })

/** Le guide donné à l'agent : la méthode commune, et seulement les scènes utiles à CE format. */
export function guideMotion(o: { scenes: TypeScene[]; deroule?: string; style: string; sansVoix?: boolean; allure?: Record<string, string> }) {
  const autres = TYPES_SCENE.filter((x) => !o.scenes.includes(x))
  return {
    regle: "N'écris PAS de page ni de code. UN SEUL appel : ecrire_plan avec scenes (toute la vidéo) et rendre: true.",
    ...(o.deroule ? { deroule_de_ce_format: o.deroule } : {}),
    methode: (o.sansVoix ? "Pas de voix : découpe toi-même la durée choisie, première scène à 0. " : "t = début exact d'une phrase de la voix, la première scène à 0. ")
      + "Une scène dure 2 à 8 s (sms, post, quiz, choix, recit : plus long permis). Choisis celle qui MONTRE l'idée, varie, sauf si le déroulé du format répète la même. "
      + "Textes très courts, avec les mots de la voix (chaque élément apparaît quand elle le dit). *mot* = mis en valeur, un par scène. "
      + "Les sous-titres sont gérés par le format : ne recopie pas la voix. Chiffres : seulement ceux de la voix ou vérifiés, jamais inventés.",
    style_applique: `${o.style} : couleurs, polices et matière déjà posées par le serveur. Ne lis pas de fiche de style.`,
    ...(o.allure ? { allure_relevee: o.allure } : {}),
    scenes: Object.fromEntries(o.scenes.map((x) => [x, SCENES_MOTION[x]])),
    ...(Object.keys(nomsPermis(o.scenes)).length ? { noms_permis: nomsPermis(o.scenes) } : {}),
    ...(autres.length ? { autres_scenes_possibles: Object.fromEntries(autres.map((x) => [x, SCENES_MOTION[x].split(" ; ")[0]])) } : {}),
    sur_toute_scene: "chapitre? (petite ligne en haut), source? (d'où vient le chiffre), tampon? (mot tamponné)",
    exemple: [{ t: 0, type: "chiffre", valeur: 71, unite: "%", texte: "de la Terre, c'est de l'*eau*" }, { t: 3.4, type: "comparaison", gauche: { titre: "Eau salée", valeur: "97 %" }, droite: { titre: "Eau douce", valeur: "3 %" } }],
  }
}
