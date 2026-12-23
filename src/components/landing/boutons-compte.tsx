"use client"

import { useSyncExternalStore } from "react"
import Link from "@/components/landing/lien"
import { useAuth } from "@clerk/nextjs"

/**
 * Connecté ou non, sans attendre le chargement de Clerk : le cookie « __client_uat », posé par
 * Clerk sur notre domaine, vaut 0 hors connexion et une date sinon. Il se lit dès l'affichage.
 * Le cookie décide tout de suite, dans les deux sens : sur une connexion lente, le script de
 * Clerk peut mettre longtemps à arriver, et le menu restait vide. Absent ou à 0 = pas connecté.
 * Dès que Clerk est chargé, c'est sa réponse qui fait foi. Côté serveur : « inconnu ».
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
  return cookie
}

const PLEIN = "flex h-11 items-center rounded-[4px] bg-primary px-3.5 text-[14px] font-medium tracking-[-0.03em] text-primary-foreground transition-colors hover:bg-primary/85 sm:h-9"

/** Les boutons de droite de l'en-tête public. Connecté : un seul bouton « Tableau de bord ». */
export function BoutonsCompte() {
  const etat = useConnecte()
  // Place réservée, invisible, le temps de savoir : la barre ne saute pas.
  if (etat === "inconnu") return <span aria-hidden className="h-9 w-[132px]" />
  if (etat === "oui") return <Link href="/tableau-de-bord" className={PLEIN}>Tableau de bord</Link>
  return (
    <>
      <Link href="/connexion" className="hidden h-9 items-center rounded-[4px] bg-foreground/10 px-3 text-[14px] font-medium tracking-[-0.03em] text-foreground transition-colors hover:bg-foreground/15 dark:bg-foreground/20 dark:hover:bg-foreground/30 sm:flex">Se connecter</Link>
      <Link href="/inscription" className={PLEIN}>Commencer</Link>
    </>
  )
}
