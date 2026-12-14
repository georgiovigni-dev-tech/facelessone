import { redirect } from "next/navigation"

// « Explorer » est maintenant intégré à l'accueil du studio.
export default function PageExplorer() {
  redirect("/tableau-de-bord")
}
