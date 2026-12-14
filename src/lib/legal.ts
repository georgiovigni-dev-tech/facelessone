import "server-only"
import { secrets } from "@/lib/secrets"

/**
 * Informations légales, réglables dans /admin/cles (section « Informations légales »).
 * Volontairement générales, comme la plupart des SaaS : l'éditeur s'appelle « Faceless One »
 * tant que rien d'autre n'est saisi. Droit applicable : Bénin (choix de l'utilisateur, 2026-12-14).
 */
export const CLES_LEGAL = { editeur: "LEGAL_EDITEUR", email: "LEGAL_EMAIL", adresse: "LEGAL_ADRESSE" } as const

export const PAYS = "Bénin"
export const MISE_A_JOUR = "14 décembre 2026"

export async function infosLegales() {
  const s = await secrets(CLES_LEGAL.editeur, CLES_LEGAL.email, CLES_LEGAL.adresse)
  return {
    editeur: s[CLES_LEGAL.editeur]?.trim() || "Faceless One",
    email: s[CLES_LEGAL.email]?.trim() || null,
    adresse: s[CLES_LEGAL.adresse]?.trim() || null,
  }
}

export { PAGES_LEGALES } from "@/lib/liens-legaux"
