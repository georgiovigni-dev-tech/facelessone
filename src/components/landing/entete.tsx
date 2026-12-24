"use client"

import { useState } from "react"
import Link from "@/components/landing/lien"
import { usePathname } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { LogoIcone } from "@/components/logo"
import { BoutonTheme, suitLeTheme } from "@/components/theme-public"
import { cn } from "@/lib/utils"
import { MenuMobile } from "./menu-mobile"
import { BoutonsCompte } from "./boutons-compte"

export type Rubrique = { nom: string; href?: string; phrase?: string; liens?: { href: string; nom: string; texte: string }[] }

export const RUBRIQUES: Rubrique[] = [
  { nom: "Studio", phrase: "Tout ce qu'il faut pour produire une vidéo sans visage.", liens: [
    { href: "/#studio", nom: "Le studio", texte: "Du script à la publication, dans un seul endroit." },
    { href: "/#creations", nom: "Réalisations", texte: "Des vidéos réelles, produites de bout en bout." },
    { href: "/tableau-de-bord/modeles", nom: "Modèles", texte: "Des formats éprouvés, prêts à personnaliser." },
    { href: "/#methode", nom: "Comment ça marche", texte: "Quatre étapes, de l'idée à la vidéo." },
  ] },
  { nom: "Agents IA", phrase: "Votre agent pilote le studio à votre place.", liens: [
    { href: "/#agents", nom: "Vos agents", texte: "Claude, ChatGPT, Gemini ou votre propre agent." },
    { href: "/tableau-de-bord/agents", nom: "Brancher mon agent", texte: "Il s'autorise lui-même, sans clé à copier." },
    { href: "/docs/api/mcp", nom: "Serveur MCP", texte: "Les outils, les permissions et des exemples." },
  ] },
  { nom: "Tarifs", href: "/tarifs" },
  { nom: "FAQ", href: "/#faq" },
]

const LIEN = "flex h-9 items-center gap-2 px-3 text-[14px] tracking-[-0.03em] text-foreground/70 transition-colors hover:text-foreground"

/**
 * En-tête de tout le site public (référence hedra.com) : barre sombre qui flotte à 16 px du haut,
 * rayon 14, fond translucide. Une rubrique avec chevron agrandit la barre et montre ses pages.
 * Sur l'accueil et la documentation, elle suit le thème choisi ; ailleurs elle reste sombre.
 */
export function Entete() {
  const [ouverte, setOuverte] = useState<string | null>(null)
  const chemin = usePathname()
  const [avant, setAvant] = useState(chemin)
  if (avant !== chemin) { setAvant(chemin); setOuverte(null) }
  const themable = suitLeTheme(chemin)
  const r = RUBRIQUES.find((x) => x.nom === ouverte)

  return (
    <header className={cn("sticky top-2 z-50 h-14 w-full px-2 text-foreground sm:top-4 sm:h-[63px] sm:px-4 lg:px-[31px]", !themable && "dark")}
      onMouseLeave={() => setOuverte(null)} onKeyDown={(e) => { if (e.key === "Escape") setOuverte(null) }}>
      <div className={cn("overflow-hidden rounded-[14px] border border-foreground/[0.14] backdrop-blur-xl transition-colors duration-200", r ? "bg-card" : "bg-card/80")}>
        <div className="flex h-[54px] items-center gap-2 pr-1.5 pl-3 sm:h-[61px] sm:pr-3 sm:pl-4">
          <Link href="/" className="titre flex min-w-0 items-center gap-2 text-[17px] sm:text-[19px]">
            <LogoIcone nu encre="currentColor" className="size-7" />
            <span className="truncate">Faceless One</span>
          </Link>
          <nav aria-label="Navigation principale" className="ml-8 hidden items-center lg:flex">
            {RUBRIQUES.map((x) => x.liens ? (
              <button key={x.nom} type="button" aria-expanded={ouverte === x.nom} onMouseEnter={() => setOuverte(x.nom)}
                onClick={() => setOuverte(ouverte === x.nom ? null : x.nom)} className={cn(LIEN, ouverte === x.nom && "text-foreground")}>
                {x.nom}<ChevronDown className={cn("size-3.5 transition-transform", ouverte === x.nom && "rotate-180")} />
              </button>
            ) : (
              <Link key={x.nom} href={x.href!} onMouseEnter={() => setOuverte(null)} className={LIEN}>{x.nom}</Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link href="/docs/api/mcp" onMouseEnter={() => setOuverte(null)} className={cn(LIEN, "hidden text-foreground lg:flex")}>Docs</Link>
            <BoutonsCompte />
            {themable ? <BoutonTheme className="h-11 w-9 sm:h-9" /> : null}
            <MenuMobile rubriques={RUBRIQUES} themable={themable} />
          </div>
        </div>
        {r?.liens ? (
          <div className="hidden border-t border-foreground/10 px-4 pt-9 pb-10 lg:grid lg:grid-cols-[288px_minmax(0,1fr)] animate-in fade-in duration-200">
            <div className="pr-8">
              <p className="titre text-[23px] leading-7">{r.nom}</p>
              <p className="mt-3 max-w-[240px] text-[14px] leading-[22px] text-muted-foreground">{r.phrase}</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-9">
              {r.liens.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOuverte(null)} className="group block">
                    <span className="block text-[16px] font-semibold">{l.nom}</span>
                    <span className="mt-2 block text-[14px] text-muted-foreground transition-colors group-hover:text-foreground">{l.texte}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </header>
  )
}
