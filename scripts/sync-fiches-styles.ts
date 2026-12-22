/**
 * Copie les fiches STYLE.md de la bibliothèque Lemo-Opuscar dans la table fiches_styles,
 * pour que lire_style les serve à l'agent (rien à installer chez l'utilisateur).
 *
 *   npx tsx scripts/sync-fiches-styles.ts [dossier des styles]
 *
 * Dossier par défaut : celui du plugin installé (~/.claude/plugins/marketplaces/lemolab/styles).
 * Seuls les 99 styles du catalogue (formats/lemo-styles.json) sont copiés. Ré-exécutable.
 */
import "dotenv/config"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
import { sql } from "drizzle-orm"
import { db, fichesStyles } from "../src/db"
import { STYLES_LEMO } from "../src/lib/styles-lemo"

const dossier = process.argv[2] ?? path.join(homedir(), ".claude", "plugins", "marketplaces", "lemolab", "styles")
if (!existsSync(dossier)) throw new Error(`Dossier introuvable : ${dossier}`)

async function main() {
const lignes = STYLES_LEMO.filter((s) => s.source === "lemo").map((s) => {
  const f = path.join(dossier, s.slug, "STYLE.md")
  if (!existsSync(f)) throw new Error(`Fiche absente : ${f}`)
  return { slug: s.slug, contenu: readFileSync(f, "utf8"), majLe: new Date() }
})

for (let i = 0; i < lignes.length; i += 20) {
  await db.insert(fichesStyles).values(lignes.slice(i, i + 20))
    .onConflictDoUpdate({ target: fichesStyles.slug, set: { contenu: sql`excluded.contenu`, majLe: sql`excluded.maj_le` } })
}
console.log(`${lignes.length} fiches de style copiées depuis ${dossier}.`)
}

main().catch((e) => { console.error(e); process.exit(1) })
