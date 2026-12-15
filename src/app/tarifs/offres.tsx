"use client"

import Link from "next/link"
import { Fragment, useState } from "react"
import { Check, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { annuelParMois, CREDITS_PAR_MINUTE_TARIF, LIBELLE_PERIODE, type LigneComparatif, type Offre } from "@/lib/tarifs"

const prix = (m: number) => (Number.isInteger(m) ? `${m}` : m.toFixed(2).replace(".", ","))

function Bascule({ annuel, setAnnuel }: { annuel: boolean; setAnnuel: (v: boolean) => void }) {
  return (
    <div role="radiogroup" aria-label="Période de facturation" className="inline-flex rounded-full border bg-card p-1 text-sm">
      {([[false, "Mensuel"], [true, "Annuel"]] as const).map(([v, l]) => (
        <button key={l} type="button" role="radio" aria-checked={annuel === v} onClick={() => setAnnuel(v)}
          className={cn("flex items-center gap-2 rounded-full px-4 py-1.5 font-medium transition", annuel === v ? "bg-foreground text-background" : "text-foreground/70 hover:text-foreground")}>
          {l}{v ? <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", annuel ? "bg-brand text-white" : "bg-brand/15 text-brand")}>2 mois offerts</span> : null}
        </button>
      ))}
    </div>
  )
}

/** Créateur, Pro et Entreprise passent par /api/paiements ; Gratuit va à l'inscription. */
const passeParPaiement = (o: Offre) => Boolean(o.mensuel && o.credits) || o.id === "entreprise"

function Carte({ o, annuel }: { o: Offre; annuel: boolean }) {
  const lien = `/inscription?offre=${o.id}${annuel && o.mensuel ? "&periode=annuel" : ""}`
  return (
    <article className={cn("relative flex flex-col rounded-[28px] border bg-card p-7 text-left", o.populaire && "border-2 border-brand shadow-[0_24px_60px_-30px_oklch(0.63_0.22_33/0.6)]")}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[2.4rem] leading-none font-bold tracking-[-0.055em]">{o.nom}</h2>
        {o.populaire ? <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Le plus choisi</span> : null}
      </div>
      <p className="mt-5 flex items-baseline gap-1.5">
        {o.mensuel === null ? <span className="text-2xl font-semibold tracking-[-0.03em]">Sur devis</span> : (
          <>
            <span className="text-[2rem] font-semibold tracking-[-0.04em] tabular-nums">{prix(annuel ? annuelParMois(o.mensuel) : o.mensuel)} $</span>
            <span className="text-muted-foreground">/ mois</span>
          </>
        )}
      </p>
      <p className="mt-2 text-sm font-medium">
        {o.credits === null
          ? "Crédits sans limite"
          : <>{o.credits.toLocaleString("fr-FR")} crédits {LIBELLE_PERIODE[o.periode ?? "mois"]} <span className="font-normal text-muted-foreground">· {Math.floor(o.credits / CREDITS_PAR_MINUTE_TARIF)} min de vidéo</span></>}
      </p>
      <p className="mt-1 min-h-5 text-xs text-muted-foreground">
        {o.mensuel ? (annuel ? `Payé ${o.mensuel * 10} $ pour 12 mois au lieu de ${o.mensuel * 12} $` : "Payé pour un mois, sans abonnement") : o.mensuel === 0 ? "Sans carte bancaire" : ""}
      </p>
      <p className="mt-3 text-[15px] text-foreground/75">{o.pour}</p>
      {passeParPaiement(o) ? (
        // Offre payante ou Entreprise : /api/paiements décide (gratuit pour le moment → /tarifs/payer).
        <form method="post" action="/api/paiements" className="mt-6">
          <input type="hidden" name="offre" value={o.id} />
          <input type="hidden" name="periode" value={annuel ? "annuel" : "mensuel"} />
          <button type="submit" className={cn("flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-semibold transition",
            o.populaire ? "bg-brand text-white hover:brightness-105" : "bg-muted hover:bg-muted/70")}>
            {o.bouton}
          </button>
        </form>
      ) : (
        <Link href={lien} className={cn("mt-6 flex h-11 items-center justify-center rounded-xl text-[15px] font-semibold transition",
          o.populaire ? "bg-brand text-white hover:brightness-105" : "bg-muted hover:bg-muted/70")}>
          {o.bouton}
        </Link>
      )}
      <div className="mt-8 border-t pt-6">
        <p className="text-sm font-semibold">{o.titreListe}</p>
        {o.reprend ? <p className="mt-1 text-sm text-muted-foreground">{o.reprend}</p> : null}
        <ul className="mt-4 grid gap-2.5 text-[14.5px]">
          {o.points.map((p) => <li key={p} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{p}</li>)}
        </ul>
      </div>
    </article>
  )
}

function Valeur({ v }: { v: string | boolean }) {
  if (v === true) return <span className="mx-auto grid size-6 place-items-center rounded-full bg-brand text-white"><Check className="size-3.5" strokeWidth={3} /><span className="sr-only">Inclus</span></span>
  if (v === false) return <span className="mx-auto grid size-6 place-items-center text-foreground/30"><Minus className="size-4" /><span className="sr-only">Non inclus</span></span>
  return <span>{v}</span>
}

type Comparatif = { rubrique: string; lignes: LigneComparatif[] }[]

/** Offres et comparatif viennent du serveur : ils suivent les réglages de /admin/offres. */
export function Offres({ offres: OFFRES, comparatif: COMPARATIF }: { offres: Offre[]; comparatif: Comparatif }) {
  const [annuel, setAnnuel] = useState(false)
  return (
    <>
      <div className="mt-10 flex justify-center"><Bascule annuel={annuel} setAnnuel={setAnnuel} /></div>
      <div className="mx-auto mt-10 grid max-w-[1320px] gap-4 px-4 sm:px-6 md:grid-cols-2 xl:grid-cols-4">
        {OFFRES.map((o) => <Carte key={o.id} o={o} annuel={annuel} />)}
      </div>

      <section id="comparatif" className="mx-auto mt-32 hidden max-w-[1320px] scroll-mt-28 px-4 text-left sm:px-6 md:block">
        <h2 className="text-center text-[clamp(2.2rem,4.4vw,3.8rem)] leading-none font-bold tracking-[-0.055em]">Comparez les offres</h2>
        {/* Le tableau glisse sur le côté quand l'écran est étroit : c'est voulu, et c'est
            pour ça que l'en-tête ne colle qu'à partir de lg. Un thead « sticky » dans un
            conteneur défilant s'échappe du conteneur et fait glisser la page entière. */}
        <p className="mt-10 text-sm text-muted-foreground lg:hidden">Faites glisser le tableau vers la gauche pour voir toutes les offres.</p>
        <div className="relative mt-4 overflow-x-auto lg:mt-12">
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[15px]">
            <thead className="z-10 lg:sticky lg:top-24">
              <tr>
                <th className="w-[34%] bg-background" />
                {OFFRES.map((o) => (
                  <th key={o.id} scope="col" className={cn("bg-background px-3 pb-5 text-center align-bottom", o.populaire && "rounded-t-[20px] border-x-2 border-t-2 border-brand")}>
                    {o.populaire ? <span className="mb-2 inline-block rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">Le plus choisi</span> : null}
                    <span className="block text-2xl font-bold tracking-[-0.045em]">{o.nom}</span>
                    <span className="mt-1 block text-sm font-normal text-muted-foreground">{o.mensuel === null ? "Sur devis" : `${prix(annuel ? annuelParMois(o.mensuel) : o.mensuel)} $ / mois`}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARATIF.map((r) => (
                <Fragment key={r.rubrique}>
                  <tr>
                    <th scope="colgroup" className="border-b px-3 pt-10 pb-3 text-left text-base font-semibold">{r.rubrique}</th>
                    {OFFRES.map((o) => <td key={o.id} className={cn("border-b", o.populaire && "border-x-2 border-x-brand bg-brand/[0.04]")} />)}
                  </tr>
                  {r.lignes.map((l, k) => (
                    <tr key={l.nom} className={k % 2 ? "" : "bg-muted/45"}>
                      <th scope="row" className="rounded-l-lg px-3 py-3 text-left font-normal text-foreground/85">{l.nom}</th>
                      {l.valeurs.map((v, j) => (
                        <td key={j} className={cn("px-3 py-3 text-center", OFFRES[j].populaire && "border-x-2 border-brand bg-brand/[0.04]")}><Valeur v={v} /></td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
              <tr>
                <td />
                {OFFRES.map((o) => (
                  <td key={o.id} className={cn("px-3 pt-6 pb-5 text-center", o.populaire && "rounded-b-[20px] border-x-2 border-b-2 border-brand")}>
                    {passeParPaiement(o) ? (
                      <form method="post" action="/api/paiements">
                        <input type="hidden" name="offre" value={o.id} />
                        <input type="hidden" name="periode" value={annuel ? "annuel" : "mensuel"} />
                        <button type="submit" className={cn("inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold", o.populaire ? "bg-brand text-white" : "bg-muted hover:bg-muted/70")}>
                          {o.bouton}
                        </button>
                      </form>
                    ) : (
                      <Link href={`/inscription?offre=${o.id}`}
                        className={cn("inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold", o.populaire ? "bg-brand text-white" : "bg-muted hover:bg-muted/70")}>
                        {o.bouton}
                      </Link>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
