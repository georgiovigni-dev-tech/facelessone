import { after } from "next/server"
import { jetonValide } from "@/lib/rendu-serveur/outils"
import { orchestrer } from "@/lib/rendu-serveur/morceaux"
import { lancerSandbox } from "@/lib/rendu-serveur/sandbox"
import { echouer, lireRendu, signaler } from "@/lib/rendu-serveur/finir"

export const maxDuration = 300

/**
 * Lance la fabrication d'une scène envoyée par l'agent (outil MCP envoyer_scene).
 * Répond tout de suite ; le travail continue en arrière-plan :
 *   1. méthode « morceaux » (fonctions en parallèle) ;
 *   2. au moindre échec, bascule automatique sur la Sandbox ;
 *   3. si la Sandbox ne démarre pas non plus : échec signalé, crédits rendus.
 */
export async function POST(req: Request) {
  const { rendu, jeton } = await req.json().catch(() => ({})) as { rendu?: string; jeton?: string }
  if (!jetonValide(rendu, jeton)) return Response.json({ erreur: "Jeton invalide" }, { status: 403 })
  const r = await lireRendu(rendu!)
  if (!r?.scene) return Response.json({ erreur: "Scène introuvable" }, { status: 404 })

  after(async () => {
    try {
      await orchestrer(r.id)
    } catch (e) {
      const message = String((e as Error)?.message ?? e)
      await signaler(r.id, r.compteId, "Rendu par morceaux échoué, passage à la Sandbox", message)
      try {
        await lancerSandbox(r.id)
      } catch (e2) {
        await echouer(r.id, `Les deux méthodes ont échoué. Morceaux : ${message}. Sandbox : ${String((e2 as Error)?.message ?? e2)}`)
      }
    }
  })
  return Response.json({ lance: true }, { status: 202 })
}
