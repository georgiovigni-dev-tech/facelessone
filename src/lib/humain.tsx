import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Vérification humaine (Cloudflare Turnstile) des formulaires de connexion et d'inscription.
 * Le navigateur obtient un jeton de Cloudflare ; /api/humain le fait valider par Cloudflare
 * puis pose un cookie signé, valable 30 minutes. La création d'un compte Faceless One
 * (src/lib/session.ts) exige ce cookie : un robot qui ouvre un compte Clerk sans passer la
 * vérification n'obtient pas de compte chez nous.
 * Interrupteur dans /admin/cles (« Vérification Cloudflare »), COUPÉ par défaut : tant qu'il
 * n'est pas allumé, ou sans clé Turnstile posée, rien ne s'affiche et rien n'est exigé.
 */
export const COOKIE_HUMAIN = "fo_humain"
export const DUREE_HUMAIN_S = 30 * 60

export const CLE_VERIFICATION = "VERIFICATION_CLOUDFLARE"

/** Allumée seulement si les clés existent ET si l'admin l'a activée. */
export async function verificationActive() {
  if (!process.env.TURNSTILE_SECRET_KEY || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return false
  // Réglage lu à chaque requête (pas pendant la préparation statique de la page).
  const { connection } = await import("next/server")
  await connection()
  const { secret } = await import("@/lib/secrets")
  return (await secret(CLE_VERIFICATION)) === "oui"
}

/** Le script de Cloudflare, envoyé en tête de page dès que la vérification est allumée. */
export function ScriptCloudflare() {
  return (
    <>
      <link rel="preconnect" href="https://challenges.cloudflare.com" />
      <script async src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" />
    </>
  )
}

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
  if (!valeur) return false
  const [e, sig] = valeur.split(".")
  const expire = Number(e)
  if (!Number.isFinite(expire) || expire < Date.now() / 1000 || !sig) return false
  const a = Buffer.from(sig), b = Buffer.from(signer(expire))
  return a.length === b.length && timingSafeEqual(a, b)
}
