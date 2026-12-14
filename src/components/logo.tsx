import Link from "next/link"
import { cn } from "@/lib/utils"

/**
 * Le vrai logo Faceless One : celui de l'onglet (src/app/icon.svg), à l'identique.
 * Carré foncé, trois formes blanches, et le rond orange en bas à droite.
 * Toute la marque du site passe par ce dessin : ne pas en refaire une copie à la main.
 */
export function LogoIcone({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("shrink-0", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <rect width="64" height="64" rx="16" fill="#151515" />
      <circle cx="23" cy="23" r="8" fill="#fff" />
      <circle cx="41" cy="23" r="8" fill="#fff" />
      <rect x="15" y="33" width="16" height="16" rx="4" fill="#fff" />
      <circle cx="41" cy="41" r="8" fill="#f0522a" />
    </svg>
  )
}

/** Marque Faceless One : le logo + le nom. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 text-[22px] font-semibold tracking-[-0.04em]", className)}>
      <LogoIcone className="size-7" />
      Faceless One
    </Link>
  )
}
