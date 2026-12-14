"use client"

import { useState } from "react"
import { useFormStatus } from "react-dom"
import { Check, Loader2, ShieldCheck, X } from "lucide-react"
import { deciderAutorisation } from "./actions"

type Portee = { cle: string; titre: string; detail: string }

/**
 * L'écran d'autorisation. La personne voit qui demande, décoche ce qu'elle ne veut pas
 * donner, et décide. Rien n'est accordé tant qu'elle n'a pas cliqué.
 */
export function Ecran({ client, portees, params, compte }: {
  client: { nom: string; siteUri: string | null }
  portees: Portee[]
  params: { client_id: string; redirect_uri: string; code_challenge: string; state: string; scope: string; resource: string }
  compte: { nom: string; email: string }
}) {
  const [cochees, setCochees] = useState<string[]>(portees.map((p) => p.cle))
  const [envoi, setEnvoi] = useState<"" | "accepter" | "refuser">("")

  const basculer = (cle: string) =>
    setCochees((c) => (c.includes(cle) ? c.filter((x) => x !== cle) : [...c, cle]))

  return (
    <form action={deciderAutorisation} className="grid gap-6">
      <input type="hidden" name="client_id" value={params.client_id} />
      <input type="hidden" name="redirect_uri" value={params.redirect_uri} />
      <input type="hidden" name="code_challenge" value={params.code_challenge} />
      <input type="hidden" name="state" value={params.state} />
      <input type="hidden" name="scope" value={params.scope} />
      <input type="hidden" name="resource" value={params.resource} />

      <div className="grid gap-1 text-center">
        <p className="text-sm text-muted-foreground">Demande d&apos;accès à votre atelier</p>
        <h1 className="text-[clamp(1.6rem,3.4vw,2.4rem)] leading-tight font-semibold tracking-[-0.045em]">
          Autoriser <span className="text-brand">{client.nom}</span> ?
        </h1>
        {client.siteUri ? <p className="truncate text-xs text-muted-foreground">{client.siteUri}</p> : null}
      </div>

      <div className="rounded-2xl bg-muted/70 p-4 text-sm">
        Connecté en tant que <span className="font-medium">{compte.nom}</span>
        <span className="block truncate text-xs text-muted-foreground">{compte.email}</span>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Ce que cet agent pourra faire</legend>
        {portees.map((p) => {
          const actif = cochees.includes(p.cle)
          return (
            <label key={p.cle}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${actif ? "border-foreground/30 bg-background" : "border-dashed opacity-60"}`}>
              <input type="checkbox" name={`portee_${p.cle}`} checked={actif} onChange={() => basculer(p.cle)}
                className="mt-0.5 size-4 accent-[oklch(0.58_0.22_33)]" />
              <span className="min-w-0">
                <span className="block text-[15px] font-medium">{p.titre}</span>
                <span className="block text-sm leading-relaxed text-muted-foreground">{p.detail}</span>
              </span>
            </label>
          )
        })}
        {cochees.length === 0 ? (
          <p role="alert" className="text-sm text-destructive">Décoche tout revient à refuser l&apos;accès.</p>
        ) : null}
      </fieldset>

      <Boutons envoi={envoi} choisir={setEnvoi} />

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        Vous pourrez retirer cet accès à tout moment depuis votre tableau de bord, page « Agents IA ».
        Cet agent n&apos;aura jamais votre mot de passe.
      </p>
    </form>
  )
}

/**
 * Les deux boutons. Ils ne se désactivent qu'une fois l'envoi parti (useFormStatus) :
 * un bouton désactivé dans son propre clic annule l'envoi du formulaire, et la page
 * restait bloquée sur la roue qui tourne.
 */
function Boutons({ envoi, choisir }: { envoi: "" | "accepter" | "refuser"; choisir: (v: "accepter" | "refuser") => void }) {
  const { pending } = useFormStatus()
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <button type="submit" name="decision" value="accepter" disabled={pending} onClick={() => choisir("accepter")}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-5 font-semibold text-white shadow-[0_3px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5 disabled:opacity-60">
        {pending && envoi === "accepter" ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />} Autoriser
      </button>
      <button type="submit" name="decision" value="refuser" disabled={pending} onClick={() => choisir("refuser")}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border px-5 font-semibold hover:bg-muted disabled:opacity-60">
        {pending && envoi === "refuser" ? <Loader2 className="size-5 animate-spin" /> : <X className="size-5" />} Refuser
      </button>
    </div>
  )
}
