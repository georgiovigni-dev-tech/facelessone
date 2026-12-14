"use client"

import { useActionState, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react"
import { supprimerCompteAdmin, type EtatEntrainement } from "../actions"

/** Bouton « Supprimer » d'un compte, avec confirmation par l'adresse e-mail. */
export function SupprimerCompte({ id, nom, email, projets, videos }: { id: string; nom: string; email: string; projets: number; videos: number }) {
  const [ouvert, setOuvert] = useState(false)
  const [saisie, setSaisie] = useState("")
  const [etat, action, enCours] = useActionState<EtatEntrainement, FormData>(supprimerCompteAdmin, {})
  const router = useRouter()
  const fermer = () => { if (enCours) return; setOuvert(false); if (etat.message) router.refresh() }

  return (
    <>
      <button onClick={() => setOuvert(true)} aria-label={`Supprimer le compte de ${nom}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-destructive hover:bg-destructive/10">
        <Trash2 className="size-3.5" /> Supprimer
      </button>
      {ouvert ? (
        <div role="dialog" aria-modal="true" aria-label={`Supprimer ${nom}`} className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm" onClick={fermer}>
          <div className="w-full max-w-md rounded-3xl bg-background p-6 text-left shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-semibold tracking-[-0.03em] text-destructive"><AlertTriangle className="size-5" /> Supprimer ce compte ?</h2>
              <button onClick={fermer} aria-label="Fermer" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
            </div>
            {etat.message ? (
              <p role="status" className="mt-4 text-sm text-emerald-700">{etat.message}</p>
            ) : (
              <form action={action} className="mt-4 grid gap-4">
                <input type="hidden" name="id" value={id} />
                <p className="text-sm leading-relaxed text-foreground/80">
                  <strong>{nom}</strong> ({email}) et toutes ses données seront effacés <strong>définitivement</strong> :
                  {` ${projets} projet(s), ${videos} vidéo(s)`}, voix off, références, historique, clé API et créations dans les données d&apos;entraînement.
                </p>
                <label className="grid gap-1.5">
                  <span className="text-sm font-medium">Pour confirmer, écris son adresse e-mail</span>
                  <input name="confirmation" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder={email} autoComplete="off"
                    className="h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-destructive/30" />
                </label>
                {etat.erreur ? <p role="alert" className="text-sm text-destructive">{etat.erreur}</p> : null}
                <button type="submit" disabled={enCours || saisie.trim().toLowerCase() !== email.toLowerCase()}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-destructive text-sm font-semibold text-white disabled:opacity-40">
                  {enCours ? <><Loader2 className="size-4 animate-spin" /> Suppression…</> : <><Trash2 className="size-4" /> Supprimer définitivement</>}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
