import "server-only"
import { and, asc, eq } from "drizzle-orm"
import { db, chaines, comptes, formats } from "@/db"
import { CATALOGUE_PUBLIC } from "@/lib/catalogue"

/**
 * Le « savoir » de Faceless One = les chaînes et formats de l'administrateur (règles, recettes, étapes, options).
 * Un nouveau compte en reçoit une COPIE : les mêmes catégories et les mêmes règles, mais rien de ses projets,
 * de ses vidéos, de ses voix ni de ses références (ni vidéo d'exemple, ni nom de chaîne YouTube).
 */
export const NOMS_GENERIQUES: Record<string, { nom: string; youtube: null }> = {
  "docs-et-faits": { nom: "Documentaires & faits en 3D", youtube: null },
  football: { nom: "Football", youtube: null },
  "faceless-ia": { nom: "Catalogue Faceless One", youtube: null },
}

// Seul le catalogue public est copié ; les utilisateurs ajoutent ensuite leurs propres chaînes (page « Mes chaînes »).
export { CATALOGUE_PUBLIC }

export async function provisionnerCompte(compteId: string) {
  const [admin] = await db.select({ id: comptes.id }).from(comptes).where(eq(comptes.role, "admin")).orderBy(asc(comptes.creeLe)).limit(1)
  if (!admin || admin.id === compteId) return 0
  const modeles = (await db.select().from(chaines).where(eq(chaines.compteId, admin.id)).orderBy(asc(chaines.creeLe)))
    .filter((m) => CATALOGUE_PUBLIC.includes(m.slug))
  let n = 0
  for (const m of modeles) {
    const g = NOMS_GENERIQUES[m.slug]
    // La chaîne existe déjà (compte approuvé avant l'ajout d'un format) : on la complète.
    const [c] = (await db.insert(chaines).values({
      compteId, slug: m.slug, type: m.type, nom: g?.nom ?? m.nom, lettre: m.lettre, accroche: m.accroche, youtube: null,
      couleurs: m.couleurs, dossierReferences: `references/${m.slug}`, regles: m.regles, exemple: m.exemple, image: m.image, creeLe: m.creeLe,
    }).onConflictDoNothing().returning())
      .concat(await db.select().from(chaines).where(and(eq(chaines.compteId, compteId), eq(chaines.slug, m.slug))))
    if (!c) continue
    const [fs, deja] = await Promise.all([
      db.select().from(formats).where(eq(formats.chaineId, m.id)).orderBy(asc(formats.creeLe)),
      db.select({ slug: formats.slug }).from(formats).where(eq(formats.chaineId, c.id)),
    ])
    const manquants = fs.filter((f) => !deja.some((d) => d.slug === f.slug))
    if (manquants.length) {
      await db.insert(formats).values(manquants.map((f) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { exemple, ...options } = f.options as Record<string, unknown>
        return {
          chaineId: c.id, slug: f.slug, nom: f.nom, accroche: f.accroche, technique: f.technique, type: f.type, etiquette: f.etiquette,
          couleur: f.couleur, image: f.image, regles: f.regles, etapes: f.etapes, options, creeLe: f.creeLe, // même ordre que le catalogue
        }
      })).onConflictDoNothing()
      n += manquants.length
    }
  }
  return n
}
