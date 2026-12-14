import { NextResponse } from "next/server"
import { confirmerPaiementFedapay, signatureFedapayValide } from "@/lib/fedapay"

/**
 * Webhook FedaPay (Paramètres → Webhooks : https://<site>/api/webhooks/fedapay).
 * Signature fausse → 403. Le corps ne sert qu'à trouver la transaction : son état est redemandé à FedaPay.
 */
export async function POST(req: Request) {
  const corps = await req.text()
  if (!(await signatureFedapayValide(corps, req.headers.get("x-fedapay-signature")))) {
    return NextResponse.json({ erreur: "signature invalide" }, { status: 403 })
  }
  const j = JSON.parse(corps || "{}") as { name?: string; entity?: { id?: number | string } }
  if (j.name?.startsWith("transaction.") && j.entity?.id) {
    try { await confirmerPaiementFedapay({ fedapayId: String(j.entity.id) }) } catch (e) {
      console.error("[webhook fedapay]", e)
      return NextResponse.json({ erreur: "réessayer" }, { status: 500 })
    }
  }
  return NextResponse.json({ ok: true })
}
