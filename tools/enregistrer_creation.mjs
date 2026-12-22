#!/usr/bin/env node
/**
 * Enregistre une vidéo produite hors studio pour qu'elle apparaisse dans « Mes créations ».
 * Fait ce que font creer_projet + enregistrer_video du serveur MCP, mais en local,
 * sans dépendre de la connexion MCP ni d'une clé API.
 *
 *   node tools/enregistrer_creation.mjs --chaine f360 --format <slug> \
 *        --titre "…" [--dossier slug] --video chemin.mp4 [--audio chemin.mp3] [--notes "…"]
 */
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { neon } from "@neondatabase/serverless"
import "dotenv/config"

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1"), "..")
const sql = neon(process.env.DATABASE_URL)

const A = {}
for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, "")] = process.argv[i + 1]
const requis = ["chaine", "titre", "video"]
for (const k of requis) if (!A[k]) { console.error(`--${k} est obligatoire`); process.exit(1) }

const slugify = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50)

const dossier = A.dossier || slugify(A.titre)
const video = path.resolve(A.video)
if (!fs.existsSync(video)) { console.error(`Vidéo introuvable : ${video}`); process.exit(1) }

// 1. Chaîne (et son compte propriétaire) ------------------------------------
const [ch] = await sql`
  select c.id, c.slug, c.nom, c.compte_id, co.role
  from chaines c join comptes co on co.id = c.compte_id
  where c.slug = ${A.chaine} limit 1`
if (!ch) { console.error(`Chaîne « ${A.chaine} » introuvable.`); process.exit(1) }
const compteId = ch.compte_id
const base = ch.role === "admin" ? RACINE : path.join(RACINE, "espaces", compteId)

// 2. Format : celui demandé, sinon le premier de la chaîne -------------------
const formats = A.format
  ? await sql`select id, slug, nom, etapes from formats where chaine_id = ${ch.id} and slug = ${A.format} limit 1`
  : await sql`select id, slug, nom, etapes from formats where chaine_id = ${ch.id} order by cree_le limit 1`
const f = formats[0]
if (!f) { console.error(`Aucun format pour la chaîne ${ch.slug}.`); process.exit(1) }

// 3. Projet : créé s'il n'existe pas ----------------------------------------
let [p] = await sql`select id, etapes from projets where compte_id = ${compteId} and dossier = ${dossier} limit 1`
if (!p) {
  ;[p] = await sql`
    insert into projets (compte_id, chaine_id, format_id, dossier, titre, notes)
    values (${compteId}, ${ch.id}, ${f.id}, ${dossier}, ${A.titre}, ${A.notes ?? null})
    returning id, etapes`
  await sql`insert into journal (compte_id, projet_id, type, source, donnees)
            values (${compteId}, ${p.id}, 'projet.cree', 'agent',
                    ${JSON.stringify({ dossier, titre: A.titre, chaine: ch.slug, format: f.slug })})`
  console.log(`projet créé   : ${dossier}`)
} else {
  console.log(`projet existant: ${dossier}`)
}

// 4. Fichiers à l'endroit où le studio les cherche ---------------------------
fs.mkdirSync(path.join(base, "sorties"), { recursive: true })
const dest = path.join(base, "sorties", `${dossier}.mp4`)
if (path.resolve(dest) !== video) fs.copyFileSync(video, dest)
if (A.audio && fs.existsSync(A.audio)) {
  fs.mkdirSync(path.join(base, "audio"), { recursive: true })
  const da = path.join(base, "audio", `${dossier}.mp3`)
  if (path.resolve(da) !== path.resolve(A.audio)) fs.copyFileSync(A.audio, da)
}
const dp = path.join(base, "projets", dossier)
fs.mkdirSync(dp, { recursive: true })
// Les réglages déjà choisis (style, voix, durée) restent : ce sont eux qui montent la vidéo.
const fp = path.join(dp, "projet.json")
let avant = {}
try { avant = JSON.parse(fs.readFileSync(fp, "utf8")) } catch { /* premier enregistrement */ }
fs.writeFileSync(fp, JSON.stringify(
  { ...avant, dossier, titre: A.titre, chaine: ch.slug, format: f.slug, reglages: avant.reglages ?? {}, notes: A.notes ?? avant.notes ?? null }, null, 2))

// 5. Dimensions et durée réelles du fichier ----------------------------------
const probe = (k) => {
  try {
    return execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0",
      "-show_entries", k, "-of", "csv=p=0", dest], { encoding: "utf8" }).trim().split(/[,\r\n]+/)
  } catch { return [] }
}
const [largeur, hauteur] = probe("stream=width,height").map(Number)
const duree = Number(probe("format=duration")[0]) || null

// 6. Vidéo dans la bibliothèque ---------------------------------------------
const fichier = `${dossier}.mp4`
await sql`
  insert into videos (compte_id, projet_id, fichier, titre, duree_s, largeur, hauteur, taille)
  values (${compteId}, ${p.id}, ${fichier}, ${A.titre}, ${duree}, ${largeur || null}, ${hauteur || null},
          ${fs.statSync(dest).size})
  on conflict (compte_id, fichier) do update set
    projet_id = excluded.projet_id, titre = excluded.titre, duree_s = excluded.duree_s,
    largeur = excluded.largeur, hauteur = excluded.hauteur, taille = excluded.taille`

const etapes = { ...(p.etapes ?? {}), montage: true }
await sql`update projets set etapes = ${JSON.stringify(etapes)}, statut = 'monte', maj_le = now() where id = ${p.id}`
await sql`insert into journal (compte_id, projet_id, type, source, donnees)
          values (${compteId}, ${p.id}, 'video.rendue', 'agent',
                  ${JSON.stringify({ fichier, duree_s: duree, largeur, hauteur })})`

console.log(`vidéo         : sorties/${fichier}  (${largeur}x${hauteur}, ${duree?.toFixed(1)}s)`)
console.log(`→ visible dans Mes créations, chaîne ${ch.nom}`)
