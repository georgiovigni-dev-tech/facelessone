import Link from "next/link"
import { Logo } from "@/components/logo"
import { PAGES_LEGALES } from "@/lib/liens-legaux"

/** La barre de navigation du site public : la même partout (référence cal.com). */
export { EnteteCal as Entete } from "./entete-cal"

/** Pied de page en colonnes (landing et page tarifs). */
export function Pied() {
  const colonnes = [
    { t: "Produit", l: [["/#formats", "Formats"], ["/#outils", "Outils"], ["/#agents", "Agents IA"], ["/tarifs", "Tarifs"]] },
    { t: "Ressources", l: [["/#idee", "Comment ça marche"], ["/#faq", "Questions fréquentes"], ["/docs/api/mcp", "Documentation MCP"]] },
    { t: "Compte", l: [["/inscription", "Créer un compte"], ["/connexion", "Se connecter"]] },
    { t: "Légal", l: PAGES_LEGALES.map(([h, l]) => [h, l]) },
  ]
  return (
    <footer className="mx-auto mt-24 w-full max-w-[1320px] px-6 pb-10">
      <div className="grid grid-cols-2 gap-10 border-t pt-12 md:grid-cols-[2fr_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 md:col-span-1">
          <Logo className="text-xl text-foreground" />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">Des vidéos sans visage, pilotées par votre agent IA.</p>
        </div>
        {colonnes.map((c) => (
          <div key={c.t}>
            <p className="text-sm font-semibold">{c.t}</p>
            <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
              {c.l.map(([h, l]) => <li key={h}><Link href={h} className="hover:text-foreground">{l}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-12 text-xs text-muted-foreground">© 2026 Faceless One. Tous droits réservés.</p>
    </footer>
  )
}
