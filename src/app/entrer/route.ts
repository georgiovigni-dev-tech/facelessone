import { NextResponse } from "next/server"
import { compteClerk } from "@/lib/session"

/**
 * Aiguillage après une connexion ou une inscription (Google, Facebook, e-mail).
 * Tout se décide ici, côté serveur, AVANT le moindre affichage : un compte en attente ne voit
 * jamais le studio, même une fraction de seconde.
 */
function destination(suite: string | null) {
  return suite && (suite.startsWith("/tableau-de-bord") || suite.startsWith("/admin") || suite.startsWith("/oauth/authorize")) ? suite : "/tableau-de-bord"
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const aller = (chemin: string) => NextResponse.redirect(new URL(chemin, url.origin), 303)
  const compte = await compteClerk()
  // Nouveau compte : le questionnaire d'accueil passe avant tout (5 étapes facultatives).
  if (compte && !compte.bienvenueLe) return aller("/bienvenue")
  if (compte?.statut === "actif") return aller(destination(url.searchParams.get("suite")))
  if (compte) return aller("/compte-en-attente")
  // Session ouverte sans compte rattaché, ou pas de session : la page de connexion explique.
  return aller("/connexion")
}
