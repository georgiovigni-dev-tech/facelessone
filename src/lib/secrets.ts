import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { db, reglagesPlateforme } from "@/db"

/**
 * Les secrets de la plateforme : clés d'API des fournisseurs d'IA, clés R2.
 *
 * Posés depuis la console d'administration, rangés **chiffrés** en base, relus par le site
 * et par le worker. Le `.env` reste accepté en secours, pour qu'une installation neuve
 * démarre sans passer par l'écran.
 *
 * ⚠ Ne PAS ajouter `import "server-only"` : ce fichier est partagé avec le worker, qui est
 * un process Node ordinaire. Il ne doit jamais être importé par un composant client.
 *
 * Chiffrement : AES-256-GCM, clé dérivée de AUTH_SECRET par scrypt. Un accès en lecture à
 * la base ne suffit donc pas à sortir les clés — il faut aussi AUTH_SECRET.
 */

const SEL = "faceless-one/secrets/v1"

function cleDeChiffrement() {
  const s = process.env.AUTH_SECRET
  if (!s) throw new Error("AUTH_SECRET manquant : impossible de chiffrer les clés.")
  return scryptSync(s, SEL, 32)
}

/** « v1:<iv>:<étiquette>:<secret> », tout en base64. */
export function chiffrer(clair: string) {
  const iv = randomBytes(12)
  const c = createCipheriv("aes-256-gcm", cleDeChiffrement(), iv)
  const secret = Buffer.concat([c.update(clair, "utf8"), c.final()])
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), secret.toString("base64")].join(":")
}

export function dechiffrer(range: string) {
  const [version, iv, etiquette, secret] = range.split(":")
  if (version !== "v1" || !iv || !etiquette || !secret) throw new Error("Valeur chiffrée illisible.")
  const d = createDecipheriv("aes-256-gcm", cleDeChiffrement(), Buffer.from(iv, "base64"))
  d.setAuthTag(Buffer.from(etiquette, "base64"))
  return Buffer.concat([d.update(Buffer.from(secret, "base64")), d.final()]).toString("utf8")
}

/* ---------------- Lecture ---------------- */

/**
 * Un cache court, parce que le worker relit les mêmes clés à chaque travail et que la base
 * est à ~195 ms. Dix secondes : assez pour ne pas repayer la requête, assez court pour
 * qu'une clé changée dans la console soit prise au travail suivant.
 */
const CACHE_MS = 10_000
let cache: { le: number; valeurs: Map<string, string> } | null = null

export function oublierSecrets() { cache = null }

async function tous() {
  if (cache && Date.now() - cache.le < CACHE_MS) return cache.valeurs
  const lignes = await db.select({ cle: reglagesPlateforme.cle, valeur: reglagesPlateforme.valeur })
    .from(reglagesPlateforme)
  const valeurs = new Map<string, string>()
  for (const l of lignes) {
    try { valeurs.set(l.cle, dechiffrer(l.valeur)) } catch { /* clé illisible : on l'ignore */ }
  }
  cache = { le: Date.now(), valeurs }
  return valeurs
}

/**
 * La valeur d'un secret : la base d'abord, le `.env` en secours.
 *
 * La base gagne volontairement : la console est l'endroit où on pose les clés, et une
 * variable oubliée dans le `.env` ne doit pas écraser ce qu'on vient d'y saisir.
 */
export async function secret(cle: string): Promise<string | null> {
  const v = (await tous()).get(cle)
  if (v) return v
  const env = process.env[cle]
  return env && env.trim() ? env.trim() : null
}

/** Plusieurs secrets d'un coup : une seule requête, utile au démarrage du worker. */
export async function secrets<C extends string>(...cles: C[]): Promise<Record<C, string | null>> {
  const base = await tous()
  const r = {} as Record<C, string | null>
  for (const c of cles) {
    const v = base.get(c) ?? process.env[c]
    r[c] = v && v.trim() ? v.trim() : null
  }
  return r
}

/* ---------------- Écriture (console d'administration) ---------------- */

export type EtatSecret = {
  cle: string
  /** Posé ou non, quelle que soit la source. */
  pose: boolean
  /** « base » (saisi dans la console) ou « env » (variable d'environnement) ou null. */
  source: "base" | "env" | null
  /** Les 4 derniers caractères, pour reconnaître la clé sans la montrer. */
  fin: string | null
  majLe: Date | null
}

/** Jamais la valeur : seulement de quoi dire « c'est posé, et c'est bien celle-là ». */
export async function etatDesSecrets(cles: string[]): Promise<Record<string, EtatSecret>> {
  const lignes = cles.length
    ? await db.select({ cle: reglagesPlateforme.cle, fin: reglagesPlateforme.fin, majLe: reglagesPlateforme.majLe })
        .from(reglagesPlateforme).where(inArray(reglagesPlateforme.cle, cles))
    : []
  const parCle = new Map(lignes.map((l) => [l.cle, l]))
  const r: Record<string, EtatSecret> = {}
  for (const cle of cles) {
    const l = parCle.get(cle)
    const env = process.env[cle]?.trim()
    r[cle] = l
      ? { cle, pose: true, source: "base", fin: l.fin, majLe: l.majLe }
      : env
        ? { cle, pose: true, source: "env", fin: env.slice(-4), majLe: null }
        : { cle, pose: false, source: null, fin: null, majLe: null }
  }
  return r
}

export async function poserSecret(cle: string, valeur: string, parQui: string | null) {
  const v = valeur.trim()
  if (!v) return effacerSecret(cle)
  await db.insert(reglagesPlateforme)
    .values({ cle, valeur: chiffrer(v), fin: v.slice(-4), majPar: parQui, majLe: new Date() })
    .onConflictDoUpdate({
      target: reglagesPlateforme.cle,
      set: { valeur: chiffrer(v), fin: v.slice(-4), majPar: parQui, majLe: new Date() },
    })
  oublierSecrets()
}

export async function effacerSecret(cle: string) {
  await db.delete(reglagesPlateforme).where(eq(reglagesPlateforme.cle, cle))
  oublierSecrets()
}
