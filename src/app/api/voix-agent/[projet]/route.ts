import { eq } from "drizzle-orm"
import { db, projets } from "@/db"
import { depotVoixValide, recevoirVoix } from "@/lib/voix"
import { noter } from "@/lib/journal"

export const maxDuration = 120

/**
 * La voix off envoyée par l'agent de l'utilisateur, sans passer par le site.
 * Accès : le lien signé que donne l'outil MCP deposer_voix (propre au projet, valable une heure).
 * Corps = fichier audio brut, ?nom=<nom d'origine>.
 */
export async function POST(req: Request, { params }: { params: Promise<{ projet: string }> }) {
  const { projet } = await params
  const q = new URL(req.url).searchParams
  if (!depotVoixValide(projet, q.get("exp"), q.get("sig"))) return Response.json({ erreur: "Lien de dépôt invalide ou expiré : redemande-le avec deposer_voix." }, { status: 403 })
  const [p] = await db.select({ id: projets.id, compteId: projets.compteId, dossier: projets.dossier, voix: projets.voix }).from(projets).where(eq(projets.id, projet))
  if (!p) return Response.json({ erreur: "Projet inconnu" }, { status: 404 })
  const nom = q.get("nom") ?? "voix.mp3"
  const donnees = Buffer.from(await req.arrayBuffer())
  if (!donnees.length) return Response.json({ erreur: "Fichier vide : envoie le MP3 brut dans le corps (curl --data-binary @fichier.mp3)." }, { status: 400 })
  try {
    const info = await recevoirVoix(p.compteId, p, nom, donnees)
    await noter(p.compteId, "voix.recue", { dossier: p.dossier, nom, duree: info.duree }, { projetId: p.id, source: "agent" })
    return Response.json({ ok: true, duree_s: info.duree, suite: "Voix reçue : appelle lire_voix." })
  } catch (e) {
    const message = (e as Error).message.split("\n")[0]
    await noter(p.compteId, "probleme.signale", { nom: "dépôt de la voix par l'agent échoué", extrait: `${p.dossier} · ${nom} : ${message}`.slice(0, 1000) })
    return Response.json({ erreur: `Fichier audio illisible : ${message}` }, { status: 400 })
  }
}
