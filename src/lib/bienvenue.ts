/**
 * Questionnaire d'accueil : 5 étapes, toutes facultatives (bouton « Passer »).
 * Les réponses arrivent dans /admin/utilisateurs, à côté de la demande d'inscription.
 */
export type Etape = { id: string; question: string; aide: string; choix: string[]; plusieurs?: boolean }

export const ETAPES: Etape[] = [
  {
    id: "source", question: "Comment avez-vous connu Faceless One ?", aide: "Une seule réponse.",
    choix: ["YouTube", "TikTok", "Instagram", "Facebook", "X (Twitter)", "Recherche Google", "Un agent IA (ChatGPT, Claude…)", "Un ami ou un collègue", "Autre"],
  },
  {
    id: "metier", question: "Quel est votre métier ?", aide: "Une seule réponse.",
    choix: ["Créateur de contenu", "Agence ou marketing", "Entrepreneur", "Monteur ou freelance", "Enseignant ou formateur", "Étudiant", "Autre"],
  },
  {
    id: "videos", question: "Quelles vidéos voulez-vous créer ?", aide: "Plusieurs réponses possibles.", plusieurs: true,
    choix: ["Shorts, Reels et TikTok", "Vidéos YouTube longues", "Publicités", "Contenu éducatif", "Histoires et faits", "Quiz et jeux", "Autre"],
  },
  {
    id: "reseaux", question: "Où publiez-vous vos vidéos ?", aide: "Plusieurs réponses possibles.", plusieurs: true,
    choix: ["YouTube", "TikTok", "Instagram", "Facebook", "X (Twitter)", "Pas encore"],
  },
  {
    id: "agent", question: "Quel agent IA utilisez-vous ?", aide: "Plusieurs réponses possibles.", plusieurs: true,
    choix: ["Claude", "Claude Code", "ChatGPT", "Gemini", "Cursor", "Aucun pour l'instant"],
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
