import Link from "@/components/landing/lien"
import { LogoIcone } from "@/components/logo"
import { PAGES_LEGALES } from "@/lib/liens-legaux"

/** La barre de navigation du site public : la même partout (référence hedra.com). */
export { Entete } from "./entete"

const COLONNES: { t: string; l: (readonly [string, string])[] }[] = [
  { t: "Studio", l: [["/#studio", "Le studio"], ["/#creations", "Réalisations"], ["/tableau-de-bord/modeles", "Modèles"], ["/tarifs", "Tarifs"]] },
  { t: "Ressources", l: [["/#methode", "Comment ça marche"], ["/#agents", "Agents IA"], ["/docs/api/mcp", "Documentation MCP"], ["/#faq", "Questions fréquentes"]] },
  { t: "Compte", l: [["/inscription", "Créer un compte"], ["/connexion", "Se connecter"]] },
  { t: "Légal", l: PAGES_LEGALES.map(([h, l]) => [h, l] as const) },
]

/** Pied de page, toujours sombre : le nom en très grand sur toute la largeur, puis les colonnes de liens. */
export function Pied() {
  return (
    <footer className="dark bg-[#0a0a0a] text-white">
      <div className="mx-auto w-full max-w-[1440px] px-6 pt-14 pb-12 sm:px-12 sm:pt-20">
        <div className="@container">
          <p aria-hidden className="titre flex items-center justify-between leading-none text-[#fafaf8]" style={{ fontSize: "13.1cqw", letterSpacing: "-0.065em" }}>
            <LogoIcone nu className="size-[0.86em]" /><span className="whitespace-nowrap">Faceless One</span>
          </p>
        </div>
        <div className="mt-14 grid gap-12 lg:grid-cols-[304px_minmax(0,1fr)] lg:gap-0">
          <div className="flex flex-col justify-between gap-8">
            <p className="max-w-[250px] text-[22px] leading-[30px]">Des vidéos sans visage, pilotées par votre agent IA.</p>
            <p className="text-[14px] text-[#a8a6a0]">© 2026 Faceless One. Tous droits réservés.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {COLONNES.map((c) => (
              <div key={c.t}>
                <p className="text-[16px] font-semibold">{c.t}</p>
                <ul className="mt-6 grid gap-3 text-[14px] text-[#a8a6a0]">
                  {c.l.map(([h, l]) => <li key={h}><Link href={h} className="transition-colors hover:text-white">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
