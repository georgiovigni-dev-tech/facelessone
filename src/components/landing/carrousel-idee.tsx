"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"

export type DiapoIdee = { videos: string[]; alt: string; demande: string; format: string }

/** Carrousel « de l'idée à la vidéo » : une demande s'écrit dans la boîte, la vidéo correspondante tourne derrière. */
export function CarrouselIdee({ diapos }: { diapos: DiapoIdee[] }) {
  const [i, setI] = useState(0)
  const [lettres, setLettres] = useState(0)
  const [visible, setVisible] = useState(false)
  const zone = useRef<HTMLDivElement>(null)
  const refs = useRef<Record<string, HTMLVideoElement | null>>({})
  const aller = (n: number) => { setI((n + diapos.length) % diapos.length); setLettres(0) }

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" })
    if (zone.current) io.observe(zone.current)
    return () => io.disconnect()
  }, [])

  // La demande s'écrit lettre par lettre, puis on passe à la diapo suivante.
  useEffect(() => {
    if (!visible) return
    const d = diapos[i].demande
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches
    const t = setInterval(() => setLettres((n) => (calme ? d.length : Math.min(n + 1, d.length))), calme ? 0 : 28)
    const suite = setTimeout(() => { setI((x) => (x + 1) % diapos.length); setLettres(0) }, (calme ? 0 : d.length * 28) + 4200)
    return () => { clearInterval(t); clearTimeout(suite) }
  }, [i, visible, diapos])
  const texte = diapos[i].demande.slice(0, lettres)

  useEffect(() => {
    Object.entries(refs.current).forEach(([cle, v]) => {
      if (!v) return
      const [k] = cle.split(":")
      if (visible && Number(k) === i) {
        if (!v.src) { v.src = `/api/vitrine/${v.dataset.video}.mp4`; v.load() }
        v.play().catch(() => {})
      } else v.pause()
    })
  }, [i, visible])

  return (
    <div ref={zone} className="relative mt-14 overflow-hidden border-y bg-muted/60 px-4 py-10 sm:px-10">
      <div className="flex transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)]" style={{ transform: `translateX(calc(${-i * 100}% ))` }}>
        {diapos.map((d, k) => (
          <div key={k} className="w-full shrink-0 px-2 sm:px-6" aria-hidden={k !== i}>
            <div className="relative mx-auto aspect-video max-w-5xl overflow-hidden bg-brand p-2">
              <div className={cn("grid size-full gap-3 overflow-hidden rounded-[2px]", d.videos.length > 1 ? "grid-cols-3" : "grid-cols-1")}>
                {d.videos.map((v) => (
                  <video key={v} ref={(el) => { refs.current[`${k}:${v}`] = el }} data-video={v} poster={`/api/vitrine/${v}.jpg`} aria-label={d.alt}
                    muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1}
                    className="size-full rounded-[2px] object-cover" />
                ))}
              </div>
              <div className="absolute inset-x-[12%] bottom-[8%] rounded-[2px] bg-card p-4 border sm:inset-x-[22%]">
                <p className="min-h-[2.8em] font-mono text-[13px] leading-snug text-foreground">
                  {k === i ? texte : d.demande}<span className="ml-0.5 inline-block h-[1.05em] w-px translate-y-[2px] animate-pulse bg-brand" />
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">{d.format}</span>
                  <span className="grid size-7 place-items-center rounded-full bg-brand text-white"><ArrowUp className="size-4" /></span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button type="button" onClick={() => aller(i - 1)} aria-label="Diapo précédente" className="absolute top-1/2 left-5 grid size-11 -translate-y-1/2 place-items-center bg-brand text-white hover:brightness-110 sm:left-8"><ArrowLeft className="size-5" /></button>
      <button type="button" onClick={() => aller(i + 1)} aria-label="Diapo suivante" className="absolute top-1/2 right-5 grid size-11 -translate-y-1/2 place-items-center bg-brand text-white hover:brightness-110 sm:right-8"><ArrowRight className="size-5" /></button>

      <div className="mx-auto mt-6 flex w-fit gap-2 bg-background px-3 py-2 border">
        {diapos.map((_, k) => (
          <button key={k} type="button" onClick={() => aller(k)} aria-label={`Diapo ${k + 1}`}
            className={cn("h-2 rounded-full transition-all", k === i ? "w-6 bg-brand" : "w-2 bg-foreground/25 hover:bg-foreground/50")} />
        ))}
      </div>
    </div>
  )
}
