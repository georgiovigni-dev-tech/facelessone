/**
 * Offres réglables depuis /admin/offres (demande de l'utilisateur, 2026-12-14) : prix, crédits
 * et période de recharge (jour, semaine ou mois) de chaque offre. Les valeurs de src/lib/tarifs.ts
 * servent de base ; ce qui est saisi dans l'admin les remplace.
 *
 * ⚠ Pas de `server-only` ni de `next/cache` ici : ce fichier est lu aussi par src/lib/credits.ts,
 * partagé avec le worker. La version mise en cache pour la page /tarifs est dans offres-cache.ts.
 */
import { CREDITS_PAR_MINUTE_TARIF, LIBELLE_PERIODE, OFFRES, type Offre, type Periode } from "@/lib/tarifs"

export const CLE_OFFRES = "OFFRES_REGLAGES"
export const OFFRES_REGLABLES = ["gratuit", "createur", "pro"] as const
export type IdReglable = (typeof OFFRES_REGLABLES)[number]
export type ReglageOffre = { mensuel: number; mensuelXof: number | null; credits: number; periode: Periode }

const estPeriode = (p: unknown): p is Periode => p === "jour" || p === "semaine" || p === "mois"

/** Applique les réglages enregistrés (JSON) aux offres de base, et réécrit la ligne des minutes. */
export function appliquerReglages(brut: string | null): Offre[] {
  let r: Partial<Record<IdReglable, Partial<ReglageOffre>>> = {}
  try { r = brut ? JSON.parse(brut) : {} } catch { r = {} }
  return OFFRES.map((o) => {
    const x = (r as Record<string, Partial<ReglageOffre> | undefined>)[o.id]
    const n: Offre = { ...o, periode: o.periode ?? "mois", points: [...o.points] }
    if (x) {
      if (typeof x.mensuel === "number" && x.mensuel >= 0 && o.mensuel !== null) n.mensuel = o.id === "gratuit" ? 0 : x.mensuel
      if (typeof x.mensuelXof === "number" && x.mensuelXof > 0) n.mensuelXof = x.mensuelXof
      if (typeof x.credits === "number" && x.credits >= 0 && o.credits !== null) n.credits = Math.round(x.credits)
      if (estPeriode(x.periode)) n.periode = x.periode
    }
    if (n.credits !== null) {
      const min = Math.floor(n.credits / CREDITS_PAR_MINUTE_TARIF)
      n.points[0] = `${min.toLocaleString("fr-FR")} minute${min > 1 ? "s" : ""} de vidéo ${LIBELLE_PERIODE[n.periode ?? "mois"]}${o.id === "gratuit" ? ", avec filigrane" : ""}`
    }
    return n
  })
}

/** Les offres telles que réglées, lues sans cache Next (secrets a son propre cache court). */
export async function reglagesOffres(): Promise<Offre[]> {
  const { secret } = await import("@/lib/secrets")
  return appliquerReglages(await secret(CLE_OFFRES))
}

/** Début de la période en cours (UTC) : aujourd'hui, lundi de cette semaine, ou le 1er du mois. */
export function debutPeriode(p: Periode, d = new Date()): Date {
  if (p === "mois") return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
  const j = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  if (p === "semaine") j.setUTCDate(j.getUTCDate() - ((j.getUTCDay() + 6) % 7))
  return j
}
