/**
 * Met en ligne les extraits des voix du site (R2, voix-modeles/<id>.wav), rangés sur ce PC dans
 * ~/.faceless-one/voix/bibliotheque. Le texte exact de chaque extrait est dans formats/voix.json.
 *   npx tsx scripts/sync-voix.ts
 */
import "dotenv/config"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import voix from "../formats/voix.json"
import { deposerSurR2, reglagesR2 } from "../src/lib/r2"

async function main() {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
  for (const [id, v] of Object.entries(voix)) {
    const f = path.join(homedir(), ".faceless-one/voix/bibliotheque", `${id}.wav`)
    if (v.moteur !== "omnivoice" || !existsSync(f)) continue
    await deposerSurR2(r2.r2, `voix-modeles/${id}.wav`, readFileSync(f), "audio/wav")
    console.log(`en ligne : ${id}`)
  }
}
main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
