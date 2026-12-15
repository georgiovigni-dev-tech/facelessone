import { Suspense } from "react"
import { notFound, redirect } from "next/navigation"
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
  // Seul le super admin entraîne le modèle : pour les autres, la page n'existe pas.
  if (compte.role !== "admin") notFound()
  const { active } = await chainesDuCompte(compte)
  if (!active) return null
  return <References chaine={active.nom} lots={active.dossierReferences ? listerLots(espaceDe(compte), active.dossierReferences) : []} />
}

export default function PageReferences() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
