import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { asc, count, inArray } from "drizzle-orm"
import { db, formats, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte } from "@/lib/studio"
import { MesChaines } from "./mes-chaines"

export const metadata = { title: "Mes chaînes · Faceless One" }

async function Contenu({ searchParams }: { searchParams: PageProps<"/tableau-de-bord/chaines">["searchParams"] }) {
  await connection()
  const moi = await compteConnecte()
  if (!moi) redirect("/connexion")
  const { chaines: cs, active } = await chainesDuCompte(moi)
  const ids = cs.map((c) => c.id)
  const [fs, nb] = await Promise.all([
    ids.length ? db.select({ id: formats.id, slug: formats.slug, nom: formats.nom, chaineId: formats.chaineId, technique: formats.technique }).from(formats).where(inArray(formats.chaineId, ids)).orderBy(asc(formats.creeLe)) : [],
    ids.length ? db.select({ chaineId: projets.chaineId, n: count() }).from(projets).where(inArray(projets.chaineId, ids)).groupBy(projets.chaineId) : [],
  ])
  return (
    <MesChaines
      ouvrirNouvelle={(await searchParams).nouvelle === "1"}
      active={active?.id ?? null}
      categories={fs.filter((f, i, l) => l.findIndex((x) => x.slug === f.slug) === i).map((f) => ({ id: f.id, slug: f.slug, nom: f.nom, technique: f.technique }))}
      chaines={cs.filter((c) => c.type !== "catalogue").map((c) => ({
        id: c.id, slug: c.slug, nom: c.nom, accroche: c.accroche, lettre: c.lettre, couleurs: c.couleurs, reseaux: c.reseaux,
        nbProjets: nb.find((x) => x.chaineId === c.id)?.n ?? 0,
        formats: fs.filter((f) => f.chaineId === c.id).map((f) => ({ id: f.id, slug: f.slug, nom: f.nom, technique: f.technique })),
      }))}
    />
  )
}

export default function PageChaines({ searchParams }: PageProps<"/tableau-de-bord/chaines">) {
  return <Suspense fallback={null}><Contenu searchParams={searchParams} /></Suspense>
}
