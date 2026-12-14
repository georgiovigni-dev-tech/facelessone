import { Suspense } from "react"
import { connection } from "next/server"
import { historiqueEntrainements } from "@/lib/admin"
import { DELAI_JOURS, fileDExamen, statsJeuDeDonnees } from "@/lib/entrainement"
import { Entrainement } from "./entrainement"

export const metadata = { title: "Entraînement · Console super admin" }

async function Contenu() {
  await connection()
  const [stats, file, historique] = await Promise.all([statsJeuDeDonnees(), fileDExamen(), historiqueEntrainements()])
  return (
    <Entrainement
      stats={stats}
      delai={DELAI_JOURS}
      file={file.map((e) => ({ id: e.id, score: e.score, contenu: e.contenu as Record<string, unknown>, creeLe: e.creeLe.toISOString() }))}
      historique={historique.map(({ e, par }) => ({
        id: e.id, type: e.type, statut: e.statut, nbCreations: e.nbCreations, nbComptes: e.nbComptes, nbFormats: e.nbFormats,
        fichier: e.fichier, notes: e.notes, details: e.details, creeLe: e.creeLe.toISOString(), par,
      }))}
    />
  )
}

export default function PageEntrainement() {
  return <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}><Contenu /></Suspense>
}
