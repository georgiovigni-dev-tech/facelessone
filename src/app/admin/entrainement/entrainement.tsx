"use client"

import { useActionState, useState, useTransition } from "react"
import { BrainCircuit, Check, Filter, Loader2, Send, ShieldCheck, UserCheck, X } from "lucide-react"
import { collecterAction, examinerAction, lancerEntrainement, publierCatalogueAction, type EtatEntrainement } from "../actions"

type Ligne = {
  id: string; type: string; statut: string; nbCreations: number; nbComptes: number; nbFormats: number
  fichier: string | null; notes: string | null; details: Record<string, unknown>; creeLe: string; par: string | null
}
type Stats = { comptes: number; aExaminer: number; approuves: number; rejetes: number; exclus: number; motifs: Record<string, number> }
type Echantillon = { id: string; score: number; contenu: Record<string, unknown>; creeLe: string }

const MOTIFS: Record<string, string> = {
  "trop-court": "Script trop court", "trop-long": "Script trop long", repetitif: "Texte répétitif", doublon: "Doublon",
  "sans-script": "Pas de script", "donnees-personnelles-nombreuses": "Trop de données personnelles",
}
const motif = (m: string) => MOTIFS[m] ?? (m.startsWith("securite:") ? `Sécurité · ${m.slice(9)}` : m)

function Retour({ etat, clair }: { etat: EtatEntrainement; clair?: boolean }) {
  if (etat.erreur) return <p role="alert" className="mt-3 text-sm text-destructive">{etat.erreur}</p>
  if (etat.message) return <p role="status" className={`mt-3 flex items-start gap-2 text-sm ${clair ? "text-white/85" : "text-emerald-700"}`}><Check className="mt-0.5 size-4 shrink-0" />{etat.message}</p>
  return null
}

const ETAPES = [
  { I: UserCheck, t: "Consentement", d: "Seulement les comptes qui ont donné leur accord. Retrait = effacement immédiat." },
  { I: Filter, t: "Nettoyage et filtres", d: "Créations terminées d'au moins {delai} jours. Données personnelles masquées, contenus interdits, doublons et textes pauvres écartés." },
  { I: ShieldCheck, t: "Examen humain", d: "Vous approuvez ou rejetez chaque échantillon. Rien ne passe sans votre décision." },
  { I: BrainCircuit, t: "Version du jeu", d: "Seuls les approuvés, consentement revérifié. 10 % mis de côté pour l'évaluation, fiche descriptive jointe." },
]

function CarteExamen({ e }: { e: Echantillon }) {
  const [enCours, demarrer] = useTransition()
  const [ouvert, setOuvert] = useState(false)
  const c = e.contenu as { titre?: string; script?: string; format?: { nom?: string } | null; masques?: number; voix?: { duree_s?: number } | null; performances?: string[] }
  return (
    <li className="rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{c.titre}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {c.format?.nom ?? "Sans catégorie"} · qualité {e.score}/100 · {c.script?.split(/\s+/).length ?? 0} mots
            {c.masques ? ` · ${c.masques} donnée(s) masquée(s)` : ""}{c.voix?.duree_s ? ` · voix ${Math.round(c.voix.duree_s)} s` : ""}{c.performances?.length ? " · avec analyse" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={enCours} onClick={() => demarrer(() => examinerAction(e.id, "approuve"))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"><Check className="size-3.5" /> Approuver</button>
          <button type="button" disabled={enCours} onClick={() => { const m = prompt("Motif du rejet (facultatif) :") ?? undefined; demarrer(() => examinerAction(e.id, "rejete", m)) }}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"><X className="size-3.5" /> Rejeter</button>
        </div>
      </div>
      <button type="button" onClick={() => setOuvert(!ouvert)} className="mt-2 text-xs font-medium underline-offset-4 hover:underline">{ouvert ? "Masquer le script nettoyé" : "Lire le script nettoyé"}</button>
      {ouvert ? <pre className="mt-2 max-h-72 overflow-y-auto rounded-xl bg-muted p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap">{c.script}</pre> : null}
    </li>
  )
}

export function Entrainement({ stats, delai, file, historique }: { stats: Stats; delai: number; file: Echantillon[]; historique: Ligne[] }) {
  const [etatCol, collecter, enCol] = useActionState<EtatEntrainement, FormData>(collecterAction, {})
  const [etatJeu, lancer, enJeu] = useActionState<EtatEntrainement, FormData>(lancerEntrainement, {})
  const [etatCat, publier, enCat] = useActionState<EtatEntrainement, FormData>(publierCatalogueAction, {})
  const motifs = Object.entries(stats.motifs).sort((a, b) => b[1] - a[1])

  return (
    <main className="grid grid-cols-1 gap-6 p-6 sm:p-10">
      <section>
        <h1 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Entraînement <span className="text-brand">filtré</span></h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Les créations des utilisateurs n&apos;entraînent jamais le modèle directement. Comme chez les grands laboratoires d&apos;IA,
          elles passent par quatre étapes, et le réentraînement reste votre décision, à partir d&apos;une version précise du jeu.
        </p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ETAPES.map(({ I, t, d }, i) => (
            <li key={t} className="rounded-2xl bg-muted/70 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><span className="font-mono text-brand">{String(i + 1).padStart(2, "0")}</span><I className="size-4" /> {t}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{d.replace("{delai}", String(delai))}</p>
            </li>
          ))}
        </ol>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[[stats.comptes, "comptes qui consentent"], [stats.aExaminer, "à examiner"], [stats.approuves, "approuvés"], [stats.rejetes, "rejetés"], [stats.exclus, "exclus par les filtres"]].map(([n, l]) => (
            <div key={l as string} className="rounded-2xl border p-4">
              <dd className="text-3xl font-semibold tracking-[-0.05em] tabular-nums">{n}</dd>
              <dt className="text-xs text-muted-foreground">{l}</dt>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-3xl border bg-background p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.04em]">File d&apos;examen</h2>
              <p className="mt-1 text-sm text-muted-foreground">Échantillons déjà nettoyés et filtrés, triés par qualité. Lisez, puis approuvez ou rejetez.</p>
            </div>
            <form action={collecter}>
              <button type="submit" disabled={enCol} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">
                {enCol ? <Loader2 className="size-4 animate-spin" /> : <Filter className="size-4" />} Collecter et filtrer
              </button>
            </form>
          </div>
          <Retour etat={etatCol} />
          <ul className="mt-5 grid gap-3">
            {file.map((e) => <CarteExamen key={e.id} e={e} />)}
            {!file.length ? <li className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Rien à examiner. Lancez « Collecter et filtrer » pour faire entrer les nouvelles créations éligibles.</li> : null}
          </ul>
        </section>

        <div className="grid content-start gap-4">
          <section className="flex flex-col rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
            <BrainCircuit className="size-7 text-brand" />
            <h2 className="mt-4 text-2xl font-semibold tracking-[-0.04em]">Construire une version</h2>
            <p className="mt-2 text-sm text-white/65">{stats.approuves} échantillon(s) approuvé(s). Produit train.jsonl, eval.jsonl et FICHE.md. Aucun réentraînement automatique.</p>
            <form action={lancer} className="mt-6 grid gap-3">
              <textarea name="notes" rows={2} placeholder="Note (facultatif) : ce que cette version doit améliorer…"
                className="resize-none rounded-xl border border-white/15 bg-white/5 p-3 text-sm text-white outline-none placeholder:text-white/35 focus-visible:ring-3 focus-visible:ring-brand/40" />
              <button type="submit" disabled={enJeu || !stats.approuves}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5 disabled:opacity-50">
                {enJeu ? <><Loader2 className="size-5 animate-spin" /> Construction…</> : <><BrainCircuit className="size-5" /> Construire la version</>}
              </button>
            </form>
            <Retour etat={etatJeu} clair />
          </section>

          <section className="rounded-3xl border bg-background p-6">
            <h2 className="text-lg font-semibold tracking-[-0.03em]">Pourquoi des exclusions</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {motifs.map(([m, n]) => <li key={m} className="flex justify-between gap-3"><span className="truncate">{motif(m)}</span><span className="tabular-nums text-muted-foreground">{n}</span></li>)}
              {!motifs.length ? <li className="text-muted-foreground">Aucune exclusion pour l&apos;instant.</li> : null}
            </ul>
          </section>

          <section className="flex flex-col rounded-3xl border bg-background p-6">
            <Send className="size-6" />
            <h2 className="mt-3 text-lg font-semibold tracking-[-0.03em]">Publier les règles à jour</h2>
            <p className="mt-1 text-sm text-muted-foreground">Copiez vos catégories (règles, étapes, options) vers tous les comptes. Leurs projets et vidéos ne sont jamais touchés.</p>
            <form action={publier} className="mt-4 grid gap-3">
              <textarea name="notes" rows={2} placeholder="Note (facultatif) : ce qui change…"
                className="resize-none rounded-xl border bg-card p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
              <button type="submit" disabled={enCat} className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground disabled:opacity-50">
                {enCat ? <><Loader2 className="size-5 animate-spin" /> Publication…</> : <><Send className="size-5" /> Publier à tous les comptes</>}
              </button>
            </form>
            <Retour etat={etatCat} />
          </section>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-semibold tracking-[-0.03em]">Historique</h2>
        <ol className="mt-4 divide-y">
          {historique.map((h) => (
            <li key={h.id} className="grid gap-1 py-3 text-sm sm:grid-cols-[130px_1fr_auto] sm:items-center sm:gap-4">
              <time className="font-mono text-xs text-muted-foreground">{new Date(h.creeLe).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
              <div className="min-w-0">
                <p className="font-medium">{h.type === "catalogue" ? "Publication des règles" : "Version du jeu de données"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {h.type === "catalogue"
                    ? `${(h.details.misAJour as number) ?? 0} mis à jour · ${(h.details.ajoutes as number) ?? 0} ajoutés · ${h.nbComptes} compte(s)`
                    : `${h.nbCreations} échantillons · ${h.nbComptes} compte(s)${h.details.train !== undefined ? ` · train ${h.details.train} / eval ${h.details.eval}` : " · ancien format, non filtré"} · ${h.fichier ?? ""}`}
                  {h.notes ? ` · ${h.notes}` : ""}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">{h.par ?? "ligne de commande"}</span>
            </li>
          ))}
          {!historique.length ? <li className="py-6 text-center text-sm text-muted-foreground">Aucune version construite.</li> : null}
        </ol>
      </section>
    </main>
  )
}
