/**
 * Le compteur de crédits : ce qui est consommé, remboursé, rechargé.
 *
 * ⚠ Ne PAS ajouter `import "server-only"` ici : ce fichier est partagé entre Next.js et le
 * worker, qui est un process Node ordinaire. Aucun composant client ne doit l'importer —
 * ils passent par /api/credits.
 */
import { and, desc, eq, gte, sql, inArray } from "drizzle-orm"
import { db, comptes, mouvementsCredits, CREDITS_OFFERTS } from "@/db"

export { CREDITS_OFFERTS }

/**
 * Ce que coûte une vidéo, selon qui fait le travail.
 * - « connecte » : l'agent de l'utilisateur monte sur sa machine. On ne fournit que les
 *   recettes et la mémoire, donc c'est bon marché.
 * - « worker » : nos serveurs montent la vidéo. On paie le calcul et le modèle.
 */
/**
 * Plateforme gratuite (réglage de /admin/cles, allumé par défaut) : les vidéos ne sont jamais
 * bloquées faute de crédits, mais chaque dépense est inscrite et le solde descend (même sous
 * zéro). Les utilisateurs ne voient pas leurs crédits ; le super administrateur, si.
 */
export async function plateformeGratuite() {
  const { secret } = await import("@/lib/secrets")
  const { CLE_GRATUITE } = await import("@/lib/ia/fournisseurs")
  return (await secret(CLE_GRATUITE)) !== "non"
}

export const COUTS: Record<string, number> = { connecte: 10, worker: 40 }

export const coutDuCanal = (canal: string) => COUTS[canal] ?? COUTS.worker

/**
 * Vidéo produite par un agent (canal connecté) : facturée à la minute de vidéo, validé par
 * l'utilisateur le 2026-12-14. 5 crédits la minute, soit 1 crédit par tranche de 12 secondes
 * (les crédits sont des entiers) : 60 s = 5, 8 min = 40. Une avance est prise au lancement
 * selon la durée prévue, puis ajustée à la durée réelle (ajusterRendu).
 */
export const CREDITS_PAR_MINUTE = 5
export const DUREE_PAR_DEFAUT_S = 60
export const creditsPourDuree = (secondes: number) =>
  Math.max(1, Math.ceil((Math.max(0, secondes) / 60) * CREDITS_PAR_MINUTE))

/** « 60 s », « 8 min », « 1 min 30 », « 90 », « 2m30s » → secondes. null si illisible. */
export function dureeEnSecondes(texte: unknown): number | null {
  if (typeof texte === "number") return texte > 0 ? texte : null
  if (typeof texte !== "string") return null
  const t = texte.toLowerCase().replace(",", ".")
  const min = t.match(/(\d+(?:\.\d+)?)\s*(?:min|mn|m(?=\d|\b))/)
  const sec = t.match(/(\d+)\s*(?:s\b|sec)/) ?? (min ? t.match(/min\D*(\d+)\s*$/) : null)
  if (min || sec) return Math.round((min ? Number(min[1]) * 60 : 0) + (sec ? Number(sec[1]) : 0)) || null
  const nu = t.match(/^\s*(\d+)\s*$/)
  return nu ? Number(nu[1]) : null
}

export type Motif = "video" | "remboursement" | "offert" | "achat" | "ajustement" | "recharge"

export type Mouvement = {
  id: string
  variation: number
  solde: number
  motif: string
  detail: string | null
  renduId: string | null
  le: string
}

/** Minuit UTC aujourd'hui : avant ce moment, aucune période (jour, semaine, mois) n'a pu changer. */
const debutDuJour = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) }

type EtatOffre = { credits: number; offre: string; offreFin: Date | null; rechargeLe: Date | null }

/**
 * Remet la réserve de crédits à niveau au début de chaque période de l'offre (jour, semaine ou
 * mois, réglé dans /admin/offres). Règle : le solde remonte JUSQU'À la réserve, sans s'y
 * ajouter — les crédits non utilisés ne s'additionnent pas, mais des crédits offerts par
 * l'admin au-delà de la réserve ne sont pas perdus. Une offre payée et échue repasse en Gratuit.
 * Faite au moment où le solde est lu (pas de tâche planifiée) ; la condition sur recharge_le
 * empêche deux lectures simultanées de recharger deux fois.
 */
async function recharger(compteId: string, c: EtatOffre): Promise<number> {
  const { reglagesOffres, debutPeriode } = await import("@/lib/offres")
  const maintenant = new Date()
  const echue = !!c.offreFin && c.offreFin < maintenant
  const id = echue ? "gratuit" : c.offre
  const offres = await reglagesOffres()
  const o = offres.find((x) => x.id === id) ?? offres[0]
  const debut = debutPeriode(o.periode ?? "mois", maintenant)
  const changement = echue ? { offre: "gratuit", offreFin: null } : {}

  if (o.credits === null || (c.rechargeLe && c.rechargeLe >= debut)) {
    // Rien à recharger dans cette période : on note juste le passage pour ne pas relire demain.
    await db.update(comptes).set({ rechargeLe: maintenant, ...changement }).where(eq(comptes.id, compteId))
    return c.credits
  }
  const [maj] = await db.update(comptes)
    .set({ credits: sql`greatest(${comptes.credits}, ${o.credits})`, rechargeLe: maintenant, ...changement })
    .where(and(eq(comptes.id, compteId), c.rechargeLe ? sql`(${comptes.rechargeLe} is null or ${comptes.rechargeLe} < ${debut})` : sql`${comptes.rechargeLe} is null`))
    .returning({ credits: comptes.credits })
  if (!maj) return (await db.select({ credits: comptes.credits }).from(comptes).where(eq(comptes.id, compteId)))[0]?.credits ?? c.credits
  if (maj.credits > c.credits) {
    await db.insert(mouvementsCredits).values({
      compteId, variation: maj.credits - c.credits, solde: maj.credits, motif: "recharge",
      detail: `Réserve de l'offre ${o.nom} (${o.credits} crédits)`,
    })
  }
  return maj.credits
}

/** Le solde du compte, et s'il est sans limite. Recharge la réserve si une période a commencé. */
export async function etatCredits(compteId: string) {
  const [c] = await db.select({
    credits: comptes.credits, illimite: comptes.illimite,
    offre: comptes.offre, offreFin: comptes.offreFin, rechargeLe: comptes.rechargeLe,
  }).from(comptes).where(eq(comptes.id, compteId))
  if (!c) return { solde: 0, illimite: false }
  if (!c.illimite && (!c.rechargeLe || c.rechargeLe < debutDuJour() || (c.offreFin && c.offreFin < new Date()))) {
    return { solde: await recharger(compteId, c), illimite: false }
  }
  return { solde: c.credits, illimite: c.illimite }
}

/**
 * Après un paiement confirmé : le compte passe à l'offre achetée pour 1 mois (ou 12 en annuel),
 * prolongés si c'est la même offre encore en cours, et sa réserve est remise à niveau tout de suite.
 */
export async function activerOffre(compteId: string, offre: string, periode: string) {
  const [c] = await db.select({ offre: comptes.offre, offreFin: comptes.offreFin }).from(comptes).where(eq(comptes.id, compteId))
  const maintenant = new Date()
  const fin = new Date(c?.offre === offre && c.offreFin && c.offreFin > maintenant ? c.offreFin : maintenant)
  fin.setUTCMonth(fin.getUTCMonth() + (periode === "annuel" ? 12 : 1))
  await db.update(comptes).set({ offre, offreFin: fin, rechargeLe: null }).where(eq(comptes.id, compteId))
  return etatCredits(compteId)
}

/** Le solde du compte. */
export async function soldeDe(compteId: string) {
  return (await etatCredits(compteId)).solde
}

/** Total déjà consommé par le compte (somme des mouvements négatifs). */
export async function depenseDe(compteId: string) {
  const [r] = await db.select({
    total: sql<number>`coalesce(-sum(case when ${mouvementsCredits.variation} < 0 then ${mouvementsCredits.variation} else 0 end), 0)::int`,
  }).from(mouvementsCredits).where(eq(mouvementsCredits.compteId, compteId))
  return r?.total ?? 0
}

/**
 * Retire des crédits, en une seule requête conditionnelle : la ligne n'est mise à jour que
 * si le solde est suffisant. Deux vidéos lancées en même temps ne peuvent donc pas faire
 * passer le compte sous zéro — la seconde repart avec `ok: false`.
 */
export async function debiter(
  compteId: string,
  montant: number,
  info: { motif: Motif; detail?: string; renduId?: string },
) {
  if (montant <= 0) return { ok: true as const, solde: await soldeDe(compteId), illimite: false }

  // Compte sans limite : on inscrit la dépense pour qu'elle reste visible, mais le solde
  // ne bouge pas et rien ne peut bloquer.
  const { solde, illimite } = await etatCredits(compteId)
  if (illimite) {
    await db.insert(mouvementsCredits).values({
      compteId, variation: -montant, solde,
      motif: info.motif, detail: info.detail ?? null, renduId: info.renduId ?? null,
    })
    return { ok: true as const, solde, illimite: true as const }
  }

  // Gratuit : une vidéo passe toujours, la dépense est comptée quand même.
  const libre = (info.motif === "video" || info.motif === "ajustement") && await plateformeGratuite()
  const [maj] = await db.update(comptes)
    .set({ credits: sql`${comptes.credits} - ${montant}` })
    .where(libre ? eq(comptes.id, compteId) : and(eq(comptes.id, compteId), gte(comptes.credits, montant)))
    .returning({ solde: comptes.credits })

  if (!maj) return { ok: false as const, solde, manque: montant }

  await db.insert(mouvementsCredits).values({
    compteId, variation: -montant, solde: maj.solde,
    motif: info.motif, detail: info.detail ?? null, renduId: info.renduId ?? null,
  })
  return { ok: true as const, solde: maj.solde, illimite: false as const }
}

/** Ajoute des crédits : remboursement d'un échec, recharge, cadeau. */
export async function crediter(
  compteId: string,
  montant: number,
  info: { motif: Motif; detail?: string; renduId?: string },
) {
  if (montant <= 0) return { solde: await soldeDe(compteId) }

  // Sur un compte sans limite, un remboursement n'a pas de solde à regonfler : on note
  // seulement le mouvement, pour que la dépense affichée reste juste.
  const etat = await etatCredits(compteId)
  if (etat.illimite) {
    await db.insert(mouvementsCredits).values({
      compteId, variation: montant, solde: etat.solde,
      motif: info.motif, detail: info.detail ?? null, renduId: info.renduId ?? null,
    })
    return { solde: etat.solde }
  }

  const [maj] = await db.update(comptes)
    .set({ credits: sql`${comptes.credits} + ${montant}` })
    .where(eq(comptes.id, compteId))
    .returning({ solde: comptes.credits })
  if (!maj) return { solde: 0 }

  await db.insert(mouvementsCredits).values({
    compteId, variation: montant, solde: maj.solde,
    motif: info.motif, detail: info.detail ?? null, renduId: info.renduId ?? null,
  })
  return { solde: maj.solde }
}

/**
 * Rend les crédits d'un rendu qui n'a rien produit (échec ou annulation), une seule fois.
 * On vérifie l'historique : s'il porte déjà un remboursement pour ce rendu, on ne fait rien.
 */
export async function rembourserRendu(compteId: string, renduId: string, raison: string) {
  const [deja] = await db.select({ id: mouvementsCredits.id }).from(mouvementsCredits)
    .where(and(eq(mouvementsCredits.renduId, renduId), eq(mouvementsCredits.motif, "remboursement")))
  if (deja) return null

  const [pris] = await db.select({ variation: mouvementsCredits.variation }).from(mouvementsCredits)
    .where(and(eq(mouvementsCredits.renduId, renduId), eq(mouvementsCredits.motif, "video")))
  if (!pris) return null

  return crediter(compteId, -pris.variation, { motif: "remboursement", detail: raison, renduId })
}

/**
 * Ajuste un rendu réussi à la durée réelle de la vidéo : complète si elle est plus longue que
 * prévu, rend la différence si elle est plus courte. Recalculé à partir de l'historique, donc
 * sans effet si on l'appelle deux fois.
 */
export async function ajusterRendu(compteId: string, renduId: string, dureeS: number) {
  const lignes = await db.select({ variation: mouvementsCredits.variation }).from(mouvementsCredits)
    .where(and(eq(mouvementsCredits.renduId, renduId), inArray(mouvementsCredits.motif, ["video", "ajustement"])))
  const deja = -lignes.reduce((t, l) => t + l.variation, 0)
  const du = creditsPourDuree(dureeS)
  const ecart = du - deja
  const detail = `durée réelle ${Math.round(dureeS)} s`
  if (ecart > 0) {
    const r = await debiter(compteId, ecart, { motif: "ajustement", detail, renduId })
    return { du, ecart: r.ok ? ecart : 0, solde: r.solde, manque: r.ok ? 0 : ecart }
  }
  if (ecart < 0) {
    const r = await crediter(compteId, -ecart, { motif: "ajustement", detail, renduId })
    return { du, ecart, solde: r.solde, manque: 0 }
  }
  return { du, ecart: 0, solde: null, manque: 0 }
}

/** « 2 min 05 s », « 45 s ». */
export function dureeLisible(secondes: number) {
  const m = Math.floor(secondes / 60), s = Math.round(secondes % 60)
  return m ? `${m} min${s ? ` ${String(s).padStart(2, "0")} s` : ""}` : `${s} s`
}

/**
 * Le compte peut-il payer une vidéo de cette durée ? Même règle que demarrer_rendu : comptes
 * illimités et plateforme gratuite passent toujours. `renduId` : l'avance déjà prise pour ce
 * rendu est déduite de ce qu'il reste à payer.
 */
export async function creditsPourVideo(compteId: string, dureeS: number, renduId?: string) {
  const necessaires = creditsPourDuree(dureeS)
  const [etat, gratuit, deja] = await Promise.all([
    etatCredits(compteId),
    plateformeGratuite(),
    renduId
      ? db.select({ variation: mouvementsCredits.variation }).from(mouvementsCredits)
        .where(and(eq(mouvementsCredits.renduId, renduId), inArray(mouvementsCredits.motif, ["video", "ajustement"])))
        .then((l) => -l.reduce((t, x) => t + x.variation, 0))
      : Promise.resolve(0),
  ])
  const manque = Math.max(0, necessaires - deja - etat.solde)
  const suffisant = etat.illimite || gratuit || manque === 0
  return {
    duree_s: Math.round(dureeS), necessaires, solde: etat.solde, suffisant,
    message: suffisant ? null
      : `Cette vidéo va durer ${dureeLisible(dureeS)}, soit ${necessaires} crédits. Il vous en reste ${etat.solde} : crédits insuffisants, vous ne pouvez pas la générer. Rechargez votre compte pour continuer.`,
  }
}

/** L'historique du compte, du plus récent au plus ancien. */
export async function mouvementsDuCompte(compteId: string, limite = 50): Promise<Mouvement[]> {
  const lignes = await db.select({
    id: mouvementsCredits.id,
    variation: mouvementsCredits.variation,
    solde: mouvementsCredits.solde,
    motif: mouvementsCredits.motif,
    detail: mouvementsCredits.detail,
    renduId: mouvementsCredits.renduId,
    creeLe: mouvementsCredits.creeLe,
  }).from(mouvementsCredits)
    .where(eq(mouvementsCredits.compteId, compteId))
    .orderBy(desc(mouvementsCredits.creeLe))
    .limit(limite)

  return lignes.map((l) => ({ ...l, le: l.creeLe.toISOString() }))
}
