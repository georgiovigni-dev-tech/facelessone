/**
 * Met en ligne, sur R2 sous « kit/ », tout ce dont la page écrite par l'agent de l'utilisateur
 * peut avoir besoin : la boîte à outils (faceless/kit/*.js), les polices, avatars, mannequins 3D,
 * textures et HDRI (assets/…), et les pages modèles des formats. Rien n'est à installer chez
 * l'utilisateur : la page charge ces fichiers depuis R2, comme le serveur de rendu.
 *
 * Même arborescence qu'ici : le chemin local X devient <R2_PUBLIC_URL>/kit/X.
 * Les chemins absolus des fichiers (« /assets/… », « /faceless/… ») sont réécrits vers R2,
 * et three.js est servi par jsDelivr à la version installée ici.
 *
 *   npx tsx scripts/sync-kit.ts           (envoie ce qui a changé)
 *   npx tsx scripts/sync-kit.ts --tout    (renvoie tout)
 */
import "dotenv/config"
import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { deposerSurR2, reglagesR2 } from "../src/lib/r2"
import { MODELES } from "../src/lib/kit"

const RACINE = path.resolve(__dirname, "..")
const DOSSIERS_ASSETS = ["fonts", "avatars", "3d", "ual", "textures", "hdris", "geo"]

const TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8",
  ".json": "application/json", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
  ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".hdr": "application/octet-stream", ".exr": "application/octet-stream",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".bin": "application/octet-stream", ".fbx": "application/octet-stream",
}

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((n) => {
    const p = path.join(dossier, n)
    return statSync(p).isDirectory() ? fichiers(p) : [p]
  })
}

async function main() {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
  const base = `${r2.r2.urlPublique}/kit`
  const versionThree = JSON.parse(readFileSync(path.join(RACINE, "node_modules/three/package.json"), "utf8")).version as string
  const three = `https://cdn.jsdelivr.net/npm/three@${versionThree}`
  const tout = process.argv.includes("--tout")

  /** Réécrit les chemins absolus locaux vers R2 et three.js vers jsDelivr. */
  const enLigne = (texte: string) => texte
    .replaceAll("/node_modules/three/build/three.module.js", `${three}/build/three.module.js`)
    .replaceAll("/node_modules/three/examples/jsm/", `${three}/examples/jsm/`)
    .replace(/(["'`(])\/(assets|faceless)\//g, `$1${base}/$2/`)

  const envois: { cle: string; corps: Buffer; type: string }[] = []
  for (const f of readdirSync(path.join(RACINE, "faceless/kit")).filter((n) => n.endsWith(".js"))) {
    envois.push({ cle: `kit/faceless/kit/${f}`, corps: Buffer.from(enLigne(readFileSync(path.join(RACINE, "faceless/kit", f), "utf8"))), type: TYPES[".js"] })
  }
  for (const d of DOSSIERS_ASSETS) {
    for (const p of fichiers(path.join(RACINE, "assets", d))) {
      const rel = path.relative(RACINE, p).split(path.sep).join("/")
      const ext = path.extname(p).toLowerCase()
      if (!TYPES[ext]) { console.log(`ignoré (type inconnu) : ${rel}`); continue }
      const brut = readFileSync(p)
      envois.push({ cle: `kit/${rel}`, corps: ext === ".json" || ext === ".gltf" ? Buffer.from(enLigne(brut.toString("utf8"))) : brut, type: TYPES[ext] })
    }
  }
  for (const [format, source] of Object.entries(MODELES)) {
    envois.push({ cle: `kit/modeles/${format}.html`, corps: Buffer.from(enLigne(readFileSync(path.join(RACINE, source), "utf8"))), type: TYPES[".html"] })
  }

  let envoyes = 0, inchanges = 0
  for (const e of envois) {
    const url = `${r2.r2.urlPublique}/${e.cle.split("/").map(encodeURIComponent).join("/")}`
    // Un moteur modifié peut garder la même taille : les .js partent toujours.
    if (!tout && e.type !== TYPES[".js"]) {
      const h = await fetch(url, { method: "HEAD" }).catch(() => null)
      if (h?.ok && Number(h.headers.get("content-length")) === e.corps.length) { inchanges++; continue }
    }
    await deposerSurR2(r2.r2, e.cle, e.corps, e.type)
    envoyes++
  }
  const index = {
    base, three, regle: "Le chemin local X (assets/…, faceless/kit/…) est en ligne à <base>/X.",
    modeles: Object.fromEntries(Object.keys(MODELES).map((f) => [f, `${base}/modeles/${f}.html`])),
    fichiers: envois.map((e) => e.cle.slice("kit/".length)).filter((c) => !c.startsWith("modeles/")),
  }
  await deposerSurR2(r2.r2, "kit/index.json", Buffer.from(JSON.stringify(index, null, 1)), TYPES[".json"])
  console.log(`${envoyes} fichiers envoyés, ${inchanges} inchangés. Index : ${base}/index.json`)
}

main().catch((e) => { console.error(e); process.exit(1) })
