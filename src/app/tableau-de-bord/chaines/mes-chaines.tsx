"use client"

import { useActionState, useState, useTransition } from "react"
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { PLATEFORMES, plateforme, type Reseau } from "@/lib/reseaux"
import { choisirChaine } from "../actions"
import { enregistrerChaine, supprimerChaine, type EtatChaine } from "./actions"

type Format = { id: string; slug: string; nom: string; technique: string | null }
type Chaine = { id: string; slug: string; nom: string; accroche: string | null; lettre: string | null; couleurs: string[]; reseaux: Reseau[]; nbProjets: number; formats: Format[] }

const TEINTES: { id: string; c: [string, string] }[] = [
  { id: "violet", c: ["#a78bfa", "#ec4899"] }, { id: "or", c: ["#ffcb3d", "#ff8a1f"] }, { id: "vert", c: ["#4ade80", "#14b8a6"] },
  { id: "bleu", c: ["#60a5fa", "#6366f1"] }, { id: "rouge", c: ["#f87171", "#e11d48"] }, { id: "ardoise", c: ["#94a3b8", "#334155"] },
]
const degrade = (c: string[]) => `linear-gradient(135deg, ${c[0] ?? "#151515"}, ${c[1] ?? "#151515"})`

export function BadgeReseau({ r }: { r: Reseau }) {
  const p = plateforme(r.plateforme)
  return (
    <a href={r.url.startsWith("http") ? r.url : `https://${r.url}`} target="_blank" rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium hover:bg-muted">
      <span className="size-2 rounded-full" style={{ background: p.couleur }} /> {p.nom}
    </a>
  )
}

/** Formulaire de chaîne (création ou modification). */
function FormulaireChaine({ chaine, toutesCategories, onFini }: { chaine?: Chaine; toutesCategories: Format[]; onFini: () => void }) {
  const [reseaux, setReseaux] = useState<Reseau[]>(chaine?.reseaux.length ? chaine.reseaux : [{ plateforme: "youtube", url: "" }])
  const [teinte, setTeinte] = useState(TEINTES.find((t) => t.c[0] === chaine?.couleurs[0])?.id ?? "violet")
  const [etat, action, enCours] = useActionState<EtatChaine, FormData>(async (avant, form) => {
    const r = await enregistrerChaine(avant, form)
    if (r.ok) setTimeout(onFini, 900)
    return r
  }, {})
  const categories = toutesCategories.filter((f, i, l) => l.findIndex((x) => x.slug === f.slug) === i)

  return (
    <form action={action} className="grid min-w-0 grid-cols-1 gap-5 rounded-3xl border bg-background p-4 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <h2 className="min-w-0 text-2xl font-semibold tracking-[-0.04em] break-words">{chaine ? `Modifier « ${chaine.nom} »` : "Nouvelle chaîne"}</h2>
        <button type="button" onClick={onFini} aria-label="Fermer" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
      </div>
      {chaine ? <input type="hidden" name="id" value={chaine.id} /> : null}
      <input type="hidden" name="couleur" value={teinte} />
      <input type="hidden" name="reseaux" value={JSON.stringify(reseaux)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Nom de la chaîne</span>
          <input name="nom" required defaultValue={chaine?.nom} placeholder="Ex. : Les secrets de l'argent" className="h-11 w-full min-w-0 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
        </label>
        <div className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Couleur</span>
          <div className="grid grid-cols-6 gap-1.5 sm:flex">
            {TEINTES.map((t) => (
              <button key={t.id} type="button" onClick={() => setTeinte(t.id)} aria-label={`Couleur ${t.id}`} aria-pressed={teinte === t.id}
                className={cn("grid aspect-square w-full place-items-center rounded-xl sm:size-11", teinte === t.id && "ring-2 ring-foreground ring-offset-2 ring-offset-background")} style={{ background: degrade(t.c) }}>
                {teinte === t.id ? <Check className="size-4 text-white" /> : null}
              </button>
            ))}
          </div>
        </div>
      </div>
      <label className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Thème de la chaîne</span>
        <textarea name="accroche" rows={2} defaultValue={chaine?.accroche ?? ""} placeholder="Ce que raconte la chaîne, à qui elle parle…" className="w-full min-w-0 resize-none rounded-xl border bg-card p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
      </label>

      <fieldset className="grid min-w-0 grid-cols-1 gap-2">
        <legend className="mb-1 text-xs font-medium text-muted-foreground">Comptes de réseaux sociaux (la même vidéo peut être publiée sur plusieurs)</legend>
        {reseaux.map((r, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex">
            <select value={r.plateforme} onChange={(e) => setReseaux((l) => l.map((x, j) => (j === i ? { ...x, plateforme: e.target.value } : x)))} aria-label="Réseau"
              className="col-span-2 h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none sm:w-36 sm:shrink-0">
              {PLATEFORMES.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
            </select>
            <input value={r.url} onChange={(e) => setReseaux((l) => l.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="Lien du compte, ex. youtube.com/@machaine" aria-label="Lien du compte"
              className="h-11 min-w-0 flex-1 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
            <button type="button" onClick={() => setReseaux((l) => l.filter((_, j) => j !== i))} aria-label="Retirer ce réseau" className="grid size-11 shrink-0 place-items-center rounded-xl border hover:bg-muted"><X className="size-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => setReseaux((l) => [...l, { plateforme: "tiktok", url: "" }])} className="inline-flex h-10 w-fit items-center gap-1.5 rounded-xl px-3 text-sm font-medium hover:bg-muted">
          <Plus className="size-4" /> Ajouter un réseau
        </button>
      </fieldset>

      {!chaine ? (
        <fieldset className="grid min-w-0 grid-cols-1 gap-2">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">Catégories de vidéos à utiliser sur cette chaîne</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {categories.map((f) => (
              <label key={f.id} className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm has-[:checked]:border-foreground/40 has-[:checked]:bg-muted/50">
                <input type="checkbox" name="formats" value={f.id} defaultChecked className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
                <span className="min-w-0 break-words"><span className="block font-medium">{f.nom}</span><span className="text-xs text-muted-foreground">{f.technique}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {etat.erreur ? <p role="alert" className="text-sm text-destructive">{etat.erreur}</p> : null}
      {etat.ok ? <p role="status" className="flex items-center gap-2 text-sm text-emerald-700"><Check className="size-4" /> {etat.ok}</p> : null}
      <button type="submit" disabled={enCours} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5 disabled:opacity-50">
        {enCours ? <><Loader2 className="size-5 animate-spin" /> Enregistrement…</> : chaine ? "Enregistrer" : <><Plus className="size-5" /> Créer la chaîne</>}
      </button>
    </form>
  )
}

export function MesChaines({ chaines, active, categories, ouvrirNouvelle }: { chaines: Chaine[]; active: string | null; categories: Format[]; ouvrirNouvelle: boolean }) {
  const [edition, setEdition] = useState<"nouvelle" | string | null>(ouvrirNouvelle || !chaines.length ? "nouvelle" : null)
  const [message, setMessage] = useState<EtatChaine>({})
  const [attente, demarrer] = useTransition()
  const toutes = categories

  return (
    <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4 p-3 sm:p-4">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border bg-background p-5 sm:p-8">
        <div className="min-w-0">
          <h1 className="text-[clamp(2rem,3.6vw,3.2rem)] leading-none font-semibold tracking-[-0.055em]">Mes <span className="text-brand">chaînes</span></h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Une chaîne = un thème et ses comptes sur YouTube, TikTok, Instagram… Chaque chaîne a ses catégories, ses projets et ses performances.</p>
        </div>
        <button onClick={() => setEdition("nouvelle")} className="inline-flex h-12 w-full items-center justify-center gap-2 sm:w-auto rounded-2xl bg-brand px-5 font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)]">
          <Plus className="size-5" /> Ajouter une chaîne
        </button>
      </section>

      {edition === "nouvelle" ? <FormulaireChaine toutesCategories={toutes} onFini={() => setEdition(null)} /> : null}
      {message.erreur ? <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">{message.erreur}</p> : null}
      {message.ok ? <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">{message.ok}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {chaines.map((c) => edition === c.id ? (
          <FormulaireChaine key={c.id} chaine={c} toutesCategories={toutes} onFini={() => setEdition(null)} />
        ) : (
          <article key={c.id} className={cn("flex min-w-0 flex-col rounded-3xl border bg-background p-5 sm:p-6", c.id === active && "ring-2 ring-brand")}>
            <div className="flex items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl text-2xl font-bold text-white" style={{ background: degrade(c.couleurs) }}>{c.lettre}</span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-semibold tracking-[-0.03em] break-words">{c.nom}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.accroche ?? "Pas encore de thème."}</p>
              </div>
              {c.id === active ? <span className="shrink-0 rounded-lg bg-brand/10 px-2 py-1 text-xs font-medium text-brand">Active</span> : null}
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {c.reseaux.length ? c.reseaux.map((r, i) => <BadgeReseau key={i} r={r} />) : <span className="text-xs text-muted-foreground">Aucun réseau ajouté</span>}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{c.formats.length} catégorie{c.formats.length > 1 ? "s" : ""} · {c.nbProjets} projet{c.nbProjets > 1 ? "s" : ""}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              {c.id !== active ? (
                <button disabled={attente} onClick={() => demarrer(() => choisirChaine(c.slug))} className="h-10 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">Travailler sur cette chaîne</button>
              ) : null}
              <button onClick={() => setEdition(c.id)} className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium hover:bg-muted"><Pencil className="size-4" /> Modifier</button>
              <button disabled={attente || c.nbProjets > 0} title={c.nbProjets ? "Une chaîne avec des projets ne peut pas être supprimée" : undefined}
                onClick={() => { if (confirm(`Supprimer la chaîne « ${c.nom} » ?`)) demarrer(async () => setMessage(await supprimerChaine(c.id))) }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-35">
                <Trash2 className="size-4" /> Supprimer
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
