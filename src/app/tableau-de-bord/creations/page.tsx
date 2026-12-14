import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte, creationsDe, formatsDe, videosDe } from "@/lib/studio"
import { Creations } from "./creations"

export const metadata = { title: "Mes créations · Faceless One" }

async function Contenu() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { active } = await chainesDuCompte(compte)
  if (!active) return null
  const formats = await formatsDe(active.id)
  const [creations, videos] = await Promise.all([creationsDe(compte, active.id, formats), videosDe(compte, active.id, formats)])
  return <Creations chaine={active.nom} creations={creations} videos={videos} />
}

export default function PageCreations() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
