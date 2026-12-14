import { NextResponse, type NextRequest } from "next/server"
import { compteConnecte } from "@/lib/session"
import { COOKIE_CHAINE } from "@/lib/studio"
import { modeleDe } from "@/lib/modeles"

/**
 * « Utiliser ce modèle » : bascule sur la chaîne qui porte le format, puis ouvre le studio
 * pré-rempli. Le studio ne lit le modèle que dans l'URL ; rien n'est écrit avant « Créer ».
 */
export async function GET(req: NextRequest, { params }: RouteContext<"/tableau-de-bord/modeles/utiliser/[slug]">) {
  const compte = await compteConnecte()
  if (!compte) return NextResponse.redirect(new URL("/connexion", req.url))
  const m = modeleDe((await params).slug)
  if (!m) return NextResponse.redirect(new URL("/tableau-de-bord/modeles", req.url))
  const r = NextResponse.redirect(new URL(`/tableau-de-bord/creer?format=${m.format}&modele=${m.slug}`, req.url))
  r.cookies.set(COOKIE_CHAINE, m.chaine, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 })
  return r
}
