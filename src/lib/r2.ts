import { createHash, createHmac } from "node:crypto"
import { secrets } from "@/lib/secrets"

/**
 * Dépôt de fichiers sur Cloudflare R2, par l'API S3.
 *
 * Signature AWS SigV4 écrite à la main : une dépendance de moins (le SDK AWS pèse plusieurs
 * mégaoctets pour cette seule requête), et ça marche pareil dans Next.js et dans le worker.
 *
 * ⚠ Pas de `server-only` : partagé avec le worker.
 */

const SERVICE = "s3"
const REGION = "auto" // R2 n'a qu'une région logique

export type ReglagesR2 = {
  compte: string
  cleId: string
  cleSecrete: string
  seau: string
  urlPublique: string
}

/** Les réglages R2, ou la liste de ce qui manque. */
export async function reglagesR2(): Promise<
  { ok: true; r2: ReglagesR2 } | { ok: false; manque: string[] }
> {
  const s = await secrets("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL")
  const manque = Object.entries(s).filter(([, v]) => !v).map(([k]) => k)
  if (manque.length) return { ok: false, manque }
  return {
    ok: true,
    r2: {
      compte: s.R2_ACCOUNT_ID!, cleId: s.R2_ACCESS_KEY_ID!, cleSecrete: s.R2_SECRET_ACCESS_KEY!,
      seau: s.R2_BUCKET!, urlPublique: s.R2_PUBLIC_URL!.replace(/\/+$/, ""),
    },
  }
}

const sha256 = (d: Buffer | string) => createHash("sha256").update(d).digest("hex")
const hmac = (c: Buffer | string, d: string) => createHmac("sha256", c).update(d).digest()

/**
 * Dépose un fichier et renvoie son URL publique.
 * `cle` est le chemin dans le seau, ex. « videos/<compte>/<nom>.mp4 ».
 */
export async function deposerSurR2(
  r2: ReglagesR2,
  cle: string,
  corps: Buffer,
  typeMime: string,
): Promise<string> {
  const hote = `${r2.compte}.r2.cloudflarestorage.com`
  // Chaque segment est encodé, mais les « / » restent des séparateurs.
  const chemin = `/${r2.seau}/${cle.split("/").map(encodeURIComponent).join("/")}`

  const maintenant = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")
  const jour = maintenant.slice(0, 8)
  const empreinte = sha256(corps)

  const entetes: Record<string, string> = {
    host: hote,
    "content-type": typeMime,
    "content-length": String(corps.length),
    "x-amz-content-sha256": empreinte,
    "x-amz-date": maintenant,
  }
  const noms = Object.keys(entetes).sort()
  const canoniques = noms.map((n) => `${n}:${entetes[n].trim()}\n`).join("")
  const signes = noms.join(";")

  const requeteCanonique = ["PUT", chemin, "", canoniques, signes, empreinte].join("\n")
  const portee = `${jour}/${REGION}/${SERVICE}/aws4_request`
  const aSigner = ["AWS4-HMAC-SHA256", maintenant, portee, sha256(requeteCanonique)].join("\n")

  const signature = createHmac(
    "sha256",
    hmac(hmac(hmac(hmac(`AWS4${r2.cleSecrete}`, jour), REGION), SERVICE), "aws4_request"),
  ).update(aSigner).digest("hex")

  const reponse = await fetch(`https://${hote}${chemin}`, {
    method: "PUT",
    headers: {
      ...entetes,
      authorization: `AWS4-HMAC-SHA256 Credential=${r2.cleId}/${portee}, SignedHeaders=${signes}, Signature=${signature}`,
    },
    body: new Uint8Array(corps),
  })

  if (!reponse.ok) {
    const details = await reponse.text().catch(() => "")
    throw new Error(`R2 a refusé le dépôt (HTTP ${reponse.status}) : ${details.slice(0, 300)}`)
  }

  return `${r2.urlPublique}/${cle.split("/").map(encodeURIComponent).join("/")}`
}

/**
 * Adresse d'envoi signée (« presigned PUT ») : quiconque la tient peut déposer CE fichier-là,
 * à CETTE clé, pendant `duree` secondes, sans connaître nos clés. Sert aux agents MCP qui
 * livrent leur vidéo : `curl -X PUT --upload-file video.mp4 "<adresse>"`.
 */
export function adresseEnvoiR2(r2: ReglagesR2, cle: string, duree = 900) {
  const hote = `${r2.compte}.r2.cloudflarestorage.com`
  const chemin = `/${r2.seau}/${cle.split("/").map(encodeURIComponent).join("/")}`
  const maintenant = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")
  const jour = maintenant.slice(0, 8)
  const portee = `${jour}/${REGION}/${SERVICE}/aws4_request`
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${r2.cleId}/${portee}`,
    "X-Amz-Date": maintenant,
    "X-Amz-Expires": String(duree),
    "X-Amz-SignedHeaders": "host",
  }
  const requete = Object.keys(params).sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join("&")
  const canonique = ["PUT", chemin, requete, `host:${hote}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n")
  const aSigner = ["AWS4-HMAC-SHA256", maintenant, portee, sha256(canonique)].join("\n")
  const signature = createHmac(
    "sha256",
    hmac(hmac(hmac(hmac(`AWS4${r2.cleSecrete}`, jour), REGION), SERVICE), "aws4_request"),
  ).update(aSigner).digest("hex")
  return {
    envoi: `https://${hote}${chemin}?${requete}&X-Amz-Signature=${signature}`,
    publique: `${r2.urlPublique}/${cle.split("/").map(encodeURIComponent).join("/")}`,
  }
}

/**
 * Efface un fichier du seau. Rend `true` s'il n'est plus là après coup — R2 répond 204
 * aussi bien pour un fichier effacé que pour un fichier qui n'existait pas, et c'est très
 * bien ainsi : on veut l'absence, pas l'événement.
 */
export async function effacerSurR2(r2: ReglagesR2, cle: string): Promise<boolean> {
  const hote = `${r2.compte}.r2.cloudflarestorage.com`
  const chemin = `/${r2.seau}/${cle.split("/").map(encodeURIComponent).join("/")}`

  const maintenant = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")
  const jour = maintenant.slice(0, 8)
  const empreinte = sha256("") // corps vide

  const entetes: Record<string, string> = {
    host: hote,
    "x-amz-content-sha256": empreinte,
    "x-amz-date": maintenant,
  }
  const noms = Object.keys(entetes).sort()
  const canoniques = noms.map((n) => `${n}:${entetes[n].trim()}\n`).join("")
  const signes = noms.join(";")

  const requeteCanonique = ["DELETE", chemin, "", canoniques, signes, empreinte].join("\n")
  const portee = `${jour}/${REGION}/${SERVICE}/aws4_request`
  const aSigner = ["AWS4-HMAC-SHA256", maintenant, portee, sha256(requeteCanonique)].join("\n")

  const signature = createHmac(
    "sha256",
    hmac(hmac(hmac(hmac(`AWS4${r2.cleSecrete}`, jour), REGION), SERVICE), "aws4_request"),
  ).update(aSigner).digest("hex")

  const reponse = await fetch(`https://${hote}${chemin}`, {
    method: "DELETE",
    headers: {
      ...entetes,
      authorization: `AWS4-HMAC-SHA256 Credential=${r2.cleId}/${portee}, SignedHeaders=${signes}, Signature=${signature}`,
    },
  })

  if (reponse.status === 204 || reponse.status === 404) return true
  const details = await reponse.text().catch(() => "")
  throw new Error(`R2 a refusé l'effacement (HTTP ${reponse.status}) : ${details.slice(0, 300)}`)
}

/** La clé d'un fichier dans le seau, à partir de son URL publique. Null si l'URL est ailleurs. */
export function cleDepuisUrl(r2: ReglagesR2, url: string): string | null {
  if (!url.startsWith(`${r2.urlPublique}/`)) return null
  return url.slice(r2.urlPublique.length + 1).split("/").map(decodeURIComponent).join("/")
}
