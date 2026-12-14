"use client"

import { useState } from "react"
import Link from "next/link"
import { useConnecte } from "@/components/landing/boutons-compte"
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react"
import { Logo } from "@/components/logo"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

/**
 * Le menu des petits écrans. En dessous de `lg`, la navigation de l'en-tête est masquée :
 * sans ce bouton, les liens seraient tout bonnement inaccessibles sur un téléphone.
 *
 * Mesures relevées sur heygen.com en 390 px : panneau plein écran, marge de 24 px, cartes de
 * 68 px de haut, rayon 16, bordure très claire, texte 18 px en graisse 500, 8 px entre
 * chaque carte, et l'action principale posée en bas, séparée par un filet.
 *
 * Chaque lien est enveloppé dans SheetClose : le panneau se ferme de lui-même au clic.
 * `nativeButton={false}` est obligatoire dès qu'un SheetClose rend autre chose qu'un <button>.
 */
export function MenuMobile({ liens }: { liens: string[][] }) {
  const [ouvert, setOuvert] = useState(false)
  const isSignedIn = useConnecte() === "oui"

  return (
    <Sheet open={ouvert} onOpenChange={setOuvert}>
      <SheetTrigger
        aria-label="Ouvrir le menu"
        className="grid size-10 shrink-0 place-items-center rounded-[2px] hover:bg-muted lg:hidden"
      >
        <Menu className="size-6" />
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        /* Les classes par défaut du Sheet sont qualifiées par [data-side], donc plus fortes
           qu'un simple `w-full` : on les surcharge sous la même forme pour tenir l'écran. */
        className="gap-0 border-0 bg-background p-0 data-[side=right]:inset-0 data-[side=right]:h-full data-[side=right]:w-full data-[side=right]:max-w-none data-[side=right]:sm:max-w-none"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>

        <div className="flex h-20 shrink-0 items-center justify-between px-6">
          <Logo />
          <SheetClose aria-label="Fermer le menu" className="-mr-2 grid size-10 place-items-center rounded-[2px] hover:bg-muted">
            <X className="size-6" />
          </SheetClose>
        </div>

        <nav aria-label="Navigation principale" className="grid flex-1 content-start gap-2 overflow-y-auto px-6 pb-6">
          {liens.map(([h, l]) => (
            <SheetClose key={h} nativeButton={false} render={<Link href={h} />}
              className="flex min-h-[68px] items-center justify-between rounded-[2px] border border-border bg-card px-6 py-5 text-[18px] font-medium transition-colors hover:bg-muted">
              {l}
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </SheetClose>
          ))}
        </nav>

        <div className="grid shrink-0 gap-2 border-t px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {isSignedIn ? (
            <SheetClose nativeButton={false} render={<Link href="/tableau-de-bord" />}
              className="flex h-14 items-center justify-center gap-2 rounded-[2px] bg-brand text-[17px] font-semibold text-white hover:brightness-105">
              Tableau de bord <ArrowRight className="size-5" />
            </SheetClose>
          ) : (
            <>
            <SheetClose nativeButton={false} render={<Link href="/inscription" />}
              className="flex h-14 items-center justify-center gap-2 rounded-[2px] bg-brand text-[17px] font-semibold text-white hover:brightness-105">
              Commencer <ArrowRight className="size-5" />
            </SheetClose>
            <SheetClose nativeButton={false} render={<Link href="/connexion" />}
              className="flex h-12 items-center justify-center rounded-[2px] text-[16px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              Se connecter
            </SheetClose>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
