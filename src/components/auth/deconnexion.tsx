"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useClerk } from "@clerk/nextjs"
import { Loader2 } from "lucide-react"

/**
 * Déconnexion par Clerk, côté navigateur : elle efface aussi le jeton de session du navigateur.
 * (Révoquer la session sur le serveur ne suffit pas : le jeton reste valable environ une minute,
 * et la page de connexion renvoyait alors au studio.)
 */
export function useDeconnexion() {
  const { signOut } = useClerk()
  const router = useRouter()
  const [enCours, setEnCours] = useState(false)
  const deconnecter = async () => {
    setEnCours(true)
    try { await signOut({ redirectUrl: "/connexion" }) } catch { router.push("/connexion"); router.refresh() }
  }
  return { deconnecter, enCours }
}

export function BoutonDeconnexion({ className }: { className?: string }) {
  const { deconnecter, enCours } = useDeconnexion()
  return (
    <button type="button" onClick={deconnecter} disabled={enCours} className={className}>
      {enCours ? <Loader2 className="mr-1.5 inline size-4 animate-spin" /> : null}Se déconnecter
    </button>
  )
}
