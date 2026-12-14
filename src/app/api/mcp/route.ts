import { compteParCle } from "@/lib/cle-api"
import { accesParJetonOauth, origineDe, PORTEES } from "@/lib/oauth"
import { repondreMcp } from "@/lib/mcp/repondre"

/**
 * Le point d'entrée public du serveur MCP : /api/mcp
 *
 * C'est la seule adresse à coller dans un agent. Sans jeton, on répond 401 avec l'en-tête
 * « WWW-Authenticate » qui désigne le document de découverte : l'agent y lit où envoyer la
 * personne, s'enregistre tout seul, ouvre son navigateur, et revient avec un jeton.
 *
 * Trois façons d'être reconnu, par ordre de préférence :
 * 1. Jeton OAuth (ce flux) — l'agent ne garde aucun secret durable, et l'utilisateur voit
 *    et retire l'accès quand il veut.
 * 2. URL personnelle /api/mcp/<jeton> — pour les agents qui ne savent pas faire OAuth.
 * 3. Ancienne clé « Authorization: Bearer fo_live_… » — compatibilité.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, WWW-Authenticate",
  "Access-Control-Max-Age": "86400",
}

/** Le 401 qui déclenche l'authentification chez l'agent (RFC 9728 § 5.1). */
function demanderAutorisation(req: Request) {
  const origine = origineDe(req)
  return Response.json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32001,
        message: "Autorisation requise. Votre agent doit ouvrir la page d'autorisation Faceless One ; "
          + "si vous voyez ce message tel quel, c'est que l'agent ne gère pas OAuth : utilisez votre URL "
          + "personnelle, visible dans le tableau de bord, page « Agents IA ».",
      },
      id: null,
    },
    {
      status: 401,
      headers: {
        ...CORS,
        "Cache-Control": "no-store",
        "WWW-Authenticate":
          `Bearer realm="faceless-one", resource_metadata="${origine}/.well-known/oauth-protected-resource", scope="${PORTEES.join(" ")}"`,
      },
    },
  )
}

async function traiter(req: Request) {
  const entete = req.headers.get("authorization")

  // 1. Jeton OAuth : on sait aussi ce que l'utilisateur a autorisé.
  const oauth = await accesParJetonOauth(entete)
  if (oauth) return repondreMcp(req, oauth.compte, oauth.portees)

  // 2. Ancienne clé API, encore acceptée. Elle vaut tous les droits.
  const parCle = await compteParCle(entete)
  if (parCle) return repondreMcp(req, parCle, [...PORTEES])

  return demanderAutorisation(req)
}

export const POST = traiter
export const GET = traiter
export const DELETE = traiter

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}
