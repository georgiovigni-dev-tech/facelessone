"use client"

import Link from "next/link"
import { useAuth } from "@clerk/nextjs"

/**
 * Les boutons de droite de l'en-tête public. Connecté : un seul bouton « Tableau de bord ».
 * Lu côté navigateur (Clerk) : la page reste statique et rapide pour tout le monde.
 */
export function BoutonsCompte() {
  const { isSignedIn } = useAuth({ treatPendingAsSignedOut: false })
  if (isSignedIn) {
    return <Link href="/tableau-de-bord" className="flex h-9 items-center rounded-[10px] bg-[#242424] px-3.5 text-[14px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#3a3a3a]">Tableau de bord</Link>
  }
  return (
    <>
      <Link href="/connexion" className="hidden h-9 items-center rounded-[10px] px-3 text-[14px] font-medium text-[#242424] hover:bg-white sm:flex">Se connecter</Link>
      <Link href="/inscription" className="flex h-9 items-center rounded-[10px] bg-[#242424] px-3.5 text-[14px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#3a3a3a]">Commencer</Link>
    </>
  )
}
