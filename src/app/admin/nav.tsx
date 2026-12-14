"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Activity, ArrowLeft, BrainCircuit, Clapperboard, Home, KeyRound, Search, Tag, Users } from "lucide-react"
import { cn } from "@/lib/utils"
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

/** Navigation latérale de la console (modèle : tableau de bord type Chariow). */
export function NavAdmin() {
  const chemin = usePathname()
  return (
    <nav aria-label="Console" className="grid gap-1">
      {ONGLETS_ADMIN.map(({ href, label, Icone }) => (
        <Link key={href} href={href} aria-current={actif(chemin, href) ? "page" : undefined}
          className={cn("flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors",
            actif(chemin, href) ? "bg-background text-foreground shadow-sm" : "text-foreground/65 hover:bg-background/60 hover:text-foreground")}>
          <Icone className={cn("size-[18px]", actif(chemin, href) && "text-brand")} strokeWidth={1.8} /> {label}
        </Link>
      ))}
      <div className="my-2 border-t" />
      <Link href="/tableau-de-bord" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-foreground/65 hover:bg-background/60 hover:text-foreground">
        <ArrowLeft className="size-[18px]" strokeWidth={1.8} /> Retour au studio
      </Link>
    </nav>
  )
}

/** Barre du haut : titre de la page courante + recherche. */
export function TitreAdmin() {
  const chemin = usePathname()
  const o = ONGLETS_ADMIN.find((x) => actif(chemin, x.href))
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <Link href="/admin" aria-label="Accueil de la console" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted hover:bg-muted/70"><ArrowLeft className="size-4" /></Link>
      <p className="shrink-0 text-[17px] font-semibold tracking-[-0.02em]">{o?.label ?? "Console"}</p>
      <form action="/admin/realisations" className="relative ml-2 hidden w-full max-w-xl md:block">
        <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <input name="q" placeholder="Chercher une réalisation, un compte, une catégorie…" aria-label="Chercher"
          className="h-11 w-full rounded-full bg-muted pr-4 pl-11 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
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
