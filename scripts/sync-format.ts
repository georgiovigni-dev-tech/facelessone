/* eslint-disable @typescript-eslint/no-explicit-any -- lit les JSON du catalogue, sans schéma */
/**
 * Synchronise UN format du catalogue (formats/formats.json + son markdown) vers Neon,
 * pour tous les comptes qui possèdent la chaîne concernée.
 * Ne touche ni aux projets, ni aux vidéos, ni aux autres formats.
 *
 *   npx tsx scripts/sync-format.ts <slug-du-format>
 */
import "dotenv/config"
import fs from "node:fs"
import path from "node:path"
import { and, eq } from "drizzle-orm"
import { db, chaines, formats } from "../src/db"

const RACINE = path.resolve(__dirname, "..")
const lire = (p: string) => JSON.parse(fs.readFileSync(path.join(RACINE, p), "utf8"))
const lireTexte = (p?: string) => (p && fs.existsSync(path.join(RACINE, p)) ? fs.readFileSync(path.join(RACINE, p), "utf8") : null)

async function main() {
  const slug = process.argv[2]
  if (!slug) throw new Error("Usage : npx tsx scripts/sync-format.ts <slug-du-format>")

  const F = lire("formats/formats.json") as Record<string, any>
  const f = F[slug]
  if (!f) throw new Error(`Format « ${slug} » absent de formats/formats.json`)

  const C = lire("formats/chaines.json") as Record<string, any>
  const slugChaine: string = f.chaine ?? Object.entries(C).find(([, c]: any) => c.formats?.includes(slug))?.[0]
  if (!slugChaine) throw new Error(`Aucune chaîne ne déclare le format « ${slug} » dans chaines.json`)

  const { nom, accroche, format: technique, type, etiquette, couleur, image, regles, etapes, chaine: _c, ...options } = f
  const regleTexte = lireTexte(regles)
  if (regles && !regleTexte) throw new Error(`Fichier de règles introuvable : ${regles}`)

  const cibles = await db.select().from(chaines).where(eq(chaines.slug, slugChaine))
  if (!cibles.length) {
    console.log(`Aucune chaîne « ${slugChaine} » en base. Rien à faire.`)
    return
  }

  for (const ch of cibles) {
    const v = {
      chaineId: ch.id, slug, nom, accroche, technique, type, etiquette, couleur, image,
      regles: regleTexte, etapes: etapes ?? [], options,
    }
    const avant = await db.select({ id: formats.id }).from(formats)
      .where(and(eq(formats.chaineId, ch.id), eq(formats.slug, slug)))
    await db.insert(formats).values(v)
      .onConflictDoUpdate({ target: [formats.chaineId, formats.slug], set: v })
    console.log(`${avant.length ? "mis à jour" : "ajouté"} : ${slug} → chaîne ${ch.slug} (compte ${ch.compteId})`)
  }
}

// Pas de process.exit(0) : il coupe la connexion Neon avant sa fermeture et fait râler libuv
// (« Assertion failed: !(handle->flags & UV_HANDLE_CLOSING) »). On laisse Node sortir seul.
main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
