import Link from "@/components/landing/lien"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.1 0'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23g)'/%3E%3C/svg%3E\")"

/** Dégradé irisé à grain, carte aux couleurs du thème et deux boutons : la dernière partie de l'accueil et des tarifs. */
export function AppelFinal({ titre }: { titre: string }) {
  const bouton = "flex h-14 w-full items-center justify-between rounded-[2px] px-6 text-[16px] font-medium tracking-[-0.03em] transition-colors"
  return (
    <section className="relative overflow-hidden bg-[#1a2633] py-12 text-foreground lg:py-20">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_90%_at_4%_10%,#ff8a5e,transparent_70%),radial-gradient(45%_80%_at_30%_100%,#f4c9a0,transparent_70%),radial-gradient(50%_90%_at_62%_0%,#23a6b0,transparent_70%),radial-gradient(45%_100%_at_100%_80%,#2f6fd6,transparent_70%),radial-gradient(30%_60%_at_84%_20%,#ff6a45,transparent_70%)]" />
      <div aria-hidden className="absolute inset-0 opacity-60 mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className={"relative mx-auto w-full max-w-[1440px] px-6 sm:px-12"}>
        <div className="grid gap-9 bg-background px-6 py-8 sm:px-12 sm:py-14 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-end lg:px-[72px] lg:py-[72px]">
          <h2 className="max-w-[9.5em] text-[44px] leading-[1.056] lg:text-[64px]">{titre}</h2>
          <div className="grid gap-3">
            <Link href="/inscription" className={cn(bouton, "bg-primary text-primary-foreground hover:bg-primary/85")}>Commencer <ArrowUpRight className="size-5" strokeWidth={1.6} /></Link>
            <Link href="/connexion" className={cn(bouton, "border border-foreground/30 hover:bg-muted")}>Se connecter <ArrowUpRight className="size-5" strokeWidth={1.6} /></Link>
          </div>
        </div>
      </div>
    </section>
  )
}
