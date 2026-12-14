"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

/** Fait apparaître doucement un bloc quand il entre à l'écran (désactivé si « animations réduites »). */
export function Apparition({ children, className, delai = 0 }: { children: React.ReactNode; className?: string; delai?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vu, setVu] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ transitionDelay: `${delai}ms` }}
      className={cn("transition-[opacity,translate,filter] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:blur-none", vu ? "translate-y-0 opacity-100 blur-none" : "translate-y-8 opacity-0 blur-[6px]", className)}>
      {children}
    </div>
  )
}
