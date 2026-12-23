"use client"

import { useActionState } from "react"
import { Ban, Check, Coins, Infinity as Illimite, Loader2, RotateCcw, Server, X } from "lucide-react"
import { ajusterCredits, basculerIllimite, basculerRendusServeur, basculerSuspension, deciderInscription, type EtatEntrainement } from "../actions"

/** Ouvrir ou fermer le rendu automatique (nos serveurs) pour ce compte. */
export function RenduServeur({ id, ouvert }: { id: string; ouvert: boolean }) {
  const [etat, action, enCours] = useActionState<EtatEntrainement, FormData>(basculerRendusServeur, {})
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={enCours} title={etat.erreur ?? (ouvert ? "Fermer le rendu automatique" : "Ouvrir le rendu automatique")}
        className={`inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-60 ${ouvert ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>
        {enCours ? <Loader2 className="size-3 animate-spin" /> : <Server className="size-3" />} {ouvert ? "Rendu auto" : "Rendu auto fermé"}
      </button>
    </form>
  )
}

/** Suspendre un compte actif, ou le réactiver. */
export function Suspendre({ id, suspendu }: { id: string; suspendu: boolean }) {
  const [etat, action, enCours] = useActionState<EtatEntrainement, FormData>(basculerSuspension, {})
  return (
    <form action={action} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={enCours}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap disabled:opacity-60 ${suspendu ? "hover:bg-muted" : "border-red-200 text-red-700 hover:bg-red-50"}`}>
        {enCours ? <Loader2 className="size-3.5 animate-spin" /> : suspendu ? <RotateCcw className="size-3.5" /> : <Ban className="size-3.5" />}
        {suspendu ? "Réactiver" : "Suspendre"}
      </button>
      {etat.erreur ? <p role="alert" className="text-xs text-destructive">{etat.erreur}</p> : null}
    </form>
  )
}

/** Approuver ou refuser une inscription en attente. */
export function Decider({ id }: { id: string }) {
  const [etat, action, enCours] = useActionState<EtatEntrainement, FormData>(deciderInscription, {})
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <form action={action} className="contents">
        <input type="hidden" name="id" value={id} />
        <button type="submit" name="decision" value="actif" disabled={enCours}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          {enCours ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Approuver
        </button>
        <button type="submit" name="decision" value="refuse" disabled={enCours}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium hover:bg-muted disabled:opacity-60">
          <X className="size-4" /> Refuser
        </button>
      </form>
      {etat.erreur ? <p role="alert" className="w-full text-right text-xs text-destructive">{etat.erreur}</p> : null}
    </div>
  )
}

/** Ajouter ou retirer des crédits, et basculer le compte sans limite. */
export function Credits({ id, solde, illimite }: { id: string; solde: number; illimite: boolean }) {
  const [etatC, ajuster, ajustEnCours] = useActionState<EtatEntrainement, FormData>(ajusterCredits, {})
  const [, basculer, basculeEnCours] = useActionState<EtatEntrainement, FormData>(basculerIllimite, {})
  return (
    <div className="flex items-center justify-end gap-1.5">
      <span className="inline-flex items-center gap-1.5 tabular-nums" title={etatC.message ?? etatC.erreur ?? undefined}>
        {illimite ? <><Illimite className="size-4 text-brand" /> Illimité</> : <><Coins className="size-3.5 text-muted-foreground" /> {solde}</>}
      </span>
      {!illimite ? (
        <form action={ajuster} className="flex items-center gap-1">
          <input type="hidden" name="id" value={id} />
          <input name="montant" type="number" step="10" placeholder="+100" aria-label="Crédits à ajouter ou retirer"
            className="h-8 w-20 rounded-lg border bg-white px-2 text-right text-xs tabular-nums" />
          <button type="submit" disabled={ajustEnCours} className="h-8 rounded-lg border px-2 text-xs font-medium hover:bg-muted disabled:opacity-60">
            {ajustEnCours ? <Loader2 className="size-3.5 animate-spin" /> : "OK"}
          </button>
        </form>
      ) : null}
      <form action={basculer}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" disabled={basculeEnCours} title={illimite ? "Rétablir les limites (crédits, appels MCP, vidéos par jour)" : "Rendre ce compte illimité : crédits, appels MCP et vidéos par jour"}
          className="grid size-8 place-items-center rounded-lg border hover:bg-muted disabled:opacity-60">
          {basculeEnCours ? <Loader2 className="size-3.5 animate-spin" /> : <Illimite className="size-3.5" />}
        </button>
      </form>
    </div>
  )
}
