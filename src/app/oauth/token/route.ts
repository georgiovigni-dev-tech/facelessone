import { ENTETES_PUBLIQUES, clientParId, consommerCode, creerJetons, rafraichirJeton } from "@/lib/oauth"

/**
 * Échange du code contre un jeton (OAuth 2.1, client public + PKCE).
 * Deux usages : « authorization_code » au premier branchement, « refresh_token » ensuite.
 */

const ENTETES = { ...ENTETES_PUBLIQUES, "Cache-Control": "no-store", "Access-Control-Allow-Methods": "POST, OPTIONS" }

const refus = (erreur: string, description: string, statut = 400) =>
  Response.json({ error: erreur, error_description: description }, { status: statut, headers: ENTETES })

/** Le point d'échange accepte le format standard (formulaire) et le JSON, par tolérance. */
async function champs(req: Request): Promise<Record<string, string>> {
  const type = req.headers.get("content-type") ?? ""
  if (type.includes("application/json")) {
    const j = await req.json().catch(() => ({}))
    return Object.fromEntries(Object.entries(j as Record<string, unknown>).map(([k, v]) => [k, String(v ?? "")]))
  }
  const f = await req.formData().catch(() => null)
  const a: Record<string, string> = f ? Object.fromEntries([...f.entries()].map(([k, v]) => [k, String(v)])) : {}
  // Certains agents mettent leur client_id dans « Authorization: Basic », même sans secret.
  if (!a.client_id) {
    const basic = req.headers.get("authorization")?.match(/^Basic\s+(.+)$/i)?.[1]
    if (basic) {
      try { a.client_id = decodeURIComponent(Buffer.from(basic, "base64").toString("utf8").split(":")[0]) } catch {}
    }
  }
  return a
}

export async function POST(req: Request) {
  const a = await champs(req)

  const client = await clientParId(a.client_id)
  if (!client) return refus("invalid_client", "client_id inconnu.", 401)

  if (a.grant_type === "authorization_code") {
    if (!a.code) return refus("invalid_request", "code manquant.")
    if (!a.redirect_uri) return refus("invalid_request", "redirect_uri manquant.")
    // PKCE obligatoire : sans vérifieur, l'échange n'a aucune preuve d'origine.
    if (!a.code_verifier) return refus("invalid_request", "code_verifier manquant (PKCE obligatoire).")

    const r = await consommerCode({
      code: a.code, clientOauthId: client.id,
      redirection: a.redirect_uri, verifieur: a.code_verifier,
    })
    if ("erreur" in r) return refus(r.erreur, r.description)

    return Response.json(
      await creerJetons({ clientOauthId: client.id, compteId: r.compteId, portees: r.portees, ressource: r.ressource }),
      { headers: ENTETES },
    )
  }

  if (a.grant_type === "refresh_token") {
    if (!a.refresh_token) return refus("invalid_request", "refresh_token manquant.")
    const r = await rafraichirJeton({ jeton: a.refresh_token, clientOauthId: client.id })
    if ("erreur" in r) return refus(r.erreur, r.description)
    return Response.json(r, { headers: ENTETES })
  }

  return refus("unsupported_grant_type", "Attendu « authorization_code » ou « refresh_token ».")
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: ENTETES })
}
