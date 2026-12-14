import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { Activity, ArrowRight, BrainCircuit, Clapperboard, Film, Info, Send, Share2, Sparkles, UserPlus, Users } from "lucide-react"
import { activite, alertesRecentes, exigerSuperAdmin, vueEnsemble } from "@/lib/admin"
import { ilYa } from "@/lib/donnees"
import { LIBELLES } from "./libelles"

function salutation() {
  const h = new Date().getHours()
  return h < 5 ? "Bonne nuit" : h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir"
}

function Carte({ Icone, valeur, libelle, aide }: { Icone: React.ComponentType<{ className?: string }>; valeur: string | number; libelle: string; aide: string }) {
  return (
    <div className="flex flex-col rounded-3xl bg-muted/60 p-6">
      <Icone className="size-6 text-foreground/70" />
      <p className="mt-6 text-4xl font-semibold tracking-[-0.05em] tabular-nums">{valeur}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-[15px] text-muted-foreground">{libelle}</p>
        <span title={aide} aria-label={aide} className="grid size-7 shrink-0 cursor-help place-items-center rounded-full text-muted-foreground hover:bg-background"><Info className="size-4" /></span>
      </div>
    </div>
  )
}

async function Contenu() {
  await connection()
  const [moi, s, dernieres, alertes] = await Promise.all([exigerSuperAdmin(), vueEnsemble(), activite(8), alertesRecentes()])
  const nbRefus = alertes["contenu.refuse"] ?? 0, nbProblemes = alertes["probleme.signale"] ?? 0, nbLimites = alertes["limite.depassee"] ?? 0
  const prenom = moi.nom
  const max = Math.max(1, ...s.parJour.map((j) => j.creations))
  const maxUsage = Math.max(1, ...s.usage.map((u) => u.n))
  const conseil = s.creations
    ? `${s.creations} création${s.creations > 1 ? "s" : ""} attendent le prochain entraînement : c'est le bon moment pour améliorer le modèle.`
    : "Aucune création pour l'instant : partagez le studio pour faire venir vos premiers créateurs."

  const actions = [
    { href: "/admin/entrainement", label: "Lancer un entraînement", Icone: BrainCircuit, mise: true },
    { href: "/admin/entrainement", label: "Publier les règles", Icone: Send },
    { href: "/admin/realisations", label: "Voir les réalisations", Icone: Clapperboard },
    { href: "/tableau-de-bord/creer", label: "Créer une vidéo", Icone: Sparkles },
  ]

  return (
    <main className="p-6 sm:p-10">
      <h1 className="text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02] font-semibold tracking-[-0.055em]">{salutation()} {prenom} !</h1>
      <p className="mt-3 text-[17px] text-muted-foreground">{conseil}</p>

      {nbRefus + nbProblemes + nbLimites ? (
        <Link href="/admin/activite" className="mt-6 flex min-w-0 items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm hover:bg-destructive/10">
          <span className="size-2.5 shrink-0 rounded-full bg-destructive" />
          <span className="min-w-0 flex-1">
            <strong className="text-destructive">Alertes des 7 derniers jours :</strong>{" "}
            {[nbRefus ? `${nbRefus} demande${nbRefus > 1 ? "s" : ""} interdite${nbRefus > 1 ? "s" : ""}` : "", nbProblemes ? `${nbProblemes} problème${nbProblemes > 1 ? "s" : ""} signalé${nbProblemes > 1 ? "s" : ""}` : "", nbLimites ? `${nbLimites} dépassement${nbLimites > 1 ? "s" : ""} de limite` : ""].filter(Boolean).join(" · ")}
          </span>
          <ArrowRight className="size-4 shrink-0 text-destructive" />
        </Link>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        {actions.map(({ href, label, Icone, mise }) => (
          <Link key={label} href={href}
            className={mise
              ? "inline-flex h-12 items-center gap-2.5 rounded-full bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_3px_0_0_oklch(0.5_0.2_33)]"
              : "inline-flex h-12 items-center gap-2.5 rounded-full border px-5 text-[15px] font-medium hover:bg-muted"}>
            <Icone className="size-[18px]" /> {label}
          </Link>
        ))}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Carte Icone={Users} valeur={s.comptes} libelle="Comptes créateurs" aide={`${s.nouveaux7} nouveau(x) sur les 7 derniers jours`} />
        <Carte Icone={UserPlus} valeur={s.nouveaux7} libelle="Nouveaux · 7 derniers jours" aide={`${s.actifs7} compte(s) actif(s) cette semaine`} />
        <Carte Icone={Clapperboard} valeur={s.creations} libelle="Créations au total" aide={`${s.enCours} encore en cours`} />
        <Carte Icone={Film} valeur={s.videos} libelle="Vidéos rendues" aide={`${s.minutes} minutes de vidéo au total`} />
        <Carte Icone={Activity} valeur={s.actionsAgent} libelle="Actions des agents IA · 30 j" aide={`${s.actionsStudio} action(s) faites depuis le studio`} />
        <Carte Icone={Share2} valeur={`${s.partage} %`} libelle="Comptes qui partagent" aide={`Créations utilisables pour l'entraînement · ${s.clesApi} clé(s) API active(s)`} />
      </div>

      <div className="mt-12 grid gap-10 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="g-jours">
          <h2 id="g-jours" className="text-2xl font-semibold tracking-[-0.04em]">Créations par jour</h2>
          <p className="mt-1 text-muted-foreground">Les 30 derniers jours, tous comptes confondus</p>
          <div className="mt-6 flex h-52 items-end gap-[3px] rounded-3xl bg-muted/40 p-5" role="img" aria-label={`Créations par jour sur 30 jours, maximum ${max}`}>
            {s.parJour.map((j) => (
              <div key={j.jour} className="group flex h-full flex-1 items-end" title={`${j.jour} : ${j.creations} création(s), ${j.videos} vidéo(s)`}>
                <div className="w-full rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(j.creations ? 4 : 1.5, (100 * j.creations) / max)}%`, opacity: j.creations ? 1 : 0.2 }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between px-1 font-mono text-[11px] text-muted-foreground">
            <span>{s.parJour[0].jour.slice(5)}</span><span>{s.parJour[14].jour.slice(5)}</span><span>aujourd&apos;hui</span>
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.04em]">Catégories les plus utilisées</h2>
              <p className="mt-1 text-muted-foreground">Selon les créations lancées</p>
            </div>
          </div>
          <ul className="mt-6 grid gap-4">
            {s.usage.map((u) => (
              <li key={u.nom}>
                <div className="flex justify-between text-[15px]"><span className="truncate">{u.nom}</span><span className="tabular-nums text-muted-foreground">{u.n}</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(100 * u.n) / maxUsage}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.04em]">Dernières actions</h2>
            <p className="mt-1 text-muted-foreground">Ce que font vos créateurs et leurs agents IA</p>
          </div>
          <Link href="/admin/activite" className="inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium hover:bg-muted">Voir tout <ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-5 divide-y rounded-3xl border">
          {dernieres.map((a) => {
            const d = a.donnees as Record<string, unknown>
            return (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3.5 text-sm">
                <span className={`size-2 shrink-0 rounded-full ${a.source === "agent" ? "bg-brand" : "bg-primary"}`} />
                <span className="font-medium">{a.compte}</span>
                <span className={a.type === "limite.depassee" || a.type === "contenu.refuse" || a.type === "probleme.signale" ? "font-medium text-destructive" : "text-muted-foreground"}>{LIBELLES[a.type] ?? a.type}</span>
                <span className="min-w-0 flex-1 truncate">{String(d.titre ?? d.dossier ?? d.nom ?? "")}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{a.source === "agent" ? "agent IA · " : ""}{ilYa(a.creeLe)}</span>
              </li>
            )
          })}
          {!dernieres.length ? <li className="px-5 py-8 text-center text-sm text-muted-foreground">Aucune action pour l&apos;instant.</li> : null}
        </ul>
      </section>
    </main>
  )
}

export default function AccueilConsole() {
  return <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}><Contenu /></Suspense>
}
