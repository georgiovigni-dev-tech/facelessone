import type { FormatStudio } from "@/lib/studio"

/** Le format accepte-t-il ce style de la bibliothèque ? Liste blanche d'abord, sinon les 99 moins les refusés. */
export function accepteStyle(f: FormatStudio, slug: string) {
  if (!f.bibliothequeStyles && !f.stylesAutorises) return false
  return f.stylesAutorises ? f.stylesAutorises.includes(slug) : !f.stylesInterdits.includes(slug)
}

/**
 * Partir d'un style seul : quel format porte la vidéo ? Le format « 99 styles » en priorité,
 * sinon le premier qui ouvre la bibliothèque et accepte ce style. `seul` restreint à un format donné.
 */
export function formatPourStyle(formats: FormatStudio[], slug: string, seul?: string) {
  const ok = formats.filter((f) => f.bibliothequeStyles && accepteStyle(f, slug) && (!seul || f.slug === seul))
  return ok.find((f) => f.slug === "lemo-studio") ?? ok[0] ?? null
}
