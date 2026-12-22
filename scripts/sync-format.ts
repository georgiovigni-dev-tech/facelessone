/* eslint-disable @typescript-eslint/no-explicit-any -- lit les JSON du catalogue, sans schéma */
/**
 * Synchronise UN format du catalogue (formats/formats.json + son markdown) vers Neon,
 * pour tous les comptes qui possèdent la chaîne concernée.
 * Ne touche ni aux projets, ni aux vidéos, ni aux autres formats.
 *
 *   npx tsx scripts/sync-format.ts <slug-du-format>
 *   npx tsx scripts/sync-format.ts tous            (tous les formats du catalogue)
 *   npx tsx scripts/sync-format.ts <slug> --voir   (montre comment il sera monté, sans rien écrire)
 *
 * Ajouter un format : docs/ajouter-un-format.md
 */
import "dotenv/config"
import fs from "node:fs"
import path from "node:path"
import { and, eq } from "drizzle-orm"
import { db, chaines, formats } from "../src/db"
import { allurePour, montageDuFormat, montageSchema, scenesDuFormat } from "../src/lib/montage-format"

const RACINE = path.resolve(__dirname, "..")
const lire = (p: string) => JSON.parse(fs.readFileSync(path.join(RACINE, p), "utf8"))
const lireTexte = (p?: string) => (p && fs.existsSync(path.join(RACINE, p)) ? fs.readFileSync(path.join(RACINE, p), "utf8") : null)

/** Vérifie le profil de montage et dit en clair comment ce format sera fabriqué. */
function montrerMontage(slug: string, technique: string | undefined, options: Record<string, unknown>) {
  if (options.montage) {
    const v = montageSchema.safeParse(options.montage)
    if (!v.success) throw new Error(`« montage » de ${slug} : ${v.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`)
  }
  const m = montageDuFormat({ slug, technique, options })
  const deduit = options.montage ? "" : " (déduit : pas de champ « montage »)"
  console.log(m.moteur === "motion"
    ? `  montage : plan de scènes${deduit}, style par défaut « ${allurePour(m).nom} », scènes ${scenesDuFormat(m).join(", ")}`
    : m.moteur === "blocs" ? `  montage : personnages en blocs${deduit}` : `  montage : page écrite par l'agent${deduit}${m.pourquoi ? ` — ${m.pourquoi}` : ""}`)
}

async function synchroniser(slug: string, voir: boolean) {

  const F = lire("formats/formats.json") as Record<string, any>
  const f = F[slug]
  if (!f) throw new Error(`Format « ${slug} » absent de formats/formats.json`)

  const C = lire("formats/chaines.json") as Record<string, any>
  const slugChaine: string = f.chaine ?? Object.entries(C).find(([, c]: any) => c.formats?.includes(slug))?.[0]
  if (!slugChaine) throw new Error(`Aucune chaîne ne déclare le format « ${slug} » dans chaines.json`)

  const { nom, accroche, format: technique, type, etiquette, couleur, image, regles, etapes, chaine: _c, ...options } = f
  const regleTexte = lireTexte(regles)
  if (regles && !regleTexte) throw new Error(`Fichier de règles introuvable : ${regles}`)

  montrerMontage(slug, technique, options)
  if (voir) return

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

async function main() {
  const [slug, option] = process.argv.slice(2)
  if (!slug) throw new Error("Usage : npx tsx scripts/sync-format.ts <slug-du-format | tous> [--voir]")
  const liste = slug === "tous" ? Object.entries(lire("formats/formats.json") as Record<string, any>).filter(([, f]) => f && typeof f === "object" && f.nom).map(([s]) => s) : [slug]
  for (const s of liste) {
    if (option === "--voir") console.log(s)
    await synchroniser(s, option === "--voir")
  }
}

// Pas de process.exit(0) : il coupe la connexion Neon avant sa fermeture et fait râler libuv
// (« Assertion failed: !(handle->flags & UV_HANDLE_CLOSING) »). On laisse Node sortir seul.
main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
