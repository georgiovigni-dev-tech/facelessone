import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CadreAuth, PHOTOS_AUTH } from "@/components/auth/cadre-auth"
import { FormulaireConnexion, SilhouetteFormulaire } from "@/components/auth/formulaires"
import { auth } from "@clerk/nextjs/server"
import { compteClerk } from "@/lib/session"
import { ScriptCloudflare, verificationActive } from "@/lib/humain"
import { BoutonDeconnexion } from "@/components/auth/deconnexion"

export const metadata = { title: "Connexion · Faceless One" }

/** Seules les adresses internes sont acceptées comme destination après connexion. */
function destination(suite?: string) {
  return suite && (suite.startsWith("/tableau-de-bord") || suite.startsWith("/admin") || suite.startsWith("/oauth/authorize")) ? suite : "/tableau-de-bord"
}

async function Contenu({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const suite = destination((await searchParams).suite)
  const compte = await compteClerk()
  if (compte && !compte.bienvenueLe) redirect("/bienvenue")

  // Connecté et approuvé : on file directement là où il allait.
  if (compte?.statut === "actif") redirect(suite)

  // Connecté avec Clerk, mais le compte attend l'approbation (ou a été refusé) : écran à part.
  if (compte) redirect("/compte-en-attente")

  // Session Clerk ouverte, mais aucun compte n'a pu y être rattaché (adresse non vérifiée…) :
  // on ne remontre pas le formulaire, Clerk répondrait « déjà connecté ».
  if ((await auth({ treatPendingAsSignedOut: false })).userId) {
    return (
      <div className="rounded-[18px] bg-[#f3f4f6] p-6">
        <p className="text-[15px] font-semibold text-[#242424]">Connexion impossible pour le moment</p>
        <p className="mt-2 text-[15px] leading-relaxed text-[#676b75]">Votre adresse e-mail n&apos;a pas pu être vérifiée. Déconnectez-vous puis réessayez, de préférence avec Google.</p>
        <div className="mt-5"><BoutonDeconnexion className="h-10 rounded-[12px] border bg-white px-4 text-[14px] font-medium text-[#242424] hover:bg-[#f9fafb]" /></div>
      </div>
    )
  }

  const verification = await verificationActive()
  return <>{verification ? <ScriptCloudflare /> : null}<FormulaireConnexion suite={suite} verification={verification} /></>
}

export default function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <CadreAuth photo={PHOTOS_AUTH.connexion}>
      <p className="text-sm text-muted-foreground">Bienvenue sur <span className="font-medium text-foreground">Faceless One</span></p>
      <h1 className="mt-2 mb-8 text-[2rem] leading-[1.12] font-semibold tracking-[-0.04em]">Connectez-vous à votre atelier</h1>
      <Suspense fallback={<SilhouetteFormulaire champs={2} />}>
        <Contenu searchParams={searchParams as Promise<{ suite?: string }>} />
      </Suspense>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-medium text-foreground underline-offset-4 hover:underline">Créer un compte</Link>
      </p>
    </CadreAuth>
  )
}
