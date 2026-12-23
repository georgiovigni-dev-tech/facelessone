import type { ComponentProps } from "react"
import LienNext from "next/link"

/**
 * Le lien des pages publiques : il ne précharge rien.
 * Par défaut, Next charge en cachette chaque page liée dès qu'elle est visible : une visite de l'accueil
 * demandait la connexion, le studio et la doc, une vingtaine de calculs Vercel pour rien.
 */
export default function Lien(p: ComponentProps<typeof LienNext>) {
  return <LienNext prefetch={false} {...p} />
}
