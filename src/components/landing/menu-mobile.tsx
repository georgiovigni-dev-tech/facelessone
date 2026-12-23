"use client"

import { useState } from "react"
import Link from "@/components/landing/lien"
import { ChevronDown, X } from "lucide-react"
import { useConnecte } from "@/components/landing/boutons-compte"
import { LogoIcone } from "@/components/logo"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { BoutonTheme } from "@/components/theme-public"
import { cn } from "@/lib/utils"
import type { Rubrique } from "./entete"

/**
 * Le menu des petits écrans (référence hedra.com en 390 px) : panneau plein écran, rubriques
 * en police de titre qui se déplient, bouton plein en bas. Sans lui, les liens seraient inaccessibles
 * sous `lg`, où la navigation de l'en-tête est masquée.
 *
 * Chaque lien est enveloppé dans SheetClose : le panneau se ferme de lui-même au clic.
 * `nativeButton={false}` est obligatoire dès qu'un SheetClose rend autre chose qu'un <button>.
 */
export function MenuMobile({ rubriques, themable }: { rubriques: Rubrique[]; themable: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  const connecte = useConnecte() === "oui"
  const ligne = "titre flex min-h-14 w-full items-center justify-between text-left text-[22px]"

  return (
    <Sheet open={ouvert} onOpenChange={setOuvert}>
      <SheetTrigger aria-label="Ouvrir le menu" className="grid size-11 shrink-0 place-items-center lg:hidden">
        <span aria-hidden className="grid gap-[7px]"><span className="h-[1.5px] w-[18px] bg-foreground" /><span className="h-[1.5px] w-[18px] bg-foreground" /></span>
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        /* Les classes par défaut du Sheet sont qualifiées par [data-side], donc plus fortes
           qu'un simple `w-full` : on les surcharge sous la même forme pour tenir l'écran. */
        className={cn(!themable && "dark", "gap-0 border-0 bg-card p-0 text-foreground data-[side=right]:inset-0 data-[side=right]:h-full data-[side=right]:w-full data-[side=right]:max-w-none data-[side=right]:sm:max-w-none")}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>

        <div className="flex h-[72px] shrink-0 items-center justify-between px-6">
          <span className="titre flex items-center gap-2 text-[18px]"><LogoIcone nu encre="currentColor" className="size-7" />Faceless One</span>
          <SheetClose aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-[14px] border border-foreground/40">
            <X className="size-5" />
          </SheetClose>
        </div>

        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-6 pb-6">
          {[...rubriques, { nom: "Docs", href: "/docs/api/mcp" } as Rubrique].map((r) => r.liens ? (
            <details key={r.nom} className="group">
              <summary className={`${ligne} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                {r.nom}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="grid gap-1 pb-4">
                {r.liens.map((l) => (
                  <li key={l.href}>
                    <SheetClose nativeButton={false} render={<Link href={l.href} />} className="flex min-h-11 items-center text-[16px] text-muted-foreground">{l.nom}</SheetClose>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <SheetClose key={r.nom} nativeButton={false} render={<Link href={r.href!} />} className={ligne}>{r.nom}</SheetClose>
          ))}
          {themable ? <BoutonTheme texte className="mt-4 min-h-14 w-full border-t border-foreground/10 text-muted-foreground sm:hidden" /> : null}
        </nav>

        <div className="grid shrink-0 gap-3 border-t border-foreground/10 px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetClose nativeButton={false} render={<Link href={connecte ? "/tableau-de-bord" : "/inscription"} />}
            className="flex h-12 items-center justify-center rounded-[4px] bg-primary text-[15px] font-medium text-primary-foreground">
            {connecte ? "Tableau de bord" : "Commencer"}
          </SheetClose>
          {connecte ? null : (
            <SheetClose nativeButton={false} render={<Link href="/connexion" />}
              className="flex h-11 items-center justify-center rounded-[4px] bg-foreground/10 text-[15px] font-medium dark:bg-foreground/20">
              Se connecter
            </SheetClose>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
