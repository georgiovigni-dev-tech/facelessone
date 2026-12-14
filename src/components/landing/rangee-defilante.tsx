"use client"

import { useRef } from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"

/** Rangée horizontale de tuiles collées (référence icoben.es) + deux flèches carrées pour défiler. */
export function RangeeDefilante({ children, label }: { children: React.ReactNode; label: string }) {
  const piste = useRef<HTMLDivElement>(null)
  const aller = (sens: number) => piste.current?.scrollBy({ left: sens * (piste.current.clientWidth * 0.8), behavior: "smooth" })
  return (
    <div>
      <div ref={piste} role="region" aria-label={label} tabIndex={0}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <div className="mx-auto mt-6 flex max-w-[1320px] justify-end gap-2 px-4 sm:px-6">
        <button type="button" onClick={() => aller(-1)} aria-label="Précédent" className="grid size-11 place-items-center bg-brand text-white transition hover:brightness-110"><ArrowLeft className="size-4" /></button>
        <button type="button" onClick={() => aller(1)} aria-label="Suivant" className="grid size-11 place-items-center bg-brand text-white transition hover:brightness-110"><ArrowRight className="size-4" /></button>
      </div>
    </div>
  )
}
