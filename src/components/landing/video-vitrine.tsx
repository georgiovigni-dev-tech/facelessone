"use client"

import { useEffect, useRef } from "react"
import { urlVitrine } from "@/lib/vitrine-url"

/**
 * Extrait de la vitrine, en lecture seule (muet, en boucle, sans commandes).
 * Rien n'est téléchargé tant que la carte est loin de l'écran : l'image fixe arrive un peu avant
 * (800 px), la vidéo juste avant (120 px), et elle se met en pause dès qu'elle sort.
 * Sur une connexion lente, la page ne charge donc que ce que l'on voit.
 * Carte cachée (version téléphone sur ordinateur, ou l'inverse) ou « animations réduites » : image fixe.
 */
export function VideoVitrine({ nom, alt }: { nom: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const proche = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !v.poster) { v.poster = urlVitrine(`${nom}.jpg`); proche.disconnect() }
    }, { rootMargin: "800px" })
    proche.observe(v)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => proche.disconnect()
    const io = new IntersectionObserver(([e]) => {
      if (!v.offsetParent) return
      if (e.isIntersecting) {
        if (!v.src) { v.src = urlVitrine(`${nom}.mp4`); v.load() }
        v.play().catch(() => {})
      } else v.pause()
    }, { rootMargin: "120px" })
    io.observe(v)
    return () => { proche.disconnect(); io.disconnect() }
  }, [nom])
  return (
    <video
      ref={ref} aria-label={alt}
      muted loop playsInline preload="none" disablePictureInPicture disableRemotePlayback tabIndex={-1}
      className="pointer-events-none size-full object-cover select-none"
    />
  )
}
