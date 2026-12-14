import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte } from "@/lib/studio"
import { espaceDe, listerLots } from "@/lib/atelier"
import { References } from "./references"

export const metadata = { title: "Références · Faceless One" }

async function Contenu() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { active } = await chainesDuCompte(compte)
  if (!active) return null
  return <References chaine={active.nom} lots={active.dossierReferences ? listerLots(espaceDe(compte), active.dossierReferences) : []} />
}

export default function PageReferences() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
