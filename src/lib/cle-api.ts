import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { eq } from "drizzle-orm"
import { db, comptes } from "@/db"

const empreinte = (cle: string) => createHash("sha256").update(cle).digest("hex")

/** Crée (ou remplace) la clé API d'un compte. Renvoie la clé en clair : elle n'est montrée qu'une fois. */
export async function nouvelleCleApi(compteId: string) {
  const cle = `fo_live_${randomBytes(24).toString("base64url")}`
  await db.update(comptes)
    .set({ cleApi: empreinte(cle), cleApiDebut: `${cle.slice(0, 12)}…`, cleApiCreeeLe: new Date() })
    .where(eq(comptes.id, compteId))
  return cle
}

/**
 * Retrouve le compte à partir de l'en-tête « Authorization: Bearer <clé> ».
 * Un compte qui n'est pas approuvé est refusé, comme pour l'URL MCP.
 */
export async function compteParCle(entete: string | null) {
  const cle = entete?.match(/^Bearer\s+(fo_live_[\w-]+)$/i)?.[1]
  if (!cle) return null
  const [c] = await db.select({ id: comptes.id, nom: comptes.nom, email: comptes.email, role: comptes.role, illimite: comptes.illimite, statut: comptes.statut })
    .from(comptes).where(eq(comptes.cleApi, empreinte(cle)))
  if (!c || c.statut !== "actif") return null
  return { id: c.id, nom: c.nom, email: c.email, role: c.role, illimite: c.illimite }
}
