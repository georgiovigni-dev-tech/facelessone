import { STYLES_LEMO, FAMILLES_LEMO } from "@/lib/styles-lemo"
import { StylesLemo } from "./styles"

export const metadata = { title: "Styles · Faceless One" }

// Rien à lire en base : le catalogue est un fichier du dépôt, la page est rendue une fois.
export default function PageStyles() {
  return <StylesLemo styles={STYLES_LEMO} familles={FAMILLES_LEMO} />
}
