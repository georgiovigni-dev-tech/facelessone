import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { and, desc, eq } from "drizzle-orm"
import { db, performances, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte } from "@/lib/studio"
import { Performances } from "./performances"

export const metadata = { title: "Performances · Faceless One" }

async function Contenu() {
  await connection()
  const moi = await compteConnecte()
  if (!moi) redirect("/connexion")
  const { active } = await chainesDuCompte(moi)
  if (!active) return null
  const [ps, perfs] = await Promise.all([
    db.select({ id: projets.id, dossier: projets.dossier, titre: projets.titre }).from(projets).where(and(eq(projets.compteId, moi.id), eq(projets.chaineId, active.id))).orderBy(desc(projets.creeLe)),
    db.select().from(performances).where(and(eq(performances.compteId, moi.id), eq(performances.chaineId, active.id))).orderBy(desc(performances.creeLe)),
  ])
  return (
    <Performances
      chaine={{ nom: active.nom, reseaux: active.reseaux }}
      projets={ps.map((p) => ({ dossier: p.dossier, titre: p.titre }))}
      envois={perfs.map((p) => ({
        id: p.id, titre: p.titre, notes: p.notes, plateforme: p.plateforme, analyse: p.analyse, creeLe: p.creeLe.toISOString(),
        video: ps.find((x) => x.id === p.projetId)?.titre ?? null,
        captures: p.fichiers.map((f) => `/api/medias/perfs/${p.id}/${encodeURIComponent(f)}`),
      }))}
    />
  )
}

export default function PagePerformances() {
  return <Suspense fallback={null}><Contenu /></Suspense>
}
