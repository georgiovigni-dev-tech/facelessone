import { Suspense } from "react"
import { connection } from "next/server"
import { comptesEnAttente, utilisateurs } from "@/lib/admin"
import { ilYa } from "@/lib/donnees"
import { ETAPES } from "@/lib/bienvenue"
import { SupprimerCompte } from "./supprimer"
import { Credits, Decider, RenduServeur, Suspendre } from "./decisions"

export const metadata = { title: "Utilisateurs · Console super admin" }

const TONS = {
  ok: "border-emerald-200 bg-emerald-50 text-emerald-700",
  attente: "border-amber-200 bg-amber-50 text-amber-700",
  mort: "border-border bg-muted text-muted-foreground",
  alerte: "border-red-200 bg-red-50 text-red-700",
} as const

/** Petite étiquette d'état : remplace une colonne entière du tableau. */
function Pastille({ ton, titre, children }: { ton: keyof typeof TONS; titre?: string; children: React.ReactNode }) {
  return <span title={titre} className={`rounded-md border px-1.5 py-0.5 text-[11px] whitespace-nowrap ${TONS[ton]}`}>{children}</span>
}

async function Contenu() {
  await connection()
  const [us, attente] = await Promise.all([utilisateurs(), comptesEnAttente()])
  return (
    <main className="grid grid-cols-1 gap-10 p-6 sm:p-10">
      {/* Les inscriptions sont fermées par défaut : rien ne s'ouvre sans une décision ici. */}
      <section>
        <h1 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">
          Inscriptions en attente <span className="text-muted-foreground">· {attente.length}</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Toute nouvelle inscription arrive ici et n&apos;a aucun accès : ni connexion au site,
          ni serveur MCP. Tant que personne n&apos;est approuvé, vous êtes seul à utiliser Faceless One.
        </p>
        {attente.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            Aucune demande en attente.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Demande</th>
                  <th className="px-4 py-3 font-medium">Reçue</th>
                  <th className="px-4 py-3"><span className="sr-only">Décision</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {attente.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <p className="font-medium">{u.nom}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                      {/* Réponses du questionnaire d'accueil, pour aider à décider. */}
                      {u.profil && Object.keys(u.profil).length ? (
                        <dl className="mt-2 grid gap-0.5 text-xs">
                          {ETAPES.filter((e) => u.profil?.[e.id]).map((e) => (
                            <div key={e.id} className="flex flex-wrap gap-x-1">
                              <dt className="text-muted-foreground">{e.question}</dt>
                              <dd>{([] as string[]).concat(u.profil![e.id]).join(", ")}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : <p className="mt-1 text-xs text-muted-foreground">Questionnaire passé sans réponse.</p>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{ilYa(u.creeLe)}</td>
                    <td className="px-4 py-3"><Decider id={u.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Utilisateurs <span className="text-muted-foreground">· {us.length}</span></h2>
        {/*
          Six colonnes, pas dix : au-delà, le tableau débordait et obligeait à faire défiler
          horizontalement pour lire la fin d'une ligne. Les trois états (compte, agent, partage)
          sont regroupés en pastilles, et les deux compteurs en une seule cellule.
        */}
        <div className="mt-6 overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Compte</th>
                <th className="px-4 py-3 font-medium">État</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Créations</th>
                <th className="px-4 py-3 text-right font-medium">Crédits</th>
                <th className="hidden px-4 py-3 font-medium whitespace-nowrap lg:table-cell">Dernière action</th>
                <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {us.map((u) => (
                <tr key={u.id} className="align-top hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {u.nom}
                      {u.role === "admin" ? <span className="ml-2 rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">Super admin</span> : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Inscrit le {u.creeLe.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                      <span className="lg:hidden"> · {u.derniere ? ilYa(new Date(u.derniere)) : "aucune action"}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Pastille ton={u.statut === "actif" ? "ok" : u.statut === "en-attente" ? "attente" : u.statut === "suspendu" ? "alerte" : "mort"}>
                        {u.statut === "actif" ? "Actif" : u.statut === "en-attente" ? "En attente" : u.statut === "suspendu" ? "Suspendu" : "Refusé"}
                      </Pastille>
                      {u.refus > 0 ? <Pastille ton="alerte" titre="Demandes de contenu interdit refusées (voir Activité)">{u.refus} demande{u.refus > 1 ? "s" : ""} interdite{u.refus > 1 ? "s" : ""}</Pastille> : null}
                      {u.depassements > 0 ? <Pastille ton="attente" titre="Dépassements de limite (voir Activité)">{u.depassements} dépassement{u.depassements > 1 ? "s" : ""}</Pastille> : null}
                      <Pastille ton={u.branche ? "ok" : "mort"} titre={!u.branche && u.cle ? `Ancienne clé : ${u.cle}` : undefined}>
                        {u.branche ? "URL MCP" : "Agent non branché"}
                      </Pastille>
                      <Pastille ton={u.partage ? "ok" : "mort"}>{u.partage ? "Partage" : "Sans partage"}</Pastille>
                      {u.role === "admin" ? <Pastille ton="ok">Rendu auto</Pastille> : <RenduServeur id={u.id} ouvert={u.rendusServeur} />}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    {u.projets}
                    <span className="block text-xs text-muted-foreground">{u.videos} vidéo{u.videos > 1 ? "s" : ""}</span>
                  </td>
                  <td className="px-4 py-3 text-right"><Credits id={u.id} solde={u.credits} illimite={u.illimite} /></td>
                  <td className="hidden px-4 py-3 whitespace-nowrap text-muted-foreground lg:table-cell">{u.derniere ? ilYa(new Date(u.derniere)) : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    {u.role === "admin" ? <span className="text-xs text-muted-foreground">Protégé</span> : (
                      <div className="flex flex-wrap items-start justify-end gap-2">
                        {u.statut === "actif" || u.statut === "suspendu" ? <Suspendre id={u.id} suspendu={u.statut === "suspendu"} /> : null}
                        <SupprimerCompte id={u.id} nom={u.nom} email={u.email} projets={u.projets} videos={u.videos} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </main>
  )
}

export default function Utilisateurs() {
  return <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}><Contenu /></Suspense>
}
