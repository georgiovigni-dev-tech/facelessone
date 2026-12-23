import { compteConnecte } from "@/lib/session"
import { empreinte, rendusDuCompte } from "@/lib/rendus"
import { surveillerCompte } from "@/lib/rendu-serveur/surveiller"

/**
 * Flux des rendus en direct : /api/rendus/flux (SSE).
 *
 * Le navigateur écoute, il n'envoie rien : un flux descendant suffit, donc SSE et pas WebSocket.
 * On relit la base toutes les 2 s et on n'envoie que si l'état a changé (voir empreinte()).
 * Le navigateur se reconnecte tout seul si la connexion tombe.
 */

const PAS = 2000 // relecture de la base
const BATTEMENT = 20_000 // commentaire SSE, pour que les intermédiaires ne coupent pas
const SURVEILLANCE = 60_000 // relance un rendu dont la machine s'est tue
const DUREE_MAX = 5 * 60_000 // on ferme au bout de 5 min ; le navigateur rouvre aussitôt

export async function GET(req: Request) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const compteId = compte.id

  const encodeur = new TextEncoder()
  let minuteur: ReturnType<typeof setInterval> | undefined
  let garde: ReturnType<typeof setInterval> | undefined
  let fin: ReturnType<typeof setTimeout> | undefined

  const flux = new ReadableStream({
    async start(controleur) {
      let vivant = true
      let derniere = ""
      let dernierEnvoi = Date.now()

      const envoyer = (evenement: string, donnees: unknown) => {
        if (!vivant) return
        try {
          controleur.enqueue(encodeur.encode(`event: ${evenement}\ndata: ${JSON.stringify(donnees)}\n\n`))
          dernierEnvoi = Date.now()
        } catch { vivant = false }
      }

      const fermer = () => {
        if (!vivant) return
        vivant = false
        if (minuteur) clearInterval(minuteur)
        if (garde) clearInterval(garde)
        if (fin) clearTimeout(fin)
        try { controleur.close() } catch { /* déjà fermé */ }
      }

      req.signal.addEventListener("abort", fermer)

      const relire = async () => {
        if (!vivant) return
        try {
          const vues = await rendusDuCompte(compteId)
          const e = empreinte(vues)
          if (e !== derniere) {
            derniere = e
            envoyer("rendus", vues)
          } else if (Date.now() - dernierEnvoi > BATTEMENT) {
            // commentaire SSE : garde la connexion ouverte sans rien changer côté client
            try { controleur.enqueue(encodeur.encode(": battement\n\n")) ; dernierEnvoi = Date.now() } catch { vivant = false }
          }
        } catch (err) {
          envoyer("erreur", { message: err instanceof Error ? err.message : "lecture impossible" })
        }
      }

      await relire() // premier envoi immédiat : le studio ne reste jamais vide
      minuteur = setInterval(relire, PAS)
      const surveiller = () => surveillerCompte(compteId).catch(() => {})
      void surveiller()
      garde = setInterval(surveiller, SURVEILLANCE)
      fin = setTimeout(fermer, DUREE_MAX)
    },
    cancel() {
      if (minuteur) clearInterval(minuteur)
      if (garde) clearInterval(garde)
      if (fin) clearTimeout(fin)
    },
  })

  return new Response(flux, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // empêche la mise en tampon par un proxy
    },
  })
}
