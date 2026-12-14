import "server-only"
import { cacheLife } from "next/cache"
import { asc, count, desc, eq, inArray, sql } from "drizzle-orm"
import { db, chaines, comptes, formats, projets, videos } from "@/db"
import { CATALOGUE_PUBLIC, NOMS_GENERIQUES } from "@/lib/provision"
import { FAMILLES_LEMO, STYLES_LEMO } from "./styles-lemo"

export function ilYa(d: Date) {
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000)
  if (s < 3600) return `il y a ${Math.max(1, Math.round(s / 60))} min`
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`
  return `il y a ${Math.round(s / 86400)} j`
}

/** Catalogue public = chaînes de l'administrateur, montrées sous leurs noms génériques (jamais ses noms de chaînes ni ses titres). */
async function catalogue() {
  const [admin] = await db.select({ id: comptes.id }).from(comptes).where(eq(comptes.role, "admin")).orderBy(asc(comptes.creeLe)).limit(1)
  if (!admin) return []
  const cs = await db.select().from(chaines).where(eq(chaines.compteId, admin.id)).orderBy(asc(chaines.creeLe))
  return cs.filter((c) => CATALOGUE_PUBLIC.includes(c.slug))
}

/** Activité publique (bandeau de la landing) : seulement le type de vidéo rendue et quand. Aucun titre, aucun compte. */
export async function activiteRecente() {
  "use cache"
  cacheLife("hours")
  const lignes = await db
    .select({ quand: videos.creeLe, format: formats.nom })
    .from(videos)
    .leftJoin(projets, eq(videos.projetId, projets.id))
    .leftJoin(formats, eq(projets.formatId, formats.id))
    .orderBy(desc(videos.creeLe))
    .limit(12)
  return lignes.map((l) => ({ texte: `Une vidéo ${l.format ? `« ${l.format} » ` : ""}vient d'être rendue`, quand: ilYa(l.quand) }))
}

/** Chiffres publics (agrégés, anonymes) + formats du catalogue (landing). */
export async function vitrine() {
  "use cache"
  cacheLife("hours")
  const cs = await catalogue()
  const ids = cs.map((c) => c.id)
  const [[v], liste] = await Promise.all([
    db.select({ n: count(), s: sql<number>`coalesce(sum(${videos.dureeS}),0)` }).from(videos),
    ids.length
      ? db.select({ nom: formats.nom, technique: formats.technique, accroche: formats.accroche, couleur: formats.couleur, etiquette: formats.etiquette, chaineId: formats.chaineId })
        .from(formats).where(inArray(formats.chaineId, ids)).orderBy(asc(formats.creeLe))
      : Promise.resolve([]),
  ])
  const nomChaine = (id: string) => {
    const c = cs.find((x) => x.id === id)
    return c ? (NOMS_GENERIQUES[c.slug]?.nom ?? c.nom) : ""
  }
  return {
    // Les formats annoncés = ceux des chaînes + la bibliothèque de styles livrée avec le site.
    formats: liste.length + STYLES_LEMO.length,
    // Les grandes familles de styles : une statistique qui dit la variété, pas le volume.
    univers: FAMILLES_LEMO.length,
    chaines: cs.length, videos: v.n, minutes: Math.round(Number(v.s) / 60),
    liste: liste.map(({ chaineId, ...f }) => ({ ...f, chaine: nomChaine(chaineId) })),
  }
}
