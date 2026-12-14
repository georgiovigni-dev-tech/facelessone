/**
 * Mesure où part le temps quand une page du studio s'affiche.
 * À relancer après chaque optimisation pour comparer.
 *
 *   npx tsx scripts/mesurer-lenteur.ts
 */
import "dotenv/config"
import fs from "node:fs"
import path from "node:path"
import { and, desc, eq, sql } from "drizzle-orm"
import { db, comptes, chaines, formats, projets, videos } from "@/db"

const t = async <T>(nom: string, f: () => Promise<T>): Promise<T> => {
  const d = Date.now()
  const r = await f()
  console.log(`${String(Date.now() - d).padStart(6)} ms  ${nom}`)
  return r
}

async function main() {
  console.log("=== 1. Latence d'un aller-retour vers Neon ===")
  const temps: number[] = []
  for (let i = 0; i < 5; i++) {
    const d = Date.now()
    await db.execute(sql`select 1`)
    temps.push(Date.now() - d)
  }
  console.log(`   essais : ${temps.join(", ")} ms`)
  const median = [...temps].sort((a, b) => a - b)[2]
  console.log(`   médiane : ${median} ms par requête`)

  const [admin] = await db.select().from(comptes).where(eq(comptes.role, "admin"))
  if (!admin) { console.log("\nAucun compte admin."); return }
  console.log(`\n=== 2. Requêtes d'une page du studio (compte ${admin.email}) ===`)

  const cs = await t("chaînes du compte", () => db.select().from(chaines).where(eq(chaines.compteId, admin.id)))
  const active = cs[0]
  if (!active) { console.log("   aucune chaîne"); return }

  const fs_ = await t("formats de la chaîne", () => db.select().from(formats).where(eq(formats.chaineId, active.id)))
  const ps = await t("projets de la chaîne", () =>
    db.select().from(projets).where(and(eq(projets.compteId, admin.id), eq(projets.chaineId, active.id))).orderBy(desc(projets.creeLe)))
  await t("vidéos du compte", () => db.select().from(videos).where(eq(videos.compteId, admin.id)))
  console.log(`   → ${cs.length} chaînes, ${fs_.length} formats, ${ps.length} projets`)
  console.log(`   en série, ces 4 requêtes coûtent déjà ~${4 * median} ms de latence pure`)

  console.log("\n=== 3. Disque : ce que etatLocal relit à CHAQUE affichage ===")
  const base = process.cwd()
  const dossiers = ps.map((p) => p.dossier)
  let lectures = 0, images = 0
  const lourds: string[] = []
  const d0 = Date.now()
  for (const n of dossiers) {
    for (const f of [path.join(base, "audio", `${n}.mp3`), path.join(base, "sorties", `${n}.mp4`), path.join(base, "projets", n, "voix.json")]) {
      fs.existsSync(f); lectures++
    }
    const fr = path.join(base, "projets", n, "build", "frames")
    if (fs.existsSync(fr)) {
      const k = fs.readdirSync(fr).length
      images += k; lectures++
      if (k > 200) lourds.push(`${n} : ${k} images`)
    }
  }
  const ms = Date.now() - d0
  console.log(`${String(ms).padStart(6)} ms  ${lectures} accès disque synchrones pour ${dossiers.length} projets`)
  console.log(`   ${images} images listées une par une avec readdirSync`)
  if (lourds.length) console.log(`   dossiers les plus lourds : ${lourds.slice(0, 8).join(" · ")}`)
  console.log(`\n   ⚠ Ces accès sont SYNCHRONES : pendant ce temps, le serveur ne répond à personne.`)
}

main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
