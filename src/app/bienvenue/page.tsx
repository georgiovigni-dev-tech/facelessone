import { Suspense } from "react"
import { redirect } from "next/navigation"
import { CadreAuth, PHOTOS_AUTH } from "@/components/auth/cadre-auth"
import { compteClerk } from "@/lib/session"
import { Questionnaire } from "./questionnaire"

export const metadata = { title: "Bienvenue · Faceless One" }

/** Vérifié côté serveur avant tout affichage : sans session → connexion ; déjà fait → suite. */
async function Contenu() {
  const compte = await compteClerk()
  if (!compte) redirect("/connexion")
  if (compte.bienvenueLe) redirect("/entrer")
  return <Questionnaire />
}

export default function PageBienvenue() {
  return (
    <CadreAuth photo={PHOTOS_AUTH.connexion}>
      <Suspense fallback={<div className="h-80" />}>
        <Contenu />
      </Suspense>
    </CadreAuth>
  )
}
