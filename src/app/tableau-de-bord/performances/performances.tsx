"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { BarChart3, Check, Copy, ImagePlus, Loader2, Send, Sparkles, X } from "lucide-react"
import { Markdown } from "@/components/markdown"
import { cn } from "@/lib/utils"
import { PLATEFORMES, plateforme, type Reseau } from "@/lib/reseaux"

type Envoi = { id: string; titre: string; notes: string | null; plateforme: string; analyse: string | null; creeLe: string; video: string | null; captures: string[] }

const phrase = (e: { id: string; titre: string }, chaine: string) =>
  `Analysez les performances « ${e.titre} » de la chaîne ${chaine} (performance ${e.id}) avec l'outil lire_performance, puis enregistrez votre analyse.`

export function Performances({ chaine, projets, envois }: { chaine: { nom: string; reseaux: Reseau[] }; projets: { dossier: string; titre: string }[]; envois: Envoi[] }) {
  const router = useRouter()
  const entree = useRef<HTMLInputElement>(null)
  const reseauxChaine = chaine.reseaux.map((r) => r.plateforme)
  const [reseau, setReseau] = useState(reseauxChaine[0] ?? "youtube")
  const [projet, setProjet] = useState("")
  const [titre, setTitre] = useState("")
  const [notes, setNotes] = useState("")
  const [fichiers, setFichiers] = useState<File[]>([])
  const [survol, setSurvol] = useState(false)
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)
  const [fini, setFini] = useState<string | null>(null)
  const [copie, setCopie] = useState<string | null>(null)
  const [zoom, setZoom] = useState<string | null>(null)

  const ajouter = (l: FileList | null) => l && setFichiers((a) => [...a, ...Array.from(l).filter((f) => /^(image|video)\//.test(f.type) && !a.some((x) => x.name === f.name && x.size === f.size))])

  async function envoyer() {
    if (!fichiers.length) return
    setEnvoi({ fait: 0, total: fichiers.length })
    const { id } = await (await fetch("/api/performances", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titre: titre || `Performances ${plateforme(reseau).nom}`, notes, plateforme: reseau, projet: projet || null }) })).json()
    for (const [i, f] of fichiers.entries()) {
      await fetch(`/api/performances?id=${id}&nom=${encodeURIComponent(f.name)}`, { method: "PUT", body: f })
      setEnvoi({ fait: i + 1, total: fichiers.length })
    }
    const p = phrase({ id, titre: titre || `Performances ${plateforme(reseau).nom}` }, chaine.nom)
    navigator.clipboard.writeText(p).catch(() => {})
    setFini(p); setFichiers([]); setTitre(""); setNotes(""); setProjet(""); setEnvoi(null)
    router.refresh()
  }
  const copier = (t: string) => { navigator.clipboard.writeText(t); setCopie(t); setTimeout(() => setCopie(null), 1500) }

  return (
    <div className="mx-auto grid max-w-[1680px] gap-4 p-4 xl:grid-cols-[460px_1fr]">
      <section className="flex flex-col gap-4 rounded-3xl border bg-background p-6">
        <div>
          <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">{chaine.nom}</p>
          <h1 className="mt-2 text-[clamp(2rem,3vw,2.8rem)] leading-none font-semibold tracking-[-0.055em]">Mes <span className="text-brand">performances</span></h1>
          <p className="mt-2 text-sm text-muted-foreground">Envoyez les captures de vos statistiques (vues, rétention, abonnés, revenus…). Votre agent IA les analyse et vous dit quoi améliorer.</p>
        </div>

        <div className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Réseau</span>
          <div role="radiogroup" aria-label="Réseau" className="flex flex-wrap gap-1.5">
            {PLATEFORMES.filter((p) => !reseauxChaine.length || reseauxChaine.includes(p.id) || p.id === "autre").map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={reseau === p.id} onClick={() => setReseau(p.id)}
                className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium", reseau === p.id ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
                <span className="size-2 rounded-full" style={{ background: p.couleur }} /> {p.nom}
              </button>
            ))}
          </div>
          {!reseauxChaine.length ? <p className="text-xs text-muted-foreground">Astuce : ajoute les comptes de la chaîne dans <Link href="/tableau-de-bord/chaines" className="underline">Mes chaînes</Link>.</p> : null}
        </div>

        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Vidéo concernée (facultatif)</span>
          <select value={projet} onChange={(e) => setProjet(e.target.value)} className="h-11 rounded-xl border bg-card px-3 text-sm outline-none">
            <option value="">Toute la chaîne</option>
            {projets.map((p) => <option key={p.dossier} value={p.dossier}>{p.titre}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Titre</span>
          <input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. : Résultats après 7 jours" className="h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Ce que vous voulez savoir</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Ex. : Pourquoi la rétention chute après 10 secondes ? Quel titre marche le mieux ?"
            className="resize-none rounded-xl border bg-card p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
        </label>

        <div role="button" tabIndex={0} onClick={() => entree.current?.click()} onKeyDown={(e) => e.key === "Enter" && entree.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
          onDrop={(e) => { e.preventDefault(); setSurvol(false); ajouter(e.dataTransfer.files) }}
          className={cn("min-h-40 cursor-pointer rounded-2xl border-2 border-dashed p-4 transition", survol ? "border-brand bg-brand/5" : "hover:bg-muted/50")}>
          {fichiers.length ? (
            <div className="grid grid-cols-4 gap-2">
              {fichiers.map((f) => (
                <div key={f.name + f.size} className="group relative aspect-square overflow-hidden rounded-lg bg-muted" onClick={(e) => e.stopPropagation()}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f.type.startsWith("image") ? <img src={URL.createObjectURL(f)} alt={f.name} width={120} height={120} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs">Vidéo</span>}
                  <button onClick={() => setFichiers((a) => a.filter((x) => x !== f))} aria-label={`Retirer ${f.name}`} className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100"><X className="size-3" /></button>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid h-full min-h-32 place-items-center text-center">
              <div><ImagePlus className="mx-auto size-7" /><p className="mt-2 text-sm font-semibold">Déposez vos captures d&apos;écran</p><p className="text-xs text-muted-foreground">YouTube Studio, TikTok Analytics… plusieurs à la fois</p></div>
            </div>
          )}
          <input ref={entree} type="file" multiple hidden accept="image/*,video/*" onChange={(e) => ajouter(e.target.files)} />
        </div>

        <button onClick={envoyer} disabled={!fichiers.length || !!envoi}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5 disabled:opacity-45">
          {envoi ? <><Loader2 className="size-5 animate-spin" /> Envoi {envoi.fait}/{envoi.total}…</> : <><Send className="size-5" /> Envoyer pour analyse</>}
        </button>
        {fini ? (
          <div role="status" className="rounded-2xl bg-primary p-4 text-sm text-primary-foreground">
            <p className="flex items-center gap-2 font-medium"><Check className="size-4 text-brand" /> Envoyé. Demande copiée pour votre agent IA :</p>
            <code className="mt-2 block font-mono text-xs text-white/80">{fini}</code>
          </div>
        ) : null}
        <p className="text-xs leading-relaxed text-muted-foreground">Si vous partagez vos créations, ces captures servent aussi à améliorer les modèles (réglable dans le menu de votre compte, en haut à droite).</p>
      </section>

      <section className="rounded-3xl border bg-background p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-[-0.04em]">Historique <span className="text-muted-foreground">· {envois.length}</span></h2>
        <div className="mt-6 grid gap-4">
          {envois.map((e) => {
            const p = plateforme(e.plateforme)
            return (
              <article key={e.id} className="rounded-2xl border p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium"><span className="size-2 rounded-full" style={{ background: p.couleur }} /> {p.nom}</span>
                  <p className="min-w-0 flex-1 truncate font-semibold">{e.titre}</p>
                  <time className="text-xs text-muted-foreground">{new Date(e.creeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</time>
                </div>
                {e.video || e.notes ? <p className="mt-2 text-sm text-muted-foreground">{[e.video && `Vidéo : ${e.video}`, e.notes].filter(Boolean).join(" · ")}</p> : null}
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {e.captures.map((c) => (
                    <button key={c} onClick={() => setZoom(c)} className="shrink-0 overflow-hidden rounded-lg border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c} alt={`Capture de performances : ${e.titre}`} width={160} height={100} loading="lazy" className="h-24 w-40 object-cover" />
                    </button>
                  ))}
                </div>
                {e.analyse ? (
                  <div className="mt-4 rounded-2xl bg-muted/60 p-4">
                    <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-brand" /> Analyse de l&apos;IA</p>
                    <Markdown texte={e.analyse} />
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed p-3 text-sm">
                    <BarChart3 className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-muted-foreground">En attente d&apos;analyse par votre agent IA.</span>
                    <button onClick={() => copier(phrase(e, chaine.nom))} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium hover:bg-muted">
                      {copie === phrase(e, chaine.nom) ? <><Check className="size-3.5" /> Copiée</> : <><Copy className="size-3.5" /> Demande pour l&apos;agent</>}
                    </button>
                  </div>
                )}
              </article>
            )
          })}
          {!envois.length ? <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Aucune performance envoyée pour {chaine.nom}.</p> : null}
        </div>
      </section>

      {zoom ? (
        <div role="dialog" aria-modal="true" aria-label="Capture en grand" className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-6" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="Capture de performances en grand" width={1600} height={1000} className="max-h-full max-w-full rounded-xl object-contain" />
        </div>
      ) : null}
    </div>
  )
}
