"use client"

import { useActionState } from "react"
import { Loader2, Save } from "lucide-react"
import { poserOffresAction, type EtatCles } from "../actions"

type Ligne = { id: string; nom: string; mensuel: number; xof: number; credits: number; periode: string }

const champ = "h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm tabular-nums"

export function FormulaireOffres({ lignes }: { lignes: Ligne[] }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(poserOffresAction, {})
  return (
    <form action={action} className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {lignes.map((l) => (
          <fieldset key={l.id} className="grid min-w-0 gap-3 rounded-2xl border bg-card p-4">
            <legend className="px-1 text-[15px] font-semibold">{l.nom}</legend>
            {l.id === "gratuit" ? <p className="text-sm text-muted-foreground">Offre gratuite : pas de prix.</p> : (
              <div className="grid grid-cols-2 gap-3">
                <label className="grid min-w-0 gap-1 text-sm">Prix par mois ($)
                  <input name={`${l.id}.mensuel`} inputMode="decimal" defaultValue={l.mensuel} className={champ} />
                </label>
                <label className="grid min-w-0 gap-1 text-sm">Prix par mois (FCFA)
                  <input name={`${l.id}.xof`} inputMode="numeric" defaultValue={l.xof || ""} className={champ} />
                </label>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="grid min-w-0 gap-1 text-sm">Crédits
                <input name={`${l.id}.credits`} inputMode="numeric" defaultValue={l.credits} className={champ} />
              </label>
              <label className="grid min-w-0 gap-1 text-sm">Recharge
                <select name={`${l.id}.periode`} defaultValue={l.periode} className={champ}>
                  <option value="jour">Chaque jour</option>
                  <option value="semaine">Chaque semaine</option>
                  <option value="mois">Chaque mois</option>
                </select>
              </label>
            </div>
          </fieldset>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={enCours} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">
          {enCours ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer
        </button>
        {etat.message ? <span role="status" className="text-sm text-emerald-700">{etat.message}</span> : null}
        {etat.erreur ? <span role="alert" className="text-sm text-destructive">{etat.erreur}</span> : null}
      </div>
    </form>
  )
}
