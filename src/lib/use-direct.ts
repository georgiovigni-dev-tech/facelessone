"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"

/**
 * Direct propre : interroge /api/direct (petite empreinte) et ne recharge les données
 * que lorsque quelque chose a vraiment changé (nouvelle création, voix reçue, rendu qui avance…).
 * En pause quand l'onglet est caché ou qu'une fenêtre est ouverte.
 */
export function useDirect(ms = 4000, pause = false) {
  const router = useRouter()
  const derniere = useRef<string | null>(null)
  useEffect(() => {
    if (pause) return
    let fini = false
    const verifier = async () => {
      if (document.hidden || document.querySelector("[aria-modal=true]")) return
      const r = await fetch("/api/direct", { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null)
      if (fini || !r?.empreinte) return
      if (derniere.current && derniere.current !== r.empreinte) router.refresh()
      derniere.current = r.empreinte
    }
    verifier()
    const t = setInterval(verifier, ms)
    return () => { fini = true; clearInterval(t) }
  }, [router, ms, pause])
}
