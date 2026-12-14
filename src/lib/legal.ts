import "server-only"
import { secrets } from "@/lib/secrets"

/**
 * Informations légales, réglables dans /admin/cles (section « Informations légales »).
 * Volontairement générales, comme la plupart des SaaS. Une ligne vide n'est pas affichée. Droit applicable : Bénin (choix de l'utilisateur, 2026-12-14).
 */
export const CLES_LEGAL = { editeur: "LEGAL_EDITEUR", email: "LEGAL_EMAIL", adresse: "LEGAL_ADRESSE", pays: "LEGAL_PAYS" } as const

export const MISE_A_JOUR = "14 décembre 2026"

export async function infosLegales() {
  const s = await secrets(CLES_LEGAL.editeur, CLES_LEGAL.email, CLES_LEGAL.adresse, CLES_LEGAL.pays)
  // Règle de l'utilisateur (2026-12-14) : une information non saisie dans /admin/cles
  // n'apparaît JAMAIS sur le site public. Aucune valeur par défaut ici.
  return {
    editeur: s[CLES_LEGAL.editeur]?.trim() || null,
    pays: s[CLES_LEGAL.pays]?.trim() || null,
    email: s[CLES_LEGAL.email]?.trim() || null,
    adresse: s[CLES_LEGAL.adresse]?.trim() || null,
  }
}

export { PAGES_LEGALES } from "@/lib/liens-legaux"
