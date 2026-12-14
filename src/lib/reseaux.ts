/** Réseaux sociaux sur lesquels une chaîne publie (commun au client et au serveur). */
export const PLATEFORMES = [
  { id: "youtube", nom: "YouTube", couleur: "#ff0033" },
  { id: "tiktok", nom: "TikTok", couleur: "#25f4ee" },
  { id: "instagram", nom: "Instagram", couleur: "#d6249f" },
  { id: "facebook", nom: "Facebook", couleur: "#1877f2" },
  { id: "x", nom: "X", couleur: "#9ca3af" },
  { id: "autre", nom: "Autre", couleur: "#6b7280" },
] as const

export type Reseau = { plateforme: string; url: string }
export const plateforme = (id: string) => PLATEFORMES.find((p) => p.id === id) ?? PLATEFORMES[PLATEFORMES.length - 1]

/** Formats de sortie possibles d'une vidéo. */
export const ORIENTATIONS = [
  { id: "vertical", nom: "Vertical 9:16", aide: "Shorts, TikTok, Reels" },
  { id: "horizontal", nom: "Horizontal 16:9", aide: "YouTube classique" },
  { id: "carre", nom: "Carré 1:1", aide: "Fil Instagram, Facebook" },
] as const
