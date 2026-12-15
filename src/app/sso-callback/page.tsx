import { Retour } from "./retour"

export const metadata = { title: "Connexion · Faceless One" }

/**
 * Retour de Google ou Facebook. Clerk termine la connexion (ou l'inscription) sans rien afficher
 * de lui-même, puis renvoie vers la destination demandée. S'il manque quelque chose, retour à
 * /connexion, qui file au studio si le compte est approuvé ou affiche « en attente ».
 * Si rien n'aboutit en 20 s, la page le dit et propose de réessayer ou de passer par l'e-mail.
 */
export default function PageRetour() {
  return <Retour />
}
