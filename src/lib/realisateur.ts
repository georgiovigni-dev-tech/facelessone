import { consigneMonde, estUnivers, type MondeChoisi } from "@/lib/mondes"
import { type MontageFormat, scenesDuFormat } from "@/lib/montage-format"
import { CATALOGUE_BLOCS as C, type Personnage, type Plan } from "@/lib/plan-montage"
import { sceneDessinee, suivi2d } from "@/lib/dessin2d"
import { nomsPermis, type SceneMotion, sceneMotionSchema, SCENES_MOTION, type TypeScene, verifierScenes } from "@/lib/plan-motion"

/**
 * LE RÉALISATEUR : la même qualité quelle que soit l'IA branchée.
 *
 * L'IA (Claude, Gemini, ChatGPT, un petit modèle gratuit…) ne donne que l'HISTOIRE : une liste de
 * « moments », une phrase de la voix chacun, avec au plus qui, où et ce qui se passe. Tout le reste est
 * décidé ici, en suivant la grammaire des références : cadrages, rythme, réactions, couleurs, calage sur
 * la voix. Un champ faux, oublié ou inventé est corrigé ou ignoré : il n'arrive jamais à l'image.
 */

export type Moment = { dit?: unknown } & Record<string, unknown>
export type Recit = { moments: Moment[]; personnages?: unknown; musique?: unknown; univers?: unknown }
type VoixLue = { duree: number | null; mots?: [string, number, number][]; blocs?: { d: number; f: number }[] } | null

const nu = (x: unknown) => String(x ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ").replace(/[^a-z0-9%]+/g, " ").trim()
const net = (x: unknown, max: number) => (typeof x === "string" || typeof x === "number" ? String(x).replace(/\s+/g, " ").trim().slice(0, max) : "")
const r2 = (n: number) => Math.round(n * 100) / 100

/* ---------- Le script : les moments mis bout à bout ---------- */

export const phraseDe = (m: Moment) => {
  const t = net(m.dit, 4000).replace(/\*/g, "")
  return t && !/[.!?…»"]$/.test(t) ? `${t}.` : t
}
export const scriptDuRecit = (r: Recit) => r.moments.map(phraseDe).filter(Boolean).join(" ")
export const compterMots = (t: string) => t.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length
/** Débit mesuré des voix du site : sert à viser la durée choisie. */
export const MOTS_PAR_SECONDE = 190 / 60

/** Ce qui oblige à demander une correction à l'IA (tout le reste est réparé ici). Vide = on tourne. */
export function verifierRecit(r: Recit, o: { duree: number | null; sansVoix?: boolean }): string[] {
  if (!r.moments.length) return ["« moments » est vide : une ligne par phrase de la voix"]
  if (o.sansVoix) return []
  const mots = compterMots(scriptDuRecit(r))
  if (!mots) return ["aucun « dit » : chaque moment porte la phrase exacte lue par la voix"]
  if (!o.duree) return []
  const vise = Math.round(o.duree * MOTS_PAR_SECONDE), ecart = mots / vise
  if (ecart >= .86 && ecart <= 1.14) return []
  return [`le script fait ${mots} mots pour ${Math.round(o.duree)} s, il en faut environ ${vise} : ${ecart < 1 ? `ajoute ${vise - mots} mots (de nouveaux moments, pas des phrases rallongées)` : `enlève ${mots - vise} mots`}`]
}

/* ---------- Le calage sur la voix ---------- */

/** Début de chaque phrase dans la voix. Les mots sont cherchés près de leur place attendue : une transcription approximative suffit. */
export function debutsDansLaVoix(phrases: string[], voix: VoixLue, duree: number): number[] {
  const jetons = phrases.map((p) => nu(p).split(" ").filter(Boolean)), mots = (voix?.mots ?? []).flatMap(([m, d]) => nu(m).split(" ").filter(Boolean).map((x) => [x, d] as const))
  const total = Math.max(1, jetons.reduce((n, j) => n + j.length, 0))
  let vus = 0, prec = -1
  return jetons.map((j, k) => {
    const part = vus / total; vus += j.length
    if (k === 0) return 0
    if (!mots.length) return r2(part * duree)
    const attendu = Math.round(part * mots.length)
    let mieux = Math.min(mots.length - 1, Math.max(prec + 1, attendu)), note = 0
    for (let i = Math.max(prec + 1, attendu - 9); i <= Math.min(mots.length - 1, attendu + 9); i++) {
      const n = [0, 1, 2, 3].reduce((s, q) => s + (j[q] && mots[i + q]?.[0] === j[q] ? 1 : 0), 0) - Math.abs(i - attendu) * .06
      if (n > note) { note = n; mieux = i }
    }
    prec = mieux
    return r2(Math.max(0, mots[mieux][1] - .06))
  })
}

/* ---------- Histoire en blocs : personnages ---------- */

const NOMS_COULEURS: [RegExp, string][] = [
  [/bleu (nuit|marine|fonce)|navy/, "#1d3a94"], [/bleu|blue/, "#1f78e8"], [/rouge|red/, "#e02a35"], [/vert|green/, "#1fa046"], [/jaune|yellow|dore|or\b|gold/, "#ffb21e"], [/orange/, "#ff6a10"],
  [/violet|mauve|purple/, "#8a3fd0"], [/rose|pink/, "#e94f8a"], [/turquoise|cyan/, "#16a08a"], [/marron|brun|brown/, "#6a3a22"], [/noir|black/, "#1b1b22"], [/blanc|white|creme/, "#f5f0e6"], [/gris|gray|grey/, "#8b93a5"],
]
const couleur = (x: unknown) => (typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x) ? x : NOMS_COULEURS.find(([re]) => re.test(nu(x)))?.[1])
const VIVES = ["#e02a35", "#1f78e8", "#ffb21e", "#1fa046", "#8a3fd0", "#ff6a10", "#16a08a", "#e94f8a"]

/** Ce que le nom ou le métier dit de l'apparence : vaut pour tout ce que l'IA n'a pas précisé. */
const METIERS: [RegExp, Partial<Personnage>][] = [
  [/policier|gendarme|police|garde\b|agent\b/, { tenue: "police", chapeau: "kepi", haut: "#22408f" }],
  [/boulang|cuisin|\bchef\b(?! (de|du|des|d)\b)|patissi/, { tenue: "tablier", chapeau: "toque", haut: "#e02a35" }],
  [/marchand|vendeu|epici|commerc|coiffeu/, { tenue: "tablier", haut: "#1fa046" }],
  [/\bmaire\b|president|ministre/, { tenue: "costume", chapeau: "haut-de-forme", haut: "#2a3347", cravate: "#e02a35", moustache: true }],
  [/\bchef (de|du|des|d)\b(?! (la )?(police|cuisine))|patron|banqui|directeur|avocat|juge|riche|homme d affaire/, { tenue: "costume", haut: "#39405a", cravate: "#ffd21f" }],
  [/maitre|professeur|prof\b|instit|savant|scientifi/, { tenue: "costume", haut: "#8a3fd0", cravate: "#ffd21f", lunettes: true }],
  [/\broi\b|reine|prince/, { tenue: "costume", chapeau: "couronne", haut: "#8a3fd0" }],
  [/papi|grand pere|vieux|vieil homme|ancien/, { coiffure: "chauve", cheveux: "#cfd6e2", moustache: true, lunettes: true, tenue: "carreaux", haut: "#1fa046" }],
  [/mamie|grand mere|vieille/, { coiffure: "mamie", cheveux: "#cfd6e2", lunettes: true, tenue: "fleurs", haut: "#e94f8a" }],
  [/paysan|fermier|agricult|jardin|pecheu/, { chapeau: "paille", tenue: "salopette", haut: "#ff6a10" }],
  [/facteur|livreu/, { chapeau: "casquette", tenue: "veste", haut: "#1f78e8" }],
  [/enfant|petite?\b|gamin|fille(tte)?\b|garcon|eleve|bebe/, { taille: .84, tenue: "salopette", coiffure: "epis" }],
]
const PRENOMS_F = /\b(femme|dame|mere|maman|soeur|fille|boulangere|marchande|vendeuse|reine|lea|awa|emma|julie|marie|fatou|aminata|sarah|lina|nina|jade|louise|alice|chloe|ines|aicha|mariam|rose|zoe)\b/

const dans = <T extends string>(x: unknown, l: readonly T[]) => l.find((y) => nu(y) === nu(x))

const FAMILLE = /\b(papi|papy|mamie|mamy|pepe|meme|grand (pere|mere)|maman|papa|mere|pere|frere|soeur|tonton|tata|oncle|tante|cousine?)\b/
export function habiller(brut: unknown): Record<string, Personnage> {
  const liste: [string, Record<string, unknown>][] = Array.isArray(brut)
    ? brut.map((p, i) => [String((p as Record<string, unknown>)?.id ?? (p as Record<string, unknown>)?.nom ?? `p${i + 1}`), (p ?? {}) as Record<string, unknown>])
    : Object.entries((brut ?? {}) as Record<string, unknown>).map(([k, v]) => [k, (typeof v === "string" ? { nom: k, metier: v } : v ?? {}) as Record<string, unknown>])
  const sortie: Record<string, Personnage> = {}, prises = new Set<string>()
  for (const [cle, p] of liste.slice(0, 8)) {
    const id = nu(cle).replace(/ /g, "_").slice(0, 24); if (!id || sortie[id]) continue
    const nom = net(p.nom, 40) || net(cle, 40), dit = nu(`${cle} ${nom} ${net(p.metier, 60)} ${net(p.role, 60)}`)
    const d = Object.assign({}, ...METIERS.filter(([re]) => re.test(dit)).map(([, x]) => x)) as Partial<Personnage>
    if (PRENOMS_F.test(dit) && (!d.coiffure || d.coiffure === "epis")) d.coiffure = d.taille ? "couettes" : "chignon"
    if (PRENOMS_F.test(dit)) { delete d.moustache }
    // Un chapeau cache un chignon : les cheveux longs restent visibles dessous.
    const chignon = (dans(p.coiffure, C.coiffures) ?? d.coiffure) === "chignon" && !!(dans(p.chapeau, C.chapeaux) ?? d.chapeau)
    let haut = couleur(p.haut) ?? d.haut
    // Les IA légères écrivent souvent la tenue à la place de la couleur (haut: "police").
    const mise = dans(p.tenue, C.tenues), tenue = !mise || mise === "uni" ? dans(p.haut, C.tenues) ?? mise : mise
    // Deux personnages ne portent jamais la même couleur : on les reconnaît au premier coup d'œil.
    if (!haut || prises.has(haut)) haut = VIVES.find((x) => !prises.has(x)) ?? VIVES[Object.keys(sortie).length % VIVES.length]
    prises.add(haut)
    const n = Number(p.taille), garde = (k: "lunettes" | "barbe" | "moustache") => (typeof p[k] === "boolean" ? { [k]: p[k] as boolean } : {})
    sortie[id] = {
      ...d, nom, haut,
      ...(couleur(p.peau) ? { peau: couleur(p.peau) } : {}), ...(couleur(p.cheveux) ? { cheveux: couleur(p.cheveux) } : {}), ...(couleur(p.bas) ? { bas: couleur(p.bas) } : {}),
      ...(dans(p.coiffure, C.coiffures) ? { coiffure: dans(p.coiffure, C.coiffures) } : {}), ...(tenue ? { tenue } : {}),
      ...(dans(p.chapeau, C.chapeaux) ? { chapeau: dans(p.chapeau, C.chapeaux) } : {}), ...garde("lunettes"), ...garde("barbe"), ...garde("moustache"),
      ...(chignon ? { coiffure: "long" as const } : {}), ...(n >= .6 && n <= 1.3 ? { taille: n } : {}),
    }
  }
  // Un papi et sa petite-fille se ressemblent : le proche prend la peau et les cheveux du héros.
  const ids = Object.keys(sortie), proche = (id: string) => FAMILLE.test(nu(`${id} ${sortie[id].nom}`)) || FAMILLE.test(nu(net((liste.find(([k]) => nu(k).replace(/ /g, "_").slice(0, 24) === id)?.[1] ?? {}).metier, 60)))
  for (const id of ids.slice(1)) if (proche(id) || (proche(ids[0]) && (sortie[id].taille ?? 1) < .9)) sortie[id].famille = true
  return ids.length ? sortie : { heros: { nom: "Héros", haut: "#2f6fdd" } }
}

/* ---------- Histoire en blocs : ce que dit la phrase ---------- */

type Regles<T> = [RegExp, T][]
const lit = <T,>(t: string, l: Regles<T>): T | undefined => l.find(([re]) => re.test(t))?.[1]

const LIEUX: Regles<Plan["decor"]> = [
  [/\becole|classe|maitre|eleve|lecon/, "classe"], [/boulanger|magasin|boutique|marche\b|pain\b|achete|vend\b|client|epicerie/, "boutique"],
  [/bureau|signe|dossier|patron|banque/, "bureau"], [/discours|vote|elu\b|election|micro|estrade|ceremonie|couronn/, "estrade"], [/\bmaire|mairie|\bloi\b|reglement/, "mairie"],
  [/\blit\b|reveill|chambre|salon|table|repas|diner|anniversaire|cuisine|chez (moi|lui|elle)/, "interieur"], [/maison|porte\b|voisin/, "maison"],
  [/parc|jardin|arbre|banc\b|jou(e|ent)\b/, "parc"], [/arrive dans|entree|bienvenue|quitte|part du village/, "entree"], [/place|foule|tout le (monde|village)|rassembl|applaudi/, "place"], [/rue|court\b|marche\b|route/, "rue"],
]
const FAIRE: Regles<Plan["action"] & string> = [
  [/\bcour(t|ent|ir|s)\b|fuit|s enfui|depech/, "court"], [/dor(t|ment|mir)|endor|sommeil/, "dort"], [/\brit\b|rient|rigol|\brires?\b/, "rire"], [/dans(e|ent|er)\b/, "danse"], [/saut(e|ent|er)\b/, "saute"],
  [/applaudi/, "applaudit"], [/tombe|glisse|s effondr/, "tombe"], [/tremble|\bpeur\b|terrifi/, "tremble"], [/reflechi|se demande|\bpense|idee|calcul/, "reflechit"], [/montre|regarde[zr]?\b|pointe|voici/, "montre"],
  [/gagn|victoire|bravo|fete|reussi/, "bras_leves"], [/supplie|a genoux|implore/, "a_genoux"], [/faim|ventre/, "ventre"], [/bonjour|salut|au revoir|bienvenue/, "salut"], [/refuse|interdit|\bnon\b|colere|fache/, "croise"],
  [/porte |apporte|tient|tend\b|donne/, "porte"], [/march(e|ent|er)\b|avance|arrive|entre\b/, "marche"], [/assis|s assoit/, "assis"], [/\bdi(t|s|sent)\b|parle|demande|crie|explique|raconte/, "parle"],
]
const SENTIR: Regles<Plan["expression"] & string> = [
  [/dor(t|ment|mir)|endor/, "dort"], [/pleur|larme/, "pleure"], [/triste|seul\b|perdu|mort|malheur|manque/, "triste"], [/peur|terrifi|panique|danger/, "peur"], [/colere|fache|furieu|crie|hurle/, "colere"],
  [/\brit\b|rient|rigol|\brires?\b|drole/, "rire"], [/aime|amour|coeur/, "amour"], [/soudain|tout a coup|incroyable|quoi\b|surpris|choc|impossible|dix mille|million/, "surprise"], [/interdit|obligat|\bloi\b|regle|amende|severe|surveill|controle|punit/, "serieux"],
  [/honte|retard|desole|oups|gene/, "gene"], [/fier|gagn|malin|plan\b|idee|enfin|reussi/, "fier"], [/heureu|joie|content|bravo|fete|libre|gratuit/, "joie"], [/silence|ne (parle|dit|rit)|retien/, "retient"],
]
const FOULES: Regles<Plan["foule"] & string> = [
  [/applaudi|bravo|acclam/, "applaudit"], [/(tout le (monde|village)|ils|gens) (rit|rient|rigol)/, "rit"], [/(tout le (monde|village)|les gens|ils|la foule).*(peur|trembl|fui)/, "peur"], [/place est vide|plus personne dans|personne ne vient/, "vide"],
  [/(tout le (monde|village)|les gens|la foule|habitants).*(choqu|surpris|regarde|silence)/, "choquee"], [/(tout le (monde|village)|les gens|la foule|habitants).*(colere|crie|furieu)/, "colere"],
  [/(tout le (monde|village)).*(pleur|triste)/, "triste"], [/tout le (monde|village)|les gens|les habitants|la foule/, "calme"],
]
const CHOSES: Regles<string> = [
  [/pieces?\b|francs?\b|argent|euros?\b|payer|paie\b|amende/, "pieces"], [/billets?\b/, "billets"], [/lingot|\bl or\b/, "lingots"], [/gateau|anniversaire/, "gateau"], [/baguette|\bpain\b/, "baguette"], [/lettre|enveloppe|courrier/, "lettre"],
  [/cadeau/, "cadeau"], [/telephone|appel\b/, "telephone"], [/horloge|heure\b|minuit|midi/, "horloge"], [/valise|voyage/, "valise"], [/trophee|coupe\b|medaille/, "trophee"], [/panneau|pancarte|affiche/, "panneau"], [/tirelire|economi/, "tirelire"], [/ballon/, "ballon"],
]
const NOMBRES = ["zero", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix sept", "dix huit", "dix neuf", "vingt"]
/** « Minuit dix », « sept heures et demie » → « 00:10 », « 07:30 » : l'horloge montre l'heure que dit la voix. */
export function heureDite(t: string): string | undefined {
  const n = nu(t), n1 = "(\\d{1,2}|" + [...NOMBRES].reverse().join("|") + ")", val = (x?: string) => (!x ? 0 : /^\d/.test(x) ? Number(x) : Math.max(0, NOMBRES.indexOf(x)))
  const m = new RegExp(`\\b(?:(minuit|midi)|${n1} heures?)(?: (?:et )?(quart|demie?|${n1.slice(1, -1)})\\b(?! (?:heures?|jours?|minutes?|ans)))?`).exec(n); if (!m) return undefined
  const h = m[1] === "minuit" ? 0 : m[1] === "midi" ? 12 : val(m[2]), mn = m[3] === "quart" ? 15 : m[3]?.startsWith("demi") ? 30 : val(m[3])
  return h < 24 && mn < 60 ? `${String(h).padStart(2, "0")}:${String(mn).padStart(2, "0")}` : undefined
}
/** Les mots que les IA emploient à la place des nôtres. */
const AUTREMENT: Record<string, string> = {
  courir: "court", cours: "court", run: "court", running: "court", marcher: "marche", walk: "marche", danser: "danse", dance: "danse", sauter: "saute", jump: "saute", dormir: "dort", sleep: "dort", rigole: "rire", rit: "rire", laugh: "rire",
  trembler: "tremble", parler: "parle", talk: "parle", crie: "parle", crier: "parle", applaudir: "applaudit", clap: "applaudit", reflechir: "reflechit", pense: "reflechit", think: "reflechit", tomber: "tombe", fall: "tombe", porter: "porte", tient: "porte",
  montrer: "montre", pointe: "montre", saluer: "salut", wave: "salut", assise: "assis", sit: "assis", debout: "repos", "bras croises": "croise", "bras leves": "bras_leves", celebre: "bras_leves", "a genoux": "a_genoux",
  heureux: "joie", heureuse: "joie", content: "joie", happy: "joie", sad: "triste", pleurer: "pleure", cry: "pleure", effraye: "peur", scared: "peur", inquiet: "peur", inquiete: "peur", surpris: "surprise", choque: "surprise", etonne: "surprise", surprised: "surprise", choc: "surprise", choquee: "surprise", stupefait: "surprise",
  fache: "colere", enerve: "colere", angry: "colere", amoureux: "amour", embarrasse: "gene", honteux: "gene", determine: "serieux", malin: "fier", endormi: "dort", souriant: "sourire", smile: "sourire",
  ville: "rue", street: "rue", village: "place", "marche": "boutique", etal: "boutique", plage: "parc", fleuve: "parc", foret: "parc", magasin: "boutique", boulangerie: "boutique", ecole: "classe", chambre: "interieur", salon: "interieur", cuisine: "interieur", jardin: "parc", scene: "estrade", podium: "estrade",
  argent: "pieces", piece: "pieces", or: "lingots", pancarte: "panneau", pain: "baguette", tableau: "ardoise", sac: "sacoche", rient: "rit", heureuse_foule: "applaudit",
}
const choisi = <T extends string>(x: unknown, l: readonly T[]): T | undefined => (x == null ? undefined : dans(x, l) ?? dans(AUTREMENT[nu(x)], l))

/** Une foule triste entoure quelqu'un de triste : l'humeur de la foule vaut pour le sujet quand l'IA n'a rien dit. */
const HUMEUR: Record<string, Plan["expression"]> = { triste: "triste", peur: "peur", choquee: "surprise", colere: "colere", rit: "rire", applaudit: "joie", serieuse: "serieux", dort: "dort" }
/** « Jour dix », « 3 heures plus tard » : un repère de temps, écrit en haut de l'image et pas sur un panneau. */
const REPERE = /^(jour|semaine|mois|annee|an|heure|etape|acte|essai|niveau|\d+ (jours|heures|minutes|semaines|mois|ans))\b|(plus tard|apres)$/

const DEHORS = ["rue", "place", "parc", "maison", "entree", "mairie"], DEDANS = ["interieur", "bureau", "classe", "boutique"]
const FORTES = ["surprise", "peur", "colere", "pleure", "amour", "retient", "rire"]

/**
 * Le cadrage : jamais demandé à l'IA. Chaque situation a ses cadres, ceux de la référence (vue d'ensemble pour
 * ouvrir, face-à-face pour un dialogue, foule pour la réaction, visage pour l'émotion) ; on prend celui qui a
 * servi il y a le plus longtemps, donc jamais deux fois le même à la suite.
 */
function cadrer(p: Partial<Plan>, o: { premier: boolean; dernier: boolean; foule: boolean; nom: boolean; sansSujet?: boolean; bord?: boolean }, usage: Map<string, number>, i: number): Plan["cadre"] {
  const a = p.action, l: Plan["cadre"][] = o.premier ? (p.incrust?.length ? ["large"] : ["decor", "large"])
    : p.foule === "vide" ? ["decor", "large"] : o.nom ? ["gros"] : o.foule ? (p.sujet && !o.sansSujet ? (o.bord ? ["groupe", "moyen"] : ["groupe", "plongee"]) : ["foule", "plongee", "groupe"]) : o.dernier ? (["saute", "danse", "bras_leves", "court", "marche"].includes(a ?? "") ? ["moyen"] : ["visage", "zoom"])
    : (p.autres?.length ?? 0) > 1 ? ["large", "groupe", "moyen"] : p.autres?.length ? (p.incrust?.some((x) => x.style === "bulle") ? ["epaule", "duo"] : ["duo", "epaule", "large"])
    : p.objet ? (a === "porte" ? ["moyen", "gros"] : ["objet", "moyen"]) : a === "court" || a === "marche" ? ["moyen", "contre_plongee", "large", "travelling"]
    : a === "tombe" || a === "saute" || a === "danse" || a === "bras_leves" ? ["large", "moyen", "plongee"] : a === "dort" ? ["gros", "moyen"]
    : FORTES.includes(p.expression ?? "") ? ["visage", "gros", "contre_plongee", "moyen"] : ["moyen", "gros", "travelling", "visage", "contre_plongee", "zoom"]
  const tetes = o.bord ? l.map((c) => (c === "plongee" ? "large" : c)) : l // vu d'en haut, un chapeau à bord cache le visage
  const permis = DEDANS.includes(p.decor ?? "") ? l.map((c) => (["foule", "groupe", "decor", "plongee", "travelling"].includes(c) ? "large" : c) as Plan["cadre"]) : tetes
  const dernier = [...usage].find(([, k]) => k === i - 1)?.[0], libres = [...new Set([...permis, "moyen", "gros"] as Plan["cadre"][])].filter((c) => c !== dernier)
  const dansListe = libres.filter((c) => permis.includes(c)), choix = (dansListe.length ? dansListe : libres).sort((x, y) => (usage.get(x) ?? -1) - (usage.get(y) ?? -1))[0]
  usage.set(choix, i)
  return choix
}

const court = (x: unknown, max: number) => { const t = net(x, 60); if (t.length <= max) return t; const m = t.split(" "); let s = ""; for (const w of m) { if (`${s} ${w}`.trim().length > max) break; s = `${s} ${w}`.trim() } return s }

/** Les moments → le plan de montage complet, calé sur la voix. */
/** L'enseigne d'une boutique, quand l'IA ne la donne pas : le commerce dont parle l'histoire. */
const COMMERCES: [RegExp, string][] = [
  [/boulang|\bpain|croissant|baguette/, "BOULANGERIE"], [/patiss|gateau/, "PÂTISSERIE"], [/epicer|epicier/, "ÉPICERIE"], [/fruit|legume|marche\b/, "FRUITS ET LÉGUMES"], [/coiff/, "COIFFEUR"],
  [/pharmac|medicament/, "PHARMACIE"], [/librair|bouquin/, "LIBRAIRIE"], [/restaurant|cuisinier/, "RESTAURANT"], [/cafe\b/, "CAFÉ"], [/banque|banquier/, "BANQUE"], [/tailleur|couture|robe/, "COUTURE"], [/garage|mecanicien/, "GARAGE"], [/fleurist/, "FLEURISTE"],
]
const commerce = (t: string) => COMMERCES.find(([re]) => re.test(t))?.[1]

export function mettreEnScene(r: Recit, voix: VoixLue, duree: number): { personnages: Record<string, Personnage>; plans: Plan[]; mots_jaunes: string[]; univers?: string } {
  const personnages = habiller(r.personnages), ids = Object.keys(personnages), heros = ids[0]
  const idDe = (x: unknown) => { const n = nu(x); return n ? ids.find((id) => id === n.replace(/ /g, "_")) ?? ids.find((id) => nu(personnages[id].nom) === n) ?? ids.find((id) => n.includes(id) || nu(personnages[id].nom).includes(n)) : undefined }
  const cites = (t: string) => ids.filter((id) => { const n = nu(personnages[id].nom).replace(/^(le|la|l|les|un|une) /, ""); return n.length > 2 && t.includes(n) })
  // Une phrase = un plan : un moment de plusieurs phrases est redécoupé ; la suite garde le lieu et les gens.
  const lignes = r.moments.flatMap((m) => {
    const ph = phraseDe(m).split(/(?<=[.!?…])\s+/).filter(Boolean)
    return ph.map((dit, k): Moment => (k ? { dit, decor: m.decor, sujet: m.sujet, avec: m.avec, expression: m.expression, foule: m.foule, ambiance: m.ambiance } : { ...m, dit }))
  })
  const debuts = debutsDansLaVoix(lignes.map((l) => String(l.dit)), voix, duree)
  const boutique = commerce(nu(lignes.map((l) => l.dit).join(" ")))
  const plans: Plan[] = [], usage = new Map<string, number>(); let suite = 0, objetVu = -9, presente = false
  lignes.forEach((m, i) => {
    const t = debuts[i], dit = String(m.dit), tx = nu(dit), prec = plans.at(-1)
    if (t >= duree - .5) return
    // Trop court pour un plan à part (moins d'une seconde) : la phrase reste dans le plan d'avant.
    if (prec && t - prec.t < .95) { prec.dit = `${prec.dit ?? ""} ${dit}`.trim(); return }
    const dernier = i === lignes.length - 1, moi = /\b(je|j|moi|mon|ma|mes)\b/.test(tx)
    const nom = !presente && /\b(moi c est|je m appelle|je suis|voici|elle s appelle|il s appelle)\b/.test(tx) && i > 0

    let decor = choisi(m.decor, C.decors) as string | undefined
    const dit_lieu = lit(tx, LIEUX)
    if (!decor || (suite >= 4 && DEHORS.includes(decor))) decor = dit_lieu && dit_lieu !== prec?.decor ? dit_lieu : decor ?? prec?.decor ?? "rue"
    // Plus de trois plans dehors au même endroit : on change de coin du village, comme la référence.
    if (decor === prec?.decor && suite >= 3 && DEHORS.includes(decor)) decor = DEHORS[(DEHORS.indexOf(decor) + 1) % 4]
    suite = decor === prec?.decor ? suite + 1 : 1

    const nommes = cites(tx), sujet = idDe(m.sujet) ?? (nom || moi ? heros : nommes[0] ?? prec?.sujet ?? heros)
    let foule = (choisi(m.foule, C.foules) ?? lit(tx, FOULES)) as Plan["foule"]
    if (foule && foule !== "vide" && DEDANS.includes(decor)) foule = undefined
    const autorite = ["police", "costume"].includes(personnages[sujet]?.tenue ?? "") && sujet !== heros
    let expression = choisi(m.expression, C.expressions) ?? HUMEUR[foule ?? ""] ?? lit(tx, SENTIR), action = choisi(m.action, C.actions) ?? lit(tx, FAIRE)
    if (!expression) expression = autorite ? (["serieux", "colere", "fier"] as const).filter((x) => x !== prec?.expression)[i % 2] : (["sourire", "surprise", "fier", "gene", "joie", "serieux"] as const).filter((x) => x !== prec?.expression)[i % 5]
    if (!action || (action === prec?.action && action === plans.at(-2)?.action)) action = ({ joie: "bras_leves", colere: "croise", peur: "tremble", rire: "rire", fier: "croise", gene: "reflechit", surprise: "parle" } as Record<string, Plan["action"]>)[expression] ?? "parle"
    if (action === "dort") expression = "dort"
    // Entre un papi et sa petite-fille, pas de cœurs dans les yeux : de la tendresse.
    if (expression === "amour" && Object.values(personnages).some((p) => p.famille)) expression = "sourire"
    if (action === "applaudit" && lit(tx, FOULES) === "applaudit") action = "repos"

    // « Elle me prend la main », « Papi me regarde » : celui qui raconte est là aussi.
    const avecMoi = sujet !== heros && !foule && !m.avec && !nom && /\b(me|m|je|j|nous)\b/.test(tx)
    const autresBruts = (Array.isArray(m.avec) ? m.avec : m.avec ? [m.avec] : Array.isArray(m.autres) ? m.autres : []) as unknown[]
    const autres = [...new Map([...autresBruts.map((x) => (typeof x === "object" && x ? x as Record<string, unknown> : { qui: x })), ...nommes.map((qui) => ({ qui }) as Record<string, unknown>), ...(avecMoi ? [{ qui: heros }] : [])]
      .map((x) => [idDe(x.qui ?? x.id ?? x.nom), x] as const).filter(([id]) => id && id !== sujet)).entries()].slice(0, 3)
      .map(([qui, x]) => ({ qui: qui!, action: choisi(x.action, C.actions) ?? "repos", expression: choisi(x.expression, C.expressions) ?? (expression === "colere" ? "gene" : expression === "surprise" || expression === "gene" ? "surprise" : (["rire", "peur", "triste", "amour", "serieux"] as const).find((e) => e === expression) ?? "sourire") } as NonNullable<Plan["autres"]>[number]))

    const incrust: NonNullable<Plan["incrust"]> = []
    const bulle = court(m.bulle, 22) || court(/«\s*([^»]{1,24})\s*»/.exec(dit)?.[1], 22)
    // « Octave le timide » sous « OCTAVE » : le nom n'est pas répété.
    const debut = nu(personnages[sujet].nom), carton = net(m.carton, 34), sousNom = nu(carton).startsWith(`${debut} `) ? carton.slice(personnages[sujet].nom.length).replace(/^[\s,:—-]+/, "") : nu(carton) === debut ? "" : carton
    if (nom) { incrust.push({ style: "nom", t: personnages[sujet].nom.slice(0, 24), ...(sousNom ? { sous: sousNom } : {}), a: .3 }); presente = true }
    else if (bulle) incrust.push({ style: "bulle", t: bulle, a: .25, ...(idDe(m.bulle_de) ? { qui: idDe(m.bulle_de) } : {}) })
    else if (net(m.tampon, 16)) incrust.push({ style: "tampon", t: court(m.tampon, 16).toUpperCase(), a: .35 })
    else if (net(m.bruit, 14)) incrust.push({ style: "onomat", t: court(m.bruit, 14).toUpperCase(), a: .3 })

    let ecrit = court(m.ecrit, 24), repere = ""
    if (REPERE.test(nu(ecrit))) { repere = ecrit.toUpperCase(); ecrit = "" }
    else if (net(m.tampon, 16) && REPERE.test(nu(m.tampon))) { repere = court(m.tampon, 16).toUpperCase(); const k = incrust.findIndex((x) => x.style === "tampon"); if (k >= 0) incrust.splice(k, 1) }
    const voulu = choisi(typeof m.objet === "object" && m.objet ? (m.objet as Record<string, unknown>).type : m.objet, C.objets) ?? (ecrit ? "panneau" : undefined)
    // Un objet deviné par la phrase, mais pas à chaque plan : il doit rester un événement.
    const chose = voulu ?? (!foule && !autres.length && !nom && i - objetVu > 3 ? lit(tx, CHOSES) : undefined)
    // Un texte sans support (l'objet n'en porte pas) : il devient un tampon, il n'est jamais perdu.
    if (ecrit && chose && !["panneau", "ardoise", "lettre", "pupitre"].includes(chose) && !incrust.length) incrust.push({ style: "tampon", t: court(ecrit, 16).toUpperCase(), a: .35 })
    const objet = chose ? { type: chose, ...(ecrit && ["panneau", "ardoise", "lettre", "pupitre"].includes(chose) ? { texte: ecrit } : {}) } : undefined
    if (objet?.type === "panneau" && !objet.texte) objet.texte = court(dit.replace(/[.!?…]+$/, ""), 14).toUpperCase()
    if (objet) { objetVu = i; if (voulu && action === "parle") action = ["panneau", "horloge", "pupitre"].includes(objet.type) ? "montre" : "porte" }

    const reaction = !!foule && foule !== "vide" && !autres.length && !nom && (!m.sujet || !!m.foule)
    const p: Plan = {
      t: plans.length ? t : 0, decor, cadre: "moyen", sujet, action, expression, ...(moi && !foule ? { parle: true } : {}), ...(autres.length ? { autres } : {}), ...(foule ? { foule } : {}), ...(objet ? { objet } : {}),
      ...(objet?.type === "horloge" && heureDite(`${bulle} . ${ecrit} . ${dit}`) ? { texte_horloge: heureDite(`${bulle} . ${ecrit} . ${dit}`) } : {}),
      ...(net(m.enseigne, 20) && ["boutique", "mairie", "estrade", "maison", "entree"].includes(decor) ? { enseigne: net(m.enseigne, 20).toUpperCase() } : decor === "boutique" && (commerce(tx) ?? boutique) ? { enseigne: commerce(tx) ?? boutique } : {}),
      ...(choisi(m.ambiance, C.ambiances) ? { ambiance: choisi(m.ambiance, C.ambiances) } : /\b(la nuit|ce soir la nuit|minuit)\b/.test(tx) ? { ambiance: "nuit" as const } : {}), ...(incrust.length ? { incrust } : {}), ...(repere ? { titre: repere } : {}), dit,
    }
    p.cadre = cadrer(p, { premier: !plans.length, dernier, foule: reaction, nom, sansSujet: !m.sujet, bord: ["paille", "haut-de-forme"].includes(personnages[sujet]?.chapeau ?? "") }, usage, plans.length)
    // Une foule qui réagit sans personne au centre : le héros n'a rien à faire là.
    if (p.foule === "vide") { delete p.sujet; delete p.parle; delete p.incrust }
    plans.push(p)
  })
  if (!plans.length) plans.push({ t: 0, decor: "rue", cadre: "large", sujet: heros, action: "salut", expression: "sourire" })
  const jaunes = [...new Set(r.moments.flatMap((m) => [...net(m.dit, 4000).matchAll(/\*([^*]{2,24})\*/g)].flatMap((x) => x[1].split(" "))))].slice(0, 40)
  return { personnages, plans, mots_jaunes: jaunes, ...(estUnivers(r.univers) ? { univers: r.univers } : {}) }
}

/* ---------- Moteur commun : des scènes complètes, quoi que l'IA envoie ---------- */

const PICTOS: Regles<string> = [
  [/argent|franc|euro|paye|salaire|sou\b/, "wallet"], [/temps|heure|minute|jour|horloge/, "clock"], [/cerveau|pense|memoire|esprit/, "brain"], [/telephone|ecran|application/, "smartphone"], [/maison|loyer|chez/, "house"], [/coeur|aime|amour/, "heart"],
  [/travail|metier|patron|bureau/, "briefcase"], [/livre|lire|lecture|appren/, "book-open"], [/sommeil|dor(t|mir)|nuit/, "moon"], [/manger|repas|cuisine|nourriture/, "utensils"], [/eau|boire/, "droplet"], [/voiture|taxi|route/, "car"], [/avion|voyage/, "plane"],
  [/idee|solution|astuce/, "lightbulb"], [/danger|attention|piege|erreur/, "triangle-alert"], [/achat|achete|magasin|client/, "shopping-cart"], [/gagn|victoire|premier/, "trophy"], [/monde|pays|terre/, "globe"], [/gens|personnes|amis|equipe/, "users"], [/objectif|but\b/, "target"], [/progres|augment|monte|croissance/, "trending-up"],
]
const VIDES = new Set("le la les un une des de du d l et ou mais donc car ni que qui quoi dont a au aux en dans sur sous pour par avec sans ce cet cette ces se sa son ses ton ta tes mon ma mes tu te toi il elle on nous vous ils elles je j me moi est es sont suis etait c s n ne pas plus tres si alors puis y lui leur tout toute tous comme quand ca cela etre avoir as ont ai fait".split(" "))
/** Les 2 à 5 mots qui portent la phrase, dans l'ordre où la voix les dit. */
const motsForts = (t: string) => {
  const l = t.replace(/[«»"“”*]/g, "").split(/\s+/).map((x) => x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, "")).filter(Boolean)
  const forts = l.filter((x) => !VIDES.has(nu(x)) && nu(x).length > 1)
  return (forts.length >= 2 ? forts.slice(0, 5) : l.slice(0, 5)).join(" ").slice(0, 60)
}
/** Une scène juste, tirée de la phrase elle-même, quand celle de l'IA est inutilisable. */
function sceneDeSecours(dit: string, i: number, fin: boolean): Omit<SceneMotion, "t"> {
  const nombre = /(\d[\d\s]*(?:[.,]\d+)?)\s*(%|francs?|euros?|kg|km|ans|jours|heures|minutes)?/i.exec(dit), v = nombre ? Number(nombre[1].replace(/\s/g, "").replace(",", ".")) : NaN
  if (fin) return { type: "fin", texte: dit.replace(/\s+/g, " ").slice(0, 90) }
  if (Number.isFinite(v) && nombre) return { type: "chiffre", valeur: v, ...(nombre[2] ? { unite: nombre[2] } : {}), texte: motsForts(dit.replace(nombre[0], " ")) }
  const icone = lit(nu(dit), PICTOS)
  return icone ? { type: "dessin", dessins: [{ icone, fort: true }], texte: motsForts(dit) } : i % 2 ? { type: "titre", texte: motsForts(dit) } : { type: "mot", texte: motsForts(dit) }
}

/** Enlève les champs refusés un à un : une couleur mal écrite ne coûte pas toute la scène. */
function lireScene(brut: Record<string, unknown>): SceneMotion | null {
  let x: Record<string, unknown> = { ...brut }
  for (let k = 0; k < 12; k++) {
    const lu = sceneMotionSchema.safeParse(x)
    if (lu.success) return lu.data
    const e = lu.error.issues[0], champ = String(e.path[0] ?? "")
    if (!champ || champ === "type" || champ === "t") return null
    if (e.path.length > 1 && Array.isArray(x[champ])) x = { ...x, [champ]: (x[champ] as unknown[]).flatMap((y, n) => (n !== e.path[1] ? [y] : e.path.length > 2 && y && typeof y === "object" ? [Object.fromEntries(Object.entries(y).filter(([c]) => c !== String(e.path[2])))] : [])) }
    else if (e.code === "too_big" && typeof x[champ] === "string") x = { ...x, [champ]: String(x[champ]).slice(0, Number(e.maximum)) }
    else if (e.code === "too_big" && Array.isArray(x[champ])) x = { ...x, [champ]: (x[champ] as unknown[]).slice(0, Number(e.maximum)) }
    else if (e.code === "invalid_type" && e.expected === "number" && Number.isFinite(Number(String(x[champ]).replace(/\s/g, "").replace(",", ".")))) x = { ...x, [champ]: Number(String(x[champ]).replace(/\s/g, "").replace(",", ".")) }
    else x = Object.fromEntries(Object.entries(x).filter(([c]) => c !== champ))
  }
  return null
}

/** Une image par idée : une phrase longue se coupe là où la voix respire, comme dans les références (2 à 5 s par dessin). */
export function decouper(dit: string): string[] {
  return dit.split(/(?<=[.!?…])\s+/).filter(Boolean).flatMap((p): string[] => {
    const l = p.split(/\s+/); if (l.length <= 11) return [p]
    let mieux = 0, note = -9
    for (let i = 5; i <= l.length - 5; i++) {
      const n = (/[,;:]$/.test(l[i - 1]) ? 4 : /^(et|mais|parce|quand|pour|alors|donc|sauf|puis|car|ou|si|qui|avec|sans)$/i.test(l[i]) ? 2.5 : -9) - Math.abs(i - l.length / 2) * .35
      if (n > note) { note = n; mieux = i }
    }
    return mieux && note > -2 ? [l.slice(0, mieux).join(" "), ...decouper(l.slice(mieux).join(" "))] : [p]
  })
}
/** Un format dessiné : la scène dessinée est son image de tous les jours. */
const estDessine = (m: MontageFormat) => scenesDuFormat(m)[0] === "scene"

/**
 * Les moments → les scènes du moteur commun, calées sur la voix. Un moment sans « type » prolonge la scène
 * d'avant. Une scène fausse ou incomplète est remplacée par une scène juste tirée de sa propre phrase.
 */
export function scenesDuRecit(r: Recit, m: MontageFormat, voix: VoixLue, duree: number, refuses: { pictos?: string[] } = {}): SceneMotion[] {
  const dessine = estDessine(m), avecDessin = scenesDuFormat(m).includes("scene"), su = suivi2d(r.personnages, scriptDuRecit(r)), libre = (x: unknown) => ["", "scene", "dessin"].includes(nu(x))
  const lignes: Moment[] = !dessine || m.sans_voix ? r.moments : r.moments.flatMap((x) => (libre(x.type) ? decouper(phraseDe(x)).map((dit, k): Moment => (k ? { dit, type: "scene", lieu: x.lieu, moment: x.moment } : { ...x, dit, type: x.type || "scene" })) : [x]))
  const phrases = lignes.map((x) => (dessine ? net(x.dit, 4000).replace(/\*/g, "") : phraseDe(x)))
  const dessiner = (dit: string, brut: Record<string, unknown>) => sceneDessinee(dit, brut, su, { grandTexte: m.allure?.main === "filaire" }) as Omit<SceneMotion, "t">
  let debuts: number[]
  if (m.sans_voix) {
    const s = lignes.map((x) => (Number(x.s ?? x.duree) > 0 ? Number(x.s ?? x.duree) : 3)), total = s.reduce((a, b) => a + b, 0); let k = 0
    debuts = s.map((x) => { const d = r2(k / total * duree); k += x; return d })
  } else debuts = debutsDansLaVoix(phrases, voix, duree)
  const absents = new Set(refuses.pictos ?? []), scenes: SceneMotion[] = [], dits: string[] = []
  const seules = !!m.scenes?.length && m.scenes.length <= 2
  lignes.forEach((l, i) => {
    const { dit: _dit, s: _s, ...champs } = l, t = scenes.length ? debuts[i] : 0
    void _dit; void _s
    if (!champs.type) { if (scenes.length) { dits[dits.length - 1] += ` ${phrases[i]}`; return } champs.type = "" }
    const type = nu(champs.type).replace(/ /g, "_") as TypeScene
    if (absents.size && Array.isArray(champs.dessins)) champs.dessins = (champs.dessins as Record<string, unknown>[]).map((d) => (absents.has(String(d?.icone)) ? { ...d, icone: lit(nu(phrases[i]), PICTOS) ?? "sparkles" } : d))
    // Un dessin : l'IA donne ce qu'elle veut montrer, le reste vient de la phrase. Jamais refusé, jamais vide.
    if ((type === "scene" || (dessine && libre(type))) && !(scenes.length && t - scenes[scenes.length - 1].t < 1)) { scenes.push({ ...dessiner(phrases[i], champs), t }); dits.push(phrases[i]); return }
    const lue = type in SCENES_MOTION ? lireScene({ ...champs, type, t }) : null
    const complete = lue && !verifierScenes([{ ...lue, t: 0 }], 5).length ? lue : null
    // Une scène de moins d'une seconde ne se lit pas : elle rejoint la précédente.
    if (scenes.length && t - scenes[scenes.length - 1].t < 1) { dits[dits.length - 1] += ` ${phrases[i]}`; return }
    scenes.push(complete ?? { ...(avecDessin ? dessiner(phrases[i], {}) : sceneDeSecours(phrases[i] || String(champs.texte ?? ""), i, i === lignes.length - 1)), t }); dits.push(phrases[i])
  })
  if (seules) return scenes
  // Une image qui reste trop longtemps : on ajoute une scène sur la phrase suivante, comme les références.
  const pleines: SceneMotion[] = []
  scenes.forEach((s, i) => {
    pleines.push(s)
    const fin = scenes[i + 1]?.t ?? duree
    if (!verifierScenes([{ ...s, t: 0 }], fin - s.t).some((x) => /trop long/.test(x))) return
    const suites = dits[i].split(/(?<=[.!?…])\s+/).filter(Boolean), n = Math.max(suites.length, Math.ceil((fin - s.t) / 7))
    for (let k = 1; k < n; k++) { const t = r2(s.t + (fin - s.t) * k / n); if (t - pleines[pleines.length - 1].t >= 3 && fin - t >= 1.2) pleines.push({ ...(avecDessin ? dessiner(suites[k] ?? dits[i], {}) : sceneDeSecours(suites[k] ?? dits[i], pleines.length, false)), t }) }
  })
  return pleines
}

/* ---------- Ce qu'on demande à l'IA ---------- */

/** Dans les règles d'un format, seulement ce qui sert à écrire l'histoire : vaut pour tout format ajouté plus tard. */
export function recetteDuFormat(regles: string | null | undefined, max = 1900): string {
  const blocs = (regles ?? "").split(/^(?=## )/m).filter((b) => /^## +(le )?(script|histoire|squelette|principe|déroulé type)/i.test(b))
  const t = blocs.sort((a, b) => Number(/principe/i.test(a.slice(0, 40))) - Number(/principe/i.test(b.slice(0, 40)))).join("\n").replace(/`[^`]*`/g, "").replace(/\*\*/g, "").replace(/\n{2,}/g, "\n").trim()
  return t.length > max ? `${t.slice(0, t.lastIndexOf("\n", max) > 400 ? t.lastIndexOf("\n", max) : max)}` : t
}

/** Les prénoms de l'exemple sont ceux tirés pour cette vidéo : une IA légère recopie l'exemple. */
const exempleBlocs = ([a = "Léa", b = "Marcel"]: string[] = []) => ({
  personnages: { heros: { nom: a, metier: "facteur" }, voisin: { nom: b, metier: "boulanger" } },
  moments: [
    { dit: "Dans ce village, le dernier arrivé devient maire.", decor: "entree", sujet: "voisin", action: "court", expression: "peur" },
    { dit: "Et personne ne veut être maire.", decor: "place", foule: "peur", bulle: "NON !" },
    { dit: `Moi, c'est ${a}. Et je suis toujours en retard.`, decor: "maison", sujet: "heros", action: "salut", carton: "toujours en retard" },
    { dit: "Le jour du vote, je me réveille à midi.", decor: "interieur", sujet: "heros", action: "saute", expression: "surprise", bruit: "Midi !" },
  ],
})

/** Le guide complet, court exprès : le même pour l'agent (MCP) et pour l'IA du site. */
export function guideRecit(o: { slug: string; nom: string; montage: MontageFormat; regles?: string | null; duree: number | null; style?: string; monde?: MondeChoisi | null }) {
  const m = o.montage, blocs = m.moteur === "blocs", scenes = blocs ? [] : scenesDuFormat(m)
  const vise = o.duree ? Math.round(o.duree * MOTS_PAR_SECONDE) : null
  return {
    format: o.nom,
    ...(m.sans_voix ? { sans_voix: "Pas de voix : pas de « dit ». Donne s (durée en secondes) à chaque moment." }
      : { script: `Les « dit » mis bout à bout = le texte lu par la voix, en français. ${vise ? `Environ ${vise} mots (${Math.max(3, Math.round(vise / 8))} moments).` : "Environ 190 mots par minute de vidéo."} Une idée par phrase, une accroche dès la première, une chute à la fin. Longueurs mélangées, comme quelqu'un qui raconte à un ami : des phrases de 3 ou 4 mots, d'autres de 12 à 14. Nombres en toutes lettres.` }),
    ...(blocs ? { logique: "Remplis d'abord « fil ». Ensuite chaque phrase découle de celle d'avant (alors, mais, du coup). Quelqu'un qui écoute sans regarder doit tout comprendre : la règle, ce que veut le héros, pourquoi il échoue, pourquoi la fin marche. Rien ne contredit la règle de départ. Aucun gag sans lien avec elle. Dis toujours la chose exacte : jamais « une raison touchante », « un secret » ou « une mauvaise nouvelle » sans dire laquelle." } : {}),
    // Une histoire en blocs suit sa trame, pas une recette unique : sinon toutes les vidéos se ressemblent.
    ...(blocs && o.monde ? consigneMonde(o.monde) : { recette: recetteDuFormat(o.regles) || undefined }),
    ...(m.deroule ? { deroule: m.deroule } : {}),
    moments: blocs
      ? "UN moment par phrase : dit (obligatoire), puis seulement ce que la scène montre : decor, sujet (id), avec [ids], action, expression, foule, objet, ecrit (texte du panneau), bulle (1 à 3 mots dits à l'image), tampon, bruit, carton (sous le nom du héros, une fois). "
        + "Montre un gag, une réaction ou un geste à presque chaque moment, change souvent de décor. Ne parle jamais de caméra ni de cadrage : le serveur s'en charge."
      : estDessine(m) ? "UN moment par phrase courte : dit, puis ce qu'on DESSINE pour cette phrase (type scene, sous-entendu) : qui fait quoi, avec quel objet. L'image montre l'action de la phrase, pas un symbole vague : « ton salaire disparaît » → quelqu'un triste, des billets effet disparait. Un nombre dit = ecrit en chiffres sur l'objet (« 2 000 F » sur un billet). Une bulle ou un texte seulement quand il apporte quelque chose, jamais la phrase recopiée. Change de geste, d'objet et de lieu à chaque moment. Une ou deux scènes d'un autre type au plus (un calcul, une comparaison) si elles aident. Rien à dire de plus ? Donne seulement dit : le serveur dessine."
      : "UN moment par scène : dit (les phrases lues pendant cette scène), type, puis les champs de ce type. Sans type : la scène d'avant continue. Une scène dure 2 à 8 s (sauf sms, post, recit, quiz, choix, duel3d). Textes très courts, avec les mots de la voix ; *mot* = mis en valeur. Varie les types, sauf si le déroulé répète le même.",
    ...(blocs ? {
      decor: C.decors.join(", "), action: C.actions.join(", "), expression: C.expressions.join(", "), foule: C.foules.join(", "), objet: C.objets.join(", "),
      personnages: `{ id: { nom, metier, haut?, tenue?, coiffure?, chapeau? } } : 2 à 5, le héros en premier. tenue : ${C.tenues.join(", ")}. coiffure : ${C.coiffures.join(", ")}. chapeau : ${C.chapeaux.join(", ")}.`,
      exemple: exempleBlocs(o.monde?.noms), ne_recopie_pas: "L'exemple montre seulement la forme : ni ses personnages, ni ses phrases, ni son histoire.",
    } : {
      ...(estDessine(m) ? { personnages: "{ id: { nom, metier } } : 1 à 4, le héros en premier (le spectateur ou celui dont on parle). Leur métier ou leur âge suffit à les dessiner." } : {}),
      types: Object.fromEntries(scenes.map((x) => [x, SCENES_MOTION[x]])), ...(Object.keys(nomsPermis(scenes)).length ? { noms_permis: nomsPermis(scenes) } : {}),
      ...(m.sans_voix ? {} : estDessine(m) ? { exemple: { personnages: { heros: { nom: "Koffi", metier: "chauffeur de taxi" }, mere: { nom: "Sa mère", metier: "mère" } }, moments: [
        { dit: "Koffi gagne bien sa vie.", qui: [{ id: "heros", pose: "joie", humeur: "sourire" }], choses: [{ objet: "billets", ecrit: "150 000" }], lieu: "rue" },
        { dit: "Mais le dix du mois, il n'a plus rien.", qui: [{ id: "heros", pose: "hausse", humeur: "triste", bulle: "Encore ?" }], choses: [{ objet: "portefeuille", effet: "tremble" }], lieu: "maison" },
        { dit: "Sa mère appelle.", qui: [{ id: "mere", pose: "telephone" }], choses: [{ objet: "telephone" }], lieu: "campagne" },
      ] }, ne_recopie_pas: "L'exemple montre seulement la forme." } : { exemple: { moments: [{ dit: "Soixante et onze pour cent de la Terre, c'est de l'eau.", type: "chiffre", valeur: 71, unite: "%", texte: "de la Terre, c'est de l'*eau*" }, { dit: "Mais presque toute cette eau est salée.", type: "comparaison", gauche: { titre: "Eau salée", valeur: "97 %" }, droite: { titre: "Eau douce", valeur: "3 %" } }] } }),
    }),
    verite: "Aucun fait, chiffre, source ou citation inventé : seulement ce dont tu es sûr. Une histoire imaginée ne nomme aucune vraie personne.",
  }
}
