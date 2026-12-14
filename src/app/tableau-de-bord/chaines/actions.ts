"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { and, count, eq, inArray } from "drizzle-orm"
import { z } from "zod"
import { db, chaines, formats, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { majChaines, majFormats } from "@/lib/cache"
import { COOKIE_CHAINE } from "@/lib/studio"
import { PLATEFORMES } from "@/lib/reseaux"
import { CATALOGUE_PUBLIC } from "@/lib/catalogue"
import { dedans, espaceDe } from "@/lib/atelier"
import fs from "node:fs"
import path from "node:path"

export type EtatChaine = { erreur?: string; ok?: string }

const COULEURS: Record<string, [string, string]> = {
  violet: ["#a78bfa", "#ec4899"], or: ["#ffcb3d", "#ff8a1f"], vert: ["#4ade80", "#14b8a6"],
  bleu: ["#60a5fa", "#6366f1"], rouge: ["#f87171", "#e11d48"], ardoise: ["#94a3b8", "#334155"],
}

const Schema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  nom: z.string().trim().min(2, "Donnez un nom à la chaîne (2 caractères minimum).").max(60),
  accroche: z.string().trim().max(400).optional(),
  couleur: z.string().refine((c) => c in COULEURS).default("violet"),
  reseaux: z.string().default("[]"),
})

const slugDe = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "chaine"

function lireReseaux(brut: string) {
  try {
    const liste = JSON.parse(brut) as { plateforme: string; url: string }[]
    return liste
      .map((r) => ({ plateforme: PLATEFORMES.some((p) => p.id === r.plateforme) ? r.plateforme : "autre", url: String(r.url ?? "").trim().slice(0, 300) }))
      .filter((r) => r.url)
  } catch {
    return []
  }
}

/** Crée ou modifie une chaîne du compte connecté. À la création, copie les catégories choisies. */
export async function enregistrerChaine(_: EtatChaine, form: FormData): Promise<EtatChaine> {
  const moi = await compteConnecte()
  if (!moi) return { erreur: "Session expirée, reconnectez-vous." }
  const r = Schema.safeParse({ id: form.get("id") ?? "", nom: form.get("nom"), accroche: form.get("accroche") ?? "", couleur: form.get("couleur") ?? "violet", reseaux: form.get("reseaux") ?? "[]" })
  if (!r.success) return { erreur: r.error.issues[0].message }
  const reseaux = lireReseaux(r.data.reseaux)
  const youtube = reseaux.find((x) => x.plateforme === "youtube")?.url ?? null
  const valeurs = { nom: r.data.nom, accroche: r.data.accroche || null, couleurs: COULEURS[r.data.couleur], lettre: r.data.nom.slice(0, 1).toUpperCase(), reseaux, youtube }

  if (r.data.id) {
    const res = await db.update(chaines).set(valeurs).where(and(eq(chaines.id, r.data.id), eq(chaines.compteId, moi.id))).returning({ id: chaines.id })
    if (!res.length) return { erreur: "Chaîne introuvable." }
    majChaines(moi.id) // la liste en cache ne vaut plus rien
    revalidatePath("/tableau-de-bord", "layout")
    return { ok: "Chaîne enregistrée." }
  }

  const choisis = form.getAll("formats").map(String)
  if (!choisis.length) return { erreur: "Choisissez au moins une catégorie de vidéos pour cette chaîne." }
  const existants = await db.select({ slug: chaines.slug }).from(chaines).where(eq(chaines.compteId, moi.id))
  let slug = slugDe(r.data.nom), i = 2
  while (existants.some((e) => e.slug === slug)) slug = `${slugDe(r.data.nom).slice(0, 36)}-${i++}`

  // Catégories copiées : uniquement parmi celles que le compte possède déjà.
  const sources = await db.select({ f: formats }).from(formats).innerJoin(chaines, eq(formats.chaineId, chaines.id))
    .where(and(eq(chaines.compteId, moi.id), inArray(formats.id, choisis)))
  const [c] = await db.insert(chaines).values({ ...valeurs, compteId: moi.id, slug, dossierReferences: `references/${slug}`, regles: null }).returning()
  const vus = new Set<string>()
  const copies = sources.filter(({ f }) => (vus.has(f.slug) ? false : (vus.add(f.slug), true)))
  if (copies.length) {
    await db.insert(formats).values(copies.map(({ f }) => ({
      chaineId: c.id, slug: f.slug, nom: f.nom, accroche: f.accroche, technique: f.technique, type: f.type, etiquette: f.etiquette,
      couleur: f.couleur, image: f.image, regles: f.regles, etapes: f.etapes, options: f.options, creeLe: f.creeLe,
    })))
  }
  ;(await cookies()).set(COOKIE_CHAINE, slug, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 })
  majChaines(moi.id)
  majFormats(c.id)
  revalidatePath("/tableau-de-bord", "layout")
  return { ok: `Chaîne « ${c.nom} » créée avec ${copies.length} catégorie(s).` }
}

/** Supprime une chaîne vide (sans projet). */
export async function supprimerChaine(id: string): Promise<EtatChaine> {
  const moi = await compteConnecte()
  if (!moi) return { erreur: "Session expirée, reconnectez-vous." }
  const [c] = await db.select({ id: chaines.id, nom: chaines.nom, slug: chaines.slug, refs: chaines.dossierReferences }).from(chaines).where(and(eq(chaines.id, id), eq(chaines.compteId, moi.id)))
  if (!c) return { erreur: "Chaîne introuvable." }
  if (moi.role === "admin" && CATALOGUE_PUBLIC.includes(c.slug)) return { erreur: `« ${c.nom} » sert de modèle à tous les nouveaux comptes : elle ne peut pas être supprimée.` }
  const [{ n }] = await db.select({ n: count() }).from(projets).where(eq(projets.chaineId, id))
  if (n) return { erreur: `« ${c.nom} » contient ${n} projet(s) : elle ne peut pas être supprimée.` }
  const [{ total }] = await db.select({ total: count() }).from(chaines).where(eq(chaines.compteId, moi.id))
  if (total <= 1) return { erreur: "Gardez au moins une chaîne." }
  await db.delete(chaines).where(eq(chaines.id, id)) // cascade : catégories et performances de la chaîne
  majChaines(moi.id)
  majFormats(id)
  // Fichiers de la chaîne dans l'espace du compte : captures de performances et références.
  const ch = { slug: c.slug, refs: c.refs }
  const base = espaceDe(moi)
  for (const rel of [path.join("performances", ch.slug), ch.refs ?? ""]) {
    if (!rel || ["yout", "foot", "faceless"].includes(rel)) continue // dossiers historiques du super admin : jamais effacés ici
    const cible = dedans(base, rel)
    if (cible && fs.existsSync(cible)) fs.rmSync(cible, { recursive: true, force: true })
  }
  revalidatePath("/tableau-de-bord", "layout")
  return { ok: `Chaîne « ${c.nom} » supprimée.` }
}
