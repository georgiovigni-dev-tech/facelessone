"use client"

import { useSyncExternalStore } from "react"
import { Moon, Sun } from "lucide-react"
import { CLE_THEME } from "@/lib/theme-public"
import { cn } from "@/lib/utils"

/*
 * Clair ou sombre, pour l'accueil et la documentation. Sombre par défaut.
 * Le choix est l'attribut data-public="clair" sur <html> (absent = sombre), gardé dans le navigateur.
 * SCRIPT_THEME (src/lib/theme-public.ts) le remet avant le premier affichage ; les couleurs sont dans globals.css (.theme-public).
 */

const CHANGE = "theme-public"
const clair = () => document.documentElement.dataset.public === "clair"

function ecouter(f: () => void) {
  // Un autre onglet a changé le thème : celui-ci suit.
  const ailleurs = (e: StorageEvent) => { if (e.key === CLE_THEME) poser(e.newValue === "clair") }
  window.addEventListener(CHANGE, f)
  window.addEventListener("storage", ailleurs)
  return () => { window.removeEventListener(CHANGE, f); window.removeEventListener("storage", ailleurs) }
}

function poser(enClair: boolean) {
  if (enClair) document.documentElement.dataset.public = "clair"
  else delete document.documentElement.dataset.public
  window.dispatchEvent(new Event(CHANGE))
}

export const useClair = () => useSyncExternalStore(ecouter, clair, () => false)

/** Les pages qui suivent le choix du visiteur. Les autres pages publiques gardent leur aspect. */
export const suitLeTheme = (chemin: string) => chemin === "/" || chemin.startsWith("/docs")

export function BoutonTheme({ className, texte = false }: { className?: string; texte?: boolean }) {
  const enClair = useClair()
  const libelle = enClair ? "Passer en thème sombre" : "Passer en thème clair"
  const basculer = () => {
    poser(!enClair)
    try { localStorage.setItem(CLE_THEME, enClair ? "sombre" : "clair") } catch { /* stockage refusé : le choix vaut pour cette visite */ }
  }
  const Icone = enClair ? Moon : Sun
  return (
    <button type="button" onClick={basculer} aria-label={libelle} title={texte ? undefined : libelle}
      className={cn("transition-colors", texte ? "flex min-h-11 items-center gap-3 text-[16px]" : "grid size-9 shrink-0 place-items-center rounded-[4px] text-foreground/70 hover:bg-foreground/10 hover:text-foreground", className)}>
      <Icone className={texte ? "size-5" : "size-[18px]"} strokeWidth={1.7} />{texte ? libelle : null}
    </button>
  )
}
