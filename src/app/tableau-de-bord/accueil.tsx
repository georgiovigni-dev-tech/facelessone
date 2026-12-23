"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { ArrowRight, ArrowUp, History, LayoutGrid, PenLine, Plus, Radio, Route, Tv } from "lucide-react"
import { LogoIcone } from "@/components/logo"
import { plateforme } from "@/lib/reseaux"
import { cn } from "@/lib/utils"
import { choisirChaine } from "./actions"
import type { Creation, FormatStudio } from "@/lib/studio"

type F = FormatStudio & { regles: string | null; nbVideos: number; nbEnCours: number }
type Chaine = { nom: string; catalogue: boolean; accroche: string | null; regles: string | null; youtube: string | null; couleurs: string[]; lettre: string | null }
type MaChaine = { slug: string; nom: string; lettre: string | null; couleurs: string[]; reseaux: string[] }

const orientation = (f: FormatStudio) => (/^9:16|vertical/i.test(`${f.technique ?? ""} ${f.type ?? ""}`) ? "Vertical 9:16" : "Horizontal 16:9")
const plage = (d: string[]) => (d.length > 1 ? `${d[0]} à ${d[d.length - 1]}` : d[0] ?? "")
const degrade = (c: string[]) => `linear-gradient(135deg, ${c[0] ?? "#151515"}, ${c[1] ?? "#151515"})`

const ETAPES = [
  { Icone: Tv, titre: "Ajoutez votre chaîne", texte: "Votre chaîne YouTube, TikTok, Instagram… : la même vidéo peut aller partout." },
  { Icone: LayoutGrid, titre: "Choisissez une catégorie", texte: "Chaque catégorie a son thème, ses règles, son orientation et sa durée." },
  { Icone: PenLine, titre: "Donnez un titre", texte: "Ajoutez votre voix off si vous l'avez déjà, sinon votre agent IA écrit le script." },
  { Icone: Radio, titre: "Suivez, publiez, analysez", texte: "Regardez la vidéo avancer, publiez-la, puis envoyez vos performances à l'IA." },
]

type Onglet = "categories" | "reprendre" | "chaines" | "aide"

const CARTE = "group flex min-w-0 items-start gap-3 rounded-2xl border bg-card p-3 text-left transition-colors hover:border-[#c4c4c4] hover:bg-white"

/** Accueil du studio (référence hedra.com/app/home) : une idée à écrire au centre, puis des cartes rangées par onglets. */
export function Accueil({ prenom, chaine, mesChaines, formats, aReprendre, enCours }: { prenom: string; chaine: Chaine; mesChaines: MaChaine[]; formats: F[]; aReprendre: Creation[]; enCours: number }) {
  const [attente, demarrer] = useTransition()
  const [onglet, setOnglet] = useState<Onglet>("categories")
  const [idee, setIdee] = useState("")
  const total = formats.reduce((s, f) => s + f.nbVideos, 0)
  const onglets = [
    { id: "categories" as const, label: "Catégories", Icone: LayoutGrid },
    ...(aReprendre.length ? [{ id: "reprendre" as const, label: "À reprendre", Icone: History }] : []),
    { id: "chaines" as const, label: "Mes chaînes", Icone: Tv },
    { id: "aide" as const, label: "Comment ça marche", Icone: Route },
  ]

  return (
    <div className="mx-auto w-full max-w-[782px] px-4 pt-10 pb-16 sm:pt-16">
      <section className="flex flex-col items-center text-center">
        <div className="grid h-[104px] w-[88px] place-items-center rounded-[24px] bg-[#09090b] sm:h-[120px] sm:w-[100px] sm:rounded-[26px]"><LogoIcone nu className="size-14" /></div>
        <p className="mt-6 text-sm text-muted-foreground">Bonjour {prenom}</p>
        <h1 className="affiche mt-1 text-[26px] leading-tight text-balance sm:text-[32px]">
          {chaine.catalogue ? <>Que voulez-vous créer aujourd&apos;hui</> : <>Que voulez-vous créer sur {chaine.nom}</>}
          <span aria-hidden className="text-vif">_</span>
        </h1>

        <form action="/tableau-de-bord/creer" className="mt-6 w-full max-w-[520px] rounded-2xl border border-[#cbcbcb] bg-white text-left focus-within:border-[#8f8f8f]">
          <textarea name="idee" required rows={3} maxLength={500} value={idee} onChange={(e) => setIdee(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && idee.trim()) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }}
            placeholder="Décrivez votre vidéo…" aria-label="Décrivez votre vidéo"
            className="block w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground" />
          <div className="flex items-center justify-between p-2">
            <Link href="/tableau-de-bord/creer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              <Plus className="size-4" /> Format, style, voix
            </Link>
            <button type="submit" disabled={!idee.trim()} aria-label="Continuer avec cette idée"
              className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground transition-colors disabled:bg-muted disabled:text-muted-foreground">
              <ArrowUp className="size-4" />
            </button>
          </div>
        </form>
      </section>

      <div className="mt-10 max-w-full overflow-x-auto [scrollbar-width:none]">
        <div role="tablist" aria-label="Contenu de l'accueil" className="flex h-10 w-max items-center gap-0.5 rounded-full bg-muted p-1">
          {onglets.map(({ id, label, Icone }) => (
            <button key={id} type="button" role="tab" aria-selected={onglet === id} onClick={() => setOnglet(id)}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[14px] whitespace-nowrap transition-colors", onglet === id ? "bg-white font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}>
              <Icone className="size-4" strokeWidth={1.8} /> {label}
              {id === "reprendre" ? <span className="text-xs tabular-nums opacity-70">{enCours}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {onglet === "categories" ? (
        <section id="categories" aria-label={`Les catégories de ${chaine.nom}`} className="mt-4 scroll-mt-20">
          <p className="mb-3 text-[13px] text-muted-foreground">
            {formats.length} catégories{total ? ` · ${total} vidéo${total > 1 ? "s" : ""} terminée${total > 1 ? "s" : ""}` : ""}. Chacune a ses propres règles.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {formats.map((f) => (
              <Link key={f.slug} href={`/tableau-de-bord/creer?format=${f.slug}`} className={CARTE}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {f.image ? <img src={f.image} alt={`Exemple du format ${f.nom}`} width={108} height={108} loading="lazy" className="size-[54px] shrink-0 rounded-lg object-cover" />
                  : <span className="grid size-[54px] shrink-0 place-items-center rounded-lg text-lg font-bold text-white" style={{ background: f.couleur ?? "#151515" }}>{f.nom.slice(0, 1)}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-5 font-semibold">{f.nom}</span>
                  <span className="mt-0.5 line-clamp-2 text-[12px] leading-[15px] tracking-normal text-muted-foreground">{f.court ?? f.accroche}</span>
                  <span className="mt-2 block text-[11px] leading-4 tracking-normal text-muted-foreground">
                    {[orientation(f), plage(f.durees)].filter(Boolean).join(" · ")}
                    {f.nbVideos || f.nbEnCours ? <span className="block text-foreground">{[f.nbVideos && `${f.nbVideos} vidéo${f.nbVideos > 1 ? "s" : ""}`, f.nbEnCours && `${f.nbEnCours} en cours`].filter(Boolean).join(" · ")}</span> : null}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {onglet === "reprendre" ? (
        <section aria-label="À reprendre" className="mt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {aReprendre.map((c) => {
              const pct = c.etapes.length ? Math.round((100 * c.faites) / c.etapes.length) : 0
              const image = c.rendu?.image ?? c.format?.image
              return (
                <Link key={c.id} href={c.format ? `/tableau-de-bord/creer?format=${c.format.slug}` : "/tableau-de-bord/creations"} className={CARTE}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {image ? <img src={image} alt="" width={108} height={108} loading="lazy" className="size-[54px] shrink-0 rounded-lg object-cover" /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] leading-5 font-semibold">{c.titre}</span>
                    <span className="block truncate text-[12px] tracking-normal text-muted-foreground">{c.format ? `${c.format.nom} · ${c.suivante ? `prochaine étape : ${c.suivante}` : "terminée"}` : "Format à choisir"}</span>
                    <span className="mt-2 block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>
                  </span>
                </Link>
              )
            })}
          </div>
          <Link href="/tableau-de-bord/creations" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline">Toutes mes créations <ArrowRight className="size-4" /></Link>
        </section>
      ) : null}

      {onglet === "chaines" ? (
        <section aria-label="Mes chaînes" className="mt-4">
          {mesChaines.length ? null : <p className="mb-3 text-[13px] text-muted-foreground">Vous n&apos;avez pas encore de chaîne. Ajoutez votre chaîne YouTube, TikTok, Instagram…</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mesChaines.map((c) => (
              <button key={c.slug} type="button" onClick={() => demarrer(() => choisirChaine(c.slug))} disabled={attente} className={cn(CARTE, "items-center")}>
                <span className="grid size-[54px] shrink-0 place-items-center rounded-lg text-lg font-bold text-white" style={{ background: degrade(c.couleurs) }}>{c.lettre}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{c.nom}</span>
                  <span className="block truncate text-[12px] tracking-normal text-muted-foreground">{c.reseaux.map((r) => plateforme(r).nom).join(" · ") || "Aucun réseau ajouté"}</span>
                </span>
              </button>
            ))}
            <Link href="/tableau-de-bord/chaines?nouvelle=1" className={cn(CARTE, "items-center")}>
              <span className="grid size-[54px] shrink-0 place-items-center rounded-lg bg-muted"><Plus className="size-5" /></span>
              <span className="text-[14px] font-semibold">Ajouter une chaîne</span>
            </Link>
          </div>
          {mesChaines.length ? <Link href="/tableau-de-bord/chaines" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline">Gérer mes chaînes <ArrowRight className="size-4" /></Link> : null}
        </section>
      ) : null}

      {onglet === "aide" ? (
        <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ETAPES.map(({ Icone, titre, texte }, i) => (
            <li key={titre} className="flex items-start gap-3 rounded-2xl border bg-card p-3">
              <span className="grid size-[54px] shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Icone className="size-5" strokeWidth={1.7} /></span>
              <span className="min-w-0">
                <span className="block text-[14px] leading-5 font-semibold">{i + 1}. {titre}</span>
                <span className="mt-0.5 block text-[12px] leading-4 tracking-normal text-muted-foreground">{texte}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      {/* Sur ordinateur, cette invitation est dans la barre latérale. */}
      <Link href="/tableau-de-bord/agents" className="mt-8 flex items-center gap-3 rounded-2xl bg-[#4a2318] p-4 text-[#f5e9e4] lg:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Branchez votre agent IA</span>
          <span className="block text-[13px] text-[#f5e9e4]/75">Claude, ChatGPT, Kimi, Cursor… : il produit vos vidéos pour vous.</span>
        </span>
        <ArrowRight className="size-5 shrink-0" />
      </Link>
    </div>
  )
}
