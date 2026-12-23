import { z } from "zod"
import { NOMS_OBJETS } from "../../faceless/kit/objets2d.js"
import { GESTES, HUMEURS } from "../../faceless/kit/gens2d.js"
import { NOMS_LIEUX } from "../../faceless/kit/scene2d.js"

/**
 * Les SCÈNES DESSINÉES du moteur commun (faceless/kit/scene2d.js) : un lieu, des personnages, des objets, une
 * action. Une par phrase, comme les références. L'IA peut ne donner que la phrase : ce fichier en tire la scène.
 * Ajouter un objet = une ligne dans objets2d.js, et ses mots français dans CHOSES ci-dessous.
 */

const liste = (x: unknown) => x as [string, ...string[]]
export const OBJETS_2D = liste(NOMS_OBJETS), POSES_2D = liste(Object.keys(GESTES)), HUMEURS_2D = liste(HUMEURS), LIEUX_2D = liste(NOMS_LIEUX)
export const EFFETS_2D = ["monte", "baisse", "tremble", "tombe", "disparait", "brille", "barre"] as const
export const MAINS_2D = ["plat", "encre", "feutre", "kraft", "craie", "filaire", "neon"] as const

const teinte = z.string().max(20)
const look = z.object({ genre: z.enum(["h", "f"]), age: z.enum(["enfant", "adulte", "vieux"]), peau: teinte, cheveux: teinte, coiffure: z.string().max(12), haut: teinte, bas: teinte, tenue: z.string().max(12), accessoire: z.string().max(12) }).partial()
export type Look = z.infer<typeof look>

/** Ajoutés au schéma commun (sceneMotionSchema). `moment` et `enseigne` servent aussi ailleurs. */
export const champs2d = {
  lieu: z.enum(LIEUX_2D).optional(), enseigne: z.string().max(18).optional(), fleche: z.boolean().optional(),
  qui: z.array(z.object({ pose: z.enum(POSES_2D).optional(), humeur: z.enum(HUMEURS_2D).optional(), nom: z.string().max(24).optional(), bulle: z.string().max(40).optional(), look: look.optional() })).max(4).optional(),
  choses: z.array(z.object({ objet: z.enum(OBJETS_2D).optional(), icone: z.string().regex(/^[a-z0-9-]{2,40}$/).optional(), nom: z.string().max(26).optional(), ecrit: z.string().max(12).optional(), nb: z.number().int().min(1).max(12).optional(), effet: z.enum(EFFETS_2D).optional() })).max(4).optional(),
}
export const SCENE_2D = "UN DESSIN de ce que dit la phrase : qui [0 à 3 {id (d'un personnage), pose, humeur, bulle? (1 à 4 mots)}] et/ou choses [0 à 3 {objet, ecrit? (sur l'objet), nom? (dessous), nb?, effet?}] ; lieu?, texte? (2 à 4 mots à retenir), fleche? (une chose va vers l'autre)"
export type Scene2d = { [K in keyof typeof champs2d]?: z.infer<(typeof champs2d)[K]> } & { texte?: string; sur?: string; moment?: "jour" | "soir" | "nuit" }
export const complete2d = (s: Scene2d) => (s.qui?.length ?? 0) + (s.choses?.length ?? 0) > 0 && (s.choses ?? []).every((x) => x.objet || x.icone)
export const noms2d = () => ({ poses: POSES_2D.join(", "), humeurs: HUMEURS_2D.join(", "), lieux: LIEUX_2D.join(", "), effets: EFFETS_2D.join(", "), objets_dessines: OBJETS_2D.join(", ") })

/* ---------- Ce que dit la phrase ---------- */

const nu = (x: unknown) => String(x ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[’']/g, " ").replace(/[^a-z0-9%]+/g, " ").trim()
const net = (x: unknown, n: number) => (typeof x === "string" || typeof x === "number" ? String(x).replace(/\s+/g, " ").trim().slice(0, n).trim() : "")
type Regles = [RegExp, string][]
/** Tous les noms reconnus, dans l'ordre où la voix les dit. */
const vus = (t: string, l: Regles) => l.flatMap(([re, n]) => { const i = t.search(re); return i < 0 ? [] : [{ i, n }] }).sort((a, b) => a.i - b.i).map((x) => x.n).filter((n, i, a) => a.indexOf(n) === i)

/** Du plus précis au plus général : « carte bancaire » avant « carte ». */
const CHOSES: Regles = [
  [/carte (bancaire|bleue|de credit)|\bcarte de paiement/, "carte_bancaire"], [/\bbillets?\b(?! (d avion|de train))/, "billet"], [/\bpieces? de monnaie|\bpieces?\b(?= d(e|un) \d)|\bmonnaie\b/, "pieces"], [/tirelire|cochon|epargn|economi|mets? de cote|mettre de cote/, "tirelire"],
  [/portefeuille|porte monnaie|\bpoches?\b|fauche/, "portefeuille"], [/coffre\b/, "coffre"], [/lingot|\bl or\b|\ben or\b/, "lingot"], [/\bbanques?\b|\bcredits?\b|\bprets?\b|emprunt|interets?\b/, "banque"], [/salaire|\bpaie\b|\bpaye\b|argent|\bfrancs?\b|\beuros?\b|\bsous\b|\bprix\b|\bcoute|\bdepens|\bfortune|\briches?\b|\bdettes?\b/, "billets"],
  [/arbre a (argent|billets)|(argent|billets?|epargne)\b.*(\bpouss|\barbre)/, "arbre_argent"], [/investi|placement|plac(e|er) (ton|son|mon) argent/, "arbre_argent"], [/loyer|maisons?\b|\blogement|\btoit\b|chez (toi|moi|lui|elle|soi)\b/, "maison"], [/immeuble|appartement/, "immeuble"], [/boutique|magasin|epicerie|commerce/, "boutique"], [/\bstand\b|\betal\b/, "stand"], [/\busines?\b|industrie/, "usine"],
  [/\becoles?\b|universite|\bclasse\b/, "ecole"], [/hopital|clinique|medecin|docteur/, "hopital"], [/\btaxis?\b/, "taxi"], [/\bbus\b|transports?\b/, "bus"], [/camion/, "camion"], [/\bmotos?\b|zemidjan|scooter/, "moto"], [/\bvelos?\b/, "velo"], [/voitures?\b|automobile|embouteillage/, "voiture"], [/avions?\b|voyages?\b|vacances|\bvol\b/, "avion"], [/bateaux?\b|navire/, "bateau"], [/fusee|\bespace\b|decolle/, "fusee"],
  [/telephones?\b|\bappels?\b|\bappell(e|es|ent) (ta|ton|tes|sa|son|ses|ma|mon|tu)\b|notifications?|\becrans?\b|applications?\b|reseaux sociaux|tiktok|instagram|whatsapp|\bmessages?\b/, "telephone"], [/ordinateurs?\b|internet|\bsite\b|logiciel/, "ordinateur"], [/television|\btele\b|netflix|serie\b/, "television"], [/camera|\bvideos?\b|\bfilme/, "camera"], [/\bmicro\b|podcast|\bvoix\b/, "micro"], [/musique|ecouteurs|casque/, "casque_audio"],
  [/\bidees?\b|astuce|solution|\bcomprend|lumiere|electricite|courant\b|ampoule/, "ampoule"], [/contrats?\b|\bsign(e|er|es)\b/, "contrat"], [/lettres?\b|courrier|enveloppe|\bmails?\b/, "lettre"], [/journal\b|\bnouvelles\b|\binfos?\b/, "journal"], [/diplomes?\b|\bexamens?\b|\betudes\b/, "diplome"], [/livres?\b|\blire\b|\blis\b|\blit un|lecture|\bapprend/, "livre"], [/\bfactures?\b|documents?\b|dossiers?\b|papiers?\b|\bliste\b/, "document"], [/crayon|\becri[rtsv]|\bnote\b|\bnotes\b/, "crayon"], [/tableau|\b(un|le|des|les|en|au) cours\b(?! de route)|lecon|professeur/, "tableau_noir"],
  [/reveil(le|s|les|ler)?\b|\bmatin\b|se leve/, "reveil"], [/\bmois\b|\bjours?\b|semaines?\b|\bannees?\b|\bans?\b|calendrier|\bdates?\b|\blundi|\bdimanche|\bsamedi/, "calendrier"], [/\btemps\b|sablier|patien|\battend/, "sablier"], [/\bheures?\b|minutes?\b|secondes?\b|horloge|\bretard/, "horloge"],
  [/sommeil|\bdor(s|t|mir|ment)\b|\blit\b|\bnuits?\b|fatigu/, "lit"], [/\bporte\b|\bentree\b|\bsortie\b/, "porte"], [/\bcles?\b/, "cle"], [/cadenas|mot de passe|securite|protege|\bsecrets?\b/, "cadenas"], [/valises?\b|\bpart(ir|s)\b/, "valise"], [/cadeaux?\b|\bgratuit/, "cadeau"], [/colis|carton|livraison|\bcommandes?\b/, "carton"], [/panier|courses\b|supermarche|\bachet|\bachats?\b/, "panier"], [/\bsacs?\b/, "sac"], [/parapluie|assurance/, "parapluie"], [/prison|enferme|coince|bloque\b/, "prison"], [/\bmurs?\b|obstacle/, "mur"], [/escaliers?\b|\betapes?\b|marche apres marche/, "escalier"], [/echelle/, "echelle"], [/\bponts?\b/, "pont"],
  [/repas|manger|\bmange|assiette|restaurant|nourriture|\bfaim\b|cuisine/, "assiette"], [/\bpains?\b|boulang/, "pain"], [/fruits?\b|pomme|mangue|legume/, "fruit"], [/gateau|anniversaire|sucre\b/, "gateau"], [/cafe\b|\bthe\b|tasse/, "tasse"], [/\beau\b|boire|bouteille|\bbois\b|\bsoif/, "bouteille"], [/poissons?\b|\bpeche/, "poisson"], [/\briz\b|\bbol\b|soupe/, "bol"],
  [/\bplantes?\b|\bpousse|\bgraines?\b|\bseme|grandi/, "plante"], [/\barbres?\b|foret/, "arbre"], [/\bfleurs?\b/, "fleur"], [/soleil|\bete\b|chaleur/, "soleil"], [/\blune\b/, "lune"], [/\bpluie\b|\bpleut|\borage/, "pluie"], [/montagnes?\b|sommet/, "montagne"], [/\bfeu\b|\bbrul|incendie|flamme/, "feu"], [/\bmonde\b|\bterre\b|planete|continent/, "terre"], [/\bpays\b|\bafrique\b|\bcarte\b|frontiere/, "carte"], [/\badresse\b|\blieu\b|\bendroit\b/, "epingle"], [/drapeau|independance/, "drapeau"],
  [/coeur brise|rupture|\bquitte|separ|divorce|\btrahi/, "coeur_brise"], [/coeurs?\b|\baim(e|es|er|ent)\b|amour|couple/, "coeur"], [/cerveaux?\b|memoire|\bpensees?\b|\boubli|\besprit|concentr/, "cerveau"], [/\byeux\b|\boeil\b|\bregard|\bvoi(s|t|r)\b/, "oeil"], [/muscles?\b|\bsport|\bforce\b|entraine/, "muscle"], [/medicaments?\b|maladie|\bmalades?\b|\bsoin|pharmacie|\bsante\b/, "medicament"], [/vaccin|piqure/, "seringue"], [/energie|batterie|epuise|recharg/, "batterie"], [/microbes?\b|virus|bacterie/, "microbe"],
  [/justice|\bloi\b|equilibre|\bjuste\b|\bcompar|\bchoi(x|si)/, "balance"], [/marteau|constru|chantier/, "marteau"], [/repar|outils?\b|bricol/, "outil"], [/systeme|mecanisme|machine|\bfonctionn/, "engrenage"], [/\bcherch|\btrouv|loupe|enquete|indice/, "loupe"], [/objectifs?\b|\bbuts?\b|\bcible/, "cible"], [/victoire|\bgagn|champion|\breussi|succes/, "trophee"], [/\brois?\b|\breine/, "couronne"], [/attire|aimant|\bclients?\b/, "aimant"],
  [/augment|\bmonte|grimpe|progress|croissance|double/, "hausse"], [/\bbaisse|\bchute|\bperd|\bperte|diminu|s effondr/, "baisse"], [/danger|attention|\bpieges?\b|\berreurs?\b|\brisques?\b|interdit|probleme/, "attention"], [/explos|bombe/, "bombe"], [/\brobots?\b|intelligence artificielle|\bia\b/, "robot"], [/\bfootball|\bmatch|ballon/, "ballon"], [/\bchiens?\b/, "chien"], [/\bchats?\b/, "chat"], [/\bvaches?\b|elevage/, "vache"], [/\bpoules?\b|\boeufs?\b/, "poule"], [/\btravail|\bmetier|\bbureau\b|\bpatron/, "ordinateur"], [/\bpourquoi\b|\bcomment\b|\bcombien\b|\bquestion|\bquoi\b/, "question"],
]
/** Des idées plus que des choses : dessinées seulement si la phrase ne nomme rien de concret. */
const IDEES = new Set(["trophee", "calendrier", "reveil", "horloge", "sablier", "question", "oeil", "loupe", "hausse", "baisse", "balance", "attention", "engrenage", "cible", "coeur", "terre", "epingle", "valise", "batterie", "lit", "ampoule", "porte", "soleil"])
const chosesDites = (t: string) => { const l = vus(t, CHOSES), c = l.filter((x) => !IDEES.has(x)); const r = c.length ? c : l; return r.includes("arbre_argent") ? r.filter((x) => !["billets", "billet", "plante", "arbre"].includes(x)) : r }
const LIEUX: Regles = [
  [/\bbanque|guichet|\bpret\b|\bcredit\b/, "banque"], [/boutique|magasin|epicerie|\bvend\b|client/, "boutique"], [/ecole|classe|professeur|eleve|\b(un|le|des|les|en) cours\b/, "ecole"], [/hopital|medecin|docteur|malade|clinique/, "hopital"], [/restaurant|serveur/, "restaurant"], [/\bmarche\b(?! (dans|vers|sur|plus))|\betal/, "marche"],
  [/chambre|\blit\b|\bdor(s|t|mir)|reveil|sommeil|insomnie/, "chambre"], [/cuisine\b|repas|\bmange|petit dejeuner|assiette/, "cuisine"], [/\bbureau|\btravail|patron|reunion|collegue|entreprise|ordinateur/, "bureau"], [/usine|machine|atelier/, "usine"], [/\bplage|\bmer\b|\bocean/, "plage"], [/\bchamps?\b|campagne|village|agricult|ferme\b|nature|foret/, "campagne"], [/\broutes?\b|voyage|\bconduit|kilometre/, "route"], [/\brues?\b|\bville|\btaxi|\bbus\b|dehors|trottoir|immeuble/, "rue"], [/maison|famille|salon|chez (toi|moi|lui|elle)|parents|\btele\b|canape/, "maison"],
]
const POSES: Regles = [
  [/\bcour(s|t|ent|ir)\b|\bfui|depech|\bvite\b/, "court"], [/\bdor(s|t|mir|ment)\b|endor|sommeil/, "dort"], [/\btombe|\bchute|s effondr|\bechou/, "tombe"], [/epuise|fatigu|\bbout de|\bburn/, "epuise"], [/\bpeur\b|panique|angoiss|\bstress|danger/, "peur"], [/\bporte(s|nt)? (tout|le|la|les|sa|ta|toute)\b|\bpoids\b|\bcharge\b|responsab/, "porte"],
  [/\bappell|telephone|\bappels?\b|\bdecroche/, "telephone"], [/\btravaill|\becri(s|t|re)|ordinateur|\bbosse/, "travaille"], [/\bgagn|\breussi|\bvictoire|\bfete|\bbravo|\blibre\b|\bheureu/, "joie"], [/\bmarch(e|es|ent|er)\b|\bavance|\bpart(s|ir|ent)?\b|\barrive/, "marche"], [/(?<!\b(a|ont|as) )\bpouss(e|es|er) (le|la|les|un|une|son|sa|ton|ta)\b/, "pousse"], [/\bassis|\bassoi|\battend/, "assis"], [/bonjour|\bsalut|bienvenue/, "salut"],
  [/\brefuse|\bnon\b|\bjamais\b|\binterdit/, "bras_croises"], [/\bpens|\breflech|\bdemande|\bimagine|\bcomprend|\bidee|\bpourquoi|\bcomment\b/, "pense"], [/\btriste|\bseul|\bpleur|\bperd|\bmanque/, "triste"], [/\bregarde|\bvoila|\bvoici|\bretien/, "montre"], [/\bpay|\bdonne|\bachet|\bprend|\btien/, "tient"], [/\bsais pas|\bplus rien|\bvide\b|\bcombien/, "hausse"],
]
const HUMEUR: Regles = [
  [/\bpleur|\blarmes?\b/, "pleure"], [/\bpeur\b|panique|angoiss|danger|terrifi/, "peur"], [/\bcolere|\benerv|\bcrie|\bfurieu/, "colere"], [/\bri(re|t|ent|gol)\b|\bdrole/, "rire"], [/fatigu|epuise|\bdor(s|t|mir)|sommeil/, "fatigue"], [/\btriste|\bseuls?\b|\bperd|\bbesoin|\bmalad|\bprobleme|\boubli|\bdors mal|\bmanque|\bvide\b|plus rien|\brupture|\bmort|\bechou|\bdettes?/, "triste"],
  [/\bsoudain|\bincroyable|\bchoc|\bsurpris|\bd un coup|\bmillions?\b|\bdecouvr/, "surprise"], [/\bpens|\breflech|\bdemande|\bpourquoi|\bcomment\b|\bcombien/, "pense"], [/\bgagn|\breussi|\bheureu|\blibre\b|\bbravo|\bmerci|\benfin|\baime|\bsolution|\bsimple/, "sourire"],
]
const GENS = /\b(tu|te|toi|ton|ta|tes|je|j|moi|mon|ma|mes|il|elle|ils|elles|on|nous|vous|homme|femme|gens|personnes?|amis?|parents?|mere|pere|enfants?|famille|patron|vendeur|vendeuse|client|clients|quelqu un|tout le monde)\b/

/* ---------- L'apparence : une fois pour toute la vidéo ---------- */

const METIERS: [RegExp, Look][] = [
  [/policier|gendarme|police|gardien/, { tenue: "uniforme", accessoire: "képi", haut: "nuit" }], [/boulang|cuisin|patissi|\bchef\b/, { tenue: "tablier", accessoire: "toque", haut: "rouge" }], [/medecin|docteur|infirm|scientifi|savant|chercheu|pharmac/, { tenue: "blouse", haut: "ciel" }],
  [/patron|banqui|directeur|avocat|ministre|president|homme d affaire|\briche/, { tenue: "costume", haut: "nuit" }], [/ouvrier|macon|ingenieur|chantier/, { tenue: "tshirt", accessoire: "casque", haut: "orange" }], [/marchand|vendeu|commerc|epici|coiffeu/, { tenue: "tablier", haut: "vert" }], [/paysan|fermier|agricult|pecheu/, { tenue: "chemise", accessoire: "chapeau", haut: "brique" }],
  [/professeur|instit|maitre|enseign/, { tenue: "chemise", accessoire: "lunettes", haut: "violet" }], [/\broi\b|\breine|prince/, { tenue: "cape", accessoire: "couronne", haut: "violet" }], [/livreu|facteur|chauffeu|taxi/, { tenue: "tshirt", accessoire: "casquette", haut: "bleu" }], [/super ?heros|sauveur/, { tenue: "cape" }],
  [/papi|papy|grand pere|vieux|vieil|ancien|retraite/, { age: "vieux", cheveux: "#d5d8de", coiffure: "chauve", accessoire: "lunettes" }], [/mamie|mamy|grand mere|vieille/, { genre: "f", age: "vieux", cheveux: "#d5d8de", coiffure: "chignon", tenue: "robe" }], [/enfant|petite?\b|gamin|garcon|fille(tte)?\b|eleve|bebe/, { age: "enfant" }],
]
const FEMME = /\b(femme|dame|mere|maman|soeur|fille|fillette|cousine|copine|amie|epouse|voisine|patronne|directrice|marchande|vendeuse|boulangere|coiffeuse|infirmiere|reine|elle|tante|tata|nièce|awa|lea|emma|julie|marie|fatou|aminata|sarah|lina|nina|jade|louise|alice|chloe|ines|aicha|mariam|rose|zoe|adjoua|aya|khady|binta)\b/
const HAUTS = ["vert", "orange", "violet", "bleu", "rouge", "rose"], PEAUX = ["#8d5a3b", "#7a4a30", "#9c6644", "#6f4430"]
const COIFFES_F = ["chignon", "tresses", "foulard", "afro", "long"], COIFFES_H = ["court", "boucles", "court", "chauve"]

export type Gens = Map<string, { nom: string; look: Look }>
/** Les personnages de l'histoire : leur métier ou leur nom suffit à les habiller, chacun sa couleur. */
export function habiller2d(brut: unknown, script: string): Gens {
  const l: [string, Record<string, unknown>][] = Array.isArray(brut)
    ? brut.map((p, i) => [String((p as Record<string, unknown>)?.id ?? (p as Record<string, unknown>)?.nom ?? `p${i + 1}`), (p ?? {}) as Record<string, unknown>])
    : Object.entries((brut ?? {}) as Record<string, unknown>).map(([k, v]) => [k, (typeof v === "string" ? { nom: k, metier: v } : v ?? {}) as Record<string, unknown>])
  const g: Gens = new Map(), prises = new Set<string>(); let f = 0, h = 0
  const ajoute = (id: string, nom: string, dit: string) => {
    const d = Object.assign({}, ...METIERS.filter(([re]) => re.test(dit)).map(([, x]) => x)) as Look, femme = d.genre === "f" || FEMME.test(dit)
    let haut = d.haut; if (!haut || prises.has(haut)) haut = HAUTS.find((x) => !prises.has(x)) ?? HAUTS[g.size % HAUTS.length]
    prises.add(haut)
    g.set(id, { nom, look: { genre: femme ? "f" : "h", age: "adulte", peau: PEAUX[g.size % PEAUX.length], cheveux: "#1d1a1f", coiffure: femme ? COIFFES_F[f++ % 5] : COIFFES_H[h++ % 4], tenue: femme ? "robe" : (["sweat", "chemise", "tshirt"] as const)[g.size % 3], bas: "nuit", ...d, haut } })
  }
  for (const [cle, p] of l.slice(0, 6)) { const id = nu(cle).replace(/ /g, "_").slice(0, 24); if (id && !g.has(id)) ajoute(id, net(p.nom, 24) || net(cle, 24), nu(`${cle} ${net(p.nom, 40)} ${net(p.metier, 60)} ${net(p.role, 60)}`)) }
  // Personne n'est décrit : le héros est celui dont parle la voix.
  if (!g.size) { const t = nu(script).split(" ").slice(0, 60).join(" "), elle = (t.match(/\belle\b/g)?.length ?? 0) > (t.match(/\bil\b/g)?.length ?? 0) + 1; ajoute("heros", "", elle ? "femme" : "") }
  return g
}

/** Quand la phrase parle de quelqu'un d'autre que le héros et qu'il n'a pas été décrit. */
const SECONDS: [RegExp, string, string][] = [
  [/\b(ta|sa|ma) mere\b|\bmaman\b/, "mere", "mere"], [/\b(ton|son|mon) pere\b|\bpapa\b/, "pere", "pere"], [/\bparents\b/, "mere", "mere"], [/\b(ton|le|son|mon) patron\b/, "patron", "patron"], [/\bbanquiere?\b|\bla banque\b/, "banquier", "banquier"], [/\bvendeu(r|se)\b|\bmarchande?\b/, "vendeur", "vendeur"],
  [/\bmedecin\b|\bdocteur\b/, "medecin", "medecin"], [/\benfants?\b|\b(ton|ta) (fils|fille)\b/, "enfant", "enfant"], [/\b(ta|sa|ma) femme\b|\bcopine\b/, "femme", "femme"], [/\bamis?\b|\bvoisins?\b|\bcollegues?\b|\bcousins?\b/, "ami", "ami"], [/\bpolicier|\bpolice\b/, "policier", "policier"], [/\bprofesseur\b/, "professeur", "professeur"],
]

const AUTREMENT: Record<string, string> = {
  marcher: "marche", courir: "court", dormir: "dort", penser: "pense", reflechit: "pense", reflechir: "pense", montrer: "montre", pointe: "montre", parle: "montre", parler: "montre", saute: "joie", danse: "joie", bras_leves: "joie", content: "sourire", heureux: "sourire", joie_: "sourire", inquiet: "peur", choque: "surprise", etonne: "surprise", serieux: "neutre", fier: "sourire", croise: "bras_croises", assise: "assis", tremble: "peur", ecrit: "travaille",
  salon: "maison", appartement: "maison", ville: "rue", supermarche: "boutique", magasin: "boutique", village: "campagne", mer: "plage", atelier: "usine", classe: "ecole", argent: "billets", monnaie: "pieces", smartphone: "telephone", ordi: "ordinateur", pc: "ordinateur", coeur_casse: "coeur_brise", cochon: "tirelire", monte: "hausse", graphique: "hausse", facture: "document", papier: "document", enveloppe: "lettre", planete: "terre", globe: "terre", danger: "attention", alerte: "attention", reveil_matin: "reveil", horloges: "horloge", sac_a_main: "sac", or: "lingot", repas: "assiette", eau: "bouteille", pilule: "medicament", tele: "television",
}
const parmi = (x: unknown, l: readonly string[]) => { const n = nu(x).replace(/ /g, "_"); if (!n) return undefined; const c = (y: string) => nu(y).replace(/ /g, "_"); return l.find((y) => c(y) === n) ?? l.find((y) => c(y) === AUTREMENT[n]) ?? l.find((y) => c(y) === n.replace(/s$/, "") || `${c(y)}s` === n) }
export const objetPour = (x: unknown) => parmi(x, OBJETS_2D) ?? chosesDites(nu(x))[0]

/** Ce qui se souvient d'une scène à l'autre : personne ne change de tête, et rien ne se répète. */
export type Suivi2d = { gens: Gens; lieu?: string; poses: string[]; objets: string[]; n: number }
export const suivi2d = (personnages: unknown, script: string): Suivi2d => ({ gens: habiller2d(personnages, script), poses: [], objets: [], n: 0 })

const LIBRES = ["montre", "pense", "hausse", "bras_croises", "debout", "salut"]
const mots = (t: string, n: number) => { const l = t.split(" "); let s = ""; for (const w of l) { if (`${s} ${w}`.trim().length > n) break; s = `${s} ${w}`.trim() } return s }

/** La scène d'une phrase : ce que l'IA a donné d'abord, le reste tiré des mots de la voix. */
export function sceneDessinee(dit: string, brut: Record<string, unknown>, su: Suivi2d, o: { grandTexte?: boolean; decor?: boolean } = {}): Scene2d & { type: "scene" } {
  const t = nu(dit), ids = [...su.gens.keys()], heros = ids[0], n = su.n++
  const idDe = (x: unknown) => { const c = nu(x); return c ? ids.find((id) => id === c.replace(/ /g, "_")) ?? ids.find((id) => nu(su.gens.get(id)!.nom) === c) : undefined }
  const mal = /\bvide\b|\bplus rien|\bmais\b|\bpas\b|\bsans\b/.test(t), poseDite = vus(t, POSES).filter((p) => !(mal && p === "joie")), humeurDite = vus(t, HUMEUR)[0]

  /* Les personnages */
  const bruts = (Array.isArray(brut.qui) ? brut.qui : brut.qui ? [brut.qui] : brut.sujet ? [brut.sujet] : []).slice(0, 3).map((x): Record<string, unknown> => (x && typeof x === "object" ? x as Record<string, unknown> : { id: x }))
  const donnes: { id: string; x: Record<string, unknown> }[] = bruts.map((x) => {
    const cle = x.id ?? x.nom ?? x.qui; let id = idDe(cle)
    if (!id && nu(cle)) { const c = nu(cle).replace(/ /g, "_").slice(0, 24); if (su.gens.size < 8) { const seul = habiller2d({ [c]: { nom: net(cle, 24), metier: String(cle) } }, "").get(c); if (seul) { const pris = new Set([...su.gens.values()].map((y) => y.look.haut)); if (pris.has(seul.look.haut)) seul.look.haut = HAUTS.find((h) => !pris.has(h)) ?? seul.look.haut; seul.look.peau = PEAUX[su.gens.size % 4]; su.gens.set(c, seul); ids.push(c); id = c } } }
    return { id: id ?? heros, x }
  })
  if (!bruts.length && !Array.isArray(brut.choses) && GENS.test(t)) {
    donnes.push({ id: ids.find((id) => id !== heros && su.gens.get(id)!.nom && t.includes(nu(su.gens.get(id)!.nom))) ?? heros, x: {} })
    const autre = SECONDS.find(([re]) => re.test(t))
    if (autre && donnes[0].id === heros) { if (!su.gens.has(autre[1])) { const y = habiller2d({ [autre[1]]: autre[2] }, "").get(autre[1])!; const pris = new Set([...su.gens.values()].map((z) => z.look.haut)); if (pris.has(y.look.haut)) y.look.haut = HAUTS.find((h) => !pris.has(h)) ?? y.look.haut; y.nom = ""; y.look.peau = PEAUX[su.gens.size % 4]; su.gens.set(autre[1], y) } donnes.push({ id: autre[1], x: {} }) }
  }

  /* Les objets */
  const cb = (Array.isArray(brut.choses) ? brut.choses : brut.choses ? [brut.choses] : Array.isArray(brut.dessins) ? brut.dessins : brut.objet ? [brut.objet] : []).slice(0, donnes.length ? 3 : 4).map((x): Record<string, unknown> => (x && typeof x === "object" ? x as Record<string, unknown> : { objet: x }))
  let choses: NonNullable<Scene2d["choses"]> = cb.flatMap((x) => {
    const objet = parmi(x.objet ?? x.type, OBJETS_2D) ?? objetPour(x.objet ?? x.type ?? x.nom), icone = !objet && /^[a-z0-9-]{2,40}$/.test(String(x.icone ?? "")) ? String(x.icone) : undefined
    if (!objet && !icone) return []
    const nb = Math.round(Number(x.nb)), effet = EFFETS_2D.find((e) => e === nu(x.effet)), ecrit = mots(net(x.ecrit, 40), 12), nom = mots(net(x.nom, 60), 26)
    // Le nom d'un objet n'est écrit que s'il apprend quelque chose : « téléphone » sous un téléphone, non.
    return [{ ...(objet ? { objet } : { icone }), ...(ecrit ? { ecrit } : {}), ...(nom && nu(nom).replace(/ /g, "_") !== objet && nu(nom) !== nu(ecrit) ? { nom } : {}), ...(nb > 1 ? { nb: Math.min(12, nb) } : {}), ...(effet ? { effet } : {}) }]
  })
  if (!choses.length) {
    const dits = chosesDites(t), neufs = dits.filter((x) => !su.objets.slice(-2).includes(x)), garde = (neufs.length ? neufs : dits).slice(0, donnes.length > 1 ? 1 : donnes.length ? 2 : 3)
    choses = garde.filter((x) => !(x === "lit" && poseDite.includes("dort"))).map((objet) => ({ objet }))
    const effet = /\bplus (rien|un sou|d argent)|\bdispara|\bs envole|\bparti en fumee|\bvide\b/.test(t) ? "disparait" : /\bbaisse|\bchute|\bperd/.test(t) ? "baisse" : /\baugment|\bmonte|\bgrandi/.test(t) ? "monte" : /\bcass|\binterdit|\barrete|\bsupprim|\bjamais\b/.test(t) ? "barre" : /\bgagn|\bcle du|\bsolution|\benfin\b/.test(t) ? "brille" : undefined
    if (effet && choses[0] && !["hausse", "baisse", "coeur_brise", "question", "attention"].includes(choses[0].objet!)) choses[0].effet = effet
  }
  // Rien de reconnu : quelqu'un réagit à la phrase, jamais un écran vide.
  if (!donnes.length && !choses.length) donnes.push({ id: heros, x: {} })

  const qui: NonNullable<Scene2d["qui"]> = donnes.map(({ id, x }, i) => {
    let pose = parmi(x.pose ?? x.geste ?? x.action, POSES_2D) ?? (i ? (["debout", "hausse", "bras_croises"] as const)[n % 3] : poseDite.find((p) => p !== su.poses.at(-1)) ?? LIBRES.filter((p) => !su.poses.slice(-3).includes(p))[n % 3])
    // Porter ou tenir demande un objet dans les mains.
    if (["porte", "tient"].includes(pose) && (!choses.length || i)) pose = "montre"
    if (!i) su.poses.push(pose)
    const humeur = parmi(x.humeur ?? x.expression, HUMEURS_2D) ?? (i ? (humeurDite === "colere" ? "triste" : humeurDite) : humeurDite) ?? ({ joie: "sourire", triste: "triste", tombe: "surprise", peur: "peur", dort: "fatigue", epuise: "fatigue", pense: "pense", salut: "sourire", bras_croises: "neutre" } as Record<string, string>)[pose] ?? (["neutre", "sourire"] as const)[n % 2]
    const bulle = mots(net(x.bulle, 60).replace(/[«»"]/g, "").trim(), 30), g = su.gens.get(id)!
    return { pose, humeur, look: g.look, ...(bulle ? { bulle } : {}) }
  })
  su.objets.push(...choses.map((c) => c.objet ?? ""))

  /* Le lieu : dit par l'IA, par la phrase, sinon celui d'avant pendant deux scènes. */
  const lieuDit = parmi(brut.lieu ?? brut.decor, LIEUX_2D) ?? vus(t, LIEUX)[0], lieu = lieuDit ?? (qui.length ? su.lieu ?? "maison" : "vide")
  if (lieuDit) su.lieu = lieuDit; else if (n % 3 === 2) su.lieu = undefined
  let texte = net(brut.texte, 60), sur = net(brut.sur, 60)
  if (o.grandTexte && !texte) { const w = dit.replace(/[«»"“”*.!?…,;:]+/g, " ").trim().split(/\s+/), k = Math.min(3, Math.max(1, Math.ceil(w.length / 3))); texte = w.slice(-k).join(" "); sur ||= w.slice(Math.max(0, w.length - k - 4), -k).join(" ") }
  return {
    type: "scene", lieu, ...(qui.length ? { qui } : {}), ...(choses.length ? { choses } : {}), ...(texte ? { texte: mots(texte, 28) || texte.slice(0, 28) } : {}), ...(sur ? { sur: sur.slice(0, 44) } : {}),
    ...(brut.fleche === true || (choses.length === 2 && !qui.length && /\bdevien|\bva (a|au|dans|vers)|\bpart (a|au|dans|vers)|\bdonne\b|\btransform/.test(t)) ? { fleche: true } : {}),
    ...(/\b(la nuit|minuit|ce soir|cette nuit)\b/.test(t) || nu(brut.moment) === "nuit" ? { moment: "nuit" as const } : {}), ...(net(brut.enseigne, 18) ? { enseigne: net(brut.enseigne, 18).toUpperCase() } : {}),
  }
}
