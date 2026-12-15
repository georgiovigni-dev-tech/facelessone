"use client"

import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Trash2 } from "lucide-react"

/**
 * Fenêtre de confirmation avant un effacement définitif, à la place du confirm() du navigateur.
 * Ouverte quand `titre` est donné ; « Annuler » a le focus au départ, pour qu'Entrée n'efface rien.
 */
export function ConfirmerSuppression({ titre, texte, onConfirmer, onFermer }: {
  titre: string | null; texte: string; onConfirmer: () => void; onFermer: () => void
}) {
  return (
    <AlertDialog.Root open={titre !== null} onOpenChange={(o) => { if (!o) onFermer() }}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-background p-6 shadow-2xl transition data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <span className="grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive"><Trash2 className="size-5" /></span>
          <AlertDialog.Title className="mt-4 text-lg font-semibold tracking-[-0.02em]">{titre}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-muted-foreground">{texte}</AlertDialog.Description>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Close autoFocus className="inline-flex h-10 items-center justify-center rounded-xl border px-4 text-sm font-medium hover:bg-muted">Annuler</AlertDialog.Close>
            <button type="button" onClick={() => { onConfirmer(); onFermer() }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-destructive px-4 text-sm font-semibold text-white hover:opacity-90">
              <Trash2 className="size-4" /> Supprimer définitivement
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
