import { Suspense } from "react"
import { connection } from "next/server"
import { exigerSuperAdmin } from "@/lib/admin"
import { OFFRES_REGLABLES, reglagesOffres } from "@/lib/offres"
import { plateformeGratuite } from "@/lib/credits"
import { FormulaireOffres } from "./formulaire"

export const metadata = { title: "Offres · Console" }

async function Contenu() {
  await connection()
  await exigerSuperAdmin()
  const [offres, gratuite] = await Promise.all([reglagesOffres(), plateformeGratuite()])
  const lignes = offres.filter((o) => (OFFRES_REGLABLES as readonly string[]).includes(o.id)).map((o) => ({
    id: o.id, nom: o.nom, mensuel: o.mensuel ?? 0, xof: o.mensuelXof ?? 0, credits: o.credits ?? 0, periode: o.periode ?? "mois",
  }))
  return (
    <main className="grid grid-cols-1 gap-6 p-6 sm:p-10">
      <div>
        <h1 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Offres</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Le prix, la réserve de crédits et son rythme de recharge pour chaque offre. Au début de chaque période,
          le solde d&apos;un compte remonte jusqu&apos;à la réserve : il ne s&apos;y ajoute pas, et les crédits que vous
          avez offerts au-delà ne sont pas perdus. 5 crédits = 1 minute de vidéo.
        </p>
        {gratuite ? (
          <p className="mt-3 max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Le mode gratuit est allumé (Clés et modèles) : les achats sont fermés et les vidéos ne sont pas bloquées
            faute de crédits. Les réserves sont quand même comptées.
          </p>
        ) : null}
      </div>
      <FormulaireOffres lignes={lignes} />
    </main>
  )
}

export default function PageOffres() {
  return <Suspense fallback={<div className="p-10 text-sm text-muted-foreground">Chargement…</div>}><Contenu /></Suspense>
}
