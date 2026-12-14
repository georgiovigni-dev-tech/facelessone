import "server-only"
import { Redis } from "@upstash/redis"
import { Ratelimit } from "@upstash/ratelimit"
import { secrets } from "@/lib/secrets"
import { noter } from "@/lib/journal"

/**
 * Limites anti-abus, comptées dans Redis (Upstash).
 *
 * Deux limites, comme les grandes API (GitHub, Stripe, OpenAI) :
 * - appels au serveur MCP : fenêtre glissante d'une minute par compte ;
 * - vidéos lancées : plafond par compte et par jour (remise à zéro à minuit UTC).
 *
 * Un dépassement est refusé et signalé dans /admin/activite (au plus une fois toutes les
 * 10 minutes pour les appels, une fois par jour pour les vidéos, pour ne pas noyer le journal).
 * Le refus suit les normes : HTTP 429 (RFC 6585) avec l'en-tête Retry-After
 * (RFC 9110) et les en-têtes RateLimit-* (brouillon IETF « RateLimit header fields »).
 *
 * Jamais limités : le super administrateur (rôle admin) et les comptes « Illimité »
 * (case réglée dans /admin/utilisateurs). Les deux chiffres se changent dans /admin/cles.
 * Sans Redis configuré, rien n'est bloqué : une panne du compteur ne coupe pas le service.
 */

export const CLE_LIMITE_APPELS = "LIMITE_APPELS_MINUTE"
export const CLE_LIMITE_VIDEOS = "LIMITE_VIDEOS_JOUR"
export const LIMITES_PAR_DEFAUT = { appelsMinute: 60, videosJour: 10 }

type CompteLimite = { id: string; role: string; illimite?: boolean | null }

export const estExempte = (c: CompteLimite) => c.role === "admin" || Boolean(c.illimite)

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null

const entier = (v: string | null, defaut: number) => {
  const n = Number.parseInt(v ?? "", 10)
  return Number.isFinite(n) && n > 0 ? n : defaut
}

export async function lireLimites() {
  const s = await secrets(CLE_LIMITE_APPELS, CLE_LIMITE_VIDEOS)
  return {
    appelsMinute: entier(s[CLE_LIMITE_APPELS], LIMITES_PAR_DEFAUT.appelsMinute),
    videosJour: entier(s[CLE_LIMITE_VIDEOS], LIMITES_PAR_DEFAUT.videosJour),
  }
}

export type Verdict =
  | { ok: true; entetes: Record<string, string> }
  | { ok: false; entetes: Record<string, string>; reessayerDans: number; limite: number }

const PASSE: Verdict = { ok: true, entetes: {} }

// Un limiteur par valeur de limite : le chiffre peut changer dans /admin/cles.
const limiteurs = new Map<number, Ratelimit>()
function limiteurAppels(max: number) {
  let l = limiteurs.get(max)
  if (!l && redis) {
    l = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(max, "1 m"), prefix: "fo:mcp", analytics: false })
    limiteurs.set(max, l)
  }
  return l
}

function entetes(limite: number, reste: number, resetMs: number) {
  const secondes = Math.max(0, Math.ceil((resetMs - Date.now()) / 1000))
  return {
    "RateLimit-Limit": String(limite),
    "RateLimit-Remaining": String(Math.max(0, reste)),
    "RateLimit-Reset": String(secondes),
  }
}

/** Note le dépassement dans le journal, une seule fois par période (verrou Redis). */
async function signaler(compteId: string, quoi: "appels" | "videos", libelle: string, periodeS: number) {
  try {
    const premier = await redis!.set(`fo:signale:${quoi}:${compteId}`, 1, { nx: true, ex: periodeS })
    if (premier) await noter(compteId, "limite.depassee", { nom: libelle, limite: quoi }, { source: "agent" })
  } catch {}
}

/** Un appel au serveur MCP. */
export async function verifierAppelMcp(compte: CompteLimite): Promise<Verdict> {
  if (estExempte(compte) || !redis) return PASSE
  try {
    const { appelsMinute } = await lireLimites()
    const l = limiteurAppels(appelsMinute)
    if (!l) return PASSE
    const r = await l.limit(compte.id)
    // Au premier appel d'une fenêtre, la bibliothèque peut renvoyer un délai vide : pas d'en-têtes.
    if (r.success && r.reset <= Date.now()) return PASSE
    const e = entetes(r.limit, r.remaining, r.reset)
    if (r.success) return { ok: true, entetes: e }
    const attente = Math.max(1, Number(e["RateLimit-Reset"]))
    await signaler(compte.id, "appels", `${r.limit} appels MCP par minute`, 600)
    return { ok: false, entetes: { ...e, "Retry-After": String(attente) }, reessayerDans: attente, limite: r.limit }
  } catch {
    return PASSE
  }
}

/** Réserve une vidéo dans le quota du jour. À appeler juste avant de lancer un rendu. */
export async function reserverVideo(compte: CompteLimite): Promise<Verdict> {
  if (estExempte(compte) || !redis) return PASSE
  try {
    const { videosJour } = await lireLimites()
    const maintenant = new Date()
    const jour = maintenant.toISOString().slice(0, 10)
    const minuit = Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate() + 1)
    const cle = `fo:videos:${compte.id}:${jour}`
    const n = await redis.incr(cle)
    if (n === 1) await redis.expire(cle, 2 * 24 * 3600)
    const e = entetes(videosJour, videosJour - n, minuit)
    if (n <= videosJour) return { ok: true, entetes: e }
    await redis.decr(cle)
    await signaler(compte.id, "videos", `${videosJour} vidéos par jour`, Math.max(60, Math.ceil((minuit - Date.now()) / 1000)))
    const attente = Math.max(1, Number(e["RateLimit-Reset"]))
    return { ok: false, entetes: { ...e, "RateLimit-Remaining": "0", "Retry-After": String(attente) }, reessayerDans: attente, limite: videosJour }
  } catch {
    return PASSE
  }
}

/** Rend une vidéo au quota quand le lancement échoue juste après la réservation. */
export async function rendreVideo(compte: CompteLimite) {
  if (estExempte(compte) || !redis) return
  try {
    await redis.decr(`fo:videos:${compte.id}:${new Date().toISOString().slice(0, 10)}`)
  } catch {}
}

/** « dans 3 h 12 min », « dans 45 s ». */
export function delaiLisible(secondes: number) {
  if (secondes < 60) return `dans ${secondes} s`
  const h = Math.floor(secondes / 3600)
  const m = Math.ceil((secondes % 3600) / 60)
  return h ? `dans ${h} h ${String(m).padStart(2, "0")} min` : `dans ${m} min`
}
