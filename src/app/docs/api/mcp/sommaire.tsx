"use client"

import { useEffect, useState } from "react"
import { ListTree } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

type Entree = readonly [string, string]

/** La section lue en ce moment : celle dont le titre a passé le haut de l'écran en dernier. */
function useSectionActive(sommaire: readonly Entree[]) {
  const [active, setActive] = useState(sommaire[0]?.[0] ?? "")
  useEffect(() => {
    let attente = 0
    const calculer = () => {
      attente = 0
      let courante = sommaire[0]?.[0] ?? ""
      for (const [id] of sommaire) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 140) courante = id
      }
      setActive(courante)
    }
    const auDefilement = () => { if (!attente) attente = requestAnimationFrame(calculer) }
    calculer()
    window.addEventListener("scroll", auDefilement, { passive: true })
    return () => { window.removeEventListener("scroll", auDefilement); cancelAnimationFrame(attente) }
  }, [sommaire])
  return active
}

function Liens({ sommaire, active, onClic }: { sommaire: readonly Entree[]; active: string; onClic?: () => void }) {
  return (
    <nav className="flex flex-col border-l">
      {sommaire.map(([id, l]) => (
        <a
          key={id}
          href={`#${id}`}
          onClick={onClic}
          aria-current={active === id ? "location" : undefined}
          className={cn(
            "-ml-px border-l py-1.5 pl-3 text-[14.5px] transition-colors",
            active === id ? "border-[#242424] font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </a>
      ))}
    </nav>
  )
}

/** Ordinateur : la colonne de gauche, fixe pendant la lecture. */
export function SommaireLateral({ sommaire }: { sommaire: readonly Entree[] }) {
  const active = useSectionActive(sommaire)
  return (
    <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
      <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Documentation</p>
      <p className="mt-3 mb-2 text-sm font-semibold">API</p>
      <Liens sommaire={sommaire} active={active} />
    </aside>
  )
}

/** Téléphone et tablette : un bouton qui ouvre le plan de la page dans un panneau, comme Moneroo. */
export function SommaireMobile({ sommaire }: { sommaire: readonly Entree[] }) {
  const [ouvert, setOuvert] = useState(false)
  const active = useSectionActive(sommaire)
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        aria-label="Sur cette page"
        className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border bg-white text-[#242424] hover:bg-muted lg:hidden"
      >
        <ListTree className="size-4" />
      </button>
      <Sheet open={ouvert} onOpenChange={setOuvert}>
        <SheetContent side="left" className="w-[min(85vw,320px)] overflow-y-auto p-6">
          <SheetTitle className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Sur cette page</SheetTitle>
          <p className="mt-4 mb-2 text-sm font-semibold">Serveur MCP</p>
          <Liens sommaire={sommaire} active={active} onClic={() => setOuvert(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}
