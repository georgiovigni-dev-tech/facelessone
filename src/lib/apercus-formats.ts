/**
 * Formats qui ont un aperçu vidéo (extrait muet de 6 s, 640x360) sur R2 : vitrine/formats/<slug>.mp4
 * et son image fixe <slug>.jpg. Extrait tiré de notre propre vidéo quand elle existe, sinon d'une
 * vidéo de référence du format, en attendant notre exemple. Un format absent de la liste garde son image.
 */
export const APERCUS_FORMATS = new Set([
  "documentaire-3d", "short-3d", "foot-resume", "foot-short", "histoire-blocs", "motivation", "demonstration",
  "enigme", "tableau-blanc", "illustration", "neon", "infographie", "liste", "corps-3d", "lemo-studio",
  "pub-produit-3d", "marque-tuto", "psychologie-pictos", "but-redessine",
])
