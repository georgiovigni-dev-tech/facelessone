"use client"

import { useLayoutEffect } from "react"

const poses: Record<string, number> = {}

/**
 * Donne un thème à toute la page (classe sur <html>) tant que ce composant est affiché.
 * Le cadre de la page porte déjà la classe pour le premier affichage ; ici, on la donne aussi aux
 * menus et panneaux, qui s'ouvrent en dehors du cadre, directement dans <body>.
 */
function Theme({ classe }: { classe: string }) {
  useLayoutEffect(() => {
    poses[classe] = (poses[classe] ?? 0) + 1
    document.documentElement.classList.add(classe)
    return () => { if (--poses[classe] === 0) document.documentElement.classList.remove(classe) }
  }, [classe])
  return null
}

/** Accueil et documentation : sombres par défaut, clairs si le visiteur le choisit (voir theme-public.tsx). */
export const ThemePublic = () => <Theme classe="theme-public" />

/** Studio et console : gris clair, comme hedra.com/app. */
export const Atelier = () => <Theme classe="atelier" />
