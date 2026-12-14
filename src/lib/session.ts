import "server-only"
import { cache } from "react"
import { and, eq, isNull } from "drizzle-orm"
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server"
import { db, comptes } from "@/db"

/**
 * La connexion passe par Clerk (Google ou e-mail). Le compte Faceless One reste dans notre base :
 * statut (approbation), rôle, crédits, jeton MCP. Le lien entre les deux est comptes.clerkId.
 */
const CHAMPS = {
  id: comptes.id, email: comptes.email, nom: comptes.nom, role: comptes.role,
  cleApiDebut: comptes.cleApiDebut, partageApprentissage: comptes.partageApprentissage,
  statut: comptes.statut, credits: comptes.credits, illimite: comptes.illimite,
  rendusServeur: comptes.rendusServeur, bienvenueLe: comptes.bienvenueLe,
}

/** Le rendu par nos serveurs : toujours pour un administrateur, sinon sur autorisation. */
export const peutRendreSurServeur = (c: { role: string; rendusServeur: boolean }) => c.role === "admin" || c.rendusServeur

/**
 * Le compte lié à l'utilisateur Clerk connecté, quel que soit son statut.
 *
 * Cas courant : une seule requête (recherche par clerkId). Au premier passage seulement :
 *  - un compte existant avec la même adresse (vérifiée par Clerk) est rattaché ;
 *  - sinon un compte est créé « en attente » : un administrateur doit l'approuver.
 * Mémorisé par `cache()` pour la durée d'une requête (layout + page = une seule lecture).
 */
export const compteClerk = cache(async () => {
  const { userId } = await auth({ treatPendingAsSignedOut: false })
  if (!userId) return null
  const [c] = await db.select(CHAMPS).from(comptes).where(eq(comptes.clerkId, userId))
  if (c) return c

  const u = await currentUser()
  const mail = u?.primaryEmailAddress
  // Rattacher sur une adresse non vérifiée ouvrirait le compte de quelqu'un d'autre.
  if (!u || !mail || mail.verification?.status !== "verified") return null
  const email = mail.emailAddress.trim().toLowerCase()

  const [rattache] = await db.update(comptes).set({ clerkId: userId })
    .where(and(eq(comptes.email, email), isNull(comptes.clerkId))).returning(CHAMPS)
  if (rattache) return rattache

  // Nouveau compte : la vérification Cloudflare du formulaire doit avoir réussi (cookie signé).
  // Un robot qui crée un compte Clerk sans passer par nos formulaires n'obtient rien ici.
  const { COOKIE_HUMAIN, cookieValide, verificationActive } = await import("@/lib/humain")
  const { cookies } = await import("next/headers")
  if (await verificationActive() && !cookieValide((await cookies()).get(COOKIE_HUMAIN)?.value)) return null

  const nom = [u.firstName, u.lastName].filter(Boolean).join(" ").trim() || email.split("@")[0]
  const [nouveau] = await db.insert(comptes).values({
    nom, email, clerkId: userId, role: "membre", statut: "en-attente",
    // Partage pour l'entraînement activé par défaut ; réglable dans le studio.
    partageApprentissage: true, partageApprentissageLe: new Date(),
  }).onConflictDoNothing().returning(CHAMPS)
  return nouveau ?? null
})

/** Renvoie le compte connecté et approuvé, ou null (non connecté, en attente ou refusé). */
export async function compteConnecte() {
  const c = await compteClerk()
  return c && c.statut === "actif" ? c : null
}

/** Ferme la session Clerk en cours (côté serveur). */
export async function fermerSession() {
  const { sessionId } = await auth({ treatPendingAsSignedOut: false })
  if (sessionId) await (await clerkClient()).sessions.revokeSession(sessionId).catch(() => {})
}

/** Supprime l'utilisateur Clerk lié (suppression de compte). Sans effet si aucun lien. */
export async function supprimerUtilisateurClerk(clerkId: string | null) {
  if (clerkId) await (await clerkClient()).users.deleteUser(clerkId).catch(() => {})
}
