import "server-only"
import crypto from "node:crypto"
import { and, eq, ne } from "drizzle-orm"
import { db, paiements } from "@/db"
import { secrets } from "@/lib/secrets"
import { activerOffre } from "@/lib/credits"
import { reglagesOffres } from "@/lib/offres"
import { noter } from "@/lib/journal"

/**
 * Paiement par Moneroo (https://docs.moneroo.io) : Mobile Money, cartes, en paiement unique.
 *
 * Déroulé : on crée la ligne `paiements` → Moneroo rend une page de paiement → le client
 * revient sur /api/paiements/retour ET Moneroo appelle /api/webhooks/moneroo. Les deux
 * passent par `confirmerPaiement`, qui redemande l'état à Moneroo (on ne croit jamais
 * l'URL ni le corps du webhook) et ne crédite qu'une fois.
 *
 * Clés (console /admin/cles ou .env) : MONEROO_SECRET_KEY, MONEROO_WEBHOOK_SECRET.
 */
export { CLES_MONEROO } from "@/lib/ia/fournisseurs"
const API = "https://api.moneroo.io/v1"
export const DEVISE = "USD"

/** Prix et crédits d'une offre payante. null = offre non vendable ici (gratuite ou sur devis). */
export async function tarifDe(offre: string, periode: string) {
  const o = (await reglagesOffres()).find((x) => x.id === offre)
  if (!o || !o.mensuel || !o.credits) return null
  const annuel = periode === "annuel"
  // `credits` = la réserve de l'offre par période ; la recharge suit ensuite le rythme réglé.
  return { offre: o.id, nom: o.nom, periode: annuel ? "annuel" : "mensuel", montant: annuel ? o.mensuel * 10 : o.mensuel, credits: o.credits }
}

async function cle() {
  const { MONEROO_SECRET_KEY } = await secrets("MONEROO_SECRET_KEY")
  if (!MONEROO_SECRET_KEY) throw new Error("Paiement indisponible : la clé Moneroo n'est pas posée.")
  return MONEROO_SECRET_KEY
}

/** Crée le paiement chez Moneroo et rend l'adresse de la page de paiement. */
export async function ouvrirPaiement(compte: { id: string; nom: string | null; email: string }, offre: string, periode: string, origine: string) {
  const t = await tarifDe(offre, periode)
  if (!t) throw new Error("Offre inconnue.")
  const [p] = await db.insert(paiements).values({
    compteId: compte.id, offre: t.offre, periode: t.periode, montant: t.montant, devise: DEVISE, credits: t.credits,
  }).returning({ id: paiements.id })
  const [prenom, ...reste] = (compte.nom ?? compte.email.split("@")[0]).trim().split(/\s+/)
  const r = await fetch(`${API}/payments/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await cle()}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      amount: t.montant, currency: DEVISE,
      description: `Faceless One — offre ${t.nom} (${t.periode})`,
      return_url: `${origine}/api/paiements/retour?paiement=${p.id}`,
      customer: { email: compte.email, first_name: prenom || "Client", last_name: reste.join(" ") || prenom || "Client" },
      metadata: { paiement: p.id, compte: compte.id },
    }),
  })
  const j = await r.json().catch(() => null) as { message?: string; data?: { id?: string; checkout_url?: string } } | null
  if (!r.ok || !j?.data?.checkout_url || !j.data.id) {
    await db.update(paiements).set({ statut: "echoue" }).where(eq(paiements.id, p.id))
    throw new Error(`Moneroo refuse le paiement : ${j?.message ?? `HTTP ${r.status}`}`)
  }
  await db.update(paiements).set({ monerooId: j.data.id }).where(eq(paiements.id, p.id))
  return j.data.checkout_url
}

/**
 * Redemande l'état à Moneroo et crédite une seule fois.
 * Rend « reussi », « en-attente » ou « echoue ».
 */
export async function confirmerPaiement(par: { id?: string; monerooId?: string }) {
  const [p] = await db.select().from(paiements)
    .where(par.id ? eq(paiements.id, par.id) : eq(paiements.monerooId, par.monerooId ?? ""))
  if (!p?.monerooId) return "echoue" as const
  if (p.statut === "reussi") return "reussi" as const

  const r = await fetch(`${API}/payments/${encodeURIComponent(p.monerooId)}/verify`, {
    headers: { Authorization: `Bearer ${await cle()}`, Accept: "application/json" },
  })
  const j = await r.json().catch(() => null) as { data?: { status?: string; amount?: number; currency?: { code?: string } | string } } | null
  const statut = j?.data?.status
  if (statut === "failed" || statut === "cancelled") {
    await db.update(paiements).set({ statut: "echoue" }).where(and(eq(paiements.id, p.id), eq(paiements.statut, "en-attente")))
    return "echoue" as const
  }
  if (statut !== "success") return "en-attente" as const

  // Le montant payé doit être celui demandé : sinon on ne crédite rien.
  const devise = typeof j?.data?.currency === "string" ? j.data.currency : j?.data?.currency?.code
  if (Number(j?.data?.amount) !== p.montant || (devise && devise !== p.devise)) {
    await noter(p.compteId, "paiement.ecart", { paiement: p.id, attendu: `${p.montant} ${p.devise}`, recu: `${j?.data?.amount} ${devise}` })
    return "en-attente" as const
  }

  // Une seule requête passe de « en-attente » à « reussi » : l'autre ne trouve plus rien.
  const [pris] = await db.update(paiements).set({ statut: "reussi", payeLe: new Date() })
    .where(and(eq(paiements.id, p.id), ne(paiements.statut, "reussi"))).returning({ id: paiements.id })
  if (!pris) return "reussi" as const
  await activerOffre(p.compteId, p.offre, p.periode)
  await noter(p.compteId, "paiement.reussi", { paiement: p.id, offre: p.offre, periode: p.periode, montant: p.montant, credits: p.credits })
  return "reussi" as const
}

/** Signature du webhook : HMAC-SHA256 du corps brut, en hexadécimal, en-tête X-Moneroo-Signature. */
export async function signatureValide(corps: string, signature: string | null) {
  const { MONEROO_WEBHOOK_SECRET } = await secrets("MONEROO_WEBHOOK_SECRET")
  if (!MONEROO_WEBHOOK_SECRET || !signature) return false
  const attendu = crypto.createHmac("sha256", MONEROO_WEBHOOK_SECRET).update(corps).digest("hex")
  const a = Buffer.from(attendu), b = Buffer.from(signature.trim())
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
