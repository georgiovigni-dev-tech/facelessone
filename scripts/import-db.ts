/* eslint-disable @typescript-eslint/no-explicit-any -- lit les anciens JSON du studio, sans schéma */
/**
 * Importe les chaînes, formats, projets et vidéos actuels (fichiers JSON du studio) dans Neon.
 * Usage : npx tsx scripts/import-db.ts            (ré-exécutable : met à jour sans doublon)
 * Le compte admin est créé avec FO_ADMIN_EMAIL / FO_ADMIN_PASSWORD (.env).
 */
import "dotenv/config"
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { eq } from "drizzle-orm"
import { db, comptes, chaines, formats, projets, videos } from "../src/db"
import { hacherMotDePasse } from "../src/lib/password"

const RACINE = path.resolve(__dirname, "..")
const lire = (p: string) => JSON.parse(fs.readFileSync(path.join(RACINE, p), "utf8"))
const lireTexte = (p?: string) => (p && fs.existsSync(path.join(RACINE, p)) ? fs.readFileSync(path.join(RACINE, p), "utf8") : null)

function sonde(fichier: string) {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries",
      "stream=width,height:format=duration", "-of", "json", fichier], { encoding: "utf8" })
    const j = JSON.parse(out)
    return { duree: Number(j.format?.duration) || null, l: j.streams?.[0]?.width ?? null, h: j.streams?.[0]?.height ?? null }
  } catch { return { duree: null, l: null, h: null } }
}

async function main() {
  const email = process.env.FO_ADMIN_EMAIL, mdp = process.env.FO_ADMIN_PASSWORD
  if (!email || !mdp) throw new Error("FO_ADMIN_EMAIL et FO_ADMIN_PASSWORD requis dans .env")

  // 1. Compte admin
  let [compte] = await db.select().from(comptes).where(eq(comptes.email, email))
  if (!compte) {
    ;[compte] = await db.insert(comptes).values({ email, nom: "Créateur Faceless One", motDePasse: hacherMotDePasse(mdp), role: "admin" }).returning()
    console.log("compte créé :", email)
  }

  // 2. Chaînes + 3. formats
  const C = lire("formats/chaines.json") as Record<string, any>
  const F = lire("formats/formats.json") as Record<string, any>
  const idFormat: Record<string, string> = {}, idChaine: Record<string, string> = {}
  for (const [slug, c] of Object.entries(C)) {
    const val = {
      compteId: compte.id, slug, nom: c.nom, lettre: c.lettre, accroche: c.accroche, youtube: c.youtube,
      couleurs: c.couleurs ?? [], dossierReferences: c.references, regles: lireTexte(c.regles), exemple: c.exemple, image: c.image,
    }
    const [ch] = await db.insert(chaines).values(val)
      .onConflictDoUpdate({ target: [chaines.compteId, chaines.slug], set: val }).returning()
    idChaine[slug] = ch.id
    for (const fslug of c.formats as string[]) {
      const f = F[fslug]; if (!f) continue
      const { nom, accroche, format: technique, type, etiquette, couleur, image, regles, etapes, chaine: _c, ...options } = f
      const v = { chaineId: ch.id, slug: fslug, nom, accroche, technique, type, etiquette, couleur, image, regles: lireTexte(regles), etapes: etapes ?? [], options }
      const [fo] = await db.insert(formats).values(v)
        .onConflictDoUpdate({ target: [formats.chaineId, formats.slug], set: v }).returning()
      idFormat[fslug] = fo.id
    }
    console.log(`chaîne ${c.nom} : ${c.formats.length} formats`)
  }

  // 4. Projets
  const idProjet: Record<string, string> = {}
  for (const dossier of fs.readdirSync(path.join(RACINE, "projets"))) {
    const p = path.join("projets", dossier, "projet.json")
    if (!fs.existsSync(path.join(RACINE, p))) continue
    const j = lire(p)
    const sortie = fs.existsSync(path.join(RACINE, "sorties", `${dossier}.mp4`))
    const statut = j.etapes?.publie ? "publie" : sortie ? "monte" : "en-cours"
    const v = {
      compteId: compte.id, chaineId: idChaine[j.chaine] ?? null, formatId: idFormat[j.format] ?? null, dossier,
      titre: j.titre ?? dossier, notes: j.notes ?? null, reglages: j.reglages ?? {}, etapes: j.etapes ?? {}, statut,
      creeLe: j.cree ? new Date(j.cree) : new Date(), majLe: new Date(),
    }
    const [pr] = await db.insert(projets).values(v)
      .onConflictDoUpdate({ target: [projets.compteId, projets.dossier], set: v }).returning()
    idProjet[dossier] = pr.id
  }
  console.log("projets :", Object.keys(idProjet).length)

  // 5. Vidéos (sorties/*.mp4)
  let n = 0
  for (const fichier of fs.readdirSync(path.join(RACINE, "sorties")).filter((f) => f.endsWith(".mp4"))) {
    const abs = path.join(RACINE, "sorties", fichier)
    const nomBase = fichier.replace(/\.mp4$/, ""), s = sonde(abs)
    const [pr] = idProjet[nomBase] ? await db.select().from(projets).where(eq(projets.id, idProjet[nomBase])) : []
    const v = {
      compteId: compte.id, projetId: pr?.id ?? null, fichier, titre: pr?.titre ?? nomBase,
      dureeS: s.duree, largeur: s.l, hauteur: s.h, taille: fs.statSync(abs).size,
      statut: pr?.statut === "publie" ? "publiee" : "montee", creeLe: fs.statSync(abs).mtime,
    }
    await db.insert(videos).values(v).onConflictDoUpdate({ target: [videos.compteId, videos.fichier], set: v })
    n++
  }
  console.log("vidéos :", n)
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1) })
