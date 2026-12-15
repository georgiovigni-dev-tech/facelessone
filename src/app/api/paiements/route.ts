import { NextResponse } from "next/server"
import { compteConnecte } from "@/lib/session"
import { origineDe } from "@/lib/oauth"
import { agregateursActifs, ouvrir } from "@/lib/paiement"
import { plateformeGratuite } from "@/lib/credits"

/**
 * Bouton « Choisir Créateur / Pro » de /tarifs.
 * Un seul agrégateur allumé → sa page de paiement directement. Plusieurs → /tarifs/payer pour choisir.
 * Inscriptions fermées : il faut un compte connecté (approuvé) pour acheter.
 */
export async function POST(req: Request) {
  const origine = origineDe(req)
  const form = await req.formData()
  const offre = String(form.get("offre") ?? ""), periode = String(form.get("periode") ?? "mensuel")
  const demande = String(form.get("fournisseur") ?? "")
  // Plateforme gratuite : aucun achat possible, on renvoie vers la page qui l'explique.
  if (await plateformeGratuite()) return NextResponse.redirect(`${origine}/tarifs/payer?offre=${encodeURIComponent(offre)}`, 303)
  // Entreprise (sur devis) ne se paie pas en ligne : même chemin qu'avant, la demande d'inscription.
  if (offre === "entreprise") return NextResponse.redirect(`${origine}/inscription?offre=entreprise`, 303)
  const compte = await compteConnecte()
  if (!compte) return NextResponse.redirect(`${origine}/connexion?suite=${encodeURIComponent("/tarifs")}`, 303)
  const actifs = await agregateursActifs()
  const choisi = actifs.find((a) => a.id === demande) ?? (actifs.length === 1 ? actifs[0] : null)
  if (!choisi) {
    if (!actifs.length) return NextResponse.redirect(`${origine}/tableau-de-bord/compte?paiement=indisponible`, 303)
    const q = new URLSearchParams({ offre, periode })
    return NextResponse.redirect(`${origine}/tarifs/payer?${q}`, 303)
  }
  try {
    const url = await ouvrir(choisi.id, { id: compte.id, nom: compte.nom, email: compte.email }, offre, periode, origine)
    return NextResponse.redirect(url, 303)
  } catch (e) {
    console.error("[paiement]", e)
    return NextResponse.redirect(`${origine}/tableau-de-bord/compte?paiement=indisponible`, 303)
  }
}
