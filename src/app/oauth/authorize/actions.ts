"use server"

import { redirect } from "next/navigation"
import { compteConnecte } from "@/lib/session"
import { noter } from "@/lib/journal"
import {
  clientParId, creerCode, enregistrerAccord, porteesValides, redirectionAutorisee,
  PORTEES, type Portee,
} from "@/lib/oauth"

/**
 * La décision de la personne. Tout est revérifié ici : le formulaire vient du navigateur,
 * donc rien de ce qu'il porte n'est digne de confiance à lui seul.
 */
export async function deciderAutorisation(form: FormData) {
  const clientId = String(form.get("client_id") ?? "")
  const redirection = String(form.get("redirect_uri") ?? "")
  const defi = String(form.get("code_challenge") ?? "")
  const etat = String(form.get("state") ?? "")
  const ressource = String(form.get("resource") ?? "") || null
  const accepte = String(form.get("decision") ?? "") === "accepter"

  const client = await clientParId(clientId)
  if (!client) redirect("/oauth/authorize?erreur=client")
  if (!redirectionAutorisee(client.redirections, redirection)) redirect("/oauth/authorize?erreur=redirection")

  const retour = new URL(redirection)
  if (etat) retour.searchParams.set("state", etat)

  // Refus : on le dit à l'agent dans les termes de la norme, il arrêtera proprement.
  if (!accepte) {
    retour.searchParams.set("error", "access_denied")
    retour.searchParams.set("error_description", "L'utilisateur a refusé l'accès.")
    redirect(retour.toString())
  }

  // Session expirée entre l'affichage et le clic : on revient sur la même demande après la
  // connexion. Sans les paramètres, la page affichait « Agent inconnu ».
  const compte = await compteConnecte()
  if (!compte) {
    const demande = new URLSearchParams({
      response_type: "code", client_id: clientId, redirect_uri: redirection,
      code_challenge: defi, code_challenge_method: "S256",
      scope: String(form.get("scope") ?? ""),
      ...(etat ? { state: etat } : {}), ...(ressource ? { resource: ressource } : {}),
    })
    redirect(`/connexion?suite=${encodeURIComponent(`/oauth/authorize?${demande.toString()}`)}`)
  }

  // Seules les portées cochées, et seulement parmi celles que l'agent avait demandées.
  const demandees = porteesValides(String(form.get("scope") ?? ""))
  const cochees = PORTEES.filter((p) => form.get(`portee_${p}`) === "on") as Portee[]
  const accordees = cochees.filter((p) => demandees.includes(p))

  if (!accordees.length) {
    retour.searchParams.set("error", "access_denied")
    retour.searchParams.set("error_description", "Aucune autorisation accordée.")
    redirect(retour.toString())
  }

  if (!defi) {
    retour.searchParams.set("error", "invalid_request")
    retour.searchParams.set("error_description", "code_challenge manquant.")
    redirect(retour.toString())
  }

  await enregistrerAccord(compte.id, client.id, accordees)
  const code = await creerCode({
    clientOauthId: client.id, compteId: compte.id,
    redirection, defi, portees: accordees, ressource,
  })
  await noter(compte.id, "agent.autorise", { client: client.nom, portees: accordees }, { source: "studio" })

  retour.searchParams.set("code", code)
  // Écran de réussite à nos couleurs, puis retour automatique vers l'agent.
  redirect(`/oauth/autorise?client_id=${encodeURIComponent(client.clientId)}&vers=${encodeURIComponent(retour.toString())}`)
}
