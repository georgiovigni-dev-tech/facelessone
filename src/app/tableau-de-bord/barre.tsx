"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTransition } from "react"
import { BookOpen, Bot, Check, ChevronDown, Clapperboard, Coins, Home, Infinity as Illimite, LayoutTemplate, LineChart, LogOut, Palette, Plus, ShieldCheck, Sparkles, Tv, UserRound, Wand2, Images } from "lucide-react"
import { BarreBas } from "@/components/espace/barre-bas"
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { basculerPartage, choisirChaine } from "./actions"
import { useDeconnexion } from "@/components/auth/deconnexion"

const ONGLETS = [
  { href: "/tableau-de-bord", label: "Accueil", Icone: Home },
  { href: "/tableau-de-bord/creer", label: "Créer", Icone: Wand2 },
  { href: "/tableau-de-bord/modeles", label: "Modèles", Icone: LayoutTemplate },
  { href: "/tableau-de-bord/chaines", label: "Mes chaînes", Icone: Tv },
  { href: "/tableau-de-bord/creations", label: "Mes créations", Icone: Clapperboard },
  { href: "/tableau-de-bord/performances", label: "Performances", Icone: LineChart },
  { href: "/tableau-de-bord/references", label: "Références", Icone: Images },
  { href: "/tableau-de-bord/styles", label: "Styles", Icone: Palette },
  { href: "/tableau-de-bord/agents", label: "Agents IA", Icone: Bot },
  { href: "/docs/api/mcp", label: "Documentation", Icone: BookOpen },
]

// Onglets toujours visibles sur ordinateur ; les autres passent dans le menu « Plus ».
const PRINCIPAUX = ["/tableau-de-bord", "/tableau-de-bord/creer", "/tableau-de-bord/modeles", "/tableau-de-bord/creations", "/tableau-de-bord/agents", "/docs/api/mcp"]

type Chaine = { slug: string; nom: string; lettre: string | null; couleurs: string[]; type: string }

type Credits = { solde: number; illimite: boolean; depense: number }

export function Barre({ chaines, active, enCours, credits, compte }: {
  chaines: Chaine[]; active: Chaine | undefined; enCours: number; credits: Credits | null
  compte: { nom: string; email: string; partage: boolean; superAdmin: boolean }
}) {
  const chemin = usePathname()
  const [attente, demarrer] = useTransition()
  const { deconnecter } = useDeconnexion()
  const estActif = (href: string) => (href === "/tableau-de-bord" ? chemin === href : chemin.startsWith(href))
  const degrade = (c?: Chaine) => `linear-gradient(135deg, ${c?.couleurs[0] ?? "#151515"}, ${c?.couleurs[1] ?? "#151515"})`

  // Téléphone et tablette : barre du bas (modèle Chariow). Créations plutôt que Modèles en raccourci.
  const mobiles = ["/tableau-de-bord", "/tableau-de-bord/creer", "/tableau-de-bord/modeles", "/tableau-de-bord/creations"]
  return (
    <>
    <BarreBas racine="/tableau-de-bord" cacherDes="xl"
      principaux={ONGLETS.filter((o) => mobiles.includes(o.href)).map((o) => (o.href.endsWith("creations") ? { ...o, label: "Créations" } : o))}
      tous={[...ONGLETS, { href: "/tableau-de-bord/compte", label: "Mon compte", Icone: UserRound }]} />
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-background/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 overflow-hidden px-4 sm:px-6">
        <Link href="/tableau-de-bord" aria-label="Faceless One · Accueil du studio" className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary">
          <span aria-hidden className="grid size-5 grid-cols-2 gap-[3px]">
            <span className="rounded-full bg-white" /><span className="rounded-full bg-white" />
            <span className="rounded-[3px] bg-white" /><span className="rounded-full bg-brand" />
          </span>
        </Link>

        <Link href="/tableau-de-bord/creations"
          className="hidden h-10 shrink-0 items-center gap-2 rounded-xl border bg-card px-3 text-sm font-medium whitespace-nowrap hover:bg-muted md:inline-flex">
          <Sparkles className="size-4 shrink-0 text-brand" /> En cours
          <span className={cn("grid min-w-6 shrink-0 place-items-center rounded-md px-1.5 text-xs font-semibold tabular-nums", enCours ? "bg-brand text-white" : "bg-muted text-muted-foreground")}>{enCours}</span>
        </Link>

        {credits ? (<>
        {/* Les crédits. Sur un compte sans limite, on montre la dépense au lieu d'un solde. */}
        <Link href="/tableau-de-bord/compte"
          title={credits.illimite ? `Compte sans limite · ${credits.depense} crédits dépensés` : `${credits.solde} crédits restants · ${credits.depense} dépensés`}
          className="hidden h-10 shrink-0 items-center gap-2 rounded-xl border bg-card px-3 text-sm font-medium whitespace-nowrap hover:bg-muted 2xl:inline-flex">
          {credits.illimite
            ? <><Illimite className="size-4 shrink-0 text-brand" /> Illimité
                <span className="shrink-0 rounded-md bg-muted px-1.5 text-xs font-semibold tabular-nums text-muted-foreground">{credits.depense} utilisés</span></>
            : <><Coins className={cn("size-4 shrink-0", credits.solde > 0 ? "text-brand" : "text-destructive")} /> Crédits
                <span className={cn("grid min-w-6 shrink-0 place-items-center rounded-md px-1.5 text-xs font-semibold tabular-nums", credits.solde > 0 ? "bg-muted text-muted-foreground" : "bg-destructive text-white")}>{credits.solde}</span></>}
        </Link>
        </>) : null}

        {/* Large : tous les onglets. Étroit : le même menu, replié — jamais de barre de défilement. */}
        <nav className="ml-1 hidden shrink-0 items-center gap-0.5 xl:flex">
          {ONGLETS.filter((o) => PRINCIPAUX.includes(o.href)).map((o) => (
            <Link key={o.href} href={o.href} aria-current={estActif(o.href) ? "page" : undefined}
              className={cn("rounded-lg px-2.5 py-2 text-[15px] font-medium whitespace-nowrap transition-colors",
                estActif(o.href) ? "text-foreground" : "text-foreground/50 hover:text-foreground")}>
              {o.label}
            </Link>
          ))}
          {/* Les pages moins utilisées sont rangées dans « Plus » : la barre tient sur un écran d'ordinateur. */}
          <DropdownMenu>
            <DropdownMenuTrigger className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[15px] font-medium whitespace-nowrap transition-colors",
              ONGLETS.some((o) => !PRINCIPAUX.includes(o.href) && estActif(o.href)) ? "text-foreground" : "text-foreground/50 hover:text-foreground")}>
              {ONGLETS.find((o) => !PRINCIPAUX.includes(o.href) && estActif(o.href))?.label ?? "Plus"}
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              {ONGLETS.filter((o) => !PRINCIPAUX.includes(o.href)).map((o) => (
                <DropdownMenuItem key={o.href} render={<Link href={o.href} />} className="gap-2 py-2">
                  <span className="flex-1 truncate">{o.label}</span>
                  {estActif(o.href) ? <Check className="size-4" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>


        <div className="ml-auto flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className={cn("inline-flex h-10 items-center gap-2 rounded-xl border bg-card pr-3 pl-1.5 text-sm font-medium hover:bg-muted", attente && "opacity-60")}>
              <span className="grid size-7 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: degrade(active) }}>{active?.lettre}</span>
              <span className="hidden max-w-40 truncate sm:inline">{active?.type === "catalogue" ? "Catalogue" : active?.nom ?? "Aucune chaîne"}</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              {chaines.filter((c) => c.type === "catalogue").map((c) => (
                <DropdownMenuItem key={c.slug} onClick={() => demarrer(() => choisirChaine(c.slug))} className="items-start gap-2.5 py-2">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-xs font-bold text-white">{c.lettre}</span>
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

          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Mon compte" className="relative grid size-10 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground ring-2 ring-brand ring-offset-2 ring-offset-background">
              {compte.nom.slice(0, 1).toUpperCase()}
              {compte.superAdmin ? <span aria-hidden className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-brand ring-2 ring-background"><ShieldCheck className="size-3 text-white" /></span> : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate font-medium text-foreground">{compte.nom}</span>
                <span className="block truncate text-xs">{compte.email}</span>
                {compte.superAdmin ? <span className="mt-1.5 inline-block rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">Super administrateur</span> : null}
              </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              {compte.superAdmin ? (
                <>
                  <DropdownMenuItem render={<Link href="/admin" />} className="gap-2 py-2 font-medium"><ShieldCheck className="text-brand" /> Console super admin</DropdownMenuItem>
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
        </div>
      </div>
    </header>
    </>
  )
}
