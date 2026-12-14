import "server-only"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { creerServeurMcp } from "@/lib/mcp/serveur"
import type { CompteMcp } from "@/lib/acces-mcp"
import type { Portee } from "@/lib/oauth"
import { delaiLisible, verifierAppelMcp } from "@/lib/limites"

/**
 * Branche un agent MCP sur le serveur Faceless One, au nom d'un compte identifié.
 * `portees` dit ce que l'utilisateur a autorisé : les outils hors de ce périmètre ne sont
 * même pas présentés à l'agent.
 */
export async function repondreMcp(req: Request, compte: CompteMcp, portees: Portee[]) {
  // Serveur sans session : pas de flux d'écoute (GET) ni de session à fermer (DELETE).
  // La norme MCP demande alors un 405. Sans ça, le GET restait ouvert jusqu'au délai
  // maximal de la fonction, à chaque branchement d'agent.
  if (req.method === "GET" || req.method === "DELETE") {
    return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } })
  }
  // Limite d'appels par minute (429 + Retry-After + RateLimit-*). Le super admin et les
  // comptes « Illimité » n'y sont pas soumis.
  const verdict = await verifierAppelMcp(compte)
  if (!verdict.ok) {
    return Response.json(
      {
        jsonrpc: "2.0",
        error: { code: -32029, message: `Trop d'appels : ${verdict.limite} par minute au maximum. Réessaie ${delaiLisible(verdict.reessayerDans)}.` },
        id: null,
      },
      { status: 429, headers: { ...verdict.entetes, "Cache-Control": "no-store" } },
    )
  }
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  const serveur = creerServeurMcp(compte, portees)
  await serveur.connect(transport)
  const reponse = await transport.handleRequest(req)
  for (const [k, v] of Object.entries(verdict.entetes)) reponse.headers.set(k, v)
  return reponse
}

/** Réponse JSON-RPC de refus, quand l'URL ou la clé ne désigne aucun compte approuvé. */
export function refusMcp(message: string) {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32001, message }, id: null },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  )
}
