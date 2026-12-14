"use client"

import { useEffect, useState } from "react"
import { Check, X } from "lucide-react"

/** Confirmation affichée sur la landing après la suppression d'un compte (?compte=supprime). */
export function MessageSuppression() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const u = new URL(window.location.href)
    if (u.searchParams.get("compte") !== "supprime") return
    // Pas de nettoyage de minuterie : en développement, React lance l'effet deux fois.
    setTimeout(() => {
      setVisible(true)
      u.searchParams.delete("compte")
      window.history.replaceState(null, "", u.toString())
    }, 0)
  }, [])
  if (!visible) return null
  return (
    <div role="status" className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-2xl bg-primary p-4 text-sm text-primary-foreground shadow-2xl">
      <Check className="mt-0.5 size-4 shrink-0 text-brand" />
      <p className="flex-1">Votre compte et toutes vos données ont été supprimés définitivement. Merci d&apos;avoir utilisé Faceless One.</p>
      <button onClick={() => setVisible(false)} aria-label="Fermer" className="grid size-6 place-items-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
    </div>
  )
}
