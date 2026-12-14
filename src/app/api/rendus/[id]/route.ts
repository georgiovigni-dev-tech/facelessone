import { compteConnecte } from "@/lib/session"
import { annulerRendu } from "@/lib/rendus"
import { noter } from "@/lib/journal"
import { rembourserRendu } from "@/lib/credits"

/** DELETE /api/rendus/<id> → annule un rendu en cours. Ne supprime rien : le rendu reste visible. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const { id } = await params
  const r = await annulerRendu(compte.id, id)
  if (!r) return Response.json({ erreur: "Rendu introuvable" }, { status: 404 })
  await noter(compte.id, "rendu.annule", { rendu: id })
  // Rien n'a été livré : les crédits prélevés au lancement reviennent sur le compte.
  const remb = await rembourserRendu(compte.id, id, "Annulé depuis le site")
  return Response.json({ id: r.id, statut: r.statut, credits: remb?.solde ?? null })
}
