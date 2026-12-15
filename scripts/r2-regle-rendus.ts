/**
 * Pose sur le seau R2 la règle « rendus/ effacé au bout d'un jour » : le filet de sécurité qui
 * garantit que Faceless One ne garde aucune vidéo livrée à un agent (ni page, ni morceaux).
 * Les autres règles du seau sont relues puis gardées telles quelles. Ré-exécutable.
 *
 *   npx tsx scripts/r2-regle-rendus.ts          (montre seulement ce qui serait envoyé)
 *   npx tsx scripts/r2-regle-rendus.ts --poser  (l'applique)
 */
import "dotenv/config"
import { createHash, createHmac } from "node:crypto"
import { reglagesR2 } from "../src/lib/r2"

const ID_REGLE = "faceless-rendus-24h"
const REGLE = `<Rule><ID>${ID_REGLE}</ID><Filter><Prefix>rendus/</Prefix></Filter><Status>Enabled</Status><Expiration><Days>1</Days></Expiration></Rule>`


const sha256 = (d: string) => createHash("sha256").update(d).digest("hex")
const hmac = (c: Buffer | string, d: string) => createHmac("sha256", c).update(d).digest()

async function appel(methode: "GET" | "PUT", corps = "") {
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
  const { compte, cleId, cleSecrete: secret, seau } = r2.r2
  const hote = `${compte}.r2.cloudflarestorage.com`
  const maintenant = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""), jour = maintenant.slice(0, 8)
  const empreinte = sha256(corps)
  const entetes: Record<string, string> = { host: hote, "x-amz-content-sha256": empreinte, "x-amz-date": maintenant }
  if (methode === "PUT") {
    entetes["content-md5"] = createHash("md5").update(corps).digest("base64")
    entetes["content-type"] = "application/xml"
  }
  const noms = Object.keys(entetes).sort()
  const canonique = [methode, `/${seau}`, "lifecycle=", noms.map((n) => `${n}:${entetes[n]}\n`).join(""), noms.join(";"), empreinte].join("\n")
  const portee = `${jour}/auto/s3/aws4_request`
  const signature = createHmac("sha256", hmac(hmac(hmac(hmac(`AWS4${secret}`, jour), "auto"), "s3"), "aws4_request"))
    .update(["AWS4-HMAC-SHA256", maintenant, portee, sha256(canonique)].join("\n")).digest("hex")
  const r = await fetch(`https://${hote}/${seau}?lifecycle`, {
    method: methode,
    headers: { ...entetes, authorization: `AWS4-HMAC-SHA256 Credential=${cleId}/${portee}, SignedHeaders=${noms.join(";")}, Signature=${signature}` },
    body: methode === "PUT" ? corps : undefined,
  })
  return { statut: r.status, texte: await r.text() }
}

async function main() {
  const actuel = await appel("GET")
  if (actuel.statut !== 200 && actuel.statut !== 404) throw new Error(`Lecture des règles refusée (HTTP ${actuel.statut}) : ${actuel.texte.slice(0, 300)}`)
  const xml = actuel.statut === 200 ? actuel.texte : ""
  console.log("Règles actuelles :", xml || "(aucune)")
  if (xml.includes(`<ID>${ID_REGLE}</ID>`)) return console.log("La règle est déjà posée. Rien à faire.")
  const nouveau = xml.includes("</LifecycleConfiguration>")
    ? xml.replace(/^<\?xml[^>]*\?>\s*/, "").replace("</LifecycleConfiguration>", `${REGLE}</LifecycleConfiguration>`)
    : `<LifecycleConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/">${REGLE}</LifecycleConfiguration>`
  console.log("À envoyer :", nouveau)
  if (!process.argv.includes("--poser")) return console.log("Rien envoyé (ajoutez --poser pour appliquer).")
  const r = await appel("PUT", nouveau)
  if (r.statut !== 200) throw new Error(`Pose refusée (HTTP ${r.statut}) : ${r.texte.slice(0, 300)}`)
  console.log("Règle posée : tout ce qui est sous rendus/ est effacé au bout d'un jour.")
}

main().catch((e) => { console.error(e); process.exit(1) })
