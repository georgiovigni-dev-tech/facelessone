"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { VideoVitrine } from "./video-vitrine"

/* ---------------- Format d'image : 9:16 / 16:9 / 1:1 (comme le choix de langue de HeyGen) ---------------- */

const SORTIES = [
  { id: "horizontal", nom: "Horizontal 16:9", aide: "YouTube", ratio: "aspect-video w-full max-h-full", video: "coree-large" },
  { id: "vertical", nom: "Vertical 9:16", aide: "Shorts, TikTok, Reels", ratio: "aspect-[9/16] h-full", video: "short" },
  { id: "carre", nom: "Carré 1:1", aide: "Fil Instagram, Facebook", ratio: "aspect-square h-full", video: "enigme" },
] as const

export function ChoixFormat() {
  const [actif, setActif] = useState<(typeof SORTIES)[number]["id"]>("horizontal")
  const s = SORTIES.find((x) => x.id === actif)!
  return (
    <div className="relative grid h-[clamp(360px,44vw,600px)] place-items-center overflow-hidden bg-muted p-6 pb-20 sm:p-10 sm:pb-24">
      <div key={s.id} className={cn("relative overflow-hidden rounded-[2px] bg-black transition-all duration-500", s.ratio)}>
        <VideoVitrine nom={s.video} alt={`Exemple de vidéo au format ${s.nom}`} />
      </div>
      <div role="radiogroup" aria-label="Format d'image" className="absolute inset-x-0 bottom-5 flex flex-wrap justify-center gap-2 px-4">
        {SORTIES.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={x.id === actif} onClick={() => setActif(x.id)}
            className={cn("flex items-center gap-2 border px-4 py-2 text-[15px] font-semibold transition",
              x.id === actif ? "border-brand bg-brand text-white" : "border-border bg-background hover:border-foreground/40")}>
            <span aria-hidden className={cn("rounded-[2px] border-2 border-current", x.id === "vertical" ? "h-4 w-2.5" : x.id === "horizontal" ? "h-2.5 w-4" : "size-3.5")} />
            {x.nom}<span className="hidden text-xs font-normal opacity-70 sm:inline">· {x.aide}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------------- « Créé avec Faceless One » : défilé continu (comme la communauté HeyGen) ---------------- */

export type Creation = { video: string; titre: string; format: string }

export function DefileCreations({ creations }: { creations: Creation[] }) {
  const [pause, setPause] = useState(false)
  const piste = useRef<HTMLDivElement>(null)
  const decaler = (sens: number) => piste.current?.scrollBy({ left: sens * 320, behavior: "smooth" })
  useEffect(() => {
    const el = piste.current
    if (!el || pause || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0, avant = 0, pos = el.scrollLeft
    const pas = (t: number) => {
      if (avant && !document.hidden) {
        pos += (t - avant) * 0.04 // position décimale gardée à part : scrollLeft arrondit
        if (pos >= el.scrollWidth / 2) pos -= el.scrollWidth / 2
        el.scrollLeft = pos
      }
      avant = t
      raf = requestAnimationFrame(pas)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [pause])
  const liste = [...creations, ...creations]
  return (
    <div>
      <div ref={piste} className="flex overflow-x-hidden" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
        {liste.map((c, i) => (
          <figure key={i} aria-hidden={i >= creations.length} className="relative aspect-[3/4] w-[260px] shrink-0 overflow-hidden bg-muted sm:w-[320px]">
            <VideoVitrine nom={c.video} alt={`Vidéo « ${c.titre} » créée avec Faceless One`} />
            <figcaption className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[oklch(0.3_0.1_35/0.85)] via-transparent to-transparent p-5 text-white">
              <span className="text-[11px] font-medium tracking-wide text-white/75 uppercase">{c.format}</span>
              <span className="mt-1 text-lg leading-tight font-bold tracking-[-0.03em]">{c.titre}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mx-auto mt-6 flex max-w-[1320px] justify-end gap-2 px-4 sm:px-6">
        <button type="button" onClick={() => setPause((p) => !p)} aria-label={pause ? "Relancer le défilé" : "Mettre le défilé en pause"} className="grid size-11 place-items-center bg-brand text-white">
          {pause ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
        </button>
        <button type="button" onClick={() => { setPause(true); decaler(-1) }} aria-label="Précédent" className="grid size-11 place-items-center border hover:bg-muted"><ArrowLeft className="size-4" /></button>
        <button type="button" onClick={() => { setPause(true); decaler(1) }} aria-label="Suivant" className="grid size-11 place-items-center border hover:bg-muted"><ArrowRight className="size-4" /></button>
      </div>
    </div>
  )
}

/* ---------------- « Pour chaque créateur » : cas d'usage (faits réels des formats, aucun faux témoignage) ---------------- */

export type CasUsage = { video: string; profil: string; phrase: string; chiffres: [string, string][]; format: string; teinte: string }

export function CasUsages({ cas }: { cas: CasUsage[] }) {
  const [i, setI] = useState(0)
  const c = cas[i]
  const aller = (n: number) => setI((n + cas.length) % cas.length)
  return (
    <div className="grid border-y lg:grid-cols-2">
      <div key={c.video} className="relative aspect-[4/5] overflow-hidden bg-muted lg:aspect-auto lg:min-h-[640px]">
        <VideoVitrine nom={c.video} alt={`Exemple de vidéo pour ${c.profil}`} />
      </div>
      <div className="flex flex-col justify-center px-4 py-12 sm:px-12">
        <dl className="grid grid-cols-2 border-t">
          {c.chiffres.map(([n, l]) => (
            <div key={l} className="border-b p-6 first:border-r">
              <dd className="text-[clamp(2rem,3.4vw,3rem)] leading-none font-bold tracking-[-0.05em]">{n}</dd>
              <dt className="mt-2 text-sm text-muted-foreground">{l}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight font-bold tracking-[-0.035em]">« {c.phrase} »</p>
        <p className="mt-5 text-[15px] text-muted-foreground">{c.profil}<br />Format {c.format}</p>
        <div className="mt-7 flex gap-2">
          <button type="button" onClick={() => aller(i - 1)} aria-label="Cas précédent" className="grid size-12 place-items-center bg-brand text-white hover:brightness-110"><ArrowLeft className="size-5" /></button>
          <button type="button" onClick={() => aller(i + 1)} aria-label="Cas suivant" className="grid size-12 place-items-center bg-brand text-white hover:brightness-110"><ArrowRight className="size-5" /></button>
        </div>
      </div>
    </div>
  )
}
