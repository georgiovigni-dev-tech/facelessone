"use client"

import { useEffect, useRef } from "react"

/**
 * Extrait de la vitrine, en lecture seule (muet, en boucle, sans commandes).
 * Rien n'est téléchargé tant que la carte n'est pas à l'écran ; la vidéo se met en pause dès qu'elle en sort.
 * Carte cachée (version téléphone sur ordinateur, ou l'inverse) ou « animations réduites » : on garde l'image fixe.
 */
export function VideoVitrine({ nom, alt }: { nom: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const io = new IntersectionObserver(([e]) => {
      if (!v.offsetParent) return
      if (e.isIntersecting) {
        if (!v.src) { v.src = `/api/vitrine/${nom}.mp4`; v.load() }
        v.play().catch(() => {})
      } else v.pause()
    }, { rootMargin: "120px" })
    io.observe(v)
    return () => io.disconnect()
  }, [nom])
  return (
    <video
      ref={ref} poster={`/api/vitrine/${nom}.jpg`} aria-label={alt}
      muted loop playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1}
      className="pointer-events-none size-full object-cover select-none"
    />
  )
}
