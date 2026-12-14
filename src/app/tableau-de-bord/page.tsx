import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { assemblerCreations, chainesDuCompte, formatsDe, projetsDeChaine } from "@/lib/studio"
import { Accueil } from "./accueil"
import { plateforme } from "@/lib/reseaux"

export const metadata = { title: "Studio · Faceless One" }

async function Contenu() {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { active, chaines: toutes } = await chainesDuCompte(compte)
  const mesChaines = toutes.filter((c) => c.type !== "catalogue").map((c) => ({ slug: c.slug, nom: c.nom, lettre: c.lettre, couleurs: c.couleurs, reseaux: c.reseaux.map((r) => r.plateforme) }))
  if (!active) return <p className="p-10 text-muted-foreground">Aucune chaîne sur ce compte.</p>
  const [formats, projetsBruts] = await Promise.all([
    formatsDe(active.id),
    projetsDeChaine(compte.id, active.id),
  ])
  const creations = assemblerCreations(compte, projetsBruts, formats)
  return (
    <Accueil
      prenom={compte.nom.split(" ")[0]}
      chaine={{ nom: active.nom, catalogue: active.type === "catalogue", accroche: active.accroche, regles: active.regles, youtube: active.reseaux.map((r) => plateforme(r.plateforme).nom).join(" · ") || "Aucun réseau ajouté", couleurs: active.couleurs, lettre: active.lettre }}
      mesChaines={mesChaines}
      formats={formats.map((f) => ({
        ...f,
        nbVideos: creations.filter((c) => c.format?.slug === f.slug && c.video).length,
        nbEnCours: creations.filter((c) => c.format?.slug === f.slug && !c.video).length,
      }))}
      aReprendre={creations.filter((c) => !c.video).slice(0, 4)}
      enCours={creations.filter((c) => !c.video).length}
    />
  )
}

export default function PageAccueil() {
  return (
    <Suspense fallback={<div className="grid h-[calc(100svh-4rem)] place-items-center text-sm text-muted-foreground">Ouverture du studio…</div>}>
      <Contenu />
    </Suspense>
  )
}
