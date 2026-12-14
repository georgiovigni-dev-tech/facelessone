"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { useAuth } from "@clerk/nextjs"

/**
 * Connecté ou non, sans attendre le chargement de Clerk : le cookie « __client_uat », posé par
 * Clerk sur notre domaine, vaut 0 hors connexion et une date sinon. Il se lit dès l'affichage.
 * Le cookie ne sert qu'à dire « oui » plus tôt : « non » attend toujours la réponse de Clerk,
 * car le cookie peut être en retard. On ne montre ainsi jamais les boutons de connexion à
 * quelqu'un qui est connecté. Côté serveur : « inconnu » (place réservée, rien d'affiché).
 */
const lireCookie = () => {
  const m = document.cookie.match(/(?:^|;\s*)__client_uat(?:_[^=]*)?=(\d+)/)
  return m ? (Number(m[1]) > 0 ? "oui" : "non") : "non"
}
const rien = () => () => {}

export function useConnecte(): "oui" | "non" | "inconnu" {
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false })
  const cookie = useSyncExternalStore(rien, lireCookie, () => "inconnu" as const)
  if (isLoaded) return isSignedIn ? "oui" : "non"
  return cookie === "oui" ? "oui" : "inconnu"
}

const NOIR = "flex h-9 items-center rounded-[10px] bg-[#242424] px-3.5 text-[14px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#3a3a3a]"

/** Les boutons de droite de l'en-tête public. Connecté : un seul bouton « Tableau de bord ». */
export function BoutonsCompte() {
  const etat = useConnecte()
  // Place réservée, invisible, le temps de savoir : la barre ne saute pas.
  if (etat === "inconnu") return <span aria-hidden className="h-9 w-[132px]" />
  if (etat === "oui") return <Link href="/tableau-de-bord" className={NOIR}>Tableau de bord</Link>
  return (
    <>
      <Link href="/connexion" className="hidden h-9 items-center rounded-[10px] px-3 text-[14px] font-medium text-[#242424] hover:bg-white sm:flex">Se connecter</Link>
      <Link href="/inscription" className={NOIR}>Commencer</Link>
    </>
  )
}
