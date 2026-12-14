import { ENTETES_PUBLIQUES, metadonnees, origineDe } from "@/lib/oauth"

/**
 * RFC 8414 — « métadonnées du serveur d'autorisation ».
 * Dit à l'agent où envoyer la personne, où échanger le code, et comment s'enregistrer
 * tout seul. C'est ce document qui rend le simple collage d'URL suffisant.
 */
export async function GET(req: Request) {
  return Response.json(metadonnees(origineDe(req)).serveurAutorisation, { headers: ENTETES_PUBLIQUES })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: ENTETES_PUBLIQUES })
}
