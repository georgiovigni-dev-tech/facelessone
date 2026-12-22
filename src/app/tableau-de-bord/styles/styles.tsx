"use client"

import { useMemo, useState } from "react"
import { Check, Copy, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { ATTRIBUTION_LEMO, type StyleLemo } from "@/lib/styles-lemo"

/** La phrase à dire à l'agent pour qu'il produise dans ce style. */
const phrase = (s: StyleLemo) => `Fais ma prochaine vidéo avec Faceless One dans le style « ${s.nom} » (${s.slug}).`

function Carte({ s, copie, onCopier }: { s: StyleLemo; copie: string | null; onCopier: (s: StyleLemo) => void }) {
  const actif = copie === s.slug
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md">
      {/* L'affiche du film de démo : ce que donne vraiment le style.
          Déjà en WebP 720×405 : next/image n'apporterait rien et ferait payer une
          transformation de plus. */}
      <div className="relative aspect-video overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={s.apercu} alt={`Image du film de démo du style ${s.nom}`}
          width={1280} height={720} loading="lazy" decoding="async"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute top-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-white backdrop-blur-sm">
          {s.num}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] leading-tight font-semibold">{s.nom}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{s.famille}</p>
        <p className="mt-2 line-clamp-3 text-[13px] leading-snug text-foreground/70">{s.ligne}</p>
        {s.demo ? <p className="mt-2 text-xs text-muted-foreground italic">Démo : {s.demo}</p> : null}
        <code className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{s.slug}</code>
        <button type="button" onClick={() => onCopier(s)}
          className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-xl border text-[13px] font-medium hover:bg-background">
          {actif ? <Check className="size-3.5 text-brand" /> : <Copy className="size-3.5" />}
          {actif ? "Phrase copiée" : "Copier la phrase"}
        </button>
        <a href={`/tableau-de-bord/creer?style=${s.slug}`}
          className="mt-2 inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-foreground text-[13px] font-medium text-background hover:opacity-90">
          Créer une vidéo dans ce style
        </a>
      </div>
    </article>
  )
}

export function StylesLemo({ styles, familles }: {
  styles: StyleLemo[]; familles: { nom: string; nombre: number }[]
}) {
  const [recherche, setRecherche] = useState("")
  const [famille, setFamille] = useState<string | null>(null)
  const [copie, setCopie] = useState<string | null>(null)

  const copier = (s: StyleLemo) => {
    navigator.clipboard.writeText(phrase(s))
    setCopie(s.slug)
    setTimeout(() => setCopie(null), 2000)
  }

  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return styles.filter((s) =>
      (!famille || s.famille === famille)
      && (!q || s.nom.toLowerCase().includes(q) || s.slug.includes(q)
        || s.nomEn.toLowerCase().includes(q) || s.famille.toLowerCase().includes(q)
        || s.demo.toLowerCase().includes(q) || s.ligne.toLowerCase().includes(q)),
    )
  }, [styles, recherche, famille])

  return (
    <div className="mx-auto max-w-[1680px] p-4 sm:p-6">
      <header>
        <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] leading-tight font-semibold tracking-[-0.045em]">
          Les {styles.length} styles
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
          Le catalogue des styles d&apos;images, rangé par famille. Chaque image est une vue du
          film de démo du style. Copiez la phrase d&apos;un style et donnez-la à votre agent :
          Faceless One lui envoie la fiche complète.
        </p>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-80">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)}
            placeholder="Chercher un style, une famille…" aria-label="Chercher un style"
            className="h-11 w-full rounded-xl border bg-card pr-3 pl-9 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {visibles.length} style{visibles.length > 1 ? "s" : ""}
        </p>
      </div>

      {/* Les familles défilent horizontalement sur mobile, sans déborder de la page. */}
      <div className="mt-4 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2 pb-1">
          <button type="button" onClick={() => setFamille(null)}
            className={cn("h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
              famille === null ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
            Toutes
          </button>
          {familles.map((f) => (
            <button key={f.nom} type="button" onClick={() => setFamille(famille === f.nom ? null : f.nom)}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
                famille === f.nom ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
              {f.nom}
              <span className="text-xs opacity-60 tabular-nums">{f.nombre}</span>
              {famille === f.nom ? <X className="size-3.5" /> : null}
            </button>
          ))}
        </div>
      </div>

      {visibles.length ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {visibles.map((s) => <Carte key={s.slug} s={s} copie={copie} onCopier={copier} />)}
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-muted-foreground">Aucun style ne correspond.</p>
      )}

      {/* Mention exigée par la licence MIT des données (formats/lemo-styles.NOTICE.md). */}
      <footer className="mt-12 rounded-2xl border border-dashed p-5 text-xs leading-relaxed text-muted-foreground">
        <p>
          Noms, familles et résumés issus des <code className="font-mono">style.json</code> de la
          bibliothèque Lemo-Opuscar, sous licence MIT. Les affiches des films de démo sont sous
          licence CC BY 4.0.
        </p>
        <p className="mt-1">{ATTRIBUTION_LEMO.texte} — <a href={ATTRIBUTION_LEMO.lien} target="_blank" rel="noreferrer" className="underline underline-offset-2">{ATTRIBUTION_LEMO.lien}</a></p>
        {ATTRIBUTION_LEMO.contributions.map((c) => (
          <p key={c.slug} className="mt-1">{c.slug} — {c.texte}</p>
        ))}
        <p className="mt-1">
          Quinze affiches contiennent des éléments de tiers, crédités un par un dans
          <code className="ml-1 font-mono">formats/lemo-styles.NOTICE.md</code>.
        </p>
        <p className="mt-2">
          Styles 101 et suivants : bibliothèque explainer-video, sous licence MIT. Copyright (c) 2026 Crazy Mei —{" "}
          <a href="https://github.com/doorlessai/explainer-video" target="_blank" rel="noreferrer" className="underline underline-offset-2">https://github.com/doorlessai/explainer-video</a>.
          Photo du style « Trame de presse et relief » : Rob Holland, CC BY 2.0, recadrée et annotée.
        </p>
      </footer>
    </div>
  )
}
