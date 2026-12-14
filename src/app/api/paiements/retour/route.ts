import { NextResponse } from "next/server"
import { origineDe } from "@/lib/oauth"
import { confirmer } from "@/lib/paiement"

/**
 * Retour du client après Moneroo ou FedaPay : on revérifie chez l'agrégateur, puis on montre le résultat.
 * FedaPay ajoute ses propres paramètres à l'adresse : on ne garde que l'identifiant au début.
 */
export async function GET(req: Request) {
  const origine = origineDe(req)
  const id = (new URL(req.url).searchParams.get("paiement") ?? "").match(/^[0-9a-f-]{36}/)?.[0]
  let etat: string = "echoue"
  try { if (id) etat = await confirmer(id) } catch (e) { console.error("[paiement retour]", e); etat = "en-attente" }
  return NextResponse.redirect(`${origine}/tableau-de-bord/compte?paiement=${etat}`, 303)
}
