import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte } from "@/lib/session"
import { clientParId, porteesValides, redirectionAutorisee, PORTEES_LIBELLES } from "@/lib/oauth"
import { Ecran } from "./ecran"

export const metadata = { title: "Autoriser un agent · Faceless One" }

/** Erreur affichée en clair quand on ne peut PAS renvoyer l'agent (adresse non fiable). */
function Probleme({ titre, detail }: { titre: string; detail: string }) {
  return (
    <main className="grid min-h-svh place-items-center bg-[#f4f4f2] p-6">
      <div className="grid w-full max-w-md gap-3 rounded-3xl border bg-background p-8 text-center">
        <h1 className="text-xl font-semibold">{titre}</h1>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
    </main>
  )
}

type Params = Record<string, string | string[] | undefined>

async function Contenu({ searchParams }: { searchParams: Promise<Params> }) {
  await connection()
  const p = await searchParams
  const lire = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "")

  const clientId = lire("client_id")
  const redirection = lire("redirect_uri")

  // 1. Le client doit exister. Sans client fiable, aucune adresse de retour n'est fiable :
  //    on affiche l'erreur ici plutôt que de rediriger n'importe où.
  const client = await clientParId(clientId)
  if (!client) {
    return <Probleme titre="Agent inconnu" detail="Cette demande ne correspond à aucun agent enregistré. Relancez la connexion depuis votre agent." />
  }

  // 2. L'adresse de retour doit être l'une de celles qu'il a déclarées, à l'identique.
  if (!redirection || !redirectionAutorisee(client.redirections, redirection)) {
    return <Probleme titre="Adresse de retour refusée" detail="L'adresse où cet agent veut être renvoyé ne fait pas partie de celles qu'il a enregistrées. Par sécurité, la demande est arrêtée." />
  }

  // 3. À partir d'ici l'agent est identifié : les erreurs lui reviennent au format normalisé.
  const erreurVers = (code: string, description: string) => {
    const u = new URL(redirection)
    const etat = lire("state")
    if (etat) u.searchParams.set("state", etat)
    u.searchParams.set("error", code)
    u.searchParams.set("error_description", description)
    redirect(u.toString())
  }

  if (lire("response_type") !== "code") erreurVers("unsupported_response_type", "Seul response_type=code est accepté.")
  const defi = lire("code_challenge")
  if (!defi) erreurVers("invalid_request", "code_challenge manquant (PKCE obligatoire).")
  const methode = lire("code_challenge_method")
  if (methode && methode !== "S256") erreurVers("invalid_request", "Seule la méthode S256 est acceptée.")

  // 4. Il faut être connecté : c'est la personne qui autorise, pas l'agent.
  //    On revient ici avec les mêmes paramètres après la connexion.
  const compte = await compteConnecte()
  if (!compte) {
    const u = new URLSearchParams(Object.entries(p).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])))
    redirect(`/connexion?suite=${encodeURIComponent(`/oauth/authorize?${u.toString()}`)}`)
  }

  const demandees = porteesValides(lire("scope"))
  if (!demandees.length) erreurVers("invalid_scope", "Aucune portée connue demandée.")

  return (
    <main className="grid min-h-svh place-items-center bg-[#f4f4f2] p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-3xl border bg-background p-6 sm:p-8">
        <Ecran
          client={{ nom: client.nom, siteUri: client.siteUri }}
          portees={demandees.map((cle) => ({ cle, ...PORTEES_LIBELLES[cle] }))}
          params={{
            client_id: clientId, redirect_uri: redirection, code_challenge: defi,
            state: lire("state"), scope: demandees.join(" "), resource: lire("resource"),
          }}
          compte={{ nom: compte.nom, email: compte.email }}
        />
      </div>
    </main>
  )
}

export default function PageAutoriser({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <Suspense fallback={
      <main className="grid min-h-svh place-items-center bg-[#f4f4f2] p-6">
        <p className="text-sm text-muted-foreground">Vérification de la demande…</p>
      </main>
    }>
      <Contenu searchParams={searchParams} />
    </Suspense>
  )
}
