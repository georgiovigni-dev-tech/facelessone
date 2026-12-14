import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { reglagesOffres } from "@/lib/offres"

export const ETIQUETTE_OFFRES = "offres"

/** Offres pour les pages publiques : gardées en cache, oubliées dès qu'on les modifie dans l'admin. */
export async function offresPubliques() {
  "use cache"
  cacheTag(ETIQUETTE_OFFRES)
  cacheLife("max")
  return reglagesOffres()
}
