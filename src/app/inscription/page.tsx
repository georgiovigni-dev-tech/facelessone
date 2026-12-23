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
    <CadreAuth photo={PHOTOS_AUTH.inscription} titre="Créez votre compte">
      <Suspense fallback={<SilhouetteFormulaire champs={3} />}>
        <Contenu />
      </Suspense>
      <p className="mt-6 text-center text-[14px] text-[#5f5f5f]">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="underline underline-offset-4 hover:text-[#212121]">Se connecter</Link>
      </p>
    </CadreAuth>
  )
}
