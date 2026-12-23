"use client"

import Link from "next/link"
import { LogoIcone } from "@/components/logo"
import { usePathname } from "next/navigation"
import { useTransition } from "react"
import { BookOpen, Bot, Check, ChevronDown, ChevronsUpDown, Clapperboard, Coins, Home, Infinity as Illimite, LayoutTemplate, LineChart, LogOut, Palette, Plus, ShieldCheck, Tv, UserRound, Wand2, Images } from "lucide-react"
import { BarreBas } from "@/components/espace/barre-bas"
import { BoutonLateral, CarteLaterale, Lateral, LienLateral, TitreLateral } from "@/components/espace/lateral"
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { basculerPartage, choisirChaine } from "./actions"
import { useDeconnexion } from "@/components/auth/deconnexion"

const ONGLETS = [
  { href: "/tableau-de-bord", label: "Accueil", Icone: Home },
  { href: "/tableau-de-bord/creer", label: "Créer", Icone: Wand2 },
  { href: "/tableau-de-bord/creations", label: "Mes créations", Icone: Clapperboard },
  { href: "/tableau-de-bord/modeles", label: "Modèles", Icone: LayoutTemplate },
  { href: "/tableau-de-bord/styles", label: "Styles", Icone: Palette },
  { href: "/tableau-de-bord/chaines", label: "Mes chaînes", Icone: Tv },
  { href: "/tableau-de-bord/performances", label: "Performances", Icone: LineChart },
  { href: "/tableau-de-bord/references", label: "Références", Icone: Images },
  { href: "/tableau-de-bord/agents", label: "Agents IA", Icone: Bot },
  { href: "/docs/api/mcp", label: "Documentation", Icone: BookOpen },
]

// Barre latérale : les pages de tous les jours en haut, le reste sous « Outils ».
const PRINCIPAUX = ["/tableau-de-bord", "/tableau-de-bord/creations", "/tableau-de-bord/modeles", "/tableau-de-bord/styles"]

type Chaine = { slug: string; nom: string; lettre: string | null; couleurs: string[]; type: string }

type Credits = { solde: number; illimite: boolean; depense: number }

type Compte = { nom: string; email: string; partage: boolean; superAdmin: boolean }

const degrade = (c?: Chaine) => `linear-gradient(135deg, ${c?.couleurs[0] ?? "#151515"}, ${c?.couleurs[1] ?? "#151515"})`

/** Le choix de la chaîne : en tête de la barre latérale, et dans la barre du haut sur téléphone. */
function MenuChaine({ chaines, active, large = false }: { chaines: Chaine[]; active: Chaine | undefined; large?: boolean }) {
  const [attente, demarrer] = useTransition()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Changer de chaîne"
        className={cn("inline-flex h-10 min-w-0 items-center gap-2 rounded-md px-1.5 text-left outline-none hover:bg-black/[0.035] focus-visible:ring-2 focus-visible:ring-ring", large && "flex-1", attente && "opacity-60")}>
        {active?.type === "catalogue" || !active ? null : <span className="grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-bold text-white" style={{ background: degrade(active) }}>{active.lettre}</span>}
        <span className="truncate text-[15px] font-semibold">{active?.type === "catalogue" ? "Catalogue" : active?.nom ?? "Aucune chaîne"}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {chaines.filter((c) => c.type === "catalogue").map((c) => (
          <DropdownMenuItem key={c.slug} onClick={() => demarrer(() => choisirChaine(c.slug))} className="items-start gap-2.5 py-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">{c.lettre}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">Catalogue</span>
              <span className="block text-xs text-muted-foreground">Toutes les catégories, sans chaîne</span>
            </span>
            {c.slug === active?.slug ? <Check className="size-4" /> : null}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mes chaînes</DropdownMenuLabel>
          {chaines.filter((c) => c.type !== "catalogue").map((c) => (
            <DropdownMenuItem key={c.slug} onClick={() => demarrer(() => choisirChaine(c.slug))} className="gap-2.5 py-2">
              <span className="grid size-7 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: degrade(c) }}>{c.lettre}</span>
              <span className="flex-1 truncate">{c.nom}</span>
              {c.slug === active?.slug ? <Check className="size-4" /> : null}
            </DropdownMenuItem>
          ))}
          {!chaines.some((c) => c.type !== "catalogue") ? <p className="px-2 pb-2 text-xs text-muted-foreground">Aucune chaîne pour l&apos;instant.</p> : null}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/tableau-de-bord/chaines?nouvelle=1" />} className="gap-2 py-2 font-medium"><Plus /> Ajouter une chaîne</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuCompte({ compte, children, className, cote = "bottom" }: { compte: Compte; children: React.ReactNode; className: string; cote?: "top" | "bottom" }) {
  const [, demarrer] = useTransition()
  const { deconnecter } = useDeconnexion()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Mon compte" className={className}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent side={cote} align={cote === "top" ? "start" : "end"} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <span className="block truncate font-medium text-foreground">{compte.nom}</span>
            <span className="block truncate text-xs">{compte.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {compte.superAdmin ? (
          <>
            <DropdownMenuItem render={<Link href="/admin" />} className="gap-2 py-2 font-medium"><ShieldCheck /> Console super admin</DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem render={<Link href="/tableau-de-bord/compte" />} className="gap-2 py-2"><UserRound /> Mon compte</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked={compte.partage} onCheckedChange={(v) => demarrer(() => basculerPartage(!!v))} className="items-start py-2 leading-snug">
          Mes créations aident à améliorer les modèles
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={deconnecter} variant="destructive"><LogOut /> Se déconnecter</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Barre({ chaines, active, enCours, credits, compte }: {
  chaines: Chaine[]; active: Chaine | undefined; enCours: number; credits: Credits | null; compte: Compte
}) {
  const chemin = usePathname()
  // Références = entraînement du modèle : réservé au super admin.
  const onglets = ONGLETS.filter((o) => o.href !== "/tableau-de-bord/references" || compte.superAdmin)
  const estActif = (href: string) => (href === "/tableau-de-bord" ? chemin === href : chemin.startsWith(href))
  const lien = (o: (typeof ONGLETS)[number]) => (
    <LienLateral key={o.href} {...o} actif={estActif(o.href)} pastille={o.href.endsWith("creations") ? enCours : undefined} />
  )

  // Téléphone et tablette : barre du bas (modèle Chariow). Créations plutôt que Styles en raccourci.
  const mobiles = ["/tableau-de-bord", "/tableau-de-bord/creer", "/tableau-de-bord/modeles", "/tableau-de-bord/creations"]
  return (
    <>
      <BarreBas racine="/tableau-de-bord"
        principaux={onglets.filter((o) => mobiles.includes(o.href)).map((o) => (o.href.endsWith("creations") ? { ...o, label: "Créations" } : o))}
        tous={[...onglets, { href: "/tableau-de-bord/compte", label: "Mon compte", Icone: UserRound }]} />

      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-sidebar px-3 lg:hidden">
        <Link href="/tableau-de-bord" aria-label="Faceless One · Accueil du studio" className="shrink-0"><LogoIcone className="size-9" /></Link>
        <MenuChaine chaines={chaines} active={active} />
        <MenuCompte compte={compte} className="ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {compte.nom.slice(0, 1).toUpperCase()}
        </MenuCompte>
      </header>

      <Lateral>
        <div className="mb-1 flex h-10 shrink-0 items-center gap-1">
          <Link href="/tableau-de-bord" aria-label="Faceless One · Accueil du studio" className="shrink-0 pl-1"><LogoIcone className="size-8" /></Link>
          <MenuChaine chaines={chaines} active={active} large />
        </div>
        <BoutonLateral href="/tableau-de-bord/creer" label="Créer une vidéo" Icone={Plus} />
        <nav aria-label="Studio" className="grid shrink-0 gap-1">
          {onglets.filter((o) => PRINCIPAUX.includes(o.href)).map(lien)}
          <TitreLateral>Outils</TitreLateral>
          {onglets.filter((o) => !PRINCIPAUX.includes(o.href) && o.href !== "/tableau-de-bord/creer").map(lien)}
        </nav>

        <div className="mt-auto grid shrink-0 gap-2 pt-4">
          <CarteLaterale href="/tableau-de-bord/agents" titre="Branchez votre agent IA" texte="Claude, ChatGPT, Kimi, Cursor… : il produit vos vidéos pour vous." />
          {credits ? (
            /* Sur un compte sans limite, on montre la dépense au lieu d'un solde. */
            <Link href="/tableau-de-bord/compte" className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium hover:bg-black/[0.035]">
              {credits.illimite ? <Illimite className="size-[18px]" strokeWidth={1.7} /> : <Coins className={cn("size-[18px]", credits.solde > 0 ? "" : "text-destructive")} strokeWidth={1.7} />}
              <span className="flex-1">{credits.illimite ? "Illimité" : "Crédits"}</span>
              <span className="text-[12px] tabular-nums text-muted-foreground">{credits.illimite ? `${credits.depense} utilisés` : credits.solde}</span>
            </Link>
          ) : null}
          <MenuCompte compte={compte} cote="top" className="flex w-full items-center gap-2.5 rounded-lg border border-white bg-card px-2.5 py-2 text-left outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground">{compte.nom.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold">{compte.nom}</span>
                {compte.superAdmin ? <span className="shrink-0 rounded-md border border-[#9ac99c] bg-[#d8fcd9] px-1 text-[10px] leading-4 font-semibold text-[#1d5c22]">Admin</span> : null}
              </span>
              <span className="block truncate text-[12px] tracking-normal text-muted-foreground">{compte.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </MenuCompte>
        </div>
      </Lateral>
    </>
  )
}
