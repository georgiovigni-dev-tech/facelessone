import "dotenv/config"
import { db, comptes } from "@/db"
import { and, eq, isNotNull, ne } from "drizzle-orm"

const BASE = "http://localhost:3000"
let id = 1
async function appel(url: string, method: string, params: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }) })
  const t = await r.text()
  const j = t.trim().startsWith("{") ? JSON.parse(t) : JSON.parse(t.split("\n").filter((l) => l.startsWith("data:")).pop()!.slice(5))
  return j
}
const outil = async (url: string, name: string, args: Record<string, unknown> = {}) => {
  const j = await appel(url, "tools/call", { name, arguments: args })
  if (j.error) return { erreur: j.error.message as string, texte: "" }
  const texte = (j.result?.content ?? []).map((c: { text?: string }) => c.text ?? "").join("\n")
  return { erreur: j.result?.isError ? texte.slice(0, 160) : "", texte }
}

async function main() {
  const [m] = await db.select({ id: comptes.id, role: comptes.role, jeton: comptes.jetonMcp }).from(comptes).where(and(eq(comptes.statut, "actif"), ne(comptes.role, "admin"), isNotNull(comptes.jetonMcp)))
  const cible = m ?? (await db.select({ id: comptes.id, role: comptes.role, jeton: comptes.jetonMcp }).from(comptes).where(and(eq(comptes.statut, "actif"), isNotNull(comptes.jetonMcp))))[0]
  console.log("compte testé :", cible.role)
  if (!cible.jeton) { console.log("ce compte n'a pas encore d'URL MCP"); return }
  const url = `${BASE}/api/mcp/${cible.jeton}`
  await appel(url, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "audit", version: "1" } })
  const liste = await appel(url, "tools/list", {})
  console.log("outils :", liste.result?.tools?.length, (liste.result?.tools ?? []).map((t: { name: string }) => t.name).join(" "))

  const lf = await outil(url, "lister_formats")
  if (lf.erreur) { console.log("lister_formats ERREUR", lf.erreur); return }
  const formats: { slug: string }[] = (() => { try { const j = JSON.parse(lf.texte); return j.formats ?? j } catch { return [] } })()
  console.log("formats listés :", formats.length)
  const pb: string[] = []
  for (const f of formats) {
    const r = await outil(url, "lire_format", { format: f.slug })
    if (r.erreur) pb.push(`format ${f.slug}: ${r.erreur}`)
    else if (r.texte.length < 400) pb.push(`format ${f.slug}: règles très courtes (${r.texte.length} car.)`)
  }
  const ls = await outil(url, "lister_styles")
  const styles: { slug: string }[] = (() => { try { const j = JSON.parse(ls.texte); return j.styles ?? j.bibliotheque ?? j } catch { return [] } })()
  console.log("styles listés :", Array.isArray(styles) ? styles.length : "?", ls.erreur)
  let ok = 0
  for (const s of Array.isArray(styles) ? styles : []) {
    const r = await outil(url, "lire_style", { style: s.slug })
    if (r.erreur) pb.push(`style ${s.slug}: ${r.erreur}`); else ok++
  }
  console.log("styles lisibles :", ok)
  console.log("problèmes :", pb.length); for (const x of pb.slice(0, 40)) console.log(" -", x)
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
