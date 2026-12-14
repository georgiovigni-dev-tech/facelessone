import "server-only"
import { revalidateTag, updateTag } from "next/cache"

/**
 * Vider les caches quand les données changent.
 *
 * Pourquoi ce fichier existe : la base est à 250 ms du site, donc les listes qui bougent peu
 * (chaînes, formats) sont gardées en cache — voir `src/lib/studio.ts`. Le prix à payer, c'est
 * qu'il faut penser à les oublier dès qu'on écrit. C'est le seul endroit où on le dit.
 *
 * Deux variantes, parce que Next ne permet pas la même chose partout :
 * - depuis une « server action », `majChaines` / `majFormats` : l'utilisateur revoit tout de
 *   suite ce qu'il vient de modifier ;
 * - depuis une route (outils MCP, API), `oublierChaines` / `oublierFormats`, car `updateTag`
 *   n'est autorisé que dans une action.
 */

export const etiquetteChaines = (compteId: string) => `chaines:${compteId}`
export const etiquetteFormats = (chaineId: string) => `formats:${chaineId}`

/** Depuis une server action : l'écriture est visible au prochain rendu, sans délai. */
export function majChaines(compteId: string) {
  updateTag(etiquetteChaines(compteId))
}
export function majFormats(chaineId: string) {
  updateTag(etiquetteFormats(chaineId))
}

/** Depuis une route ou un outil MCP : le cache est périmé, la prochaine lecture rafraîchit. */
export function oublierChaines(compteId: string) {
  revalidateTag(etiquetteChaines(compteId), "max")
}
export function oublierFormats(chaineId: string) {
  revalidateTag(etiquetteFormats(chaineId), "max")
}
