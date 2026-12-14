/**
 * Adresse publique (R2) des médias de la vitrine. On l'écrit en direct dans la page : passer par
 * /api/vitrine ajoutait une redirection, donc un aller-retour de plus par image, très coûteux
 * sur une connexion lente. /api/vitrine reste en place pour les anciens liens.
 */
export const R2_VITRINE = "https://pub-1769225831764c9a887f2247bef0ce2b.r2.dev/vitrine"
export const urlVitrine = (fichier: string) => `${R2_VITRINE}/${fichier}`
