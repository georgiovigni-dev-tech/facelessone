import { jetonValide } from "@/lib/rendu-serveur/outils"
import { rendreMorceau } from "@/lib/rendu-serveur/morceaux"

export const maxDuration = 300

/** Un morceau du film : quelques secondes photographiées et encodées par cette fonction seule. */
export async function POST(req: Request) {
  const { rendu, i, jeton } = await req.json().catch(() => ({})) as { rendu?: string; i?: number; jeton?: string }
  if (!jetonValide(rendu, jeton) || !Number.isInteger(i) || i! < 0) return Response.json({ erreur: "Demande invalide" }, { status: 403 })
  try {
    return Response.json(await rendreMorceau(rendu!, i!))
  } catch (e) {
    return Response.json({ erreur: String((e as Error)?.message ?? e).slice(0, 500) }, { status: 500 })
  }
}
