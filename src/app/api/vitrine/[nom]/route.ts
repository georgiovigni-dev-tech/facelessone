import fs from "node:fs"
import path from "node:path"
import { Readable } from "node:stream"

/** Extraits publics de la page d'accueil (vitrine/) : courts, muets, en boucle. Rien d'autre n'est servi ici. */
export async function GET(req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const { nom } = await params
  if (!/^[a-z0-9-]+\.(mp4|jpg|webp)$/.test(nom)) return new Response(null, { status: 404 })
  // En ligne comme en local : les extraits sont servis par R2 (copie de vitrine/ dans le seau).
  const r2 = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "")
  if (r2) return Response.redirect(`${r2}/vitrine/${nom}`, 308)
  const f = path.join(process.cwd(), "vitrine", nom)
  if (!fs.existsSync(f)) return new Response(null, { status: 404 })
  const taille = fs.statSync(f).size
  const type = nom.endsWith(".mp4") ? "video/mp4" : nom.endsWith(".webp") ? "image/webp" : "image/jpeg"
  const entetes: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400" }
  const plage = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/)
  if (plage) {
    const debut = plage[1] ? Number(plage[1]) : 0, fin = plage[2] ? Math.min(Number(plage[2]), taille - 1) : taille - 1
    const flux = Readable.toWeb(fs.createReadStream(f, { start: debut, end: fin })) as ReadableStream
    return new Response(flux, { status: 206, headers: { ...entetes, "Content-Range": `bytes ${debut}-${fin}/${taille}`, "Content-Length": String(fin - debut + 1) } })
  }
  return new Response(Readable.toWeb(fs.createReadStream(f)) as ReadableStream, { headers: { ...entetes, "Content-Length": String(taille) } })
}
