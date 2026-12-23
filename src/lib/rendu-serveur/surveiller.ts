import "server-only"
import { and, eq, isNotNull, lt } from "drizzle-orm"
import { db, rendus } from "@/db"
import { echouer, fermerRendusAbandonnes, signaler } from "./finir"
import { arreterSandbox, lancerSandbox } from "./sandbox"

type Rendu = typeof rendus.$inferSelect

/** Sans nouvelle depuis ce délai, la méthode en cours est considérée morte. */
const MORCEAUX_MUET_MS = 7 * 60 * 1000
const SANDBOX_MUETTE_MS = 45 * 60 * 1000

/**
 * Filet de sécurité, appelé à chaque etat_rendu : si la fonction des morceaux a été coupée
 * (délai Vercel dépassé, plantage) sans rien dire, on bascule sur la Sandbox ; si la Sandbox
 * se tait au-delà de son délai, le rendu est clos en échec et les crédits rendus.
 * La mise à jour conditionnelle garantit qu'un seul appel déclenche la bascule.
 */
export async function surveillerRendu(r: Rendu) {
  if (r.statut !== "en-cours" || !r.scene) return
  const muet = Date.now() - r.majLe.getTime()

  if (r.methode === "morceaux" && muet > MORCEAUX_MUET_MS) {
    const [pris] = await db.update(rendus).set({ methode: "bascule", majLe: new Date() })
      .where(and(eq(rendus.id, r.id), eq(rendus.methode, "morceaux"), lt(rendus.majLe, new Date(Date.now() - MORCEAUX_MUET_MS))))
      .returning({ id: rendus.id })
    if (!pris) return
    await signaler(r.id, r.compteId, "Rendu par morceaux interrompu sans réponse, passage à la Sandbox", `aucune nouvelle depuis ${Math.round(muet / 60000)} min`)
    try {
      await lancerSandbox(r.id)
    } catch (e) {
      await echouer(r.id, `Les deux méthodes ont échoué. Morceaux : interrompu. Sandbox : ${String((e as Error)?.message ?? e)}`)
    }
    return
  }

  if (r.methode === "sandbox" && muet > SANDBOX_MUETTE_MS) {
    await arreterSandbox(r.prisPar)
    await echouer(r.id, `La machine de secours n'a plus donné de nouvelles depuis ${Math.round(muet / 60000)} min.`)
  }
}

/**
 * Le même filet pour le studio, où personne n'appelle etat_rendu : les rendus en cours du compte sont
 * surveillés tant que la page est ouverte (flux et lecture de /api/rendus).
 */
export async function surveillerCompte(compteId: string) {
  const l = await db.select().from(rendus).where(and(eq(rendus.compteId, compteId), eq(rendus.statut, "en-cours"), isNotNull(rendus.scene))).limit(10)
  for (const r of l) await surveillerRendu(r)
  await fermerRendusAbandonnes()
}
