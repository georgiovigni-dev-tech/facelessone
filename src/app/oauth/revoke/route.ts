import { createHash } from "node:crypto"
import { and, eq, isNull } from "drizzle-orm"
import { db, jetonsOauth } from "@/db"
import { ENTETES_PUBLIQUES, clientParId } from "@/lib/oauth"

/**
 * RFC 7009 — révocation. L'agent rend son jeton quand l'utilisateur le débranche.
 * La norme impose de répondre 200 même si le jeton était déjà inconnu : une réponse
 * différente révélerait quels jetons existent.
 */

const ENTETES = { ...ENTETES_PUBLIQUES, "Cache-Control": "no-store", "Access-Control-Allow-Methods": "POST, OPTIONS" }

export async function POST(req: Request) {
  const f = await req.formData().catch(() => null)
  const jeton = String(f?.get("token") ?? "")
  const clientId = String(f?.get("client_id") ?? "")

  if (jeton && clientId) {
    const client = await clientParId(clientId)
    if (client) {
      await db.update(jetonsOauth).set({ revoqueLe: new Date() }).where(and(
        eq(jetonsOauth.empreinte, createHash("sha256").update(jeton).digest("hex")),
        eq(jetonsOauth.clientOauthId, client.id),
        isNull(jetonsOauth.revoqueLe),
      ))
    }
  }
  return new Response(null, { status: 200, headers: ENTETES })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: ENTETES })
}
