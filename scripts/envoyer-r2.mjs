/**
 * Envoie un fichier sur Cloudflare R2 (API S3), sans aucune dépendance.
 *
 *   node --env-file=.env scripts/envoyer-r2.mjs <fichier local> <chemin/dans/le/bucket>
 *
 * Les clés viennent du .env du projet (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
 * R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL) et ne sont jamais affichées.
 * Écrit l'URL publique du fichier sur la sortie standard.
 *
 * Pourquoi écrit à la main : le projet n'a pas de client S3 et n'a pas besoin d'en
 * installer un pour poser quelques images. Signature AWS Version 4, en une page.
 */
import { createHash, createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"

const [fichier, cible] = process.argv.slice(2)
if (!fichier || !cible) {
  console.error("usage : node --env-file=.env scripts/envoyer-r2.mjs <fichier> <chemin/dans/le/bucket>")
  process.exit(1)
}

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env
for (const [nom, v] of Object.entries({ R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL })) {
  if (!v) { console.error(`${nom} manquant dans .env`); process.exit(1) }
}

const TYPES = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".json": "application/json" }
const corps = readFileSync(fichier)
const type = TYPES[path.extname(fichier).toLowerCase()] ?? "application/octet-stream"

const hote = `${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
const chemin = `/${R2_BUCKET}/${cible.split("/").map(encodeURIComponent).join("/")}`
const sha = (x) => createHash("sha256").update(x).digest("hex")
const hmac = (cle, x) => createHmac("sha256", cle).update(x).digest()

const maintenant = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")
const jour = maintenant.slice(0, 8)
const empreinteCorps = sha(corps)

const entetes = { host: hote, "content-type": type, "x-amz-content-sha256": empreinteCorps, "x-amz-date": maintenant }
const signes = Object.keys(entetes).sort()
const canonique = [
  "PUT", chemin, "",
  ...signes.map((k) => `${k}:${entetes[k]}`), "",
  signes.join(";"), empreinteCorps,
].join("\n")

const portee = `${jour}/auto/s3/aws4_request`
const aSigner = ["AWS4-HMAC-SHA256", maintenant, portee, sha(canonique)].join("\n")
const cle = ["auto", "s3", "aws4_request"].reduce((k, x) => hmac(k, x), hmac(`AWS4${R2_SECRET_ACCESS_KEY}`, jour))
const signature = createHmac("sha256", cle).update(aSigner).digest("hex")

const r = await fetch(`https://${hote}${chemin}`, {
  method: "PUT",
  headers: {
    ...entetes,
    Authorization: `AWS4-HMAC-SHA256 Credential=${R2_ACCESS_KEY_ID}/${portee}, SignedHeaders=${signes.join(";")}, Signature=${signature}`,
  },
  body: corps,
})

if (!r.ok) {
  // Le message de Cloudflare ne contient pas de clé : on peut l'afficher tel quel.
  console.error(`échec ${r.status} : ${(await r.text()).slice(0, 300)}`)
  process.exit(1)
}
console.log(`${R2_PUBLIC_URL.replace(/\/$/, "")}/${cible}`)
