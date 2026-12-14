"use client"

import { useEffect, useRef, useState } from "react"
import { CircleX, Info, Loader2, X } from "lucide-react"

/**
 * Les rendus en direct.
 *
 * Écoute /api/rendus/flux (SSE). Si le flux ne marche pas (proxy, réseau),
 * on retombe sur une relecture toutes les 3 s : l'utilisateur voit la même chose,
 * juste un peu moins vite.
 */

type Ligne = { le: string; etape?: string; texte: string; niveau?: "info" | "alerte" | "erreur" }

export type RenduVue = {
  id: string
  canal: string
  statut: string
  demande: string | null
  etape: string | null
  progression: number
  journal: Ligne[]
  apercus: string[]
  format: string | null
  modele: string | null
  jetons: number | null
  coutEstime: number | null
  erreur: string | null
  video: string | null
  creeLe: string
  majLe: string
}

const EN_VIE = (s: string) => s === "en-attente" || s === "en-cours"

const heure = (iso: string) =>
  new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })

// En cours, ou fini depuis moins d'un jour (réussi avec sa vidéo, ou échoué). Le reste vit dans l'historique.
const visible = (r: RenduVue) =>
  EN_VIE(r.statut) || ((r.statut === "echoue" || (r.statut === "reussi" && !!r.video)) && Date.now() - new Date(r.majLe).getTime() < 86_400_000)

/**
 * Une vidéo en fabrication = une vignette, comme Google Flow ou Higgsfield : le cadre de la
 * vidéo, le pourcentage, rien d'autre. Le dernier aperçu du storyboard sert de fond quand il existe.
 * Le journal technique reste accessible, replié derrière le petit « i ».
 */
function Tuile({ r, onAnnuler }: { r: RenduVue; onAnnuler: (id: string) => void }) {
  const [details, setDetails] = useState(false)
  const fond = r.apercus.at(-1)
  // « Monte la vidéo du projet « X ». » → X : on montre le titre, pas la phrase de commande.
  const titre = r.demande?.match(/«\s*(.+?)\s*»/)?.[1] || r.demande?.trim() || r.format || "Vidéo"
  const echec = r.statut === "echoue"
  if (r.statut === "reussi" && r.video) {
    return (
      <article>
        <video src={r.video} controls playsInline preload="metadata" className="aspect-[9/16] w-full rounded-2xl bg-black object-contain" />
        <p className="mt-2 truncate text-[13px] text-foreground/70" title={titre}>{titre}</p>
      </article>
    )
  }
  return (
    <article className="group relative">
      <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-gradient-to-br from-muted via-muted/70 to-foreground/15">
        {fond ? (
          // eslint-disable-next-line @next/next/no-img-element -- aperçu R2, taille variable
          <img src={fond} alt="" width={270} height={480} className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-md" />
        ) : null}
        {!echec ? <div className="absolute inset-0 animate-pulse bg-gradient-to-t from-black/10 to-transparent" /> : null}

        <span className="absolute top-2.5 left-2.5 grid size-7 place-items-center rounded-full bg-black/70 text-white backdrop-blur">
          {echec ? <CircleX className="size-4" /> : <Loader2 className="size-4 animate-spin" />}
        </span>
        <span className="absolute top-2.5 right-2.5 rounded-full bg-black/70 px-2.5 py-1 text-[13px] font-semibold tabular-nums text-white backdrop-blur">
          {echec ? "Échec" : `${Math.max(1, Math.round(r.progression))} %`}
        </span>

        <div className="absolute inset-x-2.5 bottom-3 flex items-center gap-1.5">
          {EN_VIE(r.statut) ? (
            <button type="button" onClick={() => onAnnuler(r.id)} title="Annuler et rembourser les crédits"
              className="inline-flex h-8 items-center gap-1 rounded-full bg-black/70 pr-3 pl-2 text-[13px] font-medium text-white backdrop-blur hover:bg-black/85">
              <X className="size-4" /> Annuler
            </button>
          ) : null}
          {r.journal.length || r.erreur ? (
            <button type="button" onClick={() => setDetails((d) => !d)} aria-expanded={details} aria-label="Détails techniques"
              className="ml-auto grid size-8 place-items-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100"><Info className="size-4" /></button>
          ) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/10">
          <div className={echec ? "h-full bg-red-500" : "h-full bg-foreground transition-[width] duration-500"} style={{ width: `${Math.max(2, r.progression)}%` }} />
        </div>
      </div>
      <p className="mt-2 truncate text-[13px] text-foreground/70" title={titre}>{titre}</p>

      {details ? (
        <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-xl border bg-background p-2 font-mono text-[11px] leading-relaxed shadow-lg">
          {r.erreur ? <p className="text-red-600">{r.erreur}</p> : null}
          {r.journal.map((l, n) => (
            <p key={`${l.le}-${n}`} className={l.niveau === "erreur" ? "text-red-600" : l.niveau === "alerte" ? "text-amber-600" : "text-muted-foreground"}>
              <span className="opacity-60">{heure(l.le)}</span> {l.texte}
            </p>
          ))}
        </div>
      ) : null}
    </article>
  )
}

export function RendusDirect({ initiaux = [], onEtat }: {
  initiaux?: RenduVue[]
  /** Prévient le studio du nombre de rendus, pour la pastille de l'onglet. */
  onEtat?: (e: { total: number; actifs: number }) => void
}) {
  const [rendus, setRendus] = useState<RenduVue[]>(initiaux)
  const [relie, setRelie] = useState(true)

  const prevenir = useRef(onEtat)
  useEffect(() => { prevenir.current = onEtat }, [onEtat])
  useEffect(() => {
    prevenir.current?.({ total: rendus.filter(visible).length, actifs: rendus.filter((r) => EN_VIE(r.statut)).length })
  }, [rendus])

  useEffect(() => {
    let source: EventSource | null = null
    let secours: ReturnType<typeof setInterval> | null = null
    let vivant = true

    const relireALaMain = async () => {
      try {
        const r = await fetch("/api/rendus", { cache: "no-store" })
        if (r.ok && vivant) setRendus(await r.json())
      } catch { /* on retentera */ }
    }

    const passerEnSecours = () => {
      if (secours || !vivant) return
      setRelie(false)
      secours = setInterval(relireALaMain, 3000)
      void relireALaMain()
    }

    try {
      source = new EventSource("/api/rendus/flux")
      source.addEventListener("rendus", (e) => {
        if (!vivant) return
        setRelie(true)
        try { setRendus(JSON.parse((e as MessageEvent).data)) } catch { /* message abîmé : on garde l'état */ }
      })
      // Le navigateur reconnecte tout seul. S'il n'y arrive pas, on bascule en relecture.
      source.onerror = () => { if (source?.readyState === EventSource.CLOSED) passerEnSecours() }
    } catch {
      passerEnSecours()
    }

    return () => { vivant = false; source?.close(); if (secours) clearInterval(secours) }
  }, [])

  const [message, setMessage] = useState<string | null>(null)
  // La vignette demande d'abord une confirmation, dans une vraie fenêtre du site (jamais l'alerte du navigateur).
  const [aConfirmer, setAConfirmer] = useState<string | null>(null)
  useEffect(() => {
    if (!aConfirmer) return
    const k = (e: KeyboardEvent) => e.key === "Escape" && setAConfirmer(null)
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [aConfirmer])
  const annuler = async (id: string) => {
    setAConfirmer(null)
    setRendus((rs) => rs.map((r) => (r.id === id ? { ...r, statut: "annule" } : r)))
    try {
      const r = await fetch(`/api/rendus/${id}`, { method: "DELETE" })
      setMessage(r.ok ? "Vidéo annulée. Crédits remboursés." : "L'annulation n'a pas abouti. Réessayez.")
    } catch { setMessage("L'annulation n'a pas abouti. Réessayez.") }
    setTimeout(() => setMessage(null), 4000)
  }

  const affiches = rendus.filter(visible)
  const bandeau = (
    <>
      {message ? <p role="status" className="mb-3 rounded-xl bg-foreground px-3 py-2 text-sm text-background">{message}</p> : null}
      {aConfirmer ? (
        <div role="alertdialog" aria-modal="true" aria-labelledby="titre-annuler" onClick={() => setAConfirmer(null)}
          className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl bg-background p-6 shadow-2xl">
            <p id="titre-annuler" className="text-[19px] font-semibold tracking-[-0.02em]">Annuler cette vidéo ?</p>
            <p className="mt-1.5 text-[15px] text-muted-foreground">Vos crédits seront remboursés.</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button type="button" autoFocus onClick={() => setAConfirmer(null)}
                className="h-11 rounded-xl border text-[15px] font-medium hover:bg-muted">Garder</button>
              <button type="button" onClick={() => annuler(aConfirmer)}
                className="h-11 rounded-xl bg-foreground text-[15px] font-medium text-background hover:opacity-90">Annuler la vidéo</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
  if (!affiches.length) {
    return (
      <>{bandeau}
      <div className="grid h-full min-h-60 place-items-center text-center text-sm text-muted-foreground">
        <p>Aucune vidéo en cours.<br />Les plus anciennes sont dans l&apos;historique.</p>
      </div>
      </>
    )
  }

  return (
    <section aria-label="Vidéos en cours" className="space-y-3">
      {bandeau}
      {!relie && (
        <p className="flex items-center gap-1.5 text-[11px] text-amber-600">
          <span className="size-1.5 rounded-full bg-amber-500" aria-hidden /> Reconnexion…
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {affiches.map((r) => <Tuile key={r.id} r={r} onAnnuler={setAConfirmer} />)}
      </div>
    </section>
  )
}
