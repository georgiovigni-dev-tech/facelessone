"use server"

import { provisionnerCompte } from "@/lib/provision"
import { revalidatePath } from "next/cache"
import { exigerSuperAdmin } from "@/lib/admin"
import { collecterCandidats, construireJeuDeDonnees, examinerEchantillon, publierCatalogue } from "@/lib/entrainement"
import { supprimerCompte } from "@/lib/suppression"
import { eq } from "drizzle-orm"
import { db, comptes } from "@/db"
import { crediter, debiter, etatCredits } from "@/lib/credits"
import { majChaines, majFormats } from "@/lib/cache"
import { effacerSecret, poserSecret, secret } from "@/lib/secrets"
import { tester } from "@/lib/ia/client"
import { modelesDisponibles, oublierCatalogue, type ModeleDispo } from "@/lib/ia/catalogue"
import {
  CLES_PLATEFORME, CLE_FOURNISSEUR_DEFAUT, CLE_MODELE_DEFAUT, fournisseurParId,
} from "@/lib/ia/fournisseurs"

export type EtatEntrainement = { message?: string; erreur?: string }

/** Collecte les créations éligibles, les nettoie et les filtre : elles arrivent dans la file d'examen. */
export async function collecterAction(): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  try {
    const r = await collecterCandidats(process.cwd())
    revalidatePath("/admin", "layout")
    return { message: `${r.examines} création(s) passée(s) au crible : ${r.aExaminer} à examiner, ${r.exclus} exclue(s) par les filtres, ${r.ignores} pas encore éligible(s) (non terminée ou de moins de 7 jours).` }
  } catch (err) {
    return { erreur: `Échec : ${(err as Error).message}` }
  }
}

/** Décision humaine sur un échantillon. */
export async function examinerAction(id: string, decision: "approuve" | "rejete", motif?: string) {
  const admin = await exigerSuperAdmin()
  await examinerEchantillon(id, decision, admin.id, motif)
  revalidatePath("/admin/entrainement")
}

/** Construit une version du jeu de données à partir des seuls échantillons approuvés. */
export async function lancerEntrainement(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  const admin = await exigerSuperAdmin()
  try {
    const e = await construireJeuDeDonnees(process.cwd(), { lanceParId: admin.id, notes: String(form.get("notes") ?? "").trim() || undefined })
    revalidatePath("/admin", "layout")
    return { message: `Version prête : ${e.nbCreations} échantillon(s) approuvé(s) de ${e.nbComptes} compte(s) → ${e.fichier} (train, eval, FICHE.md)` }
  } catch (err) {
    return { erreur: `Échec : ${(err as Error).message}` }
  }
}

/** Publie les règles à jour (catalogue du super admin) vers tous les comptes. */
export async function publierCatalogueAction(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  const admin = await exigerSuperAdmin()
  try {
    const e = await publierCatalogue(admin.id, String(form.get("notes") ?? "").trim() || undefined)
    // Tous les comptes touchés doivent revoir le nouveau catalogue tout de suite.
    for (const id of e.comptesTouches) majChaines(id)
    for (const id of e.chainesTouchees) majFormats(id)
    revalidatePath("/admin", "layout")
    const d = e.details as { misAJour?: number; ajoutes?: number }
    return { message: `Catalogue publié : ${d.misAJour ?? 0} format(s) mis à jour, ${d.ajoutes ?? 0} ajouté(s), ${e.nbComptes} compte(s).` }
  } catch (err) {
    return { erreur: `Échec : ${(err as Error).message}` }
  }
}

/** Le super administrateur supprime définitivement un compte (confirmation : son adresse e-mail). */
export async function supprimerCompteAdmin(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? ""), confirmation = String(form.get("confirmation") ?? "").trim().toLowerCase()
  const [c] = await db.select({ email: comptes.email }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }
  if (confirmation !== c.email.toLowerCase()) return { erreur: "L'adresse e-mail ne correspond pas." }
  try {
    // Pas de revalidatePath ici : la liste est rafraîchie quand la fenêtre de confirmation se ferme.
    const r = await supprimerCompte(id, "super-admin")
    return { message: `Compte supprimé : ${r.projets} projet(s), ${r.videos} vidéo(s) et ${r.lignesRetirees} ligne(s) d'entraînement effacés.` }
  } catch (e) {
    return { erreur: (e as Error).message }
  }
}

/**
 * Décision sur une inscription. Tant qu'un compte n'est pas « actif », il ne peut ni se
 * connecter, ni utiliser le serveur MCP : le site reste fermé par défaut.
 */
export async function deciderInscription(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? "")
  const decision = String(form.get("decision") ?? "")
  if (decision !== "actif" && decision !== "refuse") return { erreur: "Décision inconnue." }

  const [c] = await db.select({ email: comptes.email, statut: comptes.statut }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }

  await db.update(comptes)
    .set({ statut: decision, approuveLe: decision === "actif" ? new Date() : null })
    .where(eq(comptes.id, id))
  // Approuvé : il reçoit tout de suite le catalogue (dont « Studio 99 styles »), y compris les formats ajoutés depuis.
  if (decision === "actif") await provisionnerCompte(id)

  revalidatePath("/admin/utilisateurs")
  return { message: decision === "actif" ? `${c.email} peut maintenant se connecter.` : `${c.email} reste sans accès.` }
}

/**
 * Suspendre un compte actif, ou réactiver un compte suspendu. Effet immédiat partout :
 * studio, URL MCP, agents autorisés et clés API exigent tous le statut « actif ».
 * Le super admin ne peut pas être suspendu.
 */
export async function basculerSuspension(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? "")
  const [c] = await db.select({ email: comptes.email, statut: comptes.statut, role: comptes.role }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }
  if (c.role === "admin") return { erreur: "Le super admin ne peut pas être suspendu." }
  if (c.statut !== "actif" && c.statut !== "suspendu") return { erreur: "Seul un compte actif peut être suspendu." }
  const suivant = c.statut === "actif" ? "suspendu" : "actif"
  await db.update(comptes).set({ statut: suivant }).where(eq(comptes.id, id))
  revalidatePath("/admin/utilisateurs")
  return { message: suivant === "suspendu" ? `${c.email} est suspendu.` : `${c.email} a de nouveau accès.` }
}

/** Ajoute (ou retire, avec un nombre négatif) des crédits à un compte. */
export async function ajusterCredits(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? "")
  const montant = Number(form.get("montant") ?? 0)
  if (!Number.isInteger(montant) || montant === 0) return { erreur: "Indiquez un nombre entier de crédits." }

  const [c] = await db.select({ email: comptes.email }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }

  if (montant > 0) {
    await crediter(id, montant, { motif: "ajustement", detail: "Ajout par le super administrateur" })
  } else {
    // On ne retire jamais plus que le solde : pas de compte dans le rouge.
    const { solde } = await etatCredits(id)
    const retrait = Math.min(-montant, solde)
    if (retrait === 0) return { erreur: `${c.email} est déjà à zéro crédit.` }
    await debiter(id, retrait, { motif: "ajustement", detail: "Retrait par le super administrateur" })
  }

  revalidatePath("/admin/utilisateurs")
  return { message: `${c.email} : ${montant > 0 ? "+" : ""}${montant} crédits.` }
}

/** Donne ou retire le compte sans limite (le super administrateur, pour ses propres tests). */
export async function basculerIllimite(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? "")
  const [c] = await db.select({ email: comptes.email, illimite: comptes.illimite }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }
  await db.update(comptes).set({ illimite: !c.illimite }).where(eq(comptes.id, id))
  revalidatePath("/admin/utilisateurs")
  return { message: `${c.email} : ${c.illimite ? "limite rétablie" : "compte sans limite"}.` }
}

/** Ouvre ou ferme le rendu automatique (worker) pour un compte. */
export async function basculerRendusServeur(_: EtatEntrainement, form: FormData): Promise<EtatEntrainement> {
  await exigerSuperAdmin()
  const id = String(form.get("id") ?? "")
  const [c] = await db.select({ email: comptes.email, ouvert: comptes.rendusServeur }).from(comptes).where(eq(comptes.id, id))
  if (!c) return { erreur: "Compte introuvable." }
  await db.update(comptes).set({ rendusServeur: !c.ouvert }).where(eq(comptes.id, id))
  revalidatePath("/admin/utilisateurs")
  return { message: `${c.email} : rendu automatique ${c.ouvert ? "fermé" : "ouvert"}.` }
}

/* ---------------- Clés d'API de la plateforme ---------------- */

export type EtatCles = { message?: string; erreur?: string }

/**
 * Pose ou remplace une clé. La valeur n'est jamais relue par l'écran : elle part chiffrée
 * en base et ne ressort que pour le worker.
 */
export async function poserCleAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const cle = String(form.get("cle") ?? "").trim()
  const valeur = String(form.get("valeur") ?? "")
  if (!CLES_PLATEFORME.includes(cle)) return { erreur: `Clé « ${cle} » inconnue.` }
  if (!valeur.trim()) return { erreur: "Il manque la valeur." }
  try {
    await poserSecret(cle, valeur, admin.id)
    revalidatePath("/admin/cles")
    return { message: `${cle} enregistrée.` }
  } catch (err) {
    return { erreur: `Échec : ${(err as Error).message}` }
  }
}

/** Retire une clé de la base. Une variable du .env portant le même nom reprend la main. */
export async function retirerCleAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  await exigerSuperAdmin()
  const cle = String(form.get("cle") ?? "").trim()
  if (!CLES_PLATEFORME.includes(cle)) return { erreur: `Clé « ${cle} » inconnue.` }
  await effacerSecret(cle)
  revalidatePath("/admin/cles")
  return { message: `${cle} retirée.` }
}

/** Choisit le fournisseur et le modèle que le worker essaie en premier. */
export async function choisirCerveauAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const id = String(form.get("fournisseur") ?? "").trim()
  const modele = String(form.get("modele") ?? "").trim()
  if (id && !fournisseurParId(id)) return { erreur: `Fournisseur « ${id} » inconnu.` }
  await poserSecret(CLE_FOURNISSEUR_DEFAUT, id, admin.id)
  await poserSecret(CLE_MODELE_DEFAUT, modele, admin.id)
  revalidatePath("/admin/cles")
  return {
    message: id
      ? `Le worker essaiera ${fournisseurParId(id)!.nom}${modele ? ` avec ${modele}` : ""} en premier.`
      : "Aucun fournisseur imposé : le worker prendra le premier qui a une clé.",
  }
}

/** Vérifie qu'une clé répond vraiment, en demandant un mot au modèle. */
export async function testerCleAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  await exigerSuperAdmin()
  const id = String(form.get("fournisseur") ?? "").trim()
  const f = fournisseurParId(id)
  if (!f) return { erreur: `Fournisseur « ${id} » inconnu.` }
  const cle = await secret(f.cle)
  if (!cle) return { erreur: `Aucune clé posée pour ${f.nom}.` }
  const r = await tester(f, cle, String(form.get("modele") ?? "").trim() || undefined)
  return r.ok
    ? { message: `${f.nom} répond (${r.modele}) : « ${r.reponse} »` }
    : { erreur: `${f.nom} ne répond pas : ${r.erreur}` }
}

/**
 * La liste des modèles d'un fournisseur, demandée au fournisseur lui-même.
 * `rafraichir` jette le cache : utile quand un modèle vient d'être publié.
 */
export async function listerModelesAction(id: string, rafraichir = false): Promise<
  { ok: true; modeles: ModeleDispo[] } | { ok: false; erreur: string }
> {
  await exigerSuperAdmin()
  const f = fournisseurParId(id)
  if (!f) return { ok: false, erreur: `Fournisseur « ${id} » inconnu.` }
  if (rafraichir) oublierCatalogue(id)
  return modelesDisponibles(f, await secret(f.cle))
}

/** Allume ou éteint les agrégateurs de paiement (Moneroo, FedaPay…). Rien de coché = paiement fermé. */
export async function choisirPaiementsAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { AGREGATEURS } = await import("@/lib/paiement")
  const { CLE_PAIEMENTS_ACTIFS } = await import("@/lib/ia/fournisseurs")
  const choisis = AGREGATEURS.filter((a) => form.get(`actif_${a.id}`) === "on").map((a) => a.id)
  // « aucun » plutôt que vide : vide voudrait dire « tous allumés ».
  await poserSecret(CLE_PAIEMENTS_ACTIFS, choisis.length ? choisis.join(",") : "aucun", admin.id)
  revalidatePath("/admin/cles")
  return { message: choisis.length ? `Paiement ouvert avec : ${choisis.join(", ")}.` : "Tous les paiements sont fermés." }
}

/** Plateforme gratuite ou payante : un seul interrupteur, allumé par défaut. */
export async function basculerGratuiteAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { CLE_GRATUITE } = await import("@/lib/ia/fournisseurs")
  const gratuite = form.get("gratuite") === "oui"
  await poserSecret(CLE_GRATUITE, gratuite ? "oui" : "non", admin.id)
  revalidatePath("/admin/cles")
  return { message: gratuite ? "La plateforme est gratuite : rien ne bloque, les crédits restent comptés." : "La plateforme est payante : les crédits limitent à nouveau les vidéos." }
}

/** Vérification Cloudflare des formulaires de connexion et d'inscription : allumer ou couper. */
export async function basculerVerificationAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { CLE_VERIFICATION } = await import("@/lib/humain")
  const active = form.get("verification") === "oui"
  if (active && (!process.env.TURNSTILE_SECRET_KEY || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
    return { erreur: "Les clés Cloudflare Turnstile ne sont pas posées sur le serveur." }
  }
  await poserSecret(CLE_VERIFICATION, active ? "oui" : "non", admin.id)
  revalidatePath("/admin/cles")
  return { message: active ? "Vérification Cloudflare allumée : elle s'affiche sur la connexion et l'inscription." : "Vérification Cloudflare coupée : les formulaires ne l'attendent plus." }
}

/** Les deux limites anti-abus, réglables depuis /admin/cles. */
export async function poserLimitesAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { CLE_LIMITE_APPELS, CLE_LIMITE_VIDEOS } = await import("@/lib/limites")
  const appels = Number.parseInt(String(form.get("appels") ?? ""), 10)
  const videos = Number.parseInt(String(form.get("videos") ?? ""), 10)
  if (!(appels >= 1 && appels <= 10000) || !(videos >= 1 && videos <= 1000)) {
    return { erreur: "Entrez des nombres entiers : 1 à 10 000 appels par minute, 1 à 1 000 vidéos par jour." }
  }
  await poserSecret(CLE_LIMITE_APPELS, String(appels), admin.id)
  await poserSecret(CLE_LIMITE_VIDEOS, String(videos), admin.id)
  revalidatePath("/admin/cles")
  return { message: `Limites enregistrées : ${appels} appels par minute, ${videos} vidéos par jour.` }
}

/** Informations légales affichées sur les pages légales (éditeur, e-mail, adresse). Vide = valeur par défaut. */
export async function poserLegalAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { CLES_LEGAL } = await import("@/lib/legal")
  const champs = {
    editeur: String(form.get("editeur") ?? "").trim().slice(0, 120),
    email: String(form.get("email") ?? "").trim().slice(0, 200),
    adresse: String(form.get("adresse") ?? "").trim().slice(0, 300),
    pays: String(form.get("pays") ?? "").trim().slice(0, 80),
  }
  if (champs.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(champs.email)) return { erreur: "Adresse e-mail invalide." }
  for (const k of ["editeur", "email", "adresse", "pays"] as const) {
    if (champs[k]) await poserSecret(CLES_LEGAL[k], champs[k], admin.id)
    else await effacerSecret(CLES_LEGAL[k])
  }
  revalidatePath("/admin/cles")
  return { message: "Informations légales enregistrées. Elles s'affichent sur les pages légales." }
}

/**
 * Prix, crédits et période de recharge des offres (page /admin/offres). Enregistrés en un seul
 * JSON ; la page /tarifs est rafraîchie aussitôt, et la nouvelle réserve s'applique à chaque
 * compte au début de sa prochaine période.
 */
export async function poserOffresAction(_: EtatCles, form: FormData): Promise<EtatCles> {
  const admin = await exigerSuperAdmin()
  const { CLE_OFFRES, OFFRES_REGLABLES } = await import("@/lib/offres")
  const reglages: Record<string, { mensuel: number; mensuelXof: number | null; credits: number; periode: string }> = {}
  for (const id of OFFRES_REGLABLES) {
    const nombre = (cle: string) => Number(String(form.get(`${id}.${cle}`) ?? "").replace(",", ".").replace(/\s/g, ""))
    const mensuel = id === "gratuit" ? 0 : nombre("mensuel")
    const xof = id === "gratuit" ? 0 : nombre("xof")
    const credits = nombre("credits")
    const periode = String(form.get(`${id}.periode`) ?? "mois")
    if (!Number.isFinite(mensuel) || mensuel < 0 || mensuel > 100000) return { erreur: `Prix en $ invalide pour l'offre ${id}.` }
    if (!Number.isFinite(xof) || xof < 0 || xof > 100000000) return { erreur: `Prix en FCFA invalide pour l'offre ${id}.` }
    if (!Number.isInteger(credits) || credits < 0 || credits > 10000000) return { erreur: `Crédits invalides pour l'offre ${id} (nombre entier).` }
    if (!["jour", "semaine", "mois"].includes(periode)) return { erreur: "Période inconnue." }
    if (id !== "gratuit" && mensuel === 0) return { erreur: `L'offre ${id} doit avoir un prix en $.` }
    reglages[id] = { mensuel: Math.round(mensuel * 100) / 100, mensuelXof: xof ? Math.round(xof) : null, credits, periode }
  }
  await poserSecret(CLE_OFFRES, JSON.stringify(reglages), admin.id)
  const { updateTag } = await import("next/cache")
  const { ETIQUETTE_OFFRES } = await import("@/lib/offres-cache")
  updateTag(ETIQUETTE_OFFRES)
  revalidatePath("/admin/offres")
  return { message: "Offres enregistrées. La page Tarifs est à jour ; chaque compte reçoit sa nouvelle réserve au début de sa prochaine période." }
}
