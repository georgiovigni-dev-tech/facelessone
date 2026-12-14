import "server-only"
import fs from "node:fs"
import path from "node:path"
import { count, eq } from "drizzle-orm"
import { db, comptes, projets, suppressions, videos } from "@/db"
import { RACINE } from "@/lib/atelier"
import { anonyme, retirerDonneesCompte } from "@/lib/entrainement"
import { supprimerUtilisateurClerk } from "@/lib/session"

/**
 * Suppression DÉFINITIVE d'un compte et de toutes ses données :
 * 1. ses lignes dans les jeux de données d'entraînement déjà exportés (apprentissage/*.jsonl) ;
 * 2. son espace de fichiers espaces/<id>/ (projets, voix, vidéos, références) ;
 * 3. en base : le compte, et par cascade ses chaînes, catégories, projets, vidéos et journal.
 * Le compte super administrateur ne peut jamais être supprimé.
 */
export async function supprimerCompte(compteId: string, par: "utilisateur" | "super-admin") {
  const [c] = await db.select({ id: comptes.id, role: comptes.role, clerkId: comptes.clerkId }).from(comptes).where(eq(comptes.id, compteId))
  if (!c) throw new Error("Compte introuvable.")
  if (c.role === "admin") throw new Error("Le compte super administrateur ne peut pas être supprimé.")

  const [[p], [v]] = await Promise.all([
    db.select({ n: count() }).from(projets).where(eq(projets.compteId, compteId)),
    db.select({ n: count() }).from(videos).where(eq(videos.compteId, compteId)),
  ])

  // 1. Entraînement : ses échantillons et ses lignes dans toutes les versions exportées
  const hache = anonyme(compteId)
  const { lignesRetirees } = await retirerDonneesCompte(RACINE, compteId)

  // 2. Fichiers : tout son espace
  const espace = path.join(RACINE, "espaces", compteId)
  if (espace.startsWith(path.join(RACINE, "espaces") + path.sep) && fs.existsSync(espace)) fs.rmSync(espace, { recursive: true, force: true })

  // 3. Base : le compte et tout ce qui en dépend (cascade)
  await db.delete(comptes).where(eq(comptes.id, compteId))
  // La connexion Clerk (Google ou e-mail) disparaît avec le compte.
  await supprimerUtilisateurClerk(c.clerkId)
  await db.insert(suppressions).values({ compteAnonyme: hache, par, nbProjets: p.n, nbVideos: v.n })
  return { projets: p.n, videos: v.n, lignesRetirees }
}
