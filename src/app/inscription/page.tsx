import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CadreAuth, PHOTOS_AUTH } from "@/components/auth/cadre-auth"
import { FormulaireInscription, SilhouetteFormulaire } from "@/components/auth/formulaires"
import { ScriptCloudflare, verificationActive } from "@/lib/humain"
import { compteClerk } from "@/lib/session"

export const metadata = { title: "Créer un compte · Faceless One" }

/** Déjà connecté : la page de connexion montre l'état du compte (approuvé ou en attente). */
async function Contenu() {
  const [compte, verification] = await Promise.all([compteClerk(), verificationActive()])
  if (compte) redirect("/connexion")
  // Après l'inscription, la page de connexion affiche « en attente d'approbation ».
  return <>{verification ? <ScriptCloudflare /> : null}<FormulaireInscription verification={verification} /></>
}

export default function PageInscription() {
  return (
    <CadreAuth photo={PHOTOS_AUTH.inscription}>
      <p className="text-sm text-muted-foreground">Bienvenue sur <span className="font-medium text-foreground">Faceless One</span></p>
      <h1 className="mt-2 mb-3 text-[2rem] leading-[1.12] font-semibold tracking-[-0.04em]">Créez votre atelier en une minute</h1>
      <p className="mb-8 text-[15px] text-muted-foreground">Inscription sur invitation : votre compte est activé après validation.</p>
      <Suspense fallback={<SilhouetteFormulaire champs={3} />}>
        <Contenu />
      </Suspense>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="font-medium text-foreground underline-offset-4 hover:underline">Se connecter</Link>
      </p>
    </CadreAuth>
  )
}
