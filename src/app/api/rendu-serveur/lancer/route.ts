import { after } from "next/server"
import { jetonValide } from "@/lib/rendu-serveur/outils"
import { orchestrer } from "@/lib/rendu-serveur/morceaux"
import { lancerSandbox } from "@/lib/rendu-serveur/sandbox"
import { echouer, lireRendu, signaler } from "@/lib/rendu-serveur/finir"

export const maxDuration = 300

/**
 * Lance la fabrication d'une scène envoyée par l'agent (outil MCP envoyer_scene).
 * Répond tout de suite ; le travail continue en arrière-plan, sur une Sandbox.
 *
 * La méthode « morceaux » (fonctions en parallèle, puis Sandbox au moindre échec) reste dans le code mais
 * ne sert qu'avec RENDU_MORCEAUX=1 : sur le plan gratuit de Vercel, une seule vidéo 3D de 30 s y brûle plus
 * d'une heure de calcul sur les 4 du mois, et le quota dépassé met TOUT le site en pause (mesuré le
 * 2026-12-23). La Sandbox a son propre quota : épuisé, seuls les rendus s'arrêtent.
 */
export async function POST(req: Request) {
  const { rendu, jeton } = await req.json().catch(() => ({})) as { rendu?: string; jeton?: string }
  if (!jetonValide(rendu, jeton)) return Response.json({ erreur: "Jeton invalide" }, { status: 403 })
  const r = await lireRendu(rendu!)
  if (!r?.scene) return Response.json({ erreur: "Scène introuvable" }, { status: 404 })

  after(async () => {
    if (process.env.RENDU_MORCEAUX !== "1") {
      try {
        await lancerSandbox(r.id)
      } catch (e) {
        const m = String((e as Error)?.message ?? e)
        await echouer(r.id, /402|429|quota|limit|paused|payment/i.test(m) ? `Le quota de calcul gratuit du mois est atteint : la vidéo n'a pas pu être fabriquée sur le serveur. (${m.slice(0, 200)})` : `La machine de rendu n'a pas démarré : ${m}`)
      }
      return
    }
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
