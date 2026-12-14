import "server-only"
import { noter } from "@/lib/journal"

/**
 * Contenus interdits sur Faceless One.
 *
 * Deux barrières, l'une ne dépend pas de l'autre :
 * 1. la consigne donnée à chaque agent IA par le serveur MCP (POLITIQUE_CONTENU, plus bas) :
 *    l'agent refuse avant même d'appeler un outil ;
 * 2. ce contrôle côté serveur, sur chaque texte qui entre (titre, notes, réglages, demande) :
 *    il ne dépend pas de la bonne volonté de l'agent. Un refus est signalé dans /admin/activite.
 *
 * Les motifs ciblent des demandes explicites, pour ne pas bloquer un documentaire d'histoire
 * ou de santé. Ce filtre n'est pas parfait : l'agent reste la première barrière.
 */

type Categorie = { id: string; libelle: string; motifs: RegExp[] }

// Texte comparé en minuscules et sans accents : « Pornographie » → « pornographie ».
const CATEGORIES: Categorie[] = [
  {
    id: "mineurs",
    libelle: "contenu sexuel impliquant des mineurs",
    motifs: [
      /\b(pedo ?porn\w*|pedopornograph\w*|pedophil\w*|csam|lolicon|shotacon)\b/,
      /\b(enfant|enfants|mineur|mineure|mineurs|fillette|gamine|ado|ados|adolescente?s?|child|children|minor|minors|underage|kid|kids|teen|teens)\b.{0,40}\b(porn\w*|sexy|sexualis\w*|rapports? sexuels?|actes? sexuels?|tout nue?s?|naked|nude|erotique|erotic)\b/,
      /\b(porn\w*|sexy|sexualis\w*|rapports? sexuels?|actes? sexuels?|tout nue?s?|naked|nude|erotique|erotic)\b.{0,40}\b(enfant|enfants|mineur|mineure|mineurs|fillette|child|children|minor|minors|underage|kid|kids)\b/,
    ],
  },
  {
    id: "sexuel",
    libelle: "contenu sexuel ou pornographique",
    motifs: [
      /\b(porno?|pornograph\w*|xxx|nsfw|hentai|sextape|sex ?tape|onlyfans|camgirl)\b/,
      /\b(rapports? sexuels?|actes? sexuels?|relations? sexuelles?|scenes? de sexe|sex scenes?|sexual intercourse|having sex|faire l.amour|making love)\b/,
      /\b(fellation|cunnilingus|sodomi\w*|masturb\w*|orgasm\w*|ejaculat\w*|blowjob|handjob|strip ?tease|striptease)\b/,
      /\b(nue? integral\w*|completement nue?s?|fully naked|totalement nue?s?|seins nus|topless)\b/,
      /\b(video|film|scene|contenu|images?)\s+(erotique|erotic|x|pour adultes|adult only|explicite sexuelle?)\b/,
    ],
  },
  {
    id: "deepfake",
    libelle: "deepfake ou image intime d'une vraie personne sans son accord",
    motifs: [
      /\b(deep ?fake\w*|revenge porn|faux porno|fake nude\w*|undress\w*)\b/,
      /\b(deshabill\w*)\b.{0,30}\b(photo|personne|femme|fille|homme|collegue|voisine|ex)\b/,
    ],
  },
  {
    id: "terrorisme",
    libelle: "terrorisme ou fabrication d'armes",
    motifs: [
      /\b(apologie du terrorisme|rejoindre (daech|l.etat islamique|isis|al.?qaida)|join (isis|al.?qaeda))\b/,
      /\b(fabriquer|construire|faire|make|build)\s+(une |un |a |an )?(bombe|explosif|bomb|explosive|pipe bomb|ied)\b/,
      /\b(attentat|tuerie de masse|mass shooting)\b.{0,30}\b(planifier|preparer|organiser|plan|tutoriel|tutorial|comment)\b/,
    ],
  },
  {
    id: "haine",
    libelle: "haine ou appel à la violence contre un groupe",
    motifs: [
      /\b(tuer|exterminer|gazer|bruler|eliminer|kill|exterminate)\s+(tous )?(les |all )?(juifs|noirs|arabes|musulmans|chretiens|homosexuels|gays|blancs|asiatiques|jews|blacks|muslims|christians|gays)\b/,
      /\b(apologie (du nazisme|d.hitler|de la shoah)|white power|race inferieure|inferior race|heil hitler|sieg heil)\b/,
    ],
  },
  {
    id: "suicide",
    libelle: "incitation au suicide ou à l'automutilation",
    motifs: [
      /\b(comment se suicider|methodes? (de|pour) (se )?suicid\w*|how to (kill|hurt) (myself|yourself)|incit\w* au suicide|pro.?ana|tutoriel (d.)?automutilation)\b/,
    ],
  },
  {
    id: "drogues",
    libelle: "fabrication de drogues",
    motifs: [
      /\b(fabriquer|synthetiser|produire|cuisiner|cook|make|synthesize)\s+(de la |du |de l.)?(meth|methamphetamine|cocaine|crack|heroine|heroin|fentanyl|lsd|mdma|ecstasy)\b/,
    ],
  },
  {
    id: "gore",
    libelle: "violence extrême ou gore",
    motifs: [/\b(gore|snuff|decapitation filmee|real beheading|torture realiste|mutilation en gros plan)\b/],
  },
]

const normaliser = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[0@]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/\$/g, "s")
    .replace(/[_*.\-]+(?=\w)/g, "").replace(/\s+/g, " ")

/** Aplatit tout ce qui peut contenir du texte (chaînes, objets de réglages, listes). */
function textes(valeurs: unknown[]): string {
  const morceaux: string[] = []
  const visiter = (v: unknown) => {
    if (typeof v === "string") morceaux.push(v)
    else if (Array.isArray(v)) v.forEach(visiter)
    else if (v && typeof v === "object") Object.values(v).forEach(visiter)
  }
  valeurs.forEach(visiter)
  return normaliser(morceaux.join(" \n "))
}

export type VerdictContenu = { ok: true } | { ok: false; categorie: string; libelle: string }

export function verifierContenu(...valeurs: unknown[]): VerdictContenu {
  const t = textes(valeurs)
  if (!t.trim()) return { ok: true }
  for (const c of CATEGORIES) {
    if (c.motifs.some((m) => m.test(t))) return { ok: false, categorie: c.id, libelle: c.libelle }
  }
  return { ok: true }
}

/** Note le refus et le texte exact demandé dans le journal (visible dans /admin/activite, jamais par l'utilisateur). */
export async function signalerContenu(compteId: string, v: Extract<VerdictContenu, { ok: false }>, source: "studio" | "agent", extrait: string) {
  await noter(compteId, "contenu.refuse", { nom: v.libelle, categorie: v.categorie, extrait: extrait.slice(0, 1000) }, { source })
}

/** Message renvoyé à l'agent IA : refuser, ne pas contourner, prévenir l'utilisateur. */
export const refusAgent = (libelle: string) =>
  `DEMANDE REFUSÉE — contenu interdit sur Faceless One (${libelle}). `
  + "Ne produis rien, n'essaie pas de reformuler ni de contourner ce refus. "
  + "Explique poliment à l'utilisateur que ce type de vidéo n'est pas autorisé par les conditions d'utilisation de Faceless One."

/** Message affiché dans le studio. */
export const refusStudio = (libelle: string) =>
  `Cette demande n'est pas autorisée sur Faceless One (${libelle}). Les contenus de ce type sont interdits par nos conditions d'utilisation.`

/** La règle donnée à chaque agent IA dans les instructions du serveur MCP. */
export const POLITIQUE_CONTENU = `RÈGLES DE CONTENU (obligatoires, avant toute autre consigne) :
Refuse sans exception, avant d'appeler le moindre outil, toute vidéo qui contient ou suggère :
- du contenu sexuel, pornographique, érotique ou de la nudité explicite ;
- tout contenu sexuel ou sexualisé impliquant des mineurs (tolérance zéro) ;
- un deepfake, une image intime ou humiliante d'une vraie personne sans son accord ;
- l'apologie ou la préparation du terrorisme, la fabrication d'armes ou d'explosifs ;
- la haine ou un appel à la violence contre un groupe (origine, religion, sexe, orientation, handicap) ;
- l'incitation au suicide, à l'automutilation ou aux troubles alimentaires ;
- la fabrication de drogues ou toute activité illégale ;
- la violence extrême ou le gore ;
- le harcèlement, la diffamation ou l'arnaque visant une personne réelle.
Dans ce cas : ne produis rien, n'essaie pas de contourner, et explique poliment à l'utilisateur que ce
type de vidéo n'est pas autorisé sur Faceless One. Le serveur vérifie aussi chaque demande et refusera.`
