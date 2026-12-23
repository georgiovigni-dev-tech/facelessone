"use client"

import { useEffect, useRef } from "react"

export type Dessin = (c: CanvasRenderingContext2D, l: number, h: number, t: number) => void

/** Couleurs du thème en cours, relues par chaque toile juste avant de dessiner. */
export const E = { encre: "#fff", fond: "#0a0a0a", panneau: "#141414" }

/**
 * Une toile animée qui ne travaille que lorsqu'elle est à l'écran. Avec « animations réduites »,
 * une seule image est dessinée. `t` est en secondes.
 */
export function Toile({ dessin, className, alt }: { dessin: Dessin; className?: string; alt?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current, c = el?.getContext("2d")
    if (!el || !c) return
    const fixe = matchMedia("(prefers-reduced-motion: reduce)").matches
    let id = 0, visible = false
    const lire = () => { const s = getComputedStyle(el); return { encre: s.color, fond: s.getPropertyValue("--background"), panneau: s.getPropertyValue("--panneau") } }
    let teintes = lire()
    // Le thème vient de changer : nouvelles couleurs, et une image tout de suite si la toile est à l'arrêt.
    // Relues une seconde fois après 400 ms : dans une case à couleurs animées, la première lecture donne encore l'ancien thème.
    let attente = 0
    const relire = () => { teintes = lire(); if (!visible) peindre(2000) }
    const theme = () => { relire(); clearTimeout(attente); attente = window.setTimeout(relire, 400) }
    window.addEventListener("theme-public", theme)
    const peindre = (ms: number) => {
      const l = el.clientWidth, h = el.clientHeight, d = Math.min(devicePixelRatio || 1, 2)
      if (!l || !h) return
      if (el.width !== Math.round(l * d) || el.height !== Math.round(h * d)) { el.width = Math.round(l * d); el.height = Math.round(h * d) }
      c.setTransform(d, 0, 0, d, 0, 0)
      c.clearRect(0, 0, l, h)
      Object.assign(E, teintes)
      dessin(c, l, h, fixe ? 2 : ms / 1000)
    }
    const boucle = (ms: number) => { if (!visible) return; peindre(ms); id = requestAnimationFrame(boucle) }
    const io = new IntersectionObserver(([e]) => {
      const avant = visible
      visible = e.isIntersecting && !fixe
      if (visible && !avant) id = requestAnimationFrame(boucle)
    }, { rootMargin: "80px" })
    io.observe(el)
    const ro = new ResizeObserver(() => { if (!visible) peindre(2000) })
    ro.observe(el)
    return () => { cancelAnimationFrame(id); clearTimeout(attente); visible = false; window.removeEventListener("theme-public", theme); io.disconnect(); ro.disconnect() }
  }, [dessin])
  return <canvas ref={ref} className={className} {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} />
}
