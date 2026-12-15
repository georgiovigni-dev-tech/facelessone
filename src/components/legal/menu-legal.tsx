"use client"

import { useState } from "react"
import Link from "next/link"
import { ListTree } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

type Entree = readonly [string, string]

/** Même présentation que le sommaire de la documentation (src/app/docs/api/mcp/sommaire.tsx). */
function Liens({ pages, chemin, onClic }: { pages: readonly Entree[]; chemin: string; onClic?: () => void }) {
  return (
    <nav aria-label="Pages légales" className="flex flex-col border-l">
      {pages.map(([h, l]) => (
        <Link
          key={h}
          href={h}
          onClick={onClic}
          aria-current={h === chemin ? "page" : undefined}
          className={cn(
            "-ml-px border-l py-1.5 pl-3 text-[14.5px] transition-colors",
            h === chemin ? "border-[#242424] font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </Link>
      ))}
    </nav>
  )
}

/** Ordinateur : la colonne de gauche, fixe pendant la lecture. */
export function MenuLegalLateral({ pages, chemin }: { pages: readonly Entree[]; chemin: string }) {
  return (
    <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
      <p className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">Informations légales</p>
      <Liens pages={pages} chemin={chemin} />
    </aside>
  )
}

/** Téléphone et tablette : un bouton qui ouvre la liste des pages légales dans un panneau. */
export function MenuLegalMobile({ pages, chemin }: { pages: readonly Entree[]; chemin: string }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        aria-label="Pages légales"
        className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border bg-white text-[#242424] hover:bg-muted lg:hidden"
      >
        <ListTree className="size-4" />
      </button>
      <Sheet open={ouvert} onOpenChange={setOuvert}>
        <SheetContent side="left" className="w-[min(85vw,320px)] overflow-y-auto p-6">
          <SheetTitle className="mb-4 text-xs font-semibold tracking-widest text-muted-foreground uppercase">Informations légales</SheetTitle>
          <Liens pages={pages} chemin={chemin} onClic={() => setOuvert(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}
