import "server-only"
import crypto from "node:crypto"
import { and, eq, ne } from "drizzle-orm"
import { db, paiements } from "@/db"
import { secrets } from "@/lib/secrets"
import { crediter } from "@/lib/credits"
import { OFFRES } from "@/lib/tarifs"
import { noter } from "@/lib/journal"

/**
 * Paiement par FedaPay (https://docs.fedapay.com) : Mobile Money et cartes, en francs CFA (XOF).
 *
 * Déroulé : ligne `paiements` → transaction FedaPay → jeton → page de paiement. Le client revient
 * sur /api/paiements/retour et FedaPay appelle /api/webhooks/fedapay. Les deux passent par
 * `confirmerPaiementFedapay`, qui redemande l'état à FedaPay et ne crédite qu'une fois.
 *
 * Clés : FEDAPAY_SECRET_KEY (sk_sandbox_… = test, sk_live_… = réel), FEDAPAY_WEBHOOK_SECRET.
 */
export const DEVISE_FEDAPAY = "XOF"

async function acces() {
  const { FEDAPAY_SECRET_KEY } = await secrets("FEDAPAY_SECRET_KEY")
  if (!FEDAPAY_SECRET_KEY) throw new Error("Paiement indisponible : la clé FedaPay n'est pas posée.")
  const api = FEDAPAY_SECRET_KEY.startsWith("sk_live_") ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1"
  return { api, entetes: { Authorization: `Bearer ${FEDAPAY_SECRET_KEY}`, "Content-Type": "application/json", Accept: "application/json" } }
}

/** Prix en FCFA d'une offre payante. null = offre non vendable ici. */
export function tarifFcfa(offre: string, periode: string) {
  const o = OFFRES.find((x) => x.id === offre)
  if (!o || !o.mensuelXof || !o.credits) return null
  const annuel = periode === "annuel"
  return { offre: o.id, nom: o.nom, periode: annuel ? "annuel" : "mensuel", montant: annuel ? o.mensuelXof * 10 : o.mensuelXof, credits: annuel ? o.credits * 12 : o.credits }
}

type Transaction = { id?: number | string; status?: string; amount?: number }
const transactionDe = (j: unknown) => (j as { "v1/transaction"?: Transaction } | null)?.["v1/transaction"]

export async function ouvrirPaiementFedapay(compte: { id: string; nom: string | null; email: string }, offre: string, periode: string, origine: string) {
  const t = tarifFcfa(offre, periode)
  if (!t) throw new Error("Offre inconnue.")
  const { api, entetes } = await acces()
  const [p] = await db.insert(paiements).values({
    compteId: compte.id, offre: t.offre, periode: t.periode, montant: t.montant, devise: DEVISE_FEDAPAY, credits: t.credits, fournisseur: "fedapay",
  }).returning({ id: paiements.id })
  const echec = async (m: string) => {
    await db.update(paiements).set({ statut: "echoue" }).where(eq(paiements.id, p.id))
    throw new Error(`FedaPay refuse le paiement : ${m}`)
  }
  const [prenom, ...reste] = (compte.nom ?? compte.email.split("@")[0]).trim().split(/\s+/)
  const r = await fetch(`${api}/transactions`, {
    method: "POST", headers: entetes,
    body: JSON.stringify({
      description: `Faceless One — offre ${t.nom} (${t.periode}) : ${t.credits} crédits`,
      amount: t.montant, currency: { iso: DEVISE_FEDAPAY },
      callback_url: `${origine}/api/paiements/retour?paiement=${p.id}`,
      customer: { firstname: prenom || "Client", lastname: reste.join(" ") || prenom || "Client", email: compte.email },
      custom_metadata: { paiement: p.id, compte: compte.id },
    }),
  })
  const j = await r.json().catch(() => null) as { message?: string } | null
  const tr = transactionDe(j)
  if (!r.ok || !tr?.id) return echec(j?.message ?? `HTTP ${r.status}`)
  await db.update(paiements).set({ fedapayId: String(tr.id) }).where(eq(paiements.id, p.id))

  const rj = await fetch(`${api}/transactions/${tr.id}/token`, { method: "POST", headers: entetes })
  const jeton = await rj.json().catch(() => null) as { url?: string; message?: string } | null
  if (!rj.ok || !jeton?.url) return echec(jeton?.message ?? `HTTP ${rj.status}`)
  return jeton.url
}

/** Redemande l'état à FedaPay et crédite une seule fois. Rend « reussi », « en-attente » ou « echoue ». */
export async function confirmerPaiementFedapay(par: { id?: string; fedapayId?: string }) {
  const [p] = await db.select().from(paiements)
    .where(par.id ? eq(paiements.id, par.id) : eq(paiements.fedapayId, par.fedapayId ?? ""))
  if (!p?.fedapayId) return "echoue" as const
  if (p.statut === "reussi") return "reussi" as const

  const { api, entetes } = await acces()
  const r = await fetch(`${api}/transactions/${encodeURIComponent(p.fedapayId)}`, { headers: entetes })
  const tr = transactionDe(await r.json().catch(() => null))
  const statut = tr?.status
  if (statut && ["declined", "canceled", "cancelled", "expired", "refunded"].includes(statut)) {
    await db.update(paiements).set({ statut: "echoue" }).where(and(eq(paiements.id, p.id), eq(paiements.statut, "en-attente")))
    return "echoue" as const
  }
  if (statut !== "approved" && statut !== "transferred") return "en-attente" as const

  // Le montant payé doit être celui demandé : sinon on ne crédite rien.
  if (Number(tr?.amount) !== p.montant) {
    await noter(p.compteId, "paiement.ecart", { paiement: p.id, attendu: `${p.montant} ${p.devise}`, recu: `${tr?.amount}` })
    return "en-attente" as const
  }
  const [pris] = await db.update(paiements).set({ statut: "reussi", payeLe: new Date() })
    .where(and(eq(paiements.id, p.id), ne(paiements.statut, "reussi"))).returning({ id: paiements.id })
  if (!pris) return "reussi" as const
  await crediter(p.compteId, p.credits, { motif: "achat", detail: `Offre ${p.offre} (${p.periode}) · FedaPay ${p.fedapayId}` })
  await noter(p.compteId, "paiement.reussi", { paiement: p.id, offre: p.offre, periode: p.periode, montant: p.montant, credits: p.credits })
  return "reussi" as const
}

/** En-tête X-FEDAPAY-SIGNATURE « t=<horodatage>,s=<hmac> » : HMAC-SHA256 de « t.corps », 5 min de tolérance. */
export async function signatureFedapayValide(corps: string, entete: string | null) {
  const { FEDAPAY_WEBHOOK_SECRET } = await secrets("FEDAPAY_WEBHOOK_SECRET")
  if (!FEDAPAY_WEBHOOK_SECRET || !entete) return false
  const parts = Object.fromEntries(entete.split(",").map((x) => x.trim().split("=") as [string, string]))
  const t = parts.t, s = parts.s
  if (!t || !s || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false
  const attendu = crypto.createHmac("sha256", FEDAPAY_WEBHOOK_SECRET).update(`${t}.${corps}`).digest("hex")
  const a = Buffer.from(attendu), b = Buffer.from(s)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
