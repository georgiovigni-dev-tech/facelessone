import Link from "@/components/landing/lien"
import { cn } from "@/lib/utils"

/**
 * Le vrai logo Faceless One : celui de l'onglet (src/app/icon.svg), à l'identique.
 * Carré foncé, trois formes blanches, et le rond orange en bas à droite.
 * `nu` : sans le carré foncé, pour les fonds déjà sombres (en-tête, pied de page).
 * `encre` : la couleur des trois formes (« currentColor » pour suivre le thème).
 * Toute la marque du site passe par ce dessin : ne pas en refaire une copie à la main.
 */
export function LogoIcone({ className, label, nu = false, encre = "#fff" }: { className?: string; label?: string; nu?: boolean; encre?: string }) {
  return (
    <svg viewBox={nu ? "12 12 40 40" : "0 0 64 64"} className={cn("shrink-0", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {nu ? null : <rect width="64" height="64" rx="16" fill="#151515" />}
      <circle cx="23" cy="23" r="8" fill={encre} />
      <circle cx="41" cy="23" r="8" fill={encre} />
      <rect x="15" y="33" width="16" height="16" rx="4" fill={encre} />
      <circle cx="41" cy="41" r="8" fill="#f0522a" />
    </svg>
  )
}

/** Marque Faceless One : le logo + le nom. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("titre flex items-center gap-2 text-[21px]", className)}>
      <LogoIcone className="size-7" />
      Faceless One
    </Link>
  )
}
