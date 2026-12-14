"use client"

import { useCallback, useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type VideoLecture = {
  url: string
  titre: string
  fichier?: string
  format?: string | null
  couleur?: string | null
  duree?: number | null
  vertical?: boolean
  infos?: string[]
  etapes?: { nom: string; fait: boolean }[]
}

const mmss = (s?: number | null) => (s == null ? null : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`)

/**
 * Lecteur plein écran AVEC le son : la vidéo démarre au clic (geste de l'utilisateur, donc le son est autorisé),
 * commandes natives, vidéo précédente / suivante (← →), Échap pour fermer, téléchargement.
 */
export function LecteurVideo({ liste, index, onChange, onFermer }: {
  liste: VideoLecture[]; index: number; onChange: (i: number) => void; onFermer: () => void
}) {
  const v = liste[index]
  const ref = useRef<HTMLVideoElement>(null)
  const aller = useCallback((d: number) => onChange((index + d + liste.length) % liste.length), [index, liste.length, onChange])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer()
      else if (e.key === "ArrowRight" && liste.length > 1) aller(1)
      else if (e.key === "ArrowLeft" && liste.length > 1) aller(-1)
    }
    window.addEventListener("keydown", k)
    document.body.style.overflow = "hidden"
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = "" }
  }, [aller, onFermer, liste.length])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.muted = false
    el.volume = 1
    el.play().catch(() => {})
  }, [index])

  if (!v) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={`Lecture : ${v.titre}`} className="fixed inset-0 z-[60] flex flex-col bg-[#0c0c0c]/95 backdrop-blur-md" onClick={onFermer}>
      <div className="flex items-center gap-3 px-5 py-4 text-white" onClick={(e) => e.stopPropagation()}>
        {v.format ? (
          <span className="rounded-md px-2 py-1 font-mono text-[10.5px] tracking-widest uppercase" style={{ background: `${v.couleur ?? "#ffffff"}26`, color: v.couleur ?? "#fff" }}>{v.format}</span>
        ) : null}
        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{v.titre}</p>
        {liste.length > 1 ? <span className="font-mono text-xs text-white/50 tabular-nums">{index + 1} / {liste.length}</span> : null}
        <a href={v.url} download={v.fichier ?? true} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm hover:bg-white/20"><Download className="size-4" /> Télécharger</a>
        <button onClick={onFermer} aria-label="Fermer le lecteur" className="grid size-9 place-items-center rounded-full hover:bg-white/10"><X className="size-5" /></button>
      </div>

      <div className="flex min-h-0 flex-1 items-stretch gap-4 px-4 pb-5 sm:px-6" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex min-w-0 flex-1 items-center justify-center">
          {liste.length > 1 ? (
            <button onClick={() => aller(-1)} aria-label="Vidéo précédente" className="absolute left-0 z-10 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronLeft className="size-6" /></button>
          ) : null}
          <video
            key={v.url}
            ref={ref}
            src={v.url}
            controls
            autoPlay
            playsInline
            preload="auto"
            className={cn("max-h-full rounded-2xl bg-black shadow-2xl", v.vertical ? "aspect-[9/16] h-full" : "aspect-video w-full max-w-[min(100%,calc((100svh-7rem)*16/9))]")}
          />
          {liste.length > 1 ? (
            <button onClick={() => aller(1)} aria-label="Vidéo suivante" className="absolute right-0 z-10 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronRight className="size-6" /></button>
          ) : null}
        </div>

        {v.infos?.length || v.etapes?.length ? (
          <aside className="hidden w-72 shrink-0 overflow-y-auto rounded-2xl bg-white/[0.06] p-5 text-white xl:block">
            <p className="text-xs tracking-widest text-white/50 uppercase">Détails</p>
            <dl className="mt-3 grid gap-2 text-sm">
              {mmss(v.duree) ? <div className="flex justify-between"><dt className="text-white/55">Durée</dt><dd className="tabular-nums">{mmss(v.duree)}</dd></div> : null}
              <div className="flex justify-between"><dt className="text-white/55">Format</dt><dd>{v.vertical ? "Vertical 9:16" : "Horizontal 16:9"}</dd></div>
            </dl>
            {v.infos?.length ? <ul className="mt-4 grid gap-1.5 text-sm text-white/75">{v.infos.map((i) => <li key={i}>{i}</li>)}</ul> : null}
            {v.etapes?.length ? (
              <>
                <p className="mt-6 text-xs tracking-widest text-white/50 uppercase">Étapes</p>
                <ol className="mt-3 grid gap-2 text-sm">
                  {v.etapes.map((e) => (
                    <li key={e.nom} className={cn("flex items-center gap-2", e.fait ? "text-white" : "text-white/40")}>
                      <span className={cn("size-2 rounded-full", e.fait ? "bg-brand" : "bg-white/25")} /> {e.nom}
                    </li>
                  ))}
                </ol>
              </>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  )
}
