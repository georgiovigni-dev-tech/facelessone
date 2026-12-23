import "server-only"
import { z } from "zod"
import { type AllureChoisie, type MontageFormat, donneesMoteur, pageMoteur } from "@/lib/montage-format"
import { estUnivers, UNIVERS } from "@/lib/mondes"
import { type SceneMotion } from "@/lib/plan-motion"
import { deposerSurR2, reglagesR2 } from "@/lib/r2"

/**
 * Le PLAN DE MONTAGE : l'agent décrit la vidéo en données (personnages, puis une ligne par plan),
 * le serveur fabrique la page à partir de nos kits. L'agent n'écrit plus de code : une vidéo d'une
 * minute tient en 40 à 60 lignes, assez pour un compte Claude gratuit.
 *
 * Le plan se range au fur et à mesure (brouillon sur R2, lié au projet) : une conversation coupée
 * (limite atteinte, connexion perdue) reprend là où elle s'est arrêtée, même avec un autre agent.
 */

/**
 * Les moteurs qui jouent un plan (sur R2 sous kit/). Quel format utilise lequel : montageDuFormat
 * (src/lib/montage-format.ts). Un nouveau format n'ajoute donc rien ici.
 */
export const MOTEURS: Record<"motion" | "blocs", string> = {
  blocs: "faceless/kit/moteur-village.js",
  motion: "faceless/kit/moteur-motion.js",
}

/** Miroir de CATALOGUE dans faceless/kit/moteur-village.js : à garder identique. */
export const CATALOGUE_BLOCS = {
  decors: ["rue", "place", "mairie", "boutique", "parc", "maison", "estrade", "interieur", "bureau", "classe", "entree"],
  objets: ["panneau", "trophee", "pieces", "lingots", "lettre", "sacoche", "pupitre", "horloge", "cadeau", "gateau", "baguette", "tirelire", "valise", "ardoise", "telephone", "billets", "ballon", "peluche"],
  cadres: ["large", "decor", "moyen", "gros", "visage", "plongee", "contre_plongee", "travelling", "zoom", "objet", "groupe", "duo", "foule", "epaule"],
  actions: ["repos", "marche", "court", "danse", "bras_leves", "rire", "porte", "montre", "salut", "assis", "a_genoux", "saute", "tremble", "parle", "applaudit", "reflechit", "croise", "ventre", "tombe", "dort"],
  expressions: ["neutre", "sourire", "joie", "rire", "triste", "pleure", "peur", "surprise", "colere", "retient", "dort", "serieux", "fier", "amour", "gene"],
  foules: ["calme", "serieuse", "rit", "choquee", "peur", "applaudit", "triste", "colere", "passants", "dort", "vide"],
  ambiances: ["jour", "soir", "nuit"],
  tenues: ["uni", "carreaux", "rayures", "fleurs", "etoile", "echarpe", "salopette", "police", "costume", "veste", "capuche", "tablier"],
  coiffures: ["court", "boucles", "chignon", "chauve", "long", "couettes", "afro", "epis", "mamie"],
  chapeaux: ["casquette", "haut-de-forme", "bonnet", "beret", "paille", "toque", "kepi", "couronne"],
  incrustations: ["nom", "tampon", "onomat", "chrono", "bulle", "gros"],
} as const
const C = CATALOGUE_BLOCS

const couleur = z.string().regex(/^#[0-9a-fA-F]{6}$/)
export const personnageSchema = z.object({
  nom: z.string().max(40),
  /** Même peau et mêmes cheveux que le héros. */
  famille: z.boolean().optional(),
  peau: couleur.optional(), cheveux: couleur.optional(),
  coiffure: z.enum(C.coiffures).optional(),
  haut: couleur.optional(), bas: couleur.optional(), manches: couleur.optional(),
  tenue: z.enum(C.tenues).optional().describe("motif ou métier du haut"), haut2: couleur.optional().describe("2e couleur de la tenue"),
  chapeau: z.enum(C.chapeaux).optional(), chapeauCouleur: couleur.optional(),
  cravate: couleur.optional(), motif: couleur.optional(), lunettes: z.boolean().optional(), barbe: z.boolean().optional(), moustache: z.boolean().optional(),
  taille: z.number().min(.5).max(1.6).optional(),
})

export const planSchema = z.object({
  t: z.number().min(0).describe("début du plan, en secondes, calé sur la voix"),
  decor: z.string().describe(`${C.decors.join(" | ")}, ou le slug d'une pièce « decor » de la bibliothèque`),
  cadre: z.enum(C.cadres),
  sujet: z.string().optional().describe("id du personnage au centre"),
  action: z.enum(C.actions).optional(),
  expression: z.enum(C.expressions).optional(),
  parle: z.boolean().optional().describe("true : la bouche du sujet suit la voix (narrateur à la 1re personne)"),
  autres: z.array(z.object({ qui: z.string(), action: z.enum(C.actions).optional(), expression: z.enum(C.expressions).optional() })).max(4).optional(),
  foule: z.enum(C.foules).optional(),
  objet: z.object({
    type: z.string().describe(`${C.objets.join(" | ")}, ou le slug d'une pièce « objet »`),
    texte: z.string().max(60).optional(), couleur: couleur.optional(),
  }).optional(),
  enseigne: z.string().max(24).optional().describe("texte de l'enseigne (boutique, mairie, estrade, maison)"),
  rideau: z.boolean().optional().describe("boutique : rideau métallique baissé"),
  couleur: couleur.optional().describe("couleur principale du décor"),
  texte_horloge: z.string().max(8).optional(),
  ambiance: z.enum(C.ambiances).optional(),
  titre: z.string().max(24).optional().describe("étiquette de chapitre en haut à gauche"),
  incrust: z.array(z.object({
    style: z.enum(C.incrustations), t: z.string().max(40).optional(), sous: z.string().max(40).optional(),
    a: z.number().min(0).optional().describe("secondes après le début du plan"),
    qui: z.string().optional().describe("id de celui qui parle, si ce n'est pas le sujet"), jusqua: z.number().min(0).optional(), de: z.number().optional(), a_valeur: z.number().optional(),
  })).max(3).optional(),
  fondu: z.boolean().optional(),
  dit: z.string().max(400).optional().describe("ce que dit la voix pendant ce plan (sert aux sous-titres quand la voix n'est pas transcrite)"),
})

/** Ce que l'agent envoie : seul « t » est obligatoire ; les autres champs MODIFIENT le plan qui commence à ce t. */
export const planEntreeSchema = planSchema.partial().required({ t: true })
export type PlanEntree = z.infer<typeof planEntreeSchema>

export type Personnage = z.infer<typeof personnageSchema>
export type Plan = z.infer<typeof planSchema>
export type Brouillon = { format: string; personnages: Record<string, Personnage>; plans: Plan[]; scenes?: SceneMotion[]; musique?: string; allure?: Record<string, unknown>; mots_jaunes?: string[]; script?: string; univers?: string; maj: string }

const cleBrouillon = (compteId: string, cle: string) => `brouillons/${compteId}/${cle}.json`

export async function lireBrouillon(compteId: string, cle: string): Promise<Brouillon | null> {
  const r2 = await reglagesR2()
  if (!r2.ok) return null
  const r = await fetch(`${r2.r2.urlPublique}/${cleBrouillon(compteId, cle)}?v=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) }).catch(() => null)
  if (!r?.ok) return null
  return await r.json().catch(() => null) as Brouillon | null
}

/** Ajoute au brouillon : personnages fusionnés par id, plans remplacés quand ils ont le même début. */
export async function ecrireBrouillon(compteId: string, cle: string, ajout: {
  format: string; personnages?: Record<string, Personnage>; plans?: PlanEntree[]; mots_jaunes?: string[]; repartir_de_zero?: boolean
  /** Texte lu par la voix, quand elle n'est pas transcrite : les sous-titres se répartissent dessus. */
  script?: string
  /** Moteur commun : toutes les scènes de la vidéo ; la liste envoyée remplace la précédente. */
  scenes?: SceneMotion[]
  /** Ambiance musicale voulue ; sinon celle du format. */
  musique?: string
  /** Monde de l'histoire en blocs (src/lib/mondes.ts). */
  univers?: string
  /** Couleurs et polices relevées sur une référence (formats allure_libre). */
  allure?: Record<string, unknown>
  /** Plan tout prêt, calé sur la voix (planDeBase) : posé sous les modifications de l'agent. */
  base?: Plan[]
  /** Personnages posés seulement s'ils n'existent pas encore (le héros par défaut). */
  personnagesParDefaut?: Record<string, Personnage>
}) {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`stockage non configuré (${r2.manque.join(", ")})`)
  const avant = ajout.repartir_de_zero ? null : await lireBrouillon(compteId, cle)
  const parT = new Map<string, PlanEntree>((avant?.plans?.length ? avant.plans : ajout.base ?? []).map((p) => [p.t.toFixed(2), p]))
  // Un plan au même début est MODIFIÉ (champs donnés remplacés, les autres gardés) ; sinon il est ajouté.
  for (const p of ajout.plans ?? []) {
    const k = p.t.toFixed(2)
    parT.set(k, { ...(parT.get(k) ?? {}), ...p })
  }
  const tries = [...parT.values()].sort((a, b) => a.t - b.t)
  // Un plan ajouté sans décor ni cadre reprend le décor du plan d'avant, en changeant de cadre.
  const plans: Plan[] = []
  for (const p of tries) {
    const prec = plans.at(-1)
    plans.push({ ...p, decor: p.decor ?? prec?.decor ?? "rue", cadre: p.cadre ?? CADRES_BASE[plans.length % CADRES_BASE.length] } as Plan)
  }
  const b: Brouillon = {
    format: ajout.format,
    personnages: { ...(ajout.personnagesParDefaut ?? {}), ...(avant?.personnages ?? {}), ...(ajout.personnages ?? {}) },
    plans,
    ...(ajout.scenes ?? avant?.scenes ? { scenes: [...(ajout.scenes ?? avant!.scenes!)].sort((x, y) => x.t - y.t) } : {}),
    musique: ajout.musique ?? avant?.musique,
    ...(ajout.univers ?? avant?.univers ? { univers: ajout.univers ?? avant?.univers } : {}),
    ...(ajout.allure ?? avant?.allure ? { allure: ajout.allure ?? avant?.allure } : {}),
    mots_jaunes: ajout.mots_jaunes ?? avant?.mots_jaunes,
    script: ajout.script ?? avant?.script,
    maj: new Date().toISOString(),
  }
  await deposerSurR2(r2.r2, cleBrouillon(compteId, cle), Buffer.from(JSON.stringify(b)), "application/json")
  return b
}

/** Enchaînement des cadres du plan tout prêt : varié, sans deux cadres pareils de suite. */
const CADRES_BASE = ["large", "moyen", "gros", "travelling", "visage", "decor", "moyen", "plongee", "gros", "zoom", "contre_plongee", "groupe"] as const

type VoixBase = { duree: number | null; phrases?: { d: number; f: number; t: string }[]; blocs?: { d: number; f: number }[] } | null

/**
 * Le PLAN TOUT PRÊT : le serveur découpe la voix (phrases transcrites, sinon blocs de parole) en
 * plans de 2 à 4 s, déjà cadrés et variés, avec le héros au centre. L'agent ne réfléchit qu'à ce
 * que l'histoire demande (personnages, décors, actions, moments forts) et ne touche que ces plans.
 */
export function planDeBase(voix: VoixBase, duree: number): Plan[] {
  const morceaux: { d: number; texte?: string }[] = []
  const src = voix?.phrases?.length ? voix.phrases.map((x) => ({ d: x.d, f: x.f, texte: x.t })) : (voix?.blocs ?? []).map((x) => ({ d: x.d, f: x.f, texte: undefined as string | undefined }))
  for (const x of src) {
    const long = x.f - x.d
    // Une phrase de plus de 3,6 s se coupe : les références changent d'image toutes les 2 à 3 s.
    const n = Math.max(1, Math.ceil(long / 3.6))
    const mots = (x.texte ?? "").split(/\s+/).filter(Boolean)
    for (let i = 0; i < n; i++) {
      const part = mots.length ? mots.slice(Math.round(i * mots.length / n), Math.round((i + 1) * mots.length / n)).join(" ") : undefined
      morceaux.push({ d: Math.round((x.d + i * long / n) * 100) / 100, texte: part })
    }
  }
  // Une phrase trop courte (< 1,5 s) rejoint la précédente.
  const l: { d: number; texte?: string }[] = []
  for (const m of morceaux) {
    const prec = l.at(-1)
    if (prec && m.d - prec.d < 1.5) { if (m.texte) prec.texte = [prec.texte, m.texte].filter(Boolean).join(" "); continue }
    l.push({ ...m })
  }
  if (!l.length || l[0].d > .5) l.unshift({ d: 0 })
  else l[0].d = 0
  // Pas de trou de plus de 5 s (silences, musique) ni de fin sans plan.
  const pleins: { d: number; texte?: string }[] = []
  for (let i = 0; i < l.length; i++) {
    pleins.push(l[i])
    const fin = l[i + 1]?.d ?? duree
    for (let t = l[i].d + 5; t < fin - 1.5; t += 5) pleins.push({ d: Math.round(t * 100) / 100 })
  }
  return pleins.filter((m) => m.d < duree).map((m, i) => ({
    t: m.d, decor: "rue", cadre: CADRES_BASE[i % CADRES_BASE.length], sujet: "heros",
    ...(m.texte ? { dit: m.texte } : {}),
  }))
}

/** Le plan en lignes courtes, pour que l'agent le lise d'un coup d'œil : « t | cadre | ce qui est dit ». */
export function planEnLignes(plans: Plan[]) {
  return plans.map((p) => `${p.t} | ${p.decor} | ${p.cadre}${p.sujet ? ` | ${p.sujet}` : ""}${p.action ? ` ${p.action}` : ""}${p.dit ? ` | « ${p.dit.slice(0, 90)} »` : ""}`)
}

/** Le héros par défaut, si l'agent n'en décrit pas : un personnage neutre. */
export const HEROS_PAR_DEFAUT: Personnage = { nom: "Héros", peau: "#f1c27d", cheveux: "#3b2a1a", coiffure: "court", haut: "#2f6fdd", bas: "#2b2b3a" }

/** Ce qu'un agent qui reprend doit savoir, sans relire tout le plan. */
export function resumeBrouillon(b: Brouillon | null, duree: number | null) {
  if (!b) return null
  if (b.scenes) return { scenes: b.scenes.length, derniere_scene_s: b.scenes.at(-1)?.t ?? 0 }
  const dernier = b.plans.at(-1)
  return {
    personnages: Object.fromEntries(Object.entries(b.personnages).map(([id, p]) => [id, p.nom])),
    plans: b.plans.length,
    couvert_jusqua_s: dernier ? dernier.t : 0,
    ...(duree ? { reste_a_couvrir_s: Math.max(0, Math.round((duree - (dernier?.t ?? 0)) * 10) / 10) } : {}),
    derniers_plans: b.plans.slice(-3).map((p) => ({ t: p.t, decor: p.decor, cadre: p.cadre, dit: p.dit })),
  }
}

/** Ce qui manque au plan pour être rendu. Vide = prêt. */
export function verifierPlan(b: Brouillon, duree: number) {
  const pb: string[] = []
  if (!b.plans.length) pb.push("aucun plan")
  if (b.plans.length && b.plans[0].t > .5) pb.push(`le premier plan commence à ${b.plans[0].t} s : il doit commencer à 0`)
  for (const p of b.plans) {
    if (p.t >= duree) pb.push(`plan à ${p.t} s : après la fin de la vidéo (${duree} s)`)
    if (p.sujet && !b.personnages[p.sujet]) pb.push(`plan à ${p.t} s : personnage « ${p.sujet} » non décrit`)
    for (const a of p.autres ?? []) if (!b.personnages[a.qui]) pb.push(`plan à ${p.t} s : personnage « ${a.qui} » non décrit`)
  }
  for (let i = 1; i < b.plans.length; i++) if (b.plans[i].t - b.plans[i - 1].t > 8) pb.push(`trou de ${Math.round(b.plans[i].t - b.plans[i - 1].t)} s après le plan à ${b.plans[i - 1].t} s (8 s au plus par plan)`)
  const fin = b.plans.at(-1)?.t ?? 0
  if (duree - fin > 8) pb.push(`les ${Math.round(duree - fin)} dernières secondes n'ont pas de plan`)
  return pb
}

/** Décors et objets du plan qui ne sont pas dans nos kits : à chercher dans la bibliothèque. */
export function piecesDuPlan(b: Brouillon) {
  const s = new Set<string>()
  for (const p of b.plans) {
    if (!(C.decors as readonly string[]).includes(p.decor)) s.add(p.decor)
    if (p.objet && !(C.objets as readonly string[]).includes(p.objet.type)) s.add(p.objet.type)
  }
  return [...s]
}

type Voix = { duree: number | null; mots?: [string, number, number][]; blocs?: { d: number; f: number }[] } | null

/**
 * Les sous-titres, mot par mot : la transcription de la voix si elle existe, sinon le texte « dit »
 * de chaque plan, réparti sur les moments où la voix parle (au prorata du temps de parole).
 */
export function sousTitres(b: Brouillon, voix: Voix, duree: number): [string, number, number, number?][] {
  const jaunes = new Set((b.mots_jaunes ?? []).map((m) => m.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")))
  const jaune = (m: string) => (jaunes.has(m.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")) ? 1 : undefined)
  const marque = (l: [string, number, number][]) => l.map(([m, d, f]) => (jaune(m) ? [m, d, f, 1] : [m, d, f]) as [string, number, number, number?])
  if (voix?.mots?.length) return marque(voix.mots)
  const sortie: [string, number, number][] = []
  // Script entier donné (voix non transcrite) : ses mots se posent sur les moments où la voix parle.
  if (b.script?.trim() && !b.plans.some((p) => p.dit)) {
    const mots = b.script.split(/\s+/).filter(Boolean)
    const blocs = voix?.blocs?.length ? voix.blocs : [{ d: 0, f: duree }]
    const total = blocs.reduce((n, x) => n + x.f - x.d, 0)
    let k = 0
    blocs.forEach((x, i) => {
      const n = i === blocs.length - 1 ? mots.length - k : Math.round(mots.length * (x.f - x.d) / total)
      const part = mots.slice(k, k + n); k += part.length
      part.forEach((m, j) => { const pas = (x.f - x.d) / part.length; sortie.push([m, Math.round((x.d + j * pas) * 100) / 100, Math.round((x.d + (j + 1) * pas) * 100) / 100]) })
    })
    return marque(sortie)
  }
  b.plans.forEach((p, i) => {
    const mots = (p.dit ?? "").split(/\s+/).filter(Boolean)
    if (!mots.length) return
    const d0 = p.t, f0 = b.plans[i + 1]?.t ?? duree
    let blocs = (voix?.blocs ?? []).map((x) => ({ d: Math.max(x.d, d0), f: Math.min(x.f, f0) })).filter((x) => x.f - x.d > .05)
    if (!blocs.length) blocs = [{ d: d0, f: f0 }]
    const total = blocs.reduce((n, x) => n + x.f - x.d, 0)
    let k = 0
    for (const x of blocs) {
      const n = Math.round(mots.length * (x.f - x.d) / total)
      const part = mots.slice(k, x === blocs.at(-1) ? undefined : k + n); k += part.length
      part.forEach((m, j) => { const pas = (x.f - x.d) / part.length; sortie.push([m, Math.round((x.d + j * pas) * 100) / 100, Math.round((x.d + (j + 1) * pas) * 100) / 100]) })
    }
  })
  return marque(sortie)
}

/** La page complète, prête à photographier : trois lignes autour du moteur. */
export function pageDuPlan(o: {
  moteur: string; titre: string; largeur: number; hauteur: number; duree: number
  brouillon: Brouillon; mots: [string, number, number, number?][]; pieces: Record<string, { type: string; url: string }>
  style?: string | null
  /** Moteur commun : le profil du format et l'allure du style choisi. */
  motion?: { montage: MontageFormat; allure: AllureChoisie }
}) {
  return pageMoteur(o.moteur, o.titre, o.motion
    ? donneesMoteur(o.motion.montage, o.motion.allure, { largeur: o.largeur, hauteur: o.hauteur, duree: o.duree, scenes: o.brouillon.scenes ?? [], mots: o.mots, musique: o.brouillon.musique })
    : {
        largeur: o.largeur, hauteur: o.hauteur, duree: o.duree, musique: o.brouillon.musique ?? "espoir", ...ambianceDuStyle(o.style), ...mondeDuBrouillon(o.brouillon, o.style),
        personnages: o.brouillon.personnages, plans: o.brouillon.plans.map(({ dit: _dit, ...p }) => p), mots: o.mots, pieces: o.pieces,
      })
}

/** Le monde de la vidéo : celui de l'histoire, sinon celui que nomme le style ; absent = le village. */
export function mondeDuBrouillon(b: { univers?: string }, style?: string | null): { univers?: string } {
  const u = estUnivers(b.univers) ? b.univers : Object.entries(UNIVERS).find(([, m]) => style?.toLowerCase().includes(m.nom.toLowerCase()))?.[0]
  return u && u !== "village" ? { univers: u } : {}
}

/**
 * Le style choisi par l'utilisateur va jusqu'à l'image : il donne l'ambiance par défaut de toute
 * la vidéo (un plan peut encore la changer). Les anciens projets nomment « jour », « nuit » ou « neige ».
 */
export function ambianceDuStyle(style?: string | null): { ambiance?: "jour" | "soir" | "nuit"; neige?: boolean } {
  const s = (style ?? "").toLowerCase()
  if (!s) return {}
  return {
    ...(/nuit|night|drame/.test(s) ? { ambiance: "nuit" as const } : /soir|couchant|sunset/.test(s) ? { ambiance: "soir" as const } : /jour|day/.test(s) ? { ambiance: "jour" as const } : {}),
    ...(/neige|snow|hiver/.test(s) ? { neige: true } : {}),
  }
}
