"use client"

import { useEffect } from "react"
import { ArrowRight, Loader2 } from "lucide-react"

/** Rend la main à l'agent après un court instant : la personne a le temps de lire la réussite. */
export function Retour({ vers, nom }: { vers: string; nom: string }) {
  useEffect(() => {
    const t = setTimeout(() => window.location.replace(vers), 2200)
    return () => clearTimeout(t)
  }, [vers])
  return (
    <div className="grid justify-items-center gap-3">
      <a href={vers} className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-[#242424] px-5 text-[15px] font-semibold text-white hover:bg-[#3a3a3a]">
        Revenir à {nom} <ArrowRight className="size-4" />
      </a>
      <p className="flex items-center gap-2 text-[13px] text-[#9ca3af]"><Loader2 className="size-3.5 animate-spin" /> Retour automatique…</p>
    </div>
  )
}
