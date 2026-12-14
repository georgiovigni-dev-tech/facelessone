import { Suspense } from "react"
import { redirect } from "next/navigation"
import { Clock } from "lucide-react"
import { CadreAuth, PHOTOS_AUTH } from "@/components/auth/cadre-auth"
import { compteClerk } from "@/lib/session"
import { BoutonDeconnexion } from "@/components/auth/deconnexion"

export const metadata = { title: "Compte en attente · Faceless One" }

/**
 * Écran à part pour un compte connecté (Clerk) mais pas encore approuvé.
 * Approuvé : direction le studio. Sans session : direction la connexion.
 */
async function Contenu() {
  const compte = await compteClerk()
  if (!compte) redirect("/connexion")
  if (!compte.bienvenueLe) redirect("/bienvenue")
  if (compte.statut === "actif") redirect("/tableau-de-bord")
  const attente = compte.statut === "en-attente"
  const suspendu = compte.statut === "suspendu"
  return (
    <>
      <span className="grid size-12 place-items-center rounded-2xl bg-[#f3f4f6]"><Clock className="size-6 text-[#242424]" /></span>
      <h1 className="mt-6 text-[2rem] leading-[1.12] font-semibold tracking-[-0.04em]">
        {attente ? "Compte en attente de validation" : suspendu ? "Compte suspendu" : "Accès non accordé"}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-[#676b75]">
        {attente
          ? "Vous aurez accès lorsque votre compte sera validé."
          : suspendu
            ? "L'accès à votre compte est suspendu. Contactez-nous si vous pensez qu'il s'agit d'une erreur."
            : "Contactez-nous si vous pensez qu'il s'agit d'une erreur."}
      </p>
      <div className="mt-8"><BoutonDeconnexion className="h-11 rounded-[12px] border bg-white px-5 text-[15px] font-medium text-[#242424] hover:bg-[#f9fafb]" /></div>
    </>
  )
}

export default function PageCompteEnAttente() {
  return (
    <CadreAuth photo={PHOTOS_AUTH.connexion}>
      <Suspense fallback={<div className="h-60" />}>
        <Contenu />
      </Suspense>
    </CadreAuth>
  )
}
