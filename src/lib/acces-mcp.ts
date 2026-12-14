import "server-only"
import { randomBytes } from "node:crypto"
import { eq } from "drizzle-orm"
import { db, comptes } from "@/db"

/**
 * L'accès au serveur MCP par URL.
 *
 * L'agent de l'utilisateur ne sait pas poser d'en-tête « Authorization » : claude.ai, par
 * exemple, ne demande qu'une URL. Le secret voyage donc dans le chemin :
 *
 *     https://mon-site.com/api/mcp/m_a7f3k9…
 *
 * C'est bien une authentification. Le jeton est propre à un compte, il n'est affiché que
 * sur une page protégée par la session, et un jeton inconnu — ou un compte qui n'est pas
 * encore approuvé — se fait refuser avant même d'atteindre les outils.
 */

export type CompteMcp = { id: string; nom: string; email: string; role: string; illimite: boolean }

const CHAMPS = { id: comptes.id, nom: comptes.nom, email: comptes.email, role: comptes.role, illimite: comptes.illimite, statut: comptes.statut }

/** Fabrique un jeton : « m_ » puis 32 octets au hasard. */
const nouveauJeton = () => `m_${randomBytes(32).toString("base64url")}`

/**
 * Renvoie le jeton MCP du compte, en le créant au premier passage.
 * Aucun bouton à cliquer : l'URL est prête dès que le compte existe.
 */
export async function jetonMcpDuCompte(compteId: string) {
  const [c] = await db.select({ jeton: comptes.jetonMcp }).from(comptes).where(eq(comptes.id, compteId))
  if (c?.jeton) return c.jeton

  const jeton = nouveauJeton()
  await db.update(comptes).set({ jetonMcp: jeton, jetonMcpCreeLe: new Date() }).where(eq(comptes.id, compteId))
  return jeton
}

/** Remplace le jeton : l'ancienne URL ne marche plus. À utiliser si elle a fui. */
export async function renouvelerJetonMcp(compteId: string) {
  const jeton = nouveauJeton()
  await db.update(comptes).set({ jetonMcp: jeton, jetonMcpCreeLe: new Date() }).where(eq(comptes.id, compteId))
  return jeton
}

/** Retrouve le compte à partir du jeton de l'URL. Refuse un compte non approuvé. */
export async function compteParJetonMcp(jeton: string | undefined): Promise<CompteMcp | null> {
  if (!jeton || !/^m_[\w-]{20,}$/.test(jeton)) return null
  const [c] = await db.select(CHAMPS).from(comptes).where(eq(comptes.jetonMcp, jeton))
  if (!c || c.statut !== "actif") return null
  return { id: c.id, nom: c.nom, email: c.email, role: c.role, illimite: c.illimite }
}
