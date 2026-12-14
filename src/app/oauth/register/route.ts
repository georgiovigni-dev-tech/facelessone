import { and, count, gte } from "drizzle-orm"
import { db, clientsOauth } from "@/db"
import { ENTETES_PUBLIQUES, enregistrerClient, redirectionAcceptable } from "@/lib/oauth"

/**
 * RFC 7591 — enregistrement dynamique.
 * L'agent se déclare lui-même : c'est ce qui permet à la personne de ne rien configurer.
 * Client « public » : on ne délivre aucun secret, PKCE protège l'échange du code.
 */

const ENTETES = { ...ENTETES_PUBLIQUES, "Cache-Control": "no-store", "Access-Control-Allow-Methods": "POST, OPTIONS" }

const refus = (erreur: string, description: string, statut = 400) =>
  Response.json({ error: erreur, error_description: description }, { status: statut, headers: ENTETES })

export async function POST(req: Request) {
  let corps: Record<string, unknown>
  try { corps = await req.json() } catch { return refus("invalid_client_metadata", "Corps JSON attendu.") }

  const redirections = Array.isArray(corps.redirect_uris) ? corps.redirect_uris.filter((u): u is string => typeof u === "string") : []
  if (!redirections.length) return refus("invalid_redirect_uri", "redirect_uris est obligatoire.")

  const mauvaise = redirections.find((u) => !redirectionAcceptable(u))
  if (mauvaise) {
    return refus("invalid_redirect_uri", `Adresse de retour refusée : ${mauvaise}. Attendu https, http://localhost ou un schéma applicatif.`)
  }

  // Garde-fou : l'enregistrement est ouvert par nécessité, mais la table ne doit pas
  // pouvoir grossir sans fin si quelqu'un l'appelle en boucle.
  const [{ n }] = await db.select({ n: count() }).from(clientsOauth)
    .where(and(gte(clientsOauth.creeLe, new Date(Date.now() - 3_600_000))))
  if (n >= 60) return refus("temporarily_unavailable", "Trop d'enregistrements récents. Réessayez dans une heure.", 429)

  const c = await enregistrerClient({
    nom: typeof corps.client_name === "string" ? corps.client_name : undefined,
    redirections,
    siteUri: typeof corps.client_uri === "string" ? corps.client_uri : undefined,
    logoUri: typeof corps.logo_uri === "string" ? corps.logo_uri : undefined,
  })
  if (!c) return refus("invalid_redirect_uri", "Aucune adresse de retour utilisable.")

  return Response.json({
    client_id: c.clientId,
    client_id_issued_at: Math.floor(c.creeLe.getTime() / 1000),
    client_name: c.nom,
    redirect_uris: c.redirections,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  }, { status: 201, headers: ENTETES })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: ENTETES })
}
