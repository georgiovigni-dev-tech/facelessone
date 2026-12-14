import { createHash } from "node:crypto"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte, creationsDe, formatsDe } from "@/lib/studio"

/**
 * Empreinte légère des créations de la chaîne active. Le studio l'interroge toutes les quelques secondes
 * et ne recharge la page que si elle change : plus de rechargement à vide.
 */
export async function GET() {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const { active } = await chainesDuCompte(compte)
  if (!active) return Response.json({ empreinte: "vide" })
  const creations = await creationsDe(compte, active.id, await formatsDe(active.id))
  const empreinte = createHash("sha1").update(JSON.stringify(creations)).digest("hex").slice(0, 16)
  return Response.json({ empreinte }, { headers: { "Cache-Control": "no-store" } })
}
