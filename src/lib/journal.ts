import "server-only"
import { db, journal } from "@/db"

export type TypeEvenement = "projet.cree" | "voix.recue" | "etapes.cochees" | "video.rendue" | "video.supprimee" | "projet.supprime" | "references.envoyees" | "performances.envoyees" | "performances.analysees"
  // Rendus : un travail de production, du lancement à la livraison (docs/architecture-rendu.md)
  | "rendu.lance" | "rendu.annule" | "rendu.echoue"
  // Bibliothèque partagée : une pièce écrite par un agent, rangée pour les vidéos suivantes
  | "piece.ajoutee"
  | "agent.autorise" | "agent.retire"
  // Anti-abus : un compte a atteint une limite (appels MCP par minute ou vidéos par jour)
  | "limite.depassee"
  // Modération : une demande au contenu interdit a été refusée (src/lib/moderation.ts)
  | "contenu.refuse"
  // Un agent IA (ou une erreur interne d'un outil MCP) a signalé un problème
  | "probleme.signale"
  | "paiement.reussi" | "paiement.ecart"

/**
 * Note une action de création dans le journal. Ne fait jamais échouer l'action elle-même.
 * Les données servent au suivi et, si le compte a donné son accord, à réentraîner les modèles
 * (export : `npx tsx scripts/export-apprentissage.ts`).
 */
export async function noter(compteId: string, type: TypeEvenement, donnees: Record<string, unknown>, opts: { projetId?: string | null; source?: "studio" | "agent" } = {}) {
  try {
    await db.insert(journal).values({ compteId, type, donnees, projetId: opts.projetId ?? null, source: opts.source ?? "studio" })
  } catch (e) {
    console.error("journal :", (e as Error).message)
  }
}
