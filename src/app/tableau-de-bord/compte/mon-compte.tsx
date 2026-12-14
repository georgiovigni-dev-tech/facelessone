"use client"

import Link from "next/link"
import { useActionState, useState } from "react"
import { AlertTriangle, Coins, Infinity as Illimite, KeyRound, Loader2, ShieldCheck, Trash2 } from "lucide-react"
import { supprimerMonCompte, type EtatSuppression } from "./actions"

type Compte = { nom: string; email: string; superAdmin: boolean; partage: boolean; cle: string | null; inscrit: string }

type Mouvement = { id: string; variation: number; solde: number; motif: string; detail: string | null; le: string }
type Credits = { solde: number; illimite: boolean; depense: number; coutMinute: number; mouvements: Mouvement[] }

const MOTIFS: Record<string, string> = {
  video: "Vidéo", remboursement: "Remboursement", offert: "Crédits offerts", recharge: "Recharge de la réserve",
  achat: "Recharge", ajustement: "Ajustement",
}

export function MonCompte({ compte, nbProjets, nbVideos, credits }: {
  compte: Compte; nbProjets: number; nbVideos: number; credits: Credits | null
}) {
  const [ouvert, setOuvert] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [etat, supprimer, enCours] = useActionState<EtatSuppression, FormData>(supprimerMonCompte, {})

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4">
      <section className="rounded-3xl border bg-background p-6 sm:p-8">
        <h1 className="text-[clamp(2rem,3.4vw,3rem)] leading-none font-semibold tracking-[-0.055em]">Mon compte</h1>
        <dl className="mt-6 grid gap-3 text-[15px] sm:grid-cols-2">
          <div className="rounded-2xl bg-muted/70 p-4"><dt className="text-xs text-muted-foreground">Nom</dt><dd className="mt-1 font-medium">{compte.nom}</dd></div>
          <div className="rounded-2xl bg-muted/70 p-4"><dt className="text-xs text-muted-foreground">Adresse e-mail</dt><dd className="mt-1 truncate font-medium">{compte.email}</dd></div>
          <div className="rounded-2xl bg-muted/70 p-4"><dt className="text-xs text-muted-foreground">Inscrit le</dt><dd className="mt-1 font-medium">{new Date(compte.inscrit).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</dd></div>
          <div className="rounded-2xl bg-muted/70 p-4"><dt className="text-xs text-muted-foreground">Mes créations</dt><dd className="mt-1 font-medium">{nbProjets} projet{nbProjets > 1 ? "s" : ""} · {nbVideos} vidéo{nbVideos > 1 ? "s" : ""}</dd></div>
        </dl>
      </section>

      {credits ? (
      <section className="grid grid-cols-1 gap-4 rounded-3xl border bg-background p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-[-0.03em]">
          {credits.illimite ? <Illimite className="size-5 text-brand" /> : <Coins className="size-5 text-brand" />} Crédits
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-muted/70 p-4">
            <p className="text-xs text-muted-foreground">{credits.illimite ? "Limite" : "Solde"}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{credits.illimite ? "Illimité" : credits.solde}</p>
          </div>
          <div className="rounded-2xl bg-muted/70 p-4">
            <p className="text-xs text-muted-foreground">Dépensés en tout</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{credits.depense}</p>
          </div>
          <div className="rounded-2xl bg-muted/70 p-4">
            <p className="text-xs text-muted-foreground">Coût d&apos;une minute de vidéo</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{credits.coutMinute}</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Une vidéo est facturée à la minute : une avance est prise au lancement selon la durée
          prévue, puis ajustée à la durée réelle. Un rendu échoué ou annulé est remboursé automatiquement.
          {credits.illimite ? " Votre compte n'a pas de limite : la dépense est comptée, mais rien ne vous bloque." : ""}
        </p>
        {!credits.illimite ? (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted/70 p-4">
            <p className="min-w-0 flex-1 text-sm">
              {credits.solde < credits.coutMinute
                ? "Vous n'avez plus assez de crédits pour lancer une vidéo."
                : `Il vous reste de quoi produire ${Math.floor(credits.solde / credits.coutMinute)} minute${credits.solde / credits.coutMinute >= 2 ? "s" : ""} de vidéo.`}
            </p>
            <Link href="/tarifs" className="inline-flex h-10 shrink-0 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">
              Recharger
            </Link>
          </div>
        ) : null}

        {credits.mouvements.length ? (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Mouvement</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 text-right font-medium">Crédits</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {credits.mouvements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5">
                      <span className="font-medium">{MOTIFS[m.motif] ?? m.motif}</span>
                      {m.detail ? <span className="block truncate text-xs text-muted-foreground">{m.detail}</span> : null}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                      {new Date(m.le).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className={`px-4 py-2.5 text-right font-medium tabular-nums ${m.variation < 0 ? "text-foreground" : "text-emerald-700"}`}>
                      {m.variation > 0 ? "+" : ""}{m.variation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">Aucune dépense pour l&apos;instant.</p>
        )}
      </section>
      ) : null}

      <section className="grid grid-cols-1 gap-4 rounded-3xl border bg-background p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-[-0.03em]">Réglages</h2>
        <div className="flex items-center gap-3 rounded-2xl border p-4">
          <KeyRound className="size-5 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 text-sm">
            Votre URL MCP personnelle branche n&apos;importe quel agent IA.
            {compte.cle ? <> Ancienne clé encore active : <code className="font-mono">{compte.cle}</code></> : null}
          </p>
          <Link href="/tableau-de-bord/agents" className="shrink-0 text-sm font-medium underline-offset-4 hover:underline">Agents IA</Link>
        </div>
      </section>

      <section className="rounded-3xl border border-destructive/30 bg-background p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-[-0.03em] text-destructive"><AlertTriangle className="size-5" /> Supprimer mon compte</h2>
        {compte.superAdmin ? (
          <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" /> Le compte super administrateur (créateur de la plateforme) ne peut pas être supprimé.</p>
        ) : (
          <>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">
              La suppression est <strong>définitive</strong> : votre compte, vos chaînes, vos {nbProjets} projet{nbProjets > 1 ? "s" : ""}, vos {nbVideos} vidéo{nbVideos > 1 ? "s" : ""},
              vos voix off, vos références, votre historique et votre clé API sont effacés, ainsi que vos créations dans les données d&apos;entraînement. Rien ne pourra être récupéré.
            </p>
            {!ouvert ? (
              <button onClick={() => setOuvert(true)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border border-destructive/40 px-4 text-sm font-semibold text-destructive hover:bg-destructive/5">
                <Trash2 className="size-4" /> Supprimer mon compte
              </button>
            ) : (
              <form action={supprimer} className="mt-5 grid gap-4 rounded-2xl bg-destructive/[0.04] p-4">
                <label className="grid gap-1.5">
                  <span className="text-sm font-medium">Écrivez <strong>SUPPRIMER</strong> pour confirmer</span>
                  <input name="confirmation" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="off" className="h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-destructive/30" />
                </label>
                {etat.erreur ? <p role="alert" className="text-sm text-destructive">{etat.erreur}</p> : null}
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={enCours || confirmation.trim() !== "SUPPRIMER"}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-destructive px-4 text-sm font-semibold text-white disabled:opacity-40">
                    {enCours ? <><Loader2 className="size-4 animate-spin" /> Suppression…</> : <><Trash2 className="size-4" /> Supprimer définitivement</>}
                  </button>
                  <button type="button" onClick={() => { setOuvert(false); setConfirmation("") }} className="h-11 rounded-xl border px-4 text-sm font-medium hover:bg-muted">Annuler</button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  )
}
