import { and, eq } from "drizzle-orm"
import { db, projets } from "@/db"
import { compteConnecte } from "@/lib/session"
import { recevoirVoix } from "@/lib/voix"
import { noter } from "@/lib/journal"
import { creditsPourVideo, dureeEnSecondes } from "@/lib/credits"

export const maxDuration = 120

/** Voix off d'un projet du compte connecté : corps = fichier audio brut, ?nom=<nom d'origine>. */
export async function POST(req: Request, { params }: { params: Promise<{ dossier: string }> }) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const { dossier } = await params
  const [p] = await db.select({ id: projets.id, dossier: projets.dossier, voix: projets.voix, reglages: projets.reglages }).from(projets)
    .where(and(eq(projets.compteId, compte.id), eq(projets.dossier, dossier)))
  if (!p) return Response.json({ erreur: "Projet inconnu" }, { status: 404 })
  const nom = new URL(req.url).searchParams.get("nom") ?? "voix.mp3"
  try {
    const info = await recevoirVoix(compte.id, p, nom, Buffer.from(await req.arrayBuffer()))
    await noter(compte.id, "voix.recue", { dossier, nom, duree: info.duree }, { projetId: p.id })
    // La vidéo durera la durée choisie, ou celle de la voix : est-elle payable ?
    const duree = dureeEnSecondes(p.reglages?.duree) ?? info.duree
    const credits = duree ? await creditsPourVideo(compte.id, duree).catch(() => null) : null
    return Response.json({ ...info, credits, alerte: credits?.message ?? null })
  } catch (e) {
    const message = (e as Error).message.split("\n")[0]
    // Toute erreur est signalée à l'équipe, même quand c'est le fichier qui est en cause.
    await noter(compte.id, "probleme.signale", { nom: "import de la voix échoué", extrait: `${dossier} · ${nom} : ${message}`.slice(0, 1000) })
    return Response.json({ erreur: `Fichier audio illisible : ${message}` }, { status: 400 })
  }
}
