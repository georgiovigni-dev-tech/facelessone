import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Vérification humaine (Cloudflare Turnstile) des formulaires de connexion et d'inscription.
 * Le navigateur obtient un jeton de Cloudflare ; /api/humain le fait valider par Cloudflare
 * puis pose un cookie signé, valable 30 minutes. La création d'un compte Faceless One
 * (src/lib/session.ts) exige ce cookie : un robot qui ouvre un compte Clerk sans passer la
 * vérification n'obtient pas de compte chez nous. Sans clé Turnstile posée, tout passe.
 */
export const COOKIE_HUMAIN = "fo_humain"
export const DUREE_HUMAIN_S = 30 * 60

export const verificationActive = () => !!process.env.TURNSTILE_SECRET_KEY

/** Demande à Cloudflare si le jeton est valable (une seule utilisation). */
export async function jetonValide(jeton: string, ip: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true
  const corps = new URLSearchParams({ secret, response: jeton })
  if (ip) corps.set("remoteip", ip)
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: corps })
    const j = await r.json() as { success?: boolean }
    return j.success === true
  } catch { return false }
}

const signer = (expire: number) => createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`humain:${expire}`).digest("base64url")

export function valeurCookie() {
  const expire = Math.floor(Date.now() / 1000) + DUREE_HUMAIN_S
  return `${expire}.${signer(expire)}`
}

export function cookieValide(valeur: string | undefined) {
  if (!verificationActive()) return true
  if (!valeur) return false
  const [e, sig] = valeur.split(".")
  const expire = Number(e)
  if (!Number.isFinite(expire) || expire < Date.now() / 1000 || !sig) return false
  const a = Buffer.from(sig), b = Buffer.from(signer(expire))
  return a.length === b.length && timingSafeEqual(a, b)
}
