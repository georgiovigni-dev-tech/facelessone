"use server"

import fs from "node:fs"
import path from "node:path"
import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db, comptes, formats, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { nouvelleCleApi } from "@/lib/cle-api"
import { renouvelerJetonMcp } from "@/lib/acces-mcp"
import { retirerAccord } from "@/lib/oauth"
import { chainesDuCompte, COOKIE_CHAINE } from "@/lib/studio"
import { ecrireProjetJson, espaceDe } from "@/lib/atelier"
import { noter } from "@/lib/journal"
import { retirerDonneesCompte } from "@/lib/entrainement"
import { refusStudio, signalerContenu, verifierContenu } from "@/lib/moderation"

export type EtatCle = { cle?: string; erreur?: string }

/**
 * Ancienne clé API (en-tête Authorization). Gardée pour les agents déjà configurés ainsi ;
 * la voie normale est l'URL MCP personnelle, qui ne demande aucun en-tête.
 */
export async function genererCle(): Promise<EtatCle> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Session expirée, reconnectez-vous." }
  return { cle: await nouvelleCleApi(compte.id) }
}

export type EtatUrlMcp = { jeton?: string; erreur?: string }

/**
 * Remplace le jeton de l'URL MCP : l'ancienne adresse ne marche plus.
 * À utiliser si l'URL a été partagée par erreur.
 */
export async function renouvelerUrlMcp(): Promise<EtatUrlMcp> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Session expirée, reconnectez-vous." }
  const jeton = await renouvelerJetonMcp(compte.id)
  revalidatePath("/tableau-de-bord/agents")
  return { jeton }
}

/** Active ou retire le consentement à l'utilisation des créations pour l'entraînement des modèles. */
export async function basculerPartage(oui: boolean) {
  const compte = await compteConnecte()
  if (!compte) return
  await db.update(comptes).set({ partageApprentissage: oui, partageApprentissageLe: new Date() }).where(eq(comptes.id, compte.id))
  // Retrait de l'accord : tout ce que le compte avait apporté à l'entraînement est effacé tout de suite.
  if (!oui) await retirerDonneesCompte(process.cwd(), compte.id)
  revalidatePath("/tableau-de-bord", "layout")
}

export async function choisirChaine(slug: string) {
  ;(await cookies()).set(COOKIE_CHAINE, slug, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 })
  revalidatePath("/tableau-de-bord", "layout")
}

export type EtatCreation = { erreur?: string; dossier?: string; demande?: string }

const Schema = z.object({
  format: z.string().min(1),
  titre: z.string().trim().min(3, "Écrivez le titre de la vidéo (3 caractères minimum)."),
  notes: z.string().trim().max(4000).optional(),
  type: z.string().optional(), duree: z.string().optional(), style: z.string().optional(), voix: z.string().optional(), texte: z.string().optional(),
  orientation: z.string().optional(), plateformes: z.string().optional(),
  modele: z.string().max(80).optional(), structure: z.string().max(2000).optional(),
  chatgpt: z.string().trim().max(100_000, "La réponse de ChatGPT est trop longue.").optional(),
})

const dossierDepuis = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "video"

/** Crée une vidéo (projet) dans la chaîne active : en base + projets/<dossier>/projet.json pour les agents. */
export async function creerVideo(_: EtatCreation, form: FormData): Promise<EtatCreation> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Session expirée, reconnectez-vous." }
  const r = Schema.safeParse(Object.fromEntries(form))
  if (!r.success) return { erreur: r.error.issues[0].message }
  const contenu = verifierContenu(r.data)
  if (!contenu.ok) {
    await signalerContenu(compte.id, contenu, "studio", [r.data.titre, r.data.notes, r.data.chatgpt].filter(Boolean).join(" — "))
    return { erreur: refusStudio(contenu.libelle) }
  }
  const { active } = await chainesDuCompte(compte)
  if (!active) return { erreur: "Aucune chaîne sur ce compte." }
  const [f] = await db.select().from(formats).where(and(eq(formats.chaineId, active.id), eq(formats.slug, r.data.format)))
  if (!f) return { erreur: "Format inconnu pour cette chaîne." }

  let dossier = dossierDepuis(r.data.titre), i = 2
  while ((await db.select({ id: projets.id }).from(projets).where(and(eq(projets.compteId, compte.id), eq(projets.dossier, dossier)))).length) {
    dossier = `${dossierDepuis(r.data.titre).slice(0, 44)}-${i++}`
  }
  const reglages = Object.fromEntries(
    (["type", "duree", "style", "voix", "texte", "orientation", "plateformes", "modele", "structure"] as const).filter((k) => r.data[k]).map((k) => [k, r.data[k]!]),
  )
  // Onglet « Avec ChatGPT » : la réponse (script A, images B, vérification C) est rangée dans CHATGPT.md
  // et les étapes sujet + script sont cochées, comme dans l'ancien studio.
  const gpt = r.data.chatgpt || null
  const etapes: Record<string, boolean> = gpt ? { sujet: true, script: true } : {}
  const [nouveau] = await db.insert(projets).values({ compteId: compte.id, chaineId: active.id, formatId: f.id, dossier, titre: r.data.titre, notes: r.data.notes || null, reglages, etapes }).returning({ id: projets.id })
  await noter(compte.id, "projet.cree", { dossier, titre: r.data.titre, chaine: active.slug, format: f.slug, reglages, notes: r.data.notes ?? null, chatgpt: gpt }, { projetId: nouveau.id })
  const base = espaceDe(compte)
  ecrireProjetJson(base, { dossier, titre: r.data.titre, chaine: active.slug, format: f.slug, reglages, notes: r.data.notes, etapes })
  if (gpt) {
    fs.writeFileSync(path.join(base, "projets", dossier, "CHATGPT.md"), `${gpt}\n`)
    await noter(compte.id, "etapes.cochees", { dossier, etapes }, { projetId: nouveau.id })
  }
  revalidatePath("/tableau-de-bord", "layout")
  return {
    dossier,
    demande: gpt
      ? `Génère la vidéo du projet ${dossier} (chaîne ${active.nom}, format ${f.nom}). Réponse de ChatGPT : projets/${dossier}/CHATGPT.md`
      : `On travaille sur le projet ${dossier} (chaîne ${active.nom}, format ${f.nom}).`,
  }
}

export type EtatAgent = { message?: string; erreur?: string }

/**
 * Retire l'accès d'un agent autorisé. L'accord est fermé ET tous ses jetons sont révoqués :
 * l'agent perd la main tout de suite, il ne peut même pas se rafraîchir.
 */
export async function retirerAgent(_: EtatAgent, form: FormData): Promise<EtatAgent> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Session expirée, reconnectez-vous." }
  // Un agent affiché une fois peut porter plusieurs connexions : on les retire toutes.
  const ids = form.getAll("client_oauth_id").map(String).filter(Boolean)
  if (!ids.length) return { erreur: "Agent introuvable." }

  await Promise.all(ids.map((id) => retirerAccord(compte.id, id)))
  await noter(compte.id, "agent.retire", { clients: ids }, { source: "studio" })
  revalidatePath("/tableau-de-bord/agents")
  return { message: "Accès retiré. Cet agent devra redemander votre autorisation." }
}
