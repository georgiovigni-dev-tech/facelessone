/**
 * Photos du site : servies depuis Cloudflare R2 (bucket « faceless-one », R2_PUBLIC_URL),
 * rangées sous faceless-one/<section>-<rôle>.webp.
 * Ajouter la clé dans DISPONIBLES une fois le fichier réellement envoyé sur R2,
 * sinon photo() renvoie null et la carte affiche son contenu texte (jamais d'image cassée).
 */
const DISPONIBLES = new Set<string>([])

export function photo(cle: string): string | null {
  const base = process.env.R2_PUBLIC_URL
  if (!base || !DISPONIBLES.has(cle)) return null
  return `${base.replace(/\/$/, "")}/faceless-one/${cle}.webp`
}
