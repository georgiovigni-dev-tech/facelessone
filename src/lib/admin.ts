import "server-only"
import { notFound, redirect } from "next/navigation"
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm"
import { db, chaines, comptes, entrainements, formats, journal, projets, videos } from "@/db"
import { compteConnecte } from "@/lib/session"

/** Le super administrateur = le créateur du SaaS (rôle « admin »). Tout autre compte reçoit une page 404. */
export async function exigerSuperAdmin() {
  const c = await compteConnecte()
  if (!c) redirect("/connexion?suite=/admin")
  if (c.role !== "admin") notFound()
  return c
}

const jour = (d: Date) => d.toISOString().slice(0, 10)

export async function vueEnsemble() {
  const il30 = new Date(Date.now() - 30 * 86400_000), il7 = new Date(Date.now() - 7 * 86400_000)
  const [cs, ps, vs, js] = await Promise.all([
    db.select({ id: comptes.id, creeLe: comptes.creeLe, partage: comptes.partageApprentissage, cle: comptes.cleApi }).from(comptes),
    db.select({ creeLe: projets.creeLe, statut: projets.statut, formatId: projets.formatId }).from(projets),
    db.select({ creeLe: videos.creeLe, duree: videos.dureeS }).from(videos),
    db.select({ creeLe: journal.creeLe, source: journal.source, compteId: journal.compteId }).from(journal).where(gte(journal.creeLe, il30)),
  ])
  const fs_ = await db.select({ id: formats.id, nom: formats.nom, slug: formats.slug }).from(formats)

  // Créations et vidéos des 30 derniers jours, jour par jour
  const parJour = Array.from({ length: 30 }, (_, i) => {
    const d = jour(new Date(Date.now() - (29 - i) * 86400_000))
    return { jour: d, creations: ps.filter((p) => jour(p.creeLe) === d).length, videos: vs.filter((v) => jour(v.creeLe) === d).length }
  })
  // Catégories les plus utilisées (toutes chaînes et comptes confondus, regroupées par slug)
  const usage: Record<string, { nom: string; n: number }> = {}
  for (const p of ps) {
    const f = fs_.find((x) => x.id === p.formatId)
    const k = f?.slug ?? "sans-format"
    usage[k] = { nom: f?.nom ?? "Sans format", n: (usage[k]?.n ?? 0) + 1 }
  }
  const actifs7 = new Set(js.filter((j) => j.creeLe >= il7).map((j) => j.compteId)).size
  return {
    comptes: cs.length, nouveaux7: cs.filter((c) => c.creeLe >= il7).length, actifs7,
    partage: cs.length ? Math.round((100 * cs.filter((c) => c.partage).length) / cs.length) : 0,
    clesApi: cs.filter((c) => c.cle).length,
    creations: ps.length, enCours: ps.filter((p) => p.statut === "en-cours").length,
    videos: vs.length, minutes: Math.round(vs.reduce((s, v) => s + (v.duree ?? 0), 0) / 60),
    actionsAgent: js.filter((j) => j.source === "agent").length, actionsStudio: js.filter((j) => j.source === "studio").length,
    parJour, usage: Object.values(usage).sort((a, b) => b.n - a.n).slice(0, 8),
  }
}

export async function utilisateurs() {
  const lignes = await db.select({
    id: comptes.id, nom: comptes.nom, email: comptes.email, role: comptes.role, creeLe: comptes.creeLe,
    statut: comptes.statut, credits: comptes.credits, illimite: comptes.illimite, rendusServeur: comptes.rendusServeur,
    branche: sql<boolean>`(${comptes.jetonMcp} is not null)`,
    partage: comptes.partageApprentissage, cle: comptes.cleApiDebut,
    // ⚠ Les noms de tables sont écrits en toutes lettres, exprès. Interpoler une colonne
    // Drizzle (`${comptes.id}`) dans une sous-requête rend « "id" » SANS le nom de la table :
    // « where "compte_id" = "id" » se lit alors « projets.compte_id = projets.id », toujours
    // faux, et le compteur affichait 0 alors que la base était pleine.
    projets: sql<number>`(select count(*)::int from projets p where p.compte_id = comptes.id)`,
    videos: sql<number>`(select count(*)::int from videos v where v.compte_id = comptes.id)`,
    derniere: sql<Date | null>`(select max(j.cree_le) from journal j where j.compte_id = comptes.id)`,
    // Avertissements : demandes interdites et dépassements de limite, toutes périodes confondues.
    refus: sql<number>`(select count(*)::int from journal j where j.compte_id = comptes.id and j.type = 'contenu.refuse')`,
    depassements: sql<number>`(select count(*)::int from journal j where j.compte_id = comptes.id and j.type = 'limite.depassee')`,
  }).from(comptes).orderBy(desc(comptes.creeLe))
  return lignes
}

export async function realisations() {
  return db.select({
    id: projets.id, dossier: projets.dossier, titre: projets.titre, statut: projets.statut, creeLe: projets.creeLe, reglages: projets.reglages,
    compteId: projets.compteId, compte: comptes.nom, email: comptes.email, format: formats.nom, couleur: formats.couleur, technique: formats.technique,
    chaine: chaines.nom,
    // Même raison qu'au-dessus : qualifié à la main, sinon « v.projet_id = videos.id ».
    video: sql<string | null>`(select v.fichier from videos v where v.projet_id = projets.id order by v.cree_le desc limit 1)`,
    // Les vidéos montées par le worker ne sont PAS sur ce disque : elles vivent sur R2.
    // On remonte donc l'URL publique, qui a la priorité sur le chemin local.
    videoUrl: sql<string | null>`(select v.url from videos v where v.projet_id = projets.id order by v.cree_le desc limit 1)`,
  }).from(projets)
    .innerJoin(comptes, eq(projets.compteId, comptes.id))
    .leftJoin(formats, eq(projets.formatId, formats.id))
    .leftJoin(chaines, eq(projets.chaineId, chaines.id))
    .orderBy(desc(projets.creeLe))
}

export async function activite(limite = 100) {
  return db.select({ id: journal.id, type: journal.type, source: journal.source, donnees: journal.donnees, creeLe: journal.creeLe, compte: comptes.nom })
    .from(journal).innerJoin(comptes, eq(journal.compteId, comptes.id)).orderBy(desc(journal.creeLe)).limit(limite)
}

/** Types du journal qui demandent l'attention du super admin. */
export const TYPES_ALERTE = ["contenu.refuse", "probleme.signale", "limite.depassee"] as const

/** Alertes des 7 derniers jours, par type. */
export async function alertesRecentes() {
  const depuis = new Date(Date.now() - 7 * 24 * 3600 * 1000)
  const lignes = await db.select({ type: journal.type, n: sql<number>`count(*)::int` })
    .from(journal).where(and(inArray(journal.type, [...TYPES_ALERTE]), gte(journal.creeLe, depuis))).groupBy(journal.type)
  return Object.fromEntries(lignes.map((l) => [l.type, l.n])) as Partial<Record<(typeof TYPES_ALERTE)[number], number>>
}

export async function historiqueEntrainements() {
  return db.select({ e: entrainements, par: comptes.nom }).from(entrainements).leftJoin(comptes, eq(entrainements.lanceParId, comptes.id)).orderBy(desc(entrainements.creeLe))
}

/** Les inscriptions qui attendent une décision. */
export async function comptesEnAttente() {
  return db.select({
    id: comptes.id, nom: comptes.nom, email: comptes.email, creeLe: comptes.creeLe, statut: comptes.statut, profil: comptes.profil,
  }).from(comptes).where(eq(comptes.statut, "en-attente")).orderBy(desc(comptes.creeLe))
}
