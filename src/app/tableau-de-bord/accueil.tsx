"use client"

import Link from "next/link"
import { useTransition } from "react"
import { ArrowRight, BookOpen, Clock, LayoutGrid, Mic, Monitor, PenLine, Plus, Radio, Smartphone, Tv } from "lucide-react"
import { plateforme } from "@/lib/reseaux"
import { choisirChaine } from "./actions"
import type { Creation, FormatStudio } from "@/lib/studio"

type F = FormatStudio & { regles: string | null; nbVideos: number; nbEnCours: number }
type Chaine = { nom: string; catalogue: boolean; accroche: string | null; regles: string | null; youtube: string | null; couleurs: string[]; lettre: string | null }
type MaChaine = { slug: string; nom: string; lettre: string | null; couleurs: string[]; reseaux: string[] }

const orientation = (f: FormatStudio) =>
  /^9:16|vertical/i.test(`${f.technique ?? ""} ${f.type ?? ""}`) ? { label: "Vertical 9:16", Icone: Smartphone } : { label: "Horizontal 16:9", Icone: Monitor }
const plage = (d: string[]) => (d.length > 1 ? `${d[0]} à ${d[d.length - 1]}` : d[0] ?? "")

const ETAPES = [
  { Icone: Tv, titre: "Ajoutez votre chaîne", texte: "Votre chaîne YouTube, TikTok, Instagram… : la même vidéo peut aller partout." },
  { Icone: LayoutGrid, titre: "Choisissez une catégorie", texte: "Chaque catégorie a son thème, ses règles, son orientation et sa durée." },
  { Icone: PenLine, titre: "Donnez un titre", texte: "Ajoutez votre voix off si vous l'avez déjà, sinon votre agent IA écrit le script." },
  { Icone: Radio, titre: "Suivez, publiez, analysez", texte: "Regardez la vidéo avancer, publiez-la, puis envoyez vos performances à l'IA." },
]

export function Accueil({ prenom, chaine, mesChaines, formats, aReprendre, enCours }: { prenom: string; chaine: Chaine; mesChaines: MaChaine[]; formats: F[]; aReprendre: Creation[]; enCours: number }) {
  const [attente, demarrer] = useTransition()
  const degrade = `linear-gradient(135deg, ${chaine.couleurs[0] ?? "#151515"}, ${chaine.couleurs[1] ?? "#151515"})`
  const total = formats.reduce((s, f) => s + f.nbVideos, 0)

  return (
    <div className="mx-auto grid max-w-[1680px] grid-cols-1 gap-4 p-3 sm:p-4">
      {/* Bienvenue */}
      <section className="grid min-w-0 grid-cols-1 gap-8 rounded-3xl border bg-background p-5 sm:p-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
        <div>
          <p className="text-sm text-muted-foreground">Bonjour {prenom},</p>
          <h1 className="mt-2 max-w-[18ch] text-[clamp(2.4rem,4.6vw,4.4rem)] leading-[0.98] font-semibold tracking-[-0.06em]">
            {chaine.catalogue
              ? <>Que voulez-vous <span className="text-brand">créer</span> aujourd&apos;hui ?</>
              : <>Que voulez-vous créer aujourd&apos;hui sur <span className="text-brand">{chaine.nom}</span> ?</>}
          </h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">
            {chaine.catalogue
              ? `${formats.length} catégories de vidéos sans visage, prêtes à tourner. Choisissez une catégorie, ou ajoutez d'abord votre chaîne YouTube, TikTok… pour y ranger vos vidéos.`
              : chaine.accroche}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#categories" className="inline-flex h-12 items-center gap-2 rounded-2xl bg-brand px-5 text-[16px] font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5">
              Choisir une catégorie <ArrowRight className="size-4" />
            </a>
          </div>
        </div>
        {chaine.catalogue ? (
          <div className="rounded-2xl bg-muted/70 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">Mes chaînes</p>
              <Link href="/tableau-de-bord/chaines" className="text-sm font-medium underline-offset-4 hover:underline">Gérer</Link>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-2">
              {mesChaines.slice(0, 4).map((c) => (
                <li key={c.slug}>
                  <button onClick={() => demarrer(() => choisirChaine(c.slug))} disabled={attente}
                    className="flex w-full items-center gap-3 rounded-xl bg-background p-2.5 text-left hover:shadow-sm">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg font-bold text-white" style={{ background: `linear-gradient(135deg, ${c.couleurs[0] ?? "#151515"}, ${c.couleurs[1] ?? "#151515"})` }}>{c.lettre}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.nom}</span>
                      <span className="flex gap-1 pt-0.5">{c.reseaux.map((r, i) => <span key={i} title={plateforme(r).nom} className="size-2 rounded-full" style={{ background: plateforme(r).couleur }} />)}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                </li>
              ))}
              {!mesChaines.length ? <li className="rounded-xl bg-background p-3 text-sm text-muted-foreground">Vous n&apos;avez pas encore de chaîne. Ajoutez votre chaîne YouTube, TikTok, Instagram…</li> : null}
            </ul>
            <Link href="/tableau-de-bord/chaines?nouvelle=1" className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85">
              <Plus className="size-4" /> Ajouter une chaîne
            </Link>
          </div>
        ) : (
        <div className="rounded-2xl bg-muted/70 p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl text-lg font-bold text-white" style={{ background: degrade }}>{chaine.lettre}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{chaine.nom}</p>
              <p className="truncate text-sm text-muted-foreground">{chaine.youtube}</p>
            </div>
            <Link href="/tableau-de-bord/chaines" className="shrink-0 text-sm font-medium underline-offset-4 hover:underline">Mes chaînes</Link>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[[formats.length, "catégories"], [total, "vidéos"], [enCours, "en cours"]].map(([n, l]) => (
              <div key={l as string} className="rounded-xl bg-background p-3">
                <dd className="text-2xl font-semibold tracking-[-0.04em] tabular-nums">{n}</dd>
                <dt className="text-xs text-muted-foreground">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
        )}
      </section>

      {/* Parcours */}
      <section aria-label="Comment ça marche" className="grid min-w-0 grid-cols-1 gap-4 rounded-3xl border bg-background p-5 sm:grid-cols-2 sm:p-8 xl:grid-cols-4">
        {ETAPES.map(({ Icone, titre, texte }, i) => (
          <div key={titre} className="flex gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Icone className="size-5" /></span>
            <div>
              <p className="font-semibold tracking-[-0.02em]"><span className="mr-1.5 font-mono text-brand">{i + 1}.</span>{titre}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{texte}</p>
            </div>
          </div>
        ))}
      </section>

      {/* À reprendre */}
      {aReprendre.length ? (
        <section className="rounded-3xl border bg-background p-6 sm:p-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-[-0.04em]">À reprendre</h2>
            <Link href="/tableau-de-bord/creations" className="text-sm font-medium underline-offset-4 hover:underline">Toutes mes créations</Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {aReprendre.map((c) => {
              const pct = c.etapes.length ? Math.round((100 * c.faites) / c.etapes.length) : 0
              return (
                <Link key={c.id} href={c.format ? `/tableau-de-bord/creer?format=${c.format.slug}` : "/tableau-de-bord/creations"} className="group flex items-center gap-4 rounded-2xl border p-3 hover:bg-muted/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.format?.image ? <img src={c.rendu?.image ?? c.format.image} alt="" width={120} height={80} loading="lazy" className="h-16 w-24 shrink-0 rounded-xl object-cover" /> : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.titre}</p>
                    <p className="truncate text-xs text-muted-foreground">{c.format ? `${c.format.nom} · ${c.suivante ? `prochaine étape : ${c.suivante}` : "terminée"}` : "Format à choisir"}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.format?.couleur ?? "var(--brand)" }} /></div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Catégories */}
      <section id="categories" className="scroll-mt-20 rounded-3xl border bg-background p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Les catégories de {chaine.nom}</h2>
            <p className="mt-2 text-muted-foreground">Chaque catégorie a ses propres règles. On ne les mélange jamais.</p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {formats.map((f, i) => {
            const o = orientation(f)
            return (
              <article key={f.slug} className="group flex flex-col overflow-hidden rounded-2xl border bg-card">
                <Link href={`/tableau-de-bord/creer?format=${f.slug}`} className="relative block aspect-video overflow-hidden bg-muted" aria-label={`Créer une vidéo ${f.nom}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f.image ? <img src={f.image} alt={`Exemple du format ${f.nom}`} width={640} height={360} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /> : null}
                  <span className="absolute top-3 left-3 grid size-8 place-items-center rounded-lg bg-black/60 font-mono text-sm font-semibold text-white backdrop-blur">{i + 1}</span>
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-2 py-1 text-xs font-medium text-white backdrop-blur"><o.Icone className="size-3.5" /> {o.label}</span>
                  {f.nbVideos || f.nbEnCours ? (
                    <span className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-2 py-1 text-xs font-medium shadow">
                      {f.nbVideos} vidéo{f.nbVideos > 1 ? "s" : ""}{f.nbEnCours ? ` · ${f.nbEnCours} en cours` : ""}
                    </span>
                  ) : null}
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: f.couleur ?? "#151515" }} />
                    <div className="min-w-0">
                      <h3 className="text-xl font-semibold tracking-[-0.035em]">{f.nom}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.court ?? f.accroche}</p>
                    </div>
                  </div>
                  <dl className="mt-4 grid gap-2 rounded-xl bg-muted/60 p-3 text-sm">
                    <div className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-muted-foreground" /><dt className="sr-only">Durée</dt><dd>{plage(f.durees) || "—"}</dd></div>
                    {f.styles[0] ? <div className="flex items-center gap-2"><LayoutGrid className="size-4 shrink-0 text-muted-foreground" /><dt className="sr-only">Style</dt><dd className="truncate">{f.styles[0]}</dd></div> : null}
                    {f.voix[0] ? <div className="flex items-center gap-2"><Mic className="size-4 shrink-0 text-muted-foreground" /><dt className="sr-only">Voix</dt><dd className="truncate">{f.voix.slice(0, 2).join(" · ")}</dd></div> : null}
                  </dl>
                  {f.reperes.length ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">{f.reperes.slice(0, 4).map((r) => <span key={r} className="rounded-md border px-2 py-0.5 text-xs text-foreground/75">{r}</span>)}</div>
                  ) : null}
                  <div className="mt-auto flex gap-2 pt-5">
                    <Link href={`/tableau-de-bord/creer?format=${f.slug}`} className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85">
                      Créer une vidéo <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <Link href="/tableau-de-bord/agents" className="group flex items-center gap-5 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Radio className="size-6 text-brand" /></span>
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-[-0.03em]">Branchez votre agent IA</p>
          <p className="text-sm text-white/65">Claude Code, ChatGPT, Kimi, Cursor… : il produit vos vidéos pour vous.</p>
        </div>
        <ArrowRight className="ml-auto size-5 shrink-0 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  )
}
