import fs from "node:fs"
import path from "node:path"
import { Readable } from "node:stream"
import { and, eq } from "drizzle-orm"
import { db, chaines, comptes, performances, projets, videos } from "@/db"
import { compteConnecte } from "@/lib/session"
import { RACINE, dedans, espaceDe } from "@/lib/atelier"

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".ogg": "audio/ogg",
}
const refuse = () => new Response("Introuvable", { status: 404 }) // même réponse que « n'existe pas » : rien ne fuit

/**
 * Médias du studio : /api/medias/<source>/<chemin>.
 * - formats : visuels du catalogue des catégories (communs à tous les comptes) ;
 * - videos, audio, apercu, refs : UNIQUEMENT les fichiers du compte connecté, lus dans SON espace.
 */
export async function GET(req: Request, { params }: { params: Promise<{ chemin: string[] }> }) {
  const [source, ...reste] = (await params).chemin
  if (!reste.length) return refuse()
  // Les visuels du catalogue sont communs à tous et sans donnée privée : pas besoin de session.
  // Sinon, une session Clerk pas encore rafraîchie (ou en attente) les fait disparaître du studio.
  if (source === "formats") {
    // En ligne comme en local : les visuels sont servis par R2 (copie de tools/studio-assets dans le seau).
    const r2 = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "")
    if (r2) return Response.redirect(`${r2}/formats/${encodeURIComponent(path.basename(reste.join("/")))}`, 308)
    return envoyer(req, dedans(path.join(RACINE, "tools", "studio-assets"), path.basename(reste.join("/"))))
  }
  const compte = await compteConnecte()
  if (!compte) return new Response("Connexion requise", { status: 401 })
  // Le super administrateur peut lire les médias de n'importe quel compte : ?compte=<id>.
  const demande = new URL(req.url).searchParams.get("compte")
  let cible: { id: string; role: string } = compte
  if (demande && compte.role === "admin" && demande !== compte.id) {
    const [autre] = await db.select({ id: comptes.id, role: comptes.role }).from(comptes).where(eq(comptes.id, demande))
    if (!autre) return refuse()
    cible = autre
  }
  const base = espaceDe(cible)
  const aMoi = async (dossier: string) =>
    (await db.select({ id: projets.id }).from(projets).where(and(eq(projets.compteId, cible.id), eq(projets.dossier, dossier)))).length > 0

  let f: string | null = null
  if (source === "formats") {
    f = dedans(path.join(RACINE, "tools", "studio-assets"), path.basename(reste.join("/")))
  } else if (source === "videos") {
    const fichier = path.basename(reste.join("/"))
    const enregistree = (await db.select({ id: videos.id }).from(videos).where(and(eq(videos.compteId, cible.id), eq(videos.fichier, fichier)))).length > 0
    if (!enregistree && !(await aMoi(fichier.replace(/\.mp4$/i, "")))) return refuse()
    f = dedans(path.join(base, "sorties"), fichier)
  } else if (source === "audio") {
    const fichier = path.basename(reste.join("/"))
    if (!(await aMoi(fichier.replace(/\.[^.]+$/, "")))) return refuse()
    f = dedans(path.join(base, "audio"), fichier)
  } else if (source === "apercu") {
    if (!(await aMoi(reste[0]))) return refuse()
    f = dedans(path.join(base, "projets", reste[0], "build", "frames"), path.basename(reste.slice(1).join("/")))
  } else if (source === "refs") {
    const rel = reste.join("/")
    const mesRefs = await db.select({ d: chaines.dossierReferences }).from(chaines).where(eq(chaines.compteId, cible.id))
    if (!mesRefs.some(({ d }) => d && (rel === d || rel.startsWith(`${d}/`)))) return refuse()
    f = dedans(base, rel)
  } else if (source === "perfs") {
    // perfs/<id de la performance>/<fichier> : uniquement une performance du compte (ou de la cible, pour le super admin)
    const [perf] = await db.select({ dossier: performances.dossier, fichiers: performances.fichiers }).from(performances)
      .where(and(eq(performances.id, reste[0]), eq(performances.compteId, cible.id)))
    const fichier = path.basename(reste.slice(1).join("/"))
    if (!perf || !perf.fichiers.includes(fichier)) return refuse()
    f = dedans(path.join(base, perf.dossier), fichier)
  }
  return envoyer(req, f)
}

function envoyer(req: Request, f: string | null) {
  if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return refuse()

  const taille = fs.statSync(f).size, type = TYPES[path.extname(f).toLowerCase()] ?? "application/octet-stream"
  const plage = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/)
  const entetes: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=60" }
  if (plage) {
    const debut = plage[1] ? Number(plage[1]) : 0, fin = plage[2] ? Math.min(Number(plage[2]), taille - 1) : taille - 1
    const flux = Readable.toWeb(fs.createReadStream(f, { start: debut, end: fin })) as ReadableStream
    return new Response(flux, { status: 206, headers: { ...entetes, "Content-Range": `bytes ${debut}-${fin}/${taille}`, "Content-Length": String(fin - debut + 1) } })
  }
  return new Response(Readable.toWeb(fs.createReadStream(f)) as ReadableStream, { headers: { ...entetes, "Content-Length": String(taille) } })
}
