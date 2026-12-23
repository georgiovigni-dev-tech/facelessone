import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte, compterEnCours } from "@/lib/studio"
import { depenseDe, plateformeGratuite } from "@/lib/credits"
import { Lateral } from "@/components/espace/lateral"
import { Atelier } from "@/components/nuit"
import { Barre } from "./barre"

export const metadata = { title: "Studio · Faceless One" }

async function BarreStudio() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { chaines, active } = await chainesDuCompte(compte)
  // Les deux dernières lectures sont indépendantes : elles partent ensemble, pas l'une
  // après l'autre. À 250 ms l'aller-retour, la différence se voit à l'œil nu.
  const [enCours, depense, gratuite] = await Promise.all([
    active ? compterEnCours(compte, active.id) : Promise.resolve(0),
    depenseDe(compte.id),
    plateformeGratuite(),
  ])
  // Gratuit : seuls les super administrateurs voient les crédits.
  const voitCredits = !gratuite || compte.role === "admin"
  return (
    <Barre
      chaines={chaines.map((c) => ({ slug: c.slug, nom: c.nom, lettre: c.lettre, couleurs: c.couleurs, type: c.type }))}
      active={active ? { slug: active.slug, nom: active.nom, lettre: active.lettre, couleurs: active.couleurs, type: active.type } : undefined}
      enCours={enCours}
      credits={voitCredits ? { solde: compte.credits, illimite: compte.illimite, depense } : null}
      compte={{ nom: compte.nom, email: compte.email, partage: compte.partageApprentissage, superAdmin: compte.role === "admin" }}
    />
  )
}

export default function LayoutStudio({ children }: LayoutProps<"/tableau-de-bord">) {
  return (
    <div className="atelier flex min-h-svh flex-col bg-background text-foreground lg:flex-row">
      <Atelier />
      <Suspense fallback={<><div className="h-14 border-b bg-sidebar lg:hidden" /><Lateral /></>}>
        <BarreStudio />
      </Suspense>
      <div className="min-w-0 flex-1 overflow-x-clip pb-20 lg:pb-0">{children}</div>
    </div>
  )
}
