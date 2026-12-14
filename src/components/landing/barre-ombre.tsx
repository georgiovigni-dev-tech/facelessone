"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

/** En-tête collant qui prend une légère ombre dès qu'on commence à défiler. */
export function BarreOmbre({ children, className }: { children: React.ReactNode; className?: string }) {
  const [defile, setDefile] = useState(false)
  useEffect(() => {
    const verifier = () => setDefile(window.scrollY > 4)
    verifier()
    window.addEventListener("scroll", verifier, { passive: true })
    return () => window.removeEventListener("scroll", verifier)
  }, [])
  return (
    <header className={cn(className, "transition-shadow duration-300", defile && "shadow-[0_6px_20px_-12px_rgba(0,0,0,0.25)]")}>
      {children}
    </header>
  )
}
