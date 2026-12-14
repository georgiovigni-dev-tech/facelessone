import { and, eq } from "drizzle-orm"
import { db, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { espaceDe, recevoirVoix } from "@/lib/atelier"
import { noter } from "@/lib/journal"

/** Voix off d'un projet du compte connecté : corps = fichier audio brut, ?nom=<nom d'origine>. */
export async function POST(req: Request, { params }: { params: Promise<{ dossier: string }> }) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const { dossier } = await params
  const [p] = await db.select({ id: projets.id }).from(projets).where(and(eq(projets.compteId, compte.id), eq(projets.dossier, dossier)))
  if (!p) return Response.json({ erreur: "Projet inconnu" }, { status: 404 })
  const nom = new URL(req.url).searchParams.get("nom") ?? "voix.mp3"
  try {
    const info = await recevoirVoix(espaceDe(compte), dossier, nom, Buffer.from(await req.arrayBuffer()))
    await noter(compte.id, "voix.recue", { dossier, nom, duree: info.duree }, { projetId: p.id })
    return Response.json(info)
  } catch (e) {
    return Response.json({ erreur: `Fichier audio illisible : ${(e as Error).message.split("\n")[0]}` }, { status: 400 })
  }
}
