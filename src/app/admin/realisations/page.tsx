import { Suspense } from "react"
import { connection } from "next/server"
import { realisations } from "@/lib/admin"
import { Realisations } from "./realisations"

export const metadata = { title: "Réalisations · Console super admin" }

async function Contenu({ searchParams }: { searchParams: PageProps<"/admin/realisations">["searchParams"] }) {
  await connection()
  const { q } = (await searchParams) as { q?: string }
  const rs = await realisations()
  return (
    <Realisations
      recherche={q ?? ""}
      lignes={rs.map((r) => ({
        id: r.id, titre: r.titre, statut: r.statut, creeLe: r.creeLe.toISOString(), compte: r.compte, email: r.email, format: r.format,
        couleur: r.couleur, chaine: r.chaine, vertical: /9:16/.test(r.technique ?? ""),
        video: r.videoUrl ?? (r.video ? `/api/medias/videos/${encodeURIComponent(r.video)}?compte=${r.compteId}` : null),
        reglages: r.reglages,
      }))}
    />
  )
}

export default function PageRealisations({ searchParams }: PageProps<"/admin/realisations">) {
  return <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}><Contenu searchParams={searchParams} /></Suspense>
}
