import { AuthenticateWithRedirectCallback } from "@clerk/nextjs"

export const metadata = { title: "Connexion · Faceless One" }

/**
 * Retour de Google ou Facebook. Clerk termine la connexion (ou l'inscription) sans rien afficher
 * de lui-même, puis renvoie vers la destination demandée. S'il manque quelque chose, retour à
 * /connexion, qui file au studio si le compte est approuvé ou affiche « en attente ».
 */
export default function PageRetour() {
  return (
    <main className="grid min-h-svh place-items-center text-sm text-muted-foreground">
      <p>Connexion en cours…</p>
      <AuthenticateWithRedirectCallback signInFallbackRedirectUrl="/connexion" signUpFallbackRedirectUrl="/connexion" continueSignUpUrl="/inscription" />
    </main>
  )
}
