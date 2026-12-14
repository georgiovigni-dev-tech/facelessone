import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte, compterEnCours } from "@/lib/studio"
import { depenseDe } from "@/lib/credits"
import { Barre } from "./barre"

export const metadata = { title: "Studio · Faceless One" }

async function BarreStudio() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { chaines, active } = await chainesDuCompte(compte)
  // Les deux dernières lectures sont indépendantes : elles partent ensemble, pas l'une
  // après l'autre. À 250 ms l'aller-retour, la différence se voit à l'œil nu.
  const [enCours, depense] = await Promise.all([
    active ? compterEnCours(compte, active.id) : Promise.resolve(0),
    depenseDe(compte.id),
  ])
  return (
    <Barre
      chaines={chaines.map((c) => ({ slug: c.slug, nom: c.nom, lettre: c.lettre, couleurs: c.couleurs, type: c.type }))}
      active={active ? { slug: active.slug, nom: active.nom, lettre: active.lettre, couleurs: active.couleurs, type: active.type } : undefined}
      enCours={enCours}
      credits={{ solde: compte.credits, illimite: compte.illimite, depense }}
      compte={{ nom: compte.nom, email: compte.email, partage: compte.partageApprentissage, superAdmin: compte.role === "admin" }}
    />
  )
}

export default function LayoutStudio({ children }: LayoutProps<"/tableau-de-bord">) {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-[#f4f4f2]">
      <Suspense fallback={<div className="h-16 border-b bg-background" />}>
        <BarreStudio />
      </Suspense>
      <div className="min-w-0 flex-1 pb-20 xl:pb-0">{children}</div>
    </div>
  )
}
