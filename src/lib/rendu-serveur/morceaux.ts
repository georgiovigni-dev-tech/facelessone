import "server-only"
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { sql } from "drizzle-orm"
import { db, rendus } from "@/db"
import { eq } from "drizzle-orm"
import { deposerSurR2, effacerSurR2, reglagesR2 } from "@/lib/r2"
import { avancerRendu } from "@/lib/rendus"
import { adresseSite, ffmpeg, jetonRendu, lancerChromium } from "./outils"
import { finaliser, lireRendu, signaler } from "./finir"

/**
 * Méthode 2 (tentée en premier) : le film est coupé en morceaux de quelques secondes, chaque
 * morceau est photographié par sa propre fonction Vercel, toutes en même temps, puis une
 * dernière étape recolle les morceaux et pose la voix. Possible parce que la page de l'agent
 * expose `window.rendre(t)` : l'image à l'instant t ne dépend que de t.
 *
 * Tout doit tenir dans les 300 s d'une fonction : d'où des morceaux courts et des délais serrés.
 * Le moindre échec renvoie au secours (Sandbox), voir sandbox.ts.
 */

/** Une soixantaine de morceaux au plus : 3 s pour un Short, ~10 s pour un documentaire de 10 min. */
const MORCEAUX_VISES = 60
const DELAI_MORCEAU_MS = 140_000
const DELAI_REPRISE_MS = 100_000

type Scene = NonNullable<Awaited<ReturnType<typeof lireRendu>>>["scene"] & {}

export const nombreImages = (s: Scene) => Math.max(1, Math.round(s.duree * s.fps))
const imagesParMorceau = (s: Scene) => Math.max(3, Math.ceil(s.duree / MORCEAUX_VISES)) * s.fps
export const nombreMorceaux = (s: Scene) => Math.ceil(nombreImages(s) / imagesParMorceau(s))
const cleMorceau = (s: Scene, i: number) => `${s.dossier}/morceaux/${String(i).padStart(4, "0")}.mp4`

/** Ouvre la page de l'agent et attend qu'elle soit prête à dessiner. */
async function ouvrirPage(navigateur: Awaited<ReturnType<typeof lancerChromium>>, s: Scene) {
  const p = await navigateur.newPage({ viewport: { width: s.largeur, height: s.hauteur }, deviceScaleFactor: 1 })
  await p.emulateMedia({ reducedMotion: "reduce" })
  await p.goto(s.page, { waitUntil: "load", timeout: 45_000 })
  await p.evaluate(async () => {
    await document.fonts?.ready
    const g = globalThis as unknown as { pret?: unknown; rendre?: unknown; render?: unknown; READY?: boolean }
    const pret = typeof g.pret === "function" ? (g.pret as () => unknown)() : g.pret
    if (pret && typeof (pret as Promise<unknown>).then === "function") await pret
    // Ancien contrat de nos pages modèles (window.render + window.READY) : accepté tel quel.
    // Un module avec « await » au premier niveau finit après « load » : on attend qu'il ait fini (60 s au plus).
    for (let i = 0; i < 600 && (g.READY === false || (typeof g.rendre !== "function" && typeof g.render !== "function")); i++) {
      await new Promise((r) => setTimeout(r, 100))
    }
    if (typeof g.rendre !== "function" && typeof g.render === "function") g.rendre = g.render
  })
  if (!(await p.evaluate(() => typeof (globalThis as unknown as { rendre?: unknown }).rendre === "function"))) {
    throw new Error("La page n'expose pas « window.rendre(t) » : toutes les images seraient identiques.")
  }
  return p
}

/** Photographie les images [debut, fin) et les encode en un petit mp4 sans son. */
export async function rendreMorceau(renduId: string, i: number) {
  const r = await lireRendu(renduId)
  if (!r?.scene) throw new Error("Rendu ou scène introuvable.")
  const s = r.scene
  const parMorceau = imagesParMorceau(s)
  const debut = i * parMorceau, fin = Math.min(nombreImages(s), debut + parMorceau)
  if (debut >= fin) return { i, vide: true }

  const dossier = await mkdtemp(path.join(tmpdir(), "morceau-"))
  const sortie = path.join(dossier, "m.mp4")
  const navigateur = await lancerChromium()
  try {
    const p = await ouvrirPage(navigateur, s)
    async function* images() {
      for (let k = debut; k < fin; k++) {
        await p.evaluate((t: number) => { (globalThis as unknown as { rendre: (t: number) => unknown }).rendre(t) }, k / s.fps)
        await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => ok(null))))
        yield await p.screenshot({ type: "jpeg", quality: 92, animations: "disabled" })
      }
    }
    await ffmpeg([
      "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(s.fps), "-i", "-",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(s.fps),
      sortie,
    ], images())
    const r2 = await reglagesR2()
    if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
    await deposerSurR2(r2.r2, cleMorceau(s, i), await readFile(sortie), "video/mp4")
    return { i, images: fin - debut }
  } finally {
    await navigateur.close().catch(() => {})
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}

/** Demande un morceau à sa propre fonction. Rend le message d'erreur, ou null si c'est bon. */
async function demanderMorceau(renduId: string, i: number, delai: number): Promise<string | null> {
  try {
    const rep = await fetch(`${adresseSite()}/api/rendu-serveur/morceau`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ rendu: renduId, i, jeton: jetonRendu(renduId) }),
      signal: AbortSignal.timeout(delai),
    })
    if (rep.ok) return null
    const j = await rep.json().catch(() => null) as { erreur?: string } | null
    return j?.erreur ?? `HTTP ${rep.status}`
  } catch (e) {
    return (e as Error).name === "TimeoutError" ? "délai dépassé" : String((e as Error).message ?? e)
  }
}

/**
 * Lance tous les morceaux en même temps, reprend une fois ceux qui ratent, puis assemble.
 * Lève une erreur au premier échec définitif : l'appelant bascule alors sur la Sandbox.
 */
export async function orchestrer(renduId: string) {
  const r = await lireRendu(renduId)
  if (!r?.scene) throw new Error("Rendu ou scène introuvable.")
  const s = r.scene
  const n = nombreMorceaux(s)
  await db.update(rendus).set({ methode: "morceaux", morceaux: [] }).where(eq(rendus.id, renduId))
  await avancerRendu(r.compteId, renduId, {
    etape: "rendu", progression: 75,
    lignes: [{ texte: `Rendu sur le serveur : ${nombreImages(s)} images coupées en ${n} morceaux, photographiés en parallèle.` }],
  })

  let faits = 0
  const suivre = async (i: number) => {
    faits++
    await db.update(rendus).set({ morceaux: sql`${rendus.morceaux} || ${JSON.stringify([i])}::jsonb`, majLe: new Date() }).where(eq(rendus.id, renduId))
    if (faits % Math.max(1, Math.ceil(n / 5)) === 0 || faits === n) {
      await avancerRendu(r.compteId, renduId, { progression: 75 + Math.round((faits / n) * 17) })
    }
  }

  const indices = Array.from({ length: n }, (_, i) => i)
  const premier = await Promise.all(indices.map(async (i) => {
    const e = await demanderMorceau(renduId, i, DELAI_MORCEAU_MS)
    if (!e) await suivre(i)
    return { i, e }
  }))
  const rates = premier.filter((x) => x.e)
  if (rates.length) {
    await signaler(renduId, r.compteId, `${rates.length} morceau(x) raté(s), nouvel essai`, rates.map((x) => `morceau ${x.i} : ${x.e}`).join(" ; "))
    const second = await Promise.all(rates.map(async ({ i }) => {
      const e = await demanderMorceau(renduId, i, DELAI_REPRISE_MS)
      if (!e) await suivre(i)
      return { i, e }
    }))
    const encore = second.filter((x) => x.e)
    if (encore.length) throw new Error(`morceaux impossibles à rendre : ${encore.map((x) => `${x.i} (${x.e})`).join(", ")}`)
  }

  const apres = await lireRendu(renduId)
  if (apres?.statut !== "en-cours") return null // annulé pendant le rendu
  return assembler(renduId)
}

/** Recolle les morceaux, pose la voix, dépose la vidéo finale sur R2 et livre. */
export async function assembler(renduId: string) {
  const r = await lireRendu(renduId)
  if (!r?.scene) throw new Error("Rendu ou scène introuvable.")
  const s = r.scene
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
  const n = nombreMorceaux(s)
  const dossier = await mkdtemp(path.join(tmpdir(), "assemblage-"))
  try {
    await Promise.all(Array.from({ length: n }, async (_, i) => {
      const url = `${r2.r2.urlPublique}/${cleMorceau(s, i).split("/").map(encodeURIComponent).join("/")}`
      const rep = await fetch(url, { cache: "no-store" })
      if (!rep.ok) throw new Error(`morceau ${i} absent de R2 (HTTP ${rep.status})`)
      await writeFile(path.join(dossier, `${i}.mp4`), Buffer.from(await rep.arrayBuffer()))
    }))
    await writeFile(path.join(dossier, "liste.txt"), Array.from({ length: n }, (_, i) => `file '${i}.mp4'`).join("\n"))
    const avecVoix: string[] = []
    if (s.voix) {
      const rep = await fetch(s.voix, { cache: "no-store" })
      if (!rep.ok) throw new Error(`voix introuvable (HTTP ${rep.status}) : ${s.voix}`)
      await writeFile(path.join(dossier, "voix"), Buffer.from(await rep.arrayBuffer()))
      avecVoix.push("-i", path.join(dossier, "voix"))
    }
    const finale = path.join(dossier, "finale.mp4")
    await ffmpeg([
      "-f", "concat", "-safe", "0", "-i", path.join(dossier, "liste.txt"), ...avecVoix,
      "-map", "0:v", ...(s.voix ? ["-map", "1:a", "-c:a", "aac", "-b:a", "192k"] : []),
      "-c:v", "copy", "-t", String(s.duree), "-movflags", "+faststart", finale,
    ])
    const taille = (await stat(finale)).size
    const cle = `${s.dossier}/${s.fichier}`
    const url = await deposerSurR2(r2.r2, cle, await readFile(finale), "video/mp4")
    // Les morceaux ne servent plus : on ne les garde pas (la règle R2 « rendus/ » rattrape un oubli).
    await Promise.all(Array.from({ length: n }, (_, i) => effacerSurR2(r2.r2, cleMorceau(s, i)).catch(() => false)))
    return finaliser(renduId, { cle, url, taille, duree: s.duree })
  } finally {
    await rm(dossier, { recursive: true, force: true }).catch(() => {})
  }
}
