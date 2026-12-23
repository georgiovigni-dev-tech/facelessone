"use client"

import { usePathname } from "next/navigation"
import { Activity, BrainCircuit, Clapperboard, Home, KeyRound, Search, Tag, Users } from "lucide-react"
import { LienLateral } from "@/components/espace/lateral"
import { BarreBas, type Lien } from "@/components/espace/barre-bas"

export const ONGLETS_ADMIN = [
  { href: "/admin", label: "Accueil", Icone: Home },
  { href: "/admin/utilisateurs", label: "Utilisateurs", Icone: Users },
  { href: "/admin/realisations", label: "Réalisations", Icone: Clapperboard },
  { href: "/admin/entrainement", label: "Entraînement", Icone: BrainCircuit },
  { href: "/admin/activite", label: "Activité", Icone: Activity },
  { href: "/admin/offres", label: "Offres", Icone: Tag },
  { href: "/admin/cles", label: "Clés et modèles", Icone: KeyRound },
]

const actif = (chemin: string, href: string) => (href === "/admin" ? chemin === href : chemin.startsWith(href))

/** Navigation latérale de la console, la même que celle du studio. */
export function NavAdmin() {
  const chemin = usePathname()
  return (
    <nav aria-label="Console" className="grid shrink-0 gap-1">
      {ONGLETS_ADMIN.map((o) => <LienLateral key={o.href} {...o} actif={actif(chemin, o.href)} />)}
    </nav>
  )
}

/** Barre du haut : titre de la page courante + recherche. */
export function TitreAdmin() {
  const chemin = usePathname()
  const o = ONGLETS_ADMIN.find((x) => actif(chemin, x.href))
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <p className="shrink-0 text-[18px] font-semibold">{o?.label ?? "Console"}</p>
      <form action="/admin/realisations" className="relative ml-auto hidden w-full max-w-sm md:block">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input name="q" placeholder="Chercher une réalisation, un compte…" aria-label="Chercher"
          className="h-9 w-full rounded-lg bg-white pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </form>
    </div>
  )
}

/** Sur téléphone et tablette : barre d'onglets en bas (modèle Chariow), le reste dans « Menu ». */
export function NavAdminMobile() {
  const tous: Lien[] = [...ONGLETS_ADMIN, { href: "/tableau-de-bord", label: "Retour au studio", Icone: Clapperboard }]
  const principaux = ONGLETS_ADMIN.filter((o) => ["/admin", "/admin/utilisateurs", "/admin/realisations", "/admin/cles"].includes(o.href))
    .map((o) => (o.href === "/admin/cles" ? { ...o, label: "Clés" } : o))
  return <BarreBas principaux={principaux} tous={tous} racine="/admin" />
}
