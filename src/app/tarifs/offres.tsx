"use client"

import Link from "@/components/landing/lien"
import { Fragment, useState } from "react"
import { Check, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { annuelParMois, CREDITS_PAR_MINUTE_TARIF, LIBELLE_PERIODE, type LigneComparatif, type Offre } from "@/lib/tarifs"

const prix = (m: number) => (Number.isInteger(m) ? `${m}` : m.toFixed(2).replace(".", ","))

function Bascule({ annuel, setAnnuel }: { annuel: boolean; setAnnuel: (v: boolean) => void }) {
  return (
    <div role="radiogroup" aria-label="Période de facturation" className="inline-flex rounded-[6px] bg-muted p-1 text-[14px] tracking-[-0.03em]">
      {([[false, "Mensuel"], [true, "Annuel"]] as const).map(([v, l]) => (
        <button key={l} type="button" role="radio" aria-checked={annuel === v} onClick={() => setAnnuel(v)}
          className={cn("flex h-9 items-center gap-2 rounded-[2px] px-4 font-medium transition", annuel === v ? "bg-foreground text-background" : "text-foreground/70 hover:text-foreground")}>
          {l}{v ? <span className={cn("text-[12px] font-medium", annuel ? "text-background/75" : "text-muted-foreground")}>2 mois offerts</span> : null}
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
    <article className={cn("relative flex flex-col rounded-[14px] p-7 text-left sm:p-8", o.populaire ? "dark bg-[#0a0a0a] text-white" : "bg-muted text-foreground")}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[32px] leading-9">{o.nom}</h2>
        {o.populaire ? <span className="flex shrink-0 items-center gap-2 pt-2 text-[13px]"><span className="size-2 bg-vif" />Le plus choisi</span> : null}
      </div>
      <p className="mt-8 flex items-baseline gap-1.5">
        {o.mensuel === null ? <span className="titre text-[28px]">Sur devis</span> : (
          <>
            <span className="titre text-[36px] tabular-nums">{prix(annuel ? annuelParMois(o.mensuel) : o.mensuel)} $</span>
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
          <button type="submit" className={cn("flex h-10 w-full items-center justify-center rounded-[2px] text-[14px] font-medium tracking-[-0.03em] transition",
            "bg-primary text-primary-foreground hover:bg-primary/85")}>
            {o.bouton}
          </button>
        </form>
      ) : (
        <Link href={lien} className={cn("mt-6 flex h-10 items-center justify-center rounded-[2px] text-[14px] font-medium tracking-[-0.03em] transition",
          "bg-primary text-primary-foreground hover:bg-primary/85")}>
          {o.bouton}
        </Link>
      )}
      <div className="mt-8 border-t pt-6">
        <p className="text-sm font-semibold">{o.titreListe}</p>
        {o.reprend ? <p className="mt-1 text-sm text-muted-foreground">{o.reprend}</p> : null}
        <ul className="mt-4 grid gap-2.5 text-[14.5px]">
          {o.points.map((p) => <li key={p} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0" />{p}</li>)}
        </ul>
      </div>
    </article>
  )
}

function Valeur({ v }: { v: string | boolean }) {
  if (v === true) return <span className="mx-auto grid size-6 place-items-center"><Check className="size-[18px]" /><span className="sr-only">Inclus</span></span>
  if (v === false) return <span className="mx-auto grid size-6 place-items-center text-foreground/30"><Minus className="size-4" /><span className="sr-only">Non inclus</span></span>
  return <span>{v}</span>
}

type Comparatif = { rubrique: string; lignes: LigneComparatif[] }[]

/** Offres et comparatif viennent du serveur : ils suivent les réglages de /admin/offres. */
export function Offres({ offres: OFFRES, comparatif: COMPARATIF }: { offres: Offre[]; comparatif: Comparatif }) {
  const [annuel, setAnnuel] = useState(false)
  return (
    <>
      <div className="mt-10 flex"><Bascule annuel={annuel} setAnnuel={setAnnuel} /></div>
      <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {OFFRES.map((o) => <Carte key={o.id} o={o} annuel={annuel} />)}
      </div>

      <section id="comparatif" className="mt-32 hidden scroll-mt-28 md:block">
        <h2 className="text-[43px] leading-[1.09]">Comparez les offres<span className="text-vif">.</span></h2>
        {/* Le tableau glisse sur le côté quand l'écran est étroit : c'est voulu, et c'est
            pour ça que l'en-tête ne colle qu'à partir de lg. Un thead « sticky » dans un
            conteneur défilant s'échappe du conteneur et fait glisser la page entière. */}
        <p className="mt-10 text-sm text-muted-foreground lg:hidden">Faites glisser le tableau vers la gauche pour voir toutes les offres.</p>
        <div className="relative mt-4 overflow-x-auto lg:mt-12">
          <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[15px]">
            <thead className="z-10 lg:sticky lg:top-24">
              <tr>
                <th className="w-[34%] border-b border-foreground/60 bg-background" />
                {OFFRES.map((o) => (
                  <th key={o.id} scope="col" className={cn("border-b border-foreground/60 bg-background px-3 pt-5 pb-5 text-center align-bottom", o.populaire && "bg-muted")}>
                    {o.populaire ? <span className="mb-2 inline-flex items-center gap-2 text-[12px] font-normal"><span className="size-1.5 bg-vif" />Le plus choisi</span> : null}
                    <span className="titre block text-[22px]">{o.nom}</span>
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
                    {OFFRES.map((o) => <td key={o.id} className={cn("border-b", o.populaire && "bg-muted")} />)}
                  </tr>
                  {r.lignes.map((l) => (
                    <tr key={l.nom}>
                      <th scope="row" className="border-b px-3 py-3.5 text-left font-normal text-foreground/85">{l.nom}</th>
                      {l.valeurs.map((v, j) => (
                        <td key={j} className={cn("border-b px-3 py-3.5 text-center", OFFRES[j].populaire && "bg-muted")}><Valeur v={v} /></td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
              <tr>
                <td />
                {OFFRES.map((o) => (
                  <td key={o.id} className={cn("px-3 pt-6 pb-5 text-center", o.populaire && "bg-muted")}>
                    {passeParPaiement(o) ? (
                      <form method="post" action="/api/paiements">
                        <input type="hidden" name="offre" value={o.id} />
                        <input type="hidden" name="periode" value={annuel ? "annuel" : "mensuel"} />
                        <button type="submit" className={cn("inline-flex h-10 items-center rounded-[2px] bg-primary px-4 text-[14px] font-medium tracking-[-0.03em] text-primary-foreground hover:bg-primary/85")}>
                          {o.bouton}
                        </button>
                      </form>
                    ) : (
                      <Link href={`/inscription?offre=${o.id}`}
                        className={cn("inline-flex h-10 items-center rounded-[2px] bg-primary px-4 text-[14px] font-medium tracking-[-0.03em] text-primary-foreground hover:bg-primary/85")}>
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
