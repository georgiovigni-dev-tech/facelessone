import { NextResponse } from "next/server"
import { confirmerPaiement, signatureValide } from "@/lib/moneroo"

/**
 * Webhook Moneroo (Développeurs → Webhooks : https://<site>/api/webhooks/moneroo).
 * Signature fausse → 403. Le corps ne sert qu'à trouver le paiement : son état est
 * redemandé à Moneroo. Toujours 200 ensuite, sinon Moneroo réessaie (3 fois, toutes les 10 min).
 */
export async function POST(req: Request) {
  const corps = await req.text()
  if (!(await signatureValide(corps, req.headers.get("x-moneroo-signature")))) {
    return NextResponse.json({ erreur: "signature invalide" }, { status: 403 })
  }
  const j = JSON.parse(corps || "{}") as { event?: string; data?: { id?: string } }
  if (j.event?.startsWith("payment.") && j.data?.id) {
    try { await confirmerPaiement({ monerooId: j.data.id }) } catch (e) {
      console.error("[webhook moneroo]", e)
      return NextResponse.json({ erreur: "réessayer" }, { status: 500 })
    }
  }
  return NextResponse.json({ ok: true })
}
