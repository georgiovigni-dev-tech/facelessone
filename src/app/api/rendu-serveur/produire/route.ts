import { after } from "next/server"
import { produire, type Travail } from "@/lib/production"
import { jetonValide } from "@/lib/rendu-serveur/outils"

export const maxDuration = 300

/**
 * De l'idée (ou de l'histoire écrite par l'agent) à la fabrication : script, voix, mise en scène.
 * Répond tout de suite ; l'avancement se lit dans le journal du rendu. Appelée seulement par nos
 * propres routes (jeton signé, propre à ce rendu).
 */
export async function POST(req: Request) {
  const { rendu, jeton, travail } = await req.json().catch(() => ({})) as { rendu?: string; jeton?: string; travail?: Travail }
  if (!jetonValide(rendu, jeton)) return Response.json({ erreur: "Jeton invalide" }, { status: 403 })
  after(() => produire(rendu!, travail ?? {}))
  return Response.json({ lance: true }, { status: 202 })
}
