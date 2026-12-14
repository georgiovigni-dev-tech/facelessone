"use client"

import { useState, useTransition } from "react"
import { ArrowLeft, Check, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { ETAPES } from "@/lib/bienvenue"
import { terminerBienvenue } from "./actions"

export function Questionnaire() {
  const [i, setI] = useState(0)
  const [reponses, setReponses] = useState<Record<string, string[]>>({})
  const [enCours, demarrer] = useTransition()
  const e = ETAPES[i]
  const choisis = reponses[e.id] ?? []
  const derniere = i === ETAPES.length - 1

  const basculer = (c: string) => setReponses((r) => {
    const actuels = r[e.id] ?? []
    if (!e.plusieurs) return { ...r, [e.id]: [c] }
    return { ...r, [e.id]: actuels.includes(c) ? actuels.filter((x) => x !== c) : [...actuels, c] }
  })

  const suivant = (garder: boolean) => {
    const r = garder ? reponses : { ...reponses, [e.id]: [] }
    if (!garder) setReponses(r)
    if (!derniere) { setI(i + 1); return }
    demarrer(async () => {
      await terminerBienvenue(r)
      // /entrer est une route (pas une page) qui aiguille côté serveur : vraie navigation voulue.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/entrer")
    })
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm text-[#676b75]">
        <span>Étape {i + 1} sur {ETAPES.length}</span>
        {i > 0 ? (
          <button type="button" onClick={() => setI(i - 1)} disabled={enCours} className="inline-flex items-center gap-1 hover:text-[#242424]">
            <ArrowLeft className="size-4" /> Retour
          </button>
        ) : null}
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden>
        {ETAPES.map((x, k) => <span key={x.id} className={cn("h-1 rounded-full", k <= i ? "bg-[#242424]" : "bg-[#e5e7eb]")} />)}
      </div>

      <h1 className="mt-8 text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.04em]">{e.question}</h1>
      <p className="mt-2 text-[15px] text-[#676b75]">{e.aide}</p>

      <div role={e.plusieurs ? "group" : "radiogroup"} aria-label={e.question} className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {e.choix.map((c) => {
          const actif = choisis.includes(c)
          return (
            <button key={c} type="button" role={e.plusieurs ? "checkbox" : "radio"} aria-checked={actif} onClick={() => basculer(c)}
              className={cn("flex min-h-11 items-center justify-between gap-2 rounded-[12px] border px-4 py-2.5 text-left text-[15px] transition",
                actif ? "border-[#242424] bg-[#f3f4f6] font-medium" : "bg-white hover:border-[#9ca3af]")}>
              <span className="min-w-0">{c}</span>
              {actif ? <Check className="size-4 shrink-0" /> : null}
            </button>
          )
        })}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" onClick={() => suivant(false)} disabled={enCours} className="h-11 rounded-[12px] px-3 text-[15px] font-medium text-[#676b75] hover:text-[#242424]">
          Passer
        </button>
        <button type="button" onClick={() => suivant(true)} disabled={enCours || choisis.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-[12px] bg-[#242424] px-5 text-[15px] font-medium text-white hover:bg-[#3a3a3a] disabled:opacity-40">
          {enCours ? <Loader2 className="size-4 animate-spin" /> : null}
          {derniere ? "Terminer" : "Continuer"}
        </button>
      </div>
    </div>
  )
}
