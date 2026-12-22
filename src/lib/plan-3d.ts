import { z } from "zod"
import PAYS from "./pays-carte.json"

/**
 * Les scènes 3D et les extraits vidéo du PLAN DE SCÈNES (src/lib/plan-motion.ts). L'agent envoie des noms
 * (geste, objet, décor, cadre) ; les formes, les mannequins et la caméra sont dans faceless/kit/
 * (monde3d.js, objets3d.js, scenes-3d.js). Ajouter un objet = une ligne là-bas + son nom ici.
 */

/** Miroir de GESTES (monde3d.js). */
export const GESTES_3D = ["debout", "parle", "marche", "court", "sprint", "assis", "parle_assis", "conduit", "pousse", "porte", "telephone", "danse", "tombe", "dort", "nage", "ramasse", "repare", "montre", "bras_croises", "creuse", "coupe", "boit", "grimpe", "frappe", "lance", "garde", "accroupi", "non", "oui", "appuye"] as const
/** Miroir des objets de objets3d.js. */
export const OBJETS_3D = ["table", "chaise", "lit", "bureau", "ordinateur", "telephone", "voiture", "camion", "bus", "train", "bateau", "avion", "fusee", "sous_marin", "velo", "maison", "immeuble", "tour", "usine", "pont", "arbre", "sapin", "rocher", "caisse", "coffre", "pieces", "lingots", "billets", "sac", "livre", "horloge", "coeur", "cerveau", "ampoule", "lampe", "bougie", "drapeau", "panneau", "echelle", "engrenage", "bouteille", "verre", "ballon", "trophee", "medicament", "cadenas", "terre", "fleche", "mur", "porte", "feu", "antenne"] as const
export const DECORS_3D = ["studio", "ville", "parc", "interieur", "mer", "montagne", "neige", "desert", "espace"] as const
export const CADRES_3D = ["large", "moyen", "gros", "orbite", "plongee", "contre_plongee", "travelling", "avance", "recule", "suit"] as const
export const PRODUITS_3D = ["flacon", "canette", "montre", "ecouteurs", "casque", "tasse", "souris", "tube", "pot", "boite", "chaussure"] as const
export const RENDUS_3D = ["argile", "habille", "toon", "croquis"] as const
const ZONES = ["coeur", "cerveau", "poumons", "ventre", "genoux", "jambes", "cuisses", "mollets", "pieds", "bras", "mains", "dos", "tete"] as const

export const SCENES_3D = {
  scene3d: "acteurs [0 à 4 {geste, nom?, sous?, femme?, enfant?, vers? (face, droite, gauche, dos, trois_quarts), couleur? (#hex), rayons_x? (corps transparent), zones? [parties allumées]}] et/ou objets [0 à 4 {type OU icone (nom Lucide), nom?, sous?, couleur?}] ; decor?, moment? (jour, soir, nuit), cadre?, foule? (passants, 1 à 10), donnees? [1 à 3 {nom, valeur, unite?}] (chiffres affichés), texte? (titre court)",
  coupe3d: "genre (immeuble, sous_sol, sous_marin, avion, bateau, train), parties [2 à 6 {nom, geste?, objet?, etage? (véhicules : 1 = au-dessus, -1 = dans la soute)}] ; texte? — vue en coupe, la caméra entre dans chaque pièce quand la voix la nomme",
  duel3d: "tache (pousse, escalier, briques, marteau, court), couloirs [2 ou 3 {nom, methode (force, malin, attend, abandonne), valeur}] ; unite?, texte? (phrase finale) — le même travail de plusieurs façons, compteurs",
  produit3d: "objet OU marque seule (dernier plan) ; vue? (tourne, gros, dessus, penche, nuee), texte? (2 à 4 mots), sous?, marque? (écrite sur l'objet), couleur?",
  podium3d: "donnees [2 à 6 {nom, valeur}] ; unite?, texte? — colonnes en relief, podium et trophée s'il y en a 3",
  foot3d: "actions [1 à 6 {nom?, x (0 à 105), y (0 à 68), geste (passe, centre, tir, dribble, course), issue? (but, arret, dehors)}] dans l'ordre, l'attaque va vers x = 105 ; equipes? [{nom, couleur}, {nom, couleur}] (la 1re attaque), score? [à la fin de l'action], minute?, camera? (tv, derriere, but, haut), texte?. OU releve {joueurs [{e: 0|1, gardien?, p: [[t, x, y]…]}], ballon [[t, x, y, hauteur]…]} pour refaire une vraie action",
  carte3d: "pays [0 à 8 {nom (en français), valeur?, couleur?}] et/ou villes [0 à 6 {nom, lat, lon}] ; trajet? (true : relie les villes dans l'ordre), unite?, texte?",
  extrait: "url (vidéo https que l'utilisateur a fournie, .mp4) ; debut_s? (où commencer dans la vidéo), texte?, vitesse? (0.25 à 2) — une vraie vidéo, sans son",
} as const
export type Type3D = keyof typeof SCENES_3D

const nom = z.string().max(40), hexa = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const objet = z.object({ type: z.enum(OBJETS_3D).optional(), icone: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(), nom: nom.optional(), sous: z.string().max(60).optional(), couleur: hexa.optional(), taille: z.number().min(.3).max(3).optional(), texte: z.string().max(14).optional() })
const point = z.array(z.number()).min(3).max(4)

/** Les champs propres à ces scènes : ajoutés au schéma commun (sceneMotionSchema). */
export const champs3d = {
  acteurs: z.array(z.object({
    geste: z.enum(GESTES_3D).default("debout"), nom: nom.optional(), sous: z.string().max(60).optional(), femme: z.boolean().optional(), enfant: z.boolean().optional(),
    vers: z.enum(["face", "droite", "gauche", "dos", "trois_quarts"]).optional(), couleur: hexa.optional(), vitesse: z.number().min(.2).max(3).optional(), rayons_x: z.boolean().optional(), zones: z.array(z.enum(ZONES)).max(6).optional(),
  })).max(4).optional(),
  objets: z.array(objet).max(4).optional(),
  decor: z.enum(DECORS_3D).optional(), moment: z.enum(["jour", "soir", "nuit"]).optional(), cadre: z.enum(CADRES_3D).optional(), foule: z.number().int().min(1).max(10).optional(),
  genre: z.enum(["immeuble", "sous_sol", "sous_marin", "avion", "bateau", "train"]).optional(),
  parties: z.array(z.object({ nom, geste: z.enum(GESTES_3D).optional(), objet: z.union([z.enum(OBJETS_3D), objet]).optional(), couleur: hexa.optional(), femme: z.boolean().optional(), etage: z.number().int().min(-1).max(1).optional() })).max(6).optional(),
  tache: z.enum(["pousse", "escalier", "briques", "marteau", "court"]).optional(),
  couloirs: z.array(z.object({ nom, methode: z.enum(["force", "malin", "attend", "abandonne"]).default("force"), valeur: z.number().positive().optional() })).max(3).optional(),
  objet: z.enum([...PRODUITS_3D, ...OBJETS_3D]).optional(), vue: z.enum(["tourne", "gros", "dessus", "penche", "nuee"]).optional(), marque: z.string().max(20).optional(), couleur: hexa.optional(),
  actions: z.array(z.object({ nom: nom.optional(), x: z.number().min(0).max(105), y: z.number().min(0).max(68), geste: z.enum(["passe", "centre", "tir", "dribble", "course"]), issue: z.enum(["but", "arret", "dehors"]).optional() })).max(6).optional(),
  equipes: z.array(z.object({ nom, couleur: hexa.optional(), short: hexa.optional() })).max(2).optional(), score: z.array(z.number().int().min(0)).length(2).optional(), minute: z.number().int().min(0).max(130).optional(), camera: z.enum(["tv", "derriere", "but", "haut"]).optional(),
  releve: z.object({ joueurs: z.array(z.object({ e: z.union([z.literal(0), z.literal(1)]), gardien: z.boolean().optional(), nom: nom.optional(), p: z.array(point).min(1).max(60) })).min(1).max(22), ballon: z.array(point).min(1).max(120) }).optional(),
  pays: z.array(z.object({ nom, valeur: z.number().optional(), couleur: hexa.optional() })).max(8).optional(),
  villes: z.array(z.object({ nom, lat: z.number().min(-80).max(80), lon: z.number().min(-180).max(180) })).max(6).optional(), trajet: z.boolean().optional(),
  debut_s: z.number().min(0).max(36000).optional(), vitesse: z.number().min(.25).max(2).optional(),
}
type Champs = { [K in keyof typeof champs3d]?: z.infer<(typeof champs3d)[K]> } & { donnees?: unknown[]; url?: string }

const entre = (l: unknown[] | undefined, a: number, b: number) => !!l && l.length >= a && l.length <= b
const cle = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")
const CONNUS = new Set((PAYS as string[]).map(cle))
/** Les pays demandés que la carte ne connaît pas (nom français attendu). */
export const paysInconnus = (scenes: { type?: string; pays?: { nom: string }[] }[]) => [...new Set(scenes.flatMap((s) => (s.type === "carte3d" ? s.pays ?? [] : []).map((p) => p.nom)))].filter((n) => !CONNUS.has(cle(n)))

/** Vidéo sans voix calquée sur un relevé : elle dure ce que dure l'action. */
export const dureeDuReleve = (scenes: { t: number; releve?: { ballon: number[][]; joueurs: { p: number[][] }[] } }[]) => {
  const fins = scenes.flatMap((s) => (s.releve ? [...s.releve.ballon, ...s.releve.joueurs.flatMap((j) => j.p)].map((p) => s.t + p[0]) : []))
  return fins.length ? Math.round((Math.max(...fins) + .4) * 10) / 10 : null
}

export const COMPLET_3D: Record<Type3D, (s: Champs) => boolean> = {
  scene3d: (s) => entre([...(s.acteurs ?? []), ...(s.objets ?? [])], 1, 6) && (s.objets ?? []).every((x) => x.type || x.icone) && (!s.donnees || s.donnees.length <= 3),
  coupe3d: (s) => entre(s.parties, 2, 6),
  duel3d: (s) => entre(s.couloirs, 2, 3),
  produit3d: (s) => !!s.objet || !!s.marque,
  podium3d: (s) => entre(s.donnees, 2, 6),
  foot3d: (s) => !!s.releve || entre(s.actions, 1, 6),
  carte3d: (s) => entre([...(s.pays ?? []), ...(s.villes ?? [])], 1, 14),
  extrait: (s) => !!s.url,
}
export const LONGUES_3D: Partial<Record<Type3D, number>> = { coupe3d: 40, duel3d: 60, foot3d: 25, scene3d: 15, extrait: 60, carte3d: 15 }

/** Les listes de noms, données une seule fois à l'agent, et seulement si le format s'en sert. */
export function noms3d(scenes: readonly string[]) {
  const a = (t: Type3D) => scenes.includes(t)
  return {
    ...(a("scene3d") || a("coupe3d") ? { gestes: GESTES_3D.join(", "), objets: `${OBJETS_3D.join(", ")} (absent de la liste : icone, un pictogramme Lucide mis en relief)` } : {}),
    ...(a("scene3d") ? { decors: DECORS_3D.join(", "), cadres: CADRES_3D.join(", "), zones_rayons_x: ZONES.join(", ") } : {}),
    ...(a("produit3d") ? { produits: `${PRODUITS_3D.join(", ")}, ou un des objets : bouteille, telephone, ordinateur, livre, sac, velo, voiture…` } : {}),
  }
}
