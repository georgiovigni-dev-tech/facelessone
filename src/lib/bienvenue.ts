/**
 * Questionnaire d'accueil : 5 étapes, toutes facultatives (bouton « Passer »). Questions
 * marketing uniquement (choix de l'utilisateur, 2026-12-14) : rien sur l'usage de la plateforme.
 * Les réponses arrivent dans /admin/utilisateurs, à côté de la demande d'inscription.
 */
export type Etape = { id: string; question: string; aide: string; choix: string[]; plusieurs?: boolean }

export const ETAPES: Etape[] = [
  {
    id: "source", question: "Comment avez-vous connu Faceless One ?", aide: "Une seule réponse.",
    choix: ["YouTube", "TikTok", "Instagram", "Facebook", "X (Twitter)", "LinkedIn", "Recherche Google", "Un ami ou un collègue", "Autre"],
  },
  {
    id: "metier", question: "Quel est votre métier ?", aide: "Une seule réponse.",
    choix: ["Créateur de contenu", "Marketing ou communication", "Entrepreneur", "Monteur ou freelance", "Enseignant ou formateur", "Étudiant", "Autre"],
  },
  {
    id: "secteur", question: "Dans quel secteur travaillez-vous ?", aide: "Une seule réponse.",
    choix: ["Médias et divertissement", "E-commerce", "Éducation", "Services aux entreprises", "Agence", "Tech et logiciel", "Association ou public", "Autre"],
  },
  {
    id: "taille", question: "Quelle est la taille de votre structure ?", aide: "Une seule réponse.",
    choix: ["Je travaille seul", "2 à 10 personnes", "11 à 50 personnes", "51 à 200 personnes", "Plus de 200 personnes"],
  },
  {
    id: "region", question: "Où êtes-vous basé ?", aide: "Une seule réponse.",
    choix: ["Afrique de l'Ouest", "Afrique centrale", "Afrique du Nord", "Europe", "Amérique du Nord", "Amérique latine", "Asie et Océanie", "Moyen-Orient"],
  },
]

/** Garde seulement les réponses prévues (rien d'autre n'entre en base). */
export function nettoyerReponses(brut: unknown): Record<string, string | string[]> {
  const r: Record<string, string | string[]> = {}
  if (!brut || typeof brut !== "object") return r
  for (const e of ETAPES) {
    const v = (brut as Record<string, unknown>)[e.id]
    const liste = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string" && e.choix.includes(x))
    if (liste.length) r[e.id] = e.plusieurs ? [...new Set(liste)] : liste[0]
  }
  return r
}
