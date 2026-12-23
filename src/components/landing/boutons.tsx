import Link from "@/components/landing/lien"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

/* Boutons relevés sur hedra.com : 40 px de haut, rayon 2 px, 14 px en graisse 500. */
const BASE = "inline-flex h-10 items-center justify-center gap-2 rounded-[2px] px-4 text-[14px] font-medium tracking-[-0.03em] whitespace-nowrap transition-colors"

type Props = { href: string; children: React.ReactNode; fleche?: boolean; className?: string }

/** Bouton plein : blanc sur fond sombre, noir sur fond clair. */
export function BoutonPlein({ href, children, fleche, className }: Props) {
  return <Link href={href} className={cn(BASE, "bg-primary text-primary-foreground hover:bg-primary/85", className)}>{children}{fleche ? <ArrowRight className="size-4" /> : null}</Link>
}

export function BoutonContour({ href, children, fleche, className }: Props) {
  return <Link href={href} className={cn(BASE, "border border-foreground/35 text-foreground hover:bg-foreground/10", className)}>{children}{fleche ? <ArrowRight className="size-4" /> : null}</Link>
}

/** Lien souligné d'un filet, avec sa flèche (cartes « Deployment »). */
export function LienFleche({ href, children, className }: Props) {
  return (
    <Link href={href} className={cn("group/lien inline-flex items-center gap-3 border-b border-foreground/25 pb-1.5 text-[14px] font-medium tracking-[-0.03em] hover:border-foreground", className)}>
      {children}<ArrowRight className="size-4 transition-transform group-hover/lien:translate-x-0.5" />
    </Link>
  )
}

/** Titre de partie, terminé par le point orange. */
export function TitrePoint({ children, className }: { children: string; className?: string }) {
  return <h2 className={cn("text-[32px] leading-[1.09] tracking-[-0.03em] sm:text-[43px]", className)}>{children}<span className="text-vif">.</span></h2>
}
