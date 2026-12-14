import { Suspense } from "react"
import { connection } from "next/server"
import { activite } from "@/lib/admin"
import { LIBELLES } from "../libelles"

export const metadata = { title: "Activité · Console super admin" }

async function Contenu() {
  await connection()
  const lignes = await activite(300)
  return (
    <main className="p-6 sm:p-10">
      <section>
        <h1 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Journal d&apos;activité</h1>
        <p className="mt-2 text-muted-foreground">Chaque action de création, depuis le studio ou par un agent IA. C&apos;est la matière première des entraînements.</p>
        <ol className="mt-6 divide-y rounded-2xl border">
          {lignes.map((a) => {
            const d = a.donnees as Record<string, unknown>
            return (
              <li key={a.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[150px_1fr_auto] sm:items-center sm:gap-4">
                <time className="font-mono text-xs text-muted-foreground">{a.creeLe.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time>
                <p className="min-w-0 truncate"><span className="font-medium">{a.compte}</span> <span className={a.type === "limite.depassee" || a.type === "contenu.refuse" || a.type === "probleme.signale" ? "font-medium text-destructive" : "text-muted-foreground"}>{LIBELLES[a.type] ?? a.type}</span> {String(d.titre ?? d.dossier ?? d.nom ?? "")}{d.format ? <span className="text-muted-foreground"> · {String(d.format)}</span> : null}</p>
                {d.extrait ? <blockquote className="min-w-0 rounded-lg border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[13px] break-words whitespace-pre-wrap sm:col-span-3">« {String(d.extrait)} »</blockquote> : null}
                <span className={`w-fit rounded-md px-2 py-0.5 text-xs font-medium ${a.source === "agent" ? "bg-brand/10 text-brand" : "bg-muted text-foreground/70"}`}>{a.source === "agent" ? "Agent IA" : "Studio"}</span>
              </li>
            )
          })}
          {!lignes.length ? <li className="p-8 text-center text-muted-foreground">Le journal est vide pour l&apos;instant : il se remplit à chaque création.</li> : null}
        </ol>
      </section>
    </main>
  )
}

export default function Activite() {
  return <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}><Contenu /></Suspense>
}
