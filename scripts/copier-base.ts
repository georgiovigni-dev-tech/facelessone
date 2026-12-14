/**
 * Copie TOUTES les données d'une base Neon vers une autre (changement de région).
 *
 *   CIBLE_URL="postgresql://…" npx tsx scripts/copier-base.ts          → essai à blanc
 *   CIBLE_URL="postgresql://…" npx tsx scripts/copier-base.ts --ecrire → copie pour de vrai
 *
 * Ne touche JAMAIS à la source : lecture seule. La cible doit avoir le schéma à jour
 * (`DATABASE_URL_UNPOOLED=<cible> npx drizzle-kit migrate`) et être vide.
 */
import "dotenv/config"
import { neon } from "@neondatabase/serverless"

/** Ordre imposé par les clés étrangères : un parent avant ses enfants. */
const TABLES = [
  "comptes", "chaines", "formats", "projets", "videos", "rendus",
  "performances", "journal", "entrainements", "echantillons", "suppressions",
  "mouvements_credits", "clients_oauth", "codes_oauth", "jetons_oauth", "accords_oauth",
]

const LOT = 100

type Colonne = { column_name: string; data_type: string }

async function colonnes(sql: ReturnType<typeof neon>, table: string) {
  return await sql`
    select column_name, data_type from information_schema.columns
    where table_schema = 'public' and table_name = ${table}
    order by ordinal_position` as Colonne[]
}

async function main() {
  const ecrire = process.argv.includes("--ecrire")
  const source = process.env.DATABASE_URL
  const cible = process.env.CIBLE_URL
  if (!source) throw new Error("DATABASE_URL manquant")
  if (!cible) throw new Error("CIBLE_URL manquant")
  if (source === cible) throw new Error("La source et la cible sont identiques.")

  const src = neon(source), dst = neon(cible)
  console.log(ecrire ? "=== COPIE RÉELLE ===\n" : "=== ESSAI À BLANC (rien n'est écrit) ===\n")

  let total = 0
  for (const table of TABLES) {
    const [colSrc, colDst] = await Promise.all([colonnes(src, table), colonnes(dst, table)])
    if (!colDst.length) { console.log(`${table.padEnd(20)} absente de la cible — ignorée`); continue }

    // Seulement les colonnes présentes des deux côtés : une colonne ajoutée depuis
    // prendra sa valeur par défaut au lieu de faire échouer la copie.
    const nomsDst = new Set(colDst.map((c) => c.column_name))
    const communes = colSrc.filter((c) => nomsDst.has(c.column_name))
    const noms = communes.map((c) => c.column_name)
    const jsonb = new Set(communes.filter((c) => c.data_type === "jsonb").map((c) => c.column_name))

    const lignes = (await src.query(`select ${noms.map((n) => `"${n}"`).join(", ")} from "${table}"`)) as Record<string, unknown>[]
    const manquantes = colSrc.length - communes.length
    console.log(`${table.padEnd(20)} ${String(lignes.length).padStart(5)} ligne(s)${manquantes ? `  (${manquantes} colonne(s) absente(s) de la cible)` : ""}`)
    total += lignes.length
    if (!ecrire || !lignes.length) continue

    const [{ n: deja }] = (await dst.query(`select count(*)::int as n from "${table}"`)) as { n: number }[]
    if (deja) { console.log(`   ⚠ la cible contient déjà ${deja} ligne(s) : table sautée`); continue }

    for (let i = 0; i < lignes.length; i += LOT) {
      const lot = lignes.slice(i, i + LOT)
      const params: unknown[] = []
      const valeurs = lot.map((ligne) => {
        const place = noms.map((n) => {
          const v = ligne[n]
          params.push(jsonb.has(n) && v !== null ? JSON.stringify(v) : v)
          return jsonb.has(n) ? `$${params.length}::jsonb` : `$${params.length}`
        })
        return `(${place.join(", ")})`
      }).join(", ")
      await dst.query(
        `insert into "${table}" (${noms.map((n) => `"${n}"`).join(", ")}) values ${valeurs}`,
        params,
      )
    }
    const [{ n: apres }] = (await dst.query(`select count(*)::int as n from "${table}"`)) as { n: number }[]
    console.log(`   → ${apres} ligne(s) dans la cible`)
  }

  console.log(`\n${total} ligne(s) au total.`)
  if (!ecrire) console.log("Relance avec --ecrire pour copier pour de vrai.")
}

main().catch((e) => { console.error("ÉCHEC :", e.message ?? e); process.exitCode = 1 })
