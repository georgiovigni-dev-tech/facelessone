import { ENTETES_PUBLIQUES, metadonnees, origineDe } from "@/lib/oauth"

/**
 * RFC 9728 — « métadonnées de la ressource protégée ».
 * C'est le premier document que l'agent va lire : le 401 de /api/mcp le lui indique.
 * Le chemin attrape aussi /.well-known/oauth-protected-resource/api/mcp, que certains
 * agents demandent à la place de la racine.
 */
export async function GET(req: Request) {
  return Response.json(metadonnees(origineDe(req)).ressourceProtegee, { headers: ENTETES_PUBLIQUES })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: ENTETES_PUBLIQUES })
}
