import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"
import { spawn } from "node:child_process"
import type { Browser } from "playwright-core"

/**
 * Outils du rendu côté serveur (docs/architecture-rendu.md §13).
 *
 * L'agent de l'utilisateur écrit la page de la vidéo ; notre serveur la photographie image par
 * image puis l'assemble. Aucune IA ici. Sur Vercel (Linux), Chromium vient de
 * @sparticuz/chromium et ffmpeg de ffmpeg-static ; en local, ceux de la machine.
 */

export const EN_LIGNE = Boolean(process.env.VERCEL) || process.platform === "linux"

/** Un navigateur sans écran, le même code partout. */
export async function lancerChromium(): Promise<Browser> {
  if (EN_LIGNE) {
    const [{ chromium }, { default: sparticuz }] = await Promise.all([import("playwright-core"), import("@sparticuz/chromium")])
    return chromium.launch({
      executablePath: await sparticuz.executablePath(),
      args: [...sparticuz.args, "--hide-scrollbars", "--disable-lcd-text", "--force-color-profile=srgb"],
    })
  }
  const { chromium } = await import("playwright")
  return chromium.launch({ args: ["--hide-scrollbars", "--disable-lcd-text", "--force-color-profile=srgb"] }) as unknown as Browser
}

export async function cheminFfmpeg(): Promise<string> {
  if (!EN_LIGNE) return "ffmpeg"
  const m = await import("ffmpeg-static")
  const p = (m.default ?? m) as unknown as string | null
  if (!p) throw new Error("ffmpeg introuvable sur le serveur (ffmpeg-static).")
  return p
}

/** Lance ffmpeg ; rend la sortie d'erreur (c'est là qu'il écrit tout). `entree` part sur stdin. */
export async function ffmpeg(args: string[], entree?: AsyncIterable<Buffer>): Promise<string> {
  const bin = await cheminFfmpeg()
  return new Promise((resoudre, rejeter) => {
    const p = spawn(bin, ["-nostdin", "-hide_banner", "-y", ...args].filter((a) => !(entree && a === "-nostdin")), { stdio: ["pipe", "ignore", "pipe"] })
    let err = ""
    p.stderr.on("data", (d) => { err = (err + d).slice(-8000) })
    p.on("error", rejeter)
    p.on("close", (code) => code === 0 ? resoudre(err) : rejeter(new Error(`ffmpeg a échoué : ${err.trim().split("\n").slice(-4).join(" · ")}`)))
    if (entree) {
      p.stdin.on("error", () => {})
      ;(async () => {
        try { for await (const b of entree) if (!p.stdin.write(b)) await new Promise((r) => p.stdin.once("drain", r)) }
        finally { p.stdin.end() }
      })().catch(rejeter)
    } else p.stdin.end()
  })
}

/** Durée d'un fichier, lue dans ce qu'écrit ffmpeg (ffprobe n'est pas livré par ffmpeg-static). */
export function dureeDepuisFfmpeg(sortie: string): number | null {
  const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(sortie)
  return m ? Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 10) / 10 : null
}

/* ---------- Jeton des routes internes ---------- */

function cle() {
  const s = process.env.AUTH_SECRET
  if (!s) throw new Error("AUTH_SECRET manquant.")
  return s
}

/** Jeton propre à un rendu : seules nos routes et notre Sandbox le connaissent. */
export function jetonRendu(renduId: string) {
  return createHmac("sha256", cle()).update(`rendu-serveur:${renduId}`).digest("hex")
}

export function jetonValide(renduId: unknown, jeton: unknown) {
  if (typeof renduId !== "string" || typeof jeton !== "string") return false
  const a = Buffer.from(jetonRendu(renduId)), b = Buffer.from(jeton)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** L'adresse du site pour s'appeler soi-même (fonctions des morceaux, retour de la Sandbox). */
export function adresseSite() {
  if (process.env.RENDU_URL_INTERNE) return process.env.RENDU_URL_INTERNE.replace(/\/+$/, "")
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "")
}

/** Le type d'un fichier de la scène, d'après son extension. */
export function typeMime(nom: string) {
  const e = nom.toLowerCase().split(".").pop() ?? ""
  return ({
    html: "text/html; charset=utf-8", htm: "text/html; charset=utf-8", js: "text/javascript", mjs: "text/javascript", css: "text/css",
    json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
    gif: "image/gif", avif: "image/avif", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
    mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm", glb: "model/gltf-binary", gltf: "model/gltf+json",
  } as Record<string, string>)[e] ?? "application/octet-stream"
}
