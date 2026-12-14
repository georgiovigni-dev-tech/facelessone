import "server-only"
import { eq } from "drizzle-orm"
import { db, paiements } from "@/db"
import { secrets } from "@/lib/secrets"
import { CLE_PAIEMENTS_ACTIFS } from "@/lib/ia/fournisseurs"

/**
 * Les agrégateurs de paiement. Pour en ajouter un : une entrée ici, un fichier
 * src/lib/<id>.ts (ouvrir + confirmer), ses clés dans fournisseurs.ts, une section dans /admin/cles.
 */
export const AGREGATEURS = [
  { id: "moneroo", nom: "Moneroo", detail: "Mobile Money et cartes, plusieurs pays d'Afrique", cle: "MONEROO_SECRET_KEY" },
  { id: "fedapay", nom: "FedaPay", detail: "Mobile Money et cartes, en francs CFA", cle: "FEDAPAY_SECRET_KEY" },
] as const
export type IdAgregateur = (typeof AGREGATEURS)[number]["id"]

/** Ceux que le super admin a laissés allumés ET qui ont une clé. Une lecture groupée. */
export async function agregateursActifs() {
  const s = await secrets(CLE_PAIEMENTS_ACTIFS, ...AGREGATEURS.map((a) => a.cle))
  const choix = (s[CLE_PAIEMENTS_ACTIFS] ?? "").split(",").map((x) => x.trim()).filter(Boolean)
  return AGREGATEURS.filter((a) => (!choix.length || choix.includes(a.id)) && !!s[a.cle])
}

/** Liste allumée par le super admin (sans tenir compte des clés), pour l'écran de réglage. */
export async function agregateursAllumes() {
  const s = await secrets(CLE_PAIEMENTS_ACTIFS)
  const choix = (s[CLE_PAIEMENTS_ACTIFS] ?? "").split(",").map((x) => x.trim()).filter(Boolean)
  return AGREGATEURS.filter((a) => !choix.length || choix.includes(a.id)).map((a) => a.id as string)
}

export async function ouvrir(fournisseur: IdAgregateur, compte: { id: string; nom: string | null; email: string }, offre: string, periode: string, origine: string) {
  if (fournisseur === "fedapay") return (await import("@/lib/fedapay")).ouvrirPaiementFedapay(compte, offre, periode, origine)
  return (await import("@/lib/moneroo")).ouvrirPaiement(compte, offre, periode, origine)
}

/** Retour du client : on retrouve l'agrégateur dans la ligne `paiements`, jamais dans l'URL. */
export async function confirmer(id: string) {
  const [p] = await db.select({ fournisseur: paiements.fournisseur }).from(paiements).where(eq(paiements.id, id))
  if (!p) return "echoue" as const
  if (p.fournisseur === "fedapay") return (await import("@/lib/fedapay")).confirmerPaiementFedapay({ id })
  return (await import("@/lib/moneroo")).confirmerPaiement({ id })
}
