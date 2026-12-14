import Link from "next/link"
import { LogoIcone } from "@/components/logo"
import { MenuMobile } from "./menu-mobile"
import { BoutonsCompte } from "./boutons-compte"

/**
 * En-tête de tout le site public (référence cal.com) : une barre arrondie qui flotte en haut,
 * logo, liens, « Se connecter » et « Commencer » sombre.
 */
export function EnteteCal() {
  const liens = [["/#studio", "Studio"], ["/tableau-de-bord/modeles", "Modèles"], ["/#agents", "Agents IA"], ["/docs/api/mcp", "Documentation"], ["/tarifs", "Tarifs"], ["/#faq", "FAQ"]]
  return (
    <header className="sticky top-0 z-50 w-full px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-2 rounded-[14px] sm:gap-4 bg-[#f3f4f6]/90 pr-2 pl-4 backdrop-blur-xl">
        <Link href="/" className="cal-titre flex min-w-0 items-center gap-2 truncate text-[19px] text-[#242424]" style={{ fontFamily: "var(--font-cal)" }}>
          <LogoIcone className="size-6" />
          Faceless One
        </Link>
        <nav aria-label="Navigation principale" className="ml-4 hidden items-center gap-0.5 text-[14px] font-medium text-[#242424] lg:flex">
          {liens.map(([h, l]) => <Link key={h} href={h} className="rounded-[10px] px-3 py-1.5 hover:bg-white">{l}</Link>)}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <BoutonsCompte />
          <MenuMobile liens={liens} />
        </div>
      </div>
    </header>
  )
}
