import { Suspense } from "react"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { jetonMcpDuCompte } from "@/lib/acces-mcp"
import { accordsDuCompte } from "@/lib/oauth"
import { Agents } from "./agents"

export const metadata = { title: "Agents IA · Faceless One" }

async function Contenu() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const h = await headers()

  // L'URL de secours : le jeton est créé au premier passage, il n'y a rien à cliquer.
  // Les deux lectures sont indépendantes : elles partent ensemble (base à ~195 ms).
  const [jeton, accords] = await Promise.all([
    jetonMcpDuCompte(compte.id),
    accordsDuCompte(compte.id),
  ])
  const base = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`

  return (
    <Agents
      urlPublique={`${base}/api/mcp`}
      urlMcp={`${base}/api/mcp/${jeton}`}
      autorises={accords.map((a) => ({
        id: a.clientOauthId, nom: a.nom, siteUri: a.siteUri,
        portees: a.portees as string[], le: a.accordeLe.toISOString(),
      }))}
    />
  )
}

export default function PageAgents() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
