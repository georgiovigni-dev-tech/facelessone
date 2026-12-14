import "server-only"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { creerServeurMcp } from "@/lib/mcp/serveur"
import type { CompteMcp } from "@/lib/acces-mcp"
import type { Portee } from "@/lib/oauth"

/**
 * Branche un agent MCP sur le serveur Faceless One, au nom d'un compte identifié.
 * `portees` dit ce que l'utilisateur a autorisé : les outils hors de ce périmètre ne sont
 * même pas présentés à l'agent.
 */
export async function repondreMcp(req: Request, compte: CompteMcp, portees: Portee[]) {
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  const serveur = creerServeurMcp(compte, portees)
  await serveur.connect(transport)
  return transport.handleRequest(req)
}

/** Réponse JSON-RPC de refus, quand l'URL ou la clé ne désigne aucun compte approuvé. */
export function refusMcp(message: string) {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32001, message }, id: null },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  )
}
