import "server-only"
import { eq } from "drizzle-orm"
import { db, rendus } from "@/db"
import { reglagesR2, urlDepotSignee } from "@/lib/r2"
import { avancerRendu } from "@/lib/rendus"
import { adresseSite, jetonRendu } from "./outils"
import { lireRendu } from "./finir"

/**
 * Méthode 1 (secours) : une machine Vercel Sandbox, sans limite de 300 s.
 *
 * On lui donne un petit script ; elle installe elle-même Chromium et ffmpeg, photographie tout
 * le film, dépose la vidéo sur R2 par une adresse signée (elle ne reçoit jamais nos clés), puis
 * appelle /api/rendu-serveur/fini. Chaque erreur de la Sandbox remonte par ce même retour.
 */

const MINUTES_MAX = 40 // Hobby : 45 min au plus

/**
 * Le script lancé dans la Sandbox. Écrit sans « ${ » ni accent grave : il est copié tel quel.
 * Il ne dépend que des variables d'environnement qu'on lui passe.
 */
const SCRIPT = String.raw`
import { execSync } from "node:child_process"
import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs"
const E = process.env
async function dire(corps) {
  for (let essai = 0; essai < 3; essai++) {
    try {
      const r = await fetch(E.RETOUR, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.assign({ rendu: E.RENDU, jeton: E.JETON }, corps)) })
      if (r.ok) return
    } catch {}
    await new Promise((ok) => setTimeout(ok, 2000))
  }
}
const sh = (c) => execSync(c, { stdio: "pipe", maxBuffer: 64 * 1024 * 1024 }).toString()
const ARGS = ["--hide-scrollbars", "--disable-lcd-text", "--force-color-profile=srgb"]
try {
  const N = Math.max(1, Math.round(Number(E.DUREE) * Number(E.FPS)))
  const F = Number(E.FPS), L = Number(E.LARGEUR), H = Number(E.HAUTEUR)
  sh("npm init -y")
  sh("npm i playwright@1.66.0 ffmpeg-static@5.3.0 --no-audit --no-fund")
  let lancer
  if (existsSync("/usr/bin/apt-get")) {
    sh("sudo env PATH=\"$PATH\" npx playwright install-deps chromium")
    sh("npx playwright install chromium")
    const { chromium } = await import("playwright")
    lancer = () => chromium.launch({ args: ARGS })
  } else {
    sh("npm i @sparticuz/chromium@158.0.1 --no-audit --no-fund")
    const { chromium } = await import("playwright")
    const sp = (await import("@sparticuz/chromium")).default
    lancer = async () => chromium.launch({ executablePath: await sp.executablePath(), args: sp.args.concat(ARGS) })
  }
  const ffmpeg = (await import("ffmpeg-static")).default
  await dire({ etape: "Machine de secours prête (Chromium et ffmpeg installés). Photographie de " + N + " images." })

  mkdirSync("images", { recursive: true })
  // Vraies vidéos dans la page : le même module que le rendu normal.
  let X = null
  try { const r = await fetch(E.EXTRAITS); if (r.ok) { writeFileSync("extraits.mjs", await r.text()); X = await import("./extraits.mjs") } } catch {}
  const nav = await lancer()
  const P = 4
  let faites = 0, palier = 0.25, son = null
  async function onglet(depart) {
    const p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 1 })
    await p.emulateMedia({ reducedMotion: "reduce" })
    await p.addInitScript(() => { window.ECHELLE_3D = 0.75 })
    if (X) await X.servirExtraits(p, { ffmpeg: ffmpeg, dossier: "extraits" + depart })
    await p.goto(E.PAGE, { waitUntil: "load", timeout: 60000 })
    await p.evaluate(async () => {
      await (document.fonts && document.fonts.ready)
      const pr = typeof window.pret === "function" ? window.pret() : window.pret
      if (pr && typeof pr.then === "function") await pr
      for (let i = 0; i < 600 && (window.READY === false || (typeof window.rendre !== "function" && typeof window.render !== "function")); i++) {
        await new Promise((r) => setTimeout(r, 100))
      }
      if (typeof window.rendre !== "function" && typeof window.render === "function") window.rendre = window.render
    })
    if (!(await p.evaluate(() => typeof window.rendre === "function"))) throw new Error("La page n'expose pas window.rendre(t).")
    if (!depart) son = await p.evaluate(() => ({ sfx: window.SFX, musique: window.MUSIQUE }))
    for (let i = depart; i < N; i += P) {
      await p.evaluate(async (t) => { await window.rendre(t) }, i / F)
      await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => ok(null))))
      const jpeg = await p.screenshot({ type: "jpeg", quality: 92, animations: "disabled" })
      writeFileSync("images/img-" + String(i + 1).padStart(5, "0") + ".jpg", jpeg)
      faites++
      if (faites / N >= palier) { palier += 0.25; dire({ etape: "Secours : " + faites + " images sur " + N + "." }) }
    }
    await p.close()
  }
  await Promise.all(Array.from({ length: Math.min(P, N) }, (_, k) => onglet(k)))
  await nav.close()

  let entrees = "", sortie = "", num = 1, nVoix = null
  if (E.VOIX) {
    const r = await fetch(E.VOIX)
    if (!r.ok) throw new Error("voix introuvable (HTTP " + r.status + ")")
    writeFileSync("voix", Buffer.from(await r.arrayBuffer()))
    entrees = " -i voix"; sortie = " -map 1:a -c:a aac -b:a 192k"; nVoix = num++
  }
  // Musique et bruitages : le même fichier que l'assemblage normal. S'il manque, la voix suffit.
  try {
    const r = await fetch(E.SON)
    if (r.ok) {
      writeFileSync("son.mjs", await r.text())
      const K = await import("./son.mjs")
      const D = Number(E.DUREE), liste = K.lireBruitages(son && son.sfx, D)
      const morceau = son && typeof son.musique === "string" && K.MUSIQUES[son.musique] && son.musique !== "aucune" ? son.musique : null
      let nMus = null, nBru = null
      if (morceau) { writeFileSync("musique.wav", K.enWav(K.fabriquerMusique(morceau).pcm, 2)); entrees += " -stream_loop -1 -i musique.wav"; nMus = num++ }
      if (liste.length) { writeFileSync("bruitages.wav", K.enWav(K.fabriquerBruitages(liste, D), 1)); entrees += " -i bruitages.wav"; nBru = num++ }
      if (morceau || liste.length) sortie = " -filter_complex \"" + K.melange({ voix: nVoix, musique: nMus, bruitages: nBru, duree: D }) + "\" -map \"[son]\" -c:a aac -b:a 192k"
    }
  } catch {}
  sh("\"" + ffmpeg + "\" -nostdin -hide_banner -y -framerate " + F + " -i images/img-%05d.jpg" + entrees + " -map 0:v" + sortie
    + " -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -t " + E.DUREE + " -movflags +faststart finale.mp4")
  const corps = readFileSync("finale.mp4")
  const depot = await fetch(E.DEPOT, { method: "PUT", body: corps, headers: { "content-type": "video/mp4" } })
  if (!depot.ok) throw new Error("dépôt R2 refusé (HTTP " + depot.status + ") : " + (await depot.text()).slice(0, 200))
  await dire({ ok: true, taille: statSync("finale.mp4").size })
} catch (e) {
  const sortie = e && e.stderr ? String(e.stderr).slice(-800) : ""
  await dire({ ok: false, erreur: (String((e && e.message) || e) + (sortie ? " — " + sortie : "")).slice(0, 1500) })
}
`

export async function lancerSandbox(renduId: string) {
  const r = await lireRendu(renduId)
  if (!r?.scene) throw new Error("Rendu ou scène introuvable.")
  if (r.statut !== "en-cours" && r.statut !== "en-attente") return null
  const s = r.scene
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)

  await db.update(rendus).set({ methode: "sandbox", majLe: new Date() }).where(eq(rendus.id, renduId))
  await avancerRendu(r.compteId, renduId, { etape: "rendu", lignes: [{ texte: "Passage à la machine de secours (Vercel Sandbox) : rendu complet du film." }] })

  const { Sandbox } = await import("@vercel/sandbox")
  const sandbox = await Sandbox.create({
    resources: { vcpus: 4 },
    timeout: MINUTES_MAX * 60 * 1000,
    region: "fra1",
    persistent: false,
  })
  await db.update(rendus).set({ prisPar: `sandbox:${sandbox.name}`, prisLe: new Date() }).where(eq(rendus.id, renduId))
  await sandbox.writeFiles([{ path: "rendre.mjs", content: Buffer.from(SCRIPT) }])
  await sandbox.runCommand({
    cmd: "node", args: ["rendre.mjs"], detached: true,
    env: {
      RENDU: renduId, JETON: jetonRendu(renduId), RETOUR: `${adresseSite()}/api/rendu-serveur/fini`,
      PAGE: s.page, VOIX: s.voix ?? "", SON: `${r2.r2.urlPublique}/kit/faceless/kit/son.js`, EXTRAITS: `${r2.r2.urlPublique}/kit/faceless/kit/extraits.js`, DUREE: String(s.duree), FPS: String(s.fps),
      LARGEUR: String(s.largeur), HAUTEUR: String(s.hauteur),
      DEPOT: urlDepotSignee(r2.r2, `${s.dossier}/${s.fichier}`, MINUTES_MAX * 60),
    },
  })
  return sandbox.name
}

/** Arrête la Sandbox d'un rendu dès qu'elle a fini : on ne paie pas une machine qui attend. */
export async function arreterSandbox(prisPar: string | null) {
  if (!prisPar?.startsWith("sandbox:")) return
  try {
    const { Sandbox } = await import("@vercel/sandbox")
    const sb = await Sandbox.get({ name: prisPar.slice("sandbox:".length) })
    await sb.stop()
  } catch {
    // Elle s'arrêtera seule à la fin de son délai.
  }
}
