import fs from "node:fs"
import path from "node:path"
import { and, eq } from "drizzle-orm"
import { db, performances, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte } from "@/lib/studio"
import { dedans, espaceDe } from "@/lib/atelier"
import { noter } from "@/lib/journal"
import { PLATEFORMES } from "@/lib/reseaux"

/** POST { titre, notes, plateforme, projet? } → nouvelle série de captures pour la chaîne active. */
export async function POST(req: Request) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const { active } = await chainesDuCompte(compte)
  if (!active) return Response.json({ erreur: "Aucune chaîne" }, { status: 400 })
  const b = await req.json().catch(() => ({}))
  const plateforme = PLATEFORMES.some((p) => p.id === b.plateforme) ? String(b.plateforme) : "youtube"
  let projetId: string | null = null
  if (b.projet) {
    const [p] = await db.select({ id: projets.id }).from(projets).where(and(eq(projets.compteId, compte.id), eq(projets.dossier, String(b.projet))))
    projetId = p?.id ?? null
  }
  const titre = String(b.titre ?? "").trim().slice(0, 120) || "Performances"
  const [perf] = await db.insert(performances).values({
    compteId: compte.id, chaineId: active.id, projetId, plateforme, titre, notes: String(b.notes ?? "").slice(0, 4000) || null, dossier: "tmp",
  }).returning()
  const dossier = `performances/${active.slug}/${perf.id}`
  fs.mkdirSync(path.join(espaceDe(compte), dossier), { recursive: true })
  await db.update(performances).set({ dossier }).where(eq(performances.id, perf.id))
  await noter(compte.id, "performances.envoyees", { titre, plateforme, chaine: active.slug, projet: b.projet ?? null }, { projetId })
  return Response.json({ id: perf.id })
}

/** PUT ?id=<performance>&nom=<fichier> (corps = image brute) → ajoute une capture. */
export async function PUT(req: Request) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const u = new URL(req.url), id = u.searchParams.get("id"), nom = u.searchParams.get("nom")
  if (!id || !nom) return Response.json({ erreur: "id et nom requis" }, { status: 400 })
  const [perf] = await db.select().from(performances).where(and(eq(performances.id, id), eq(performances.compteId, compte.id)))
  if (!perf) return Response.json({ erreur: "Introuvable" }, { status: 404 })
  const propre = path.basename(nom).replace(/[<>:"/\\|?*]/g, "_")
  if (!/\.(png|jpe?g|webp|gif|mp4|mov|webm)$/i.test(propre)) return Response.json({ erreur: "Image ou vidéo attendue" }, { status: 400 })
  const dir = path.join(espaceDe(compte), perf.dossier)
  let f = dedans(dir, propre)!, i = 2
  while (fs.existsSync(f)) f = dedans(dir, propre.replace(/(\.[^.]+)?$/, (m) => ` (${i++})${m}`))!
  fs.writeFileSync(f, Buffer.from(await req.arrayBuffer()))
  await db.update(performances).set({ fichiers: [...perf.fichiers, path.basename(f)] }).where(eq(performances.id, perf.id))
  return Response.json({ fichier: path.basename(f) })
}
