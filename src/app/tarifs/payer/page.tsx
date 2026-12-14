import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { Entete, Pied } from "@/components/landing/cadre"
import { offresPubliques } from "@/lib/offres-cache"
import { LIBELLE_PERIODE } from "@/lib/tarifs"
import { agregateursActifs } from "@/lib/paiement"
import { plateformeGratuite } from "@/lib/credits"

export const metadata = { title: "Choisir le paiement · Faceless One" }

const fcfa = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`

async function Choix({ searchParams }: { searchParams: Promise<{ offre?: string; periode?: string }> }) {
  await connection()
  const [{ offre = "", periode = "mensuel" }, actifs, gratuite] = await Promise.all([searchParams, agregateursActifs(), plateformeGratuite()])
  if (gratuite) {
    return (
      <>
        <h1 className="cal-titre text-center text-[34px] leading-tight sm:text-[44px]">Faceless One est gratuit pour le moment</h1>
        <p className="mt-3 text-center text-[17px] text-muted-foreground">Aucun abonnement n&apos;est nécessaire : créez vos vidéos librement.</p>
        <div className="mt-8 flex justify-center">
          <Link href="/tableau-de-bord" className="inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-[#242424] px-5 text-[15px] font-medium text-white hover:bg-[#3a3a3a]">Ouvrir le studio <ArrowRight className="size-4" /></Link>
        </div>
      </>
    )
  }
  const o = (await offresPubliques()).find((x) => x.id === offre && x.mensuel && x.credits)
  if (!o) return <p className="text-muted-foreground">Offre inconnue. <Link href="/tarifs" className="underline">Revenir aux tarifs</Link></p>
  const annuel = periode === "annuel"
  const prix = (id: string) =>
    id === "fedapay" ? (o.mensuelXof ? fcfa(annuel ? o.mensuelXof * 10 : o.mensuelXof) : null) : `${annuel ? o.mensuel! * 10 : o.mensuel} $`
  return (
    <>
      <h1 className="cal-titre text-[34px] leading-tight sm:text-[44px]">Comment voulez-vous payer ?</h1>
      <p className="mt-3 text-[17px] text-muted-foreground">
        Offre {o.nom} · {annuel ? "12 mois (10 payés)" : "1 mois"} · {o.credits!.toLocaleString("fr-FR")} crédits {LIBELLE_PERIODE[o.periode ?? "mois"]}. Paiement unique, sans abonnement.
      </p>
      {actifs.length ? (
        <div className="mt-8 grid grid-cols-1 gap-3">
          {actifs.map((a) => prix(a.id) && (
            <form key={a.id} method="post" action="/api/paiements">
              <input type="hidden" name="offre" value={o.id} />
              <input type="hidden" name="periode" value={annuel ? "annuel" : "mensuel"} />
              <input type="hidden" name="fournisseur" value={a.id} />
              <button type="submit" className="flex w-full min-w-0 items-center gap-4 rounded-2xl border bg-background p-5 text-left transition hover:border-foreground/40">
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold">{a.nom}</span>
                  <span className="block text-sm text-muted-foreground">{a.detail}</span>
                </span>
                <span className="shrink-0 text-[17px] font-semibold">{prix(a.id)}</span>
                <ArrowRight className="size-5 shrink-0 text-muted-foreground" />
              </button>
            </form>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border p-5 text-muted-foreground">Le paiement est indisponible pour le moment. Réessayez plus tard.</p>
      )}
    </>
  )
}

export default function PagePayer({ searchParams }: PageProps<"/tarifs/payer">) {
  return (
    <div className="flex min-h-svh flex-col">
      <Entete />
      <main className="mx-auto w-full max-w-xl flex-1 px-[22px] py-16 sm:px-6 sm:py-24">
        <Link href="/tarifs" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Tarifs</Link>
        <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
          <Choix searchParams={searchParams as Promise<{ offre?: string; periode?: string }>} />
        </Suspense>
      </main>
      <Pied />
    </div>
  )
}
