"use server"

import { redirect } from "next/navigation"
import { compteConnecte, fermerSession } from "@/lib/session"
import { supprimerCompte } from "@/lib/suppression"

export type EtatSuppression = { erreur?: string }

/**
 * L'utilisateur supprime lui-même son compte (saisie de « SUPPRIMER »).
 * Plus de mot de passe depuis Clerk : la session Clerk active prouve déjà qui il est.
 */
export async function supprimerMonCompte(_: EtatSuppression, form: FormData): Promise<EtatSuppression> {
  const moi = await compteConnecte()
  if (!moi) redirect("/connexion")
  if (moi.role === "admin") return { erreur: "Le compte super administrateur ne peut pas être supprimé." }
  if (String(form.get("confirmation") ?? "").trim() !== "SUPPRIMER") return { erreur: "Écrivez SUPPRIMER en majuscules pour confirmer." }
  try {
    await supprimerCompte(moi.id, "utilisateur")
  } catch (e) {
    return { erreur: (e as Error).message }
  }
  await fermerSession()
  redirect("/?compte=supprime")
}
