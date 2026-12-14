"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"

export type VideoRuban = { video: string; alt: string; categorie: string }

const DELAI_MS = 3800

/**
 * Défilé de vidéos verticales du héros (format HeyGen) : la vidéo du centre est mise en avant,
 * le ruban avance tout seul et on peut cliquer une carte pour la centrer.
 * Léger : seules la carte centrale et ses voisines lisent leur vidéo ; tout se met en pause hors écran.
 */
export function RubanVideos({ videos }: { videos: VideoRuban[] }) {
  const [actif, setActif] = useState(Math.floor(videos.length / 2))
  const [lecture, setLecture] = useState(true)
  const [visible, setVisible] = useState(false)
  const zone = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLVideoElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" })
    if (zone.current) io.observe(zone.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!lecture || !visible || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setActif((a) => (a + 1) % videos.length), DELAI_MS)
    return () => clearInterval(t)
  }, [lecture, visible, videos.length])

  useEffect(() => {
    refs.current.forEach((v, i) => {
      if (!v) return
      const d = Math.min(Math.abs(i - actif), videos.length - Math.abs(i - actif))
      if (visible && d <= 2 && (lecture || i !== actif)) {
        if (!v.src) { v.src = `/api/vitrine/${videos[i].video}.mp4`; v.load() }
        v.play().catch(() => {})
      } else v.pause()
    })
  }, [actif, visible, lecture, videos])

  // Décalage circulaire : chaque carte se place à gauche ou à droite de la carte active.
  const position = (i: number) => {
    let d = i - actif
    if (d > videos.length / 2) d -= videos.length
    if (d < -videos.length / 2) d += videos.length
    return d
  }

  return (
    <div ref={zone} className="relative mx-auto mt-12 h-[clamp(380px,40vw,560px)] w-full overflow-hidden" aria-label="Exemples de vidéos créées avec Faceless One">
      {videos.map((v, i) => {
        const d = position(i), centre = d === 0
        return (
          <button
            key={v.video} type="button" onClick={() => (centre ? setLecture((l) => !l) : setActif(i))}
            aria-label={centre ? (lecture ? "Mettre en pause" : "Lire") : `Voir l'exemple : ${v.categorie}`}
            className={cn(
              "absolute top-2 left-1/2 aspect-[9/16] h-[calc(100%-16px)] overflow-hidden rounded-[2px] bg-muted text-left transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.7,.2,1)]",
              centre ? "z-20 ring-[3px] ring-brand ring-offset-[3px] ring-offset-background" : "z-10",
              Math.abs(d) > 3 && "pointer-events-none opacity-0",
            )}
            style={{ transform: `translateX(calc(-50% + ${d * 106}%)) scale(${centre ? 1 : 0.94})`, opacity: Math.abs(d) > 3 ? 0 : centre ? 1 : 0.88 - Math.abs(d) * 0.1 }}
          >
            <video
              ref={(el) => { refs.current[i] = el }} poster={`/api/vitrine/${v.video}.jpg`} aria-label={v.alt}
              muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1}
              className="pointer-events-none size-full object-cover"
            />
            <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3 py-1 text-[13px] font-medium text-black backdrop-blur">{v.categorie}</span>
            {centre ? (
              <span className="absolute top-3.5 right-3.5 grid size-8 place-items-center rounded-full bg-black/75 text-white">
                {lecture ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
