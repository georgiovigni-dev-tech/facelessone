import { NextResponse } from "next/server"
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

// Clerk lit la session sur chaque page et route qui en a besoin.
// Sans session, le tableau de bord et l'admin renvoient vers /connexion.
// Le statut du compte (approuvé ou non) est vérifié ensuite côté serveur (src/lib/session.ts).
const protegees = createRouteMatcher(["/tableau-de-bord(.*)", "/admin(.*)"])

export default clerkMiddleware(async (auth, req) => {
  if (!protegees(req)) return
  const { userId } = await auth({ treatPendingAsSignedOut: false })
  if (!userId) {
    const url = new URL("/connexion", req.url)
    url.searchParams.set("suite", req.nextUrl.pathname)
    return NextResponse.redirect(url)
  }
})

export const config = {
  matcher: [
    // Toutes les pages, sauf les fichiers statiques et les routes qui ont leur propre accès :
    // MCP et OAuth des agents (jeton), webhooks (signature), vidéos de la vitrine (publiques),
    // et les pages publiques fixes (accueil, tarifs, doc, pages légales) : Clerk n'y sert qu'au
    // navigateur, et le passer côté serveur coûtait une redirection au premier chargement.
    "/((?!$|tarifs$|docs|mentions-legales|conditions-utilisation|conditions-vente|confidentialite|cookies|_next|api/mcp|api/webhooks|api/vitrine|api/rendu-serveur|api/voix-agent|oauth/token|oauth/register|\\.well-known|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|mp4|webmanifest)).*)",
    // Les routes /api qui servent des fichiers (.jpg, .mp4…) passent aussi par Clerk :
    // sans ça, auth() n'y trouve pas la session et les images du studio disparaissent.
    "/api/((?!mcp|webhooks|vitrine|rendu-serveur|voix-agent).*)",
  ],
}
