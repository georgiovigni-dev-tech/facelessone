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
      autorises={regrouper(accords)}
    />
  )
}

/**
 * Un même agent (Claude, par exemple) s'enregistre à nouveau à chaque connexion : autant de
 * clients OAuth que de connexions. On l'affiche une seule fois, par nom, avec tous ses accès réunis ;
 * « Retirer l'accès » les retire tous d'un coup.
 */
function regrouper(accords: Awaited<ReturnType<typeof accordsDuCompte>>) {
  const parNom = new Map<string, { ids: string[]; nom: string; siteUri: string | null; portees: Set<string>; le: Date }>()
  for (const a of accords) {
    const cle = a.nom.trim().toLowerCase()
    const g = parNom.get(cle)
    if (!g) { parNom.set(cle, { ids: [a.clientOauthId], nom: a.nom.trim(), siteUri: a.siteUri, portees: new Set(a.portees as string[]), le: a.accordeLe }); continue }
    g.ids.push(a.clientOauthId)
    for (const x of a.portees as string[]) g.portees.add(x)
    g.siteUri ??= a.siteUri
    if (a.accordeLe < g.le) g.le = a.accordeLe          // date de la toute première autorisation
  }
  return [...parNom.values()].map((g) => ({ ids: g.ids, nom: g.nom, siteUri: g.siteUri, portees: [...g.portees], le: g.le.toISOString() }))
}

export default function PageAgents() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
