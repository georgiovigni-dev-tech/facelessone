/**
 * Photographie une page animée, image par image.
 *
 * Aucune IA ici, et c'est le but : le modèle écrit la page une seule fois, puis cette
 * étape — la plus longue — ne coûte rien du tout. Voir docs/architecture-rendu.md.
 *
 * Deux choses la rendent rapide :
 *  - **JPEG au lieu de PNG.** Compresser un PNG de 1080x1920 prend 4 à 6 fois plus de temps
 *    que le JPEG, pour une image qui sera de toute façon réencodée en H.264 derrière.
 *  - **Plusieurs onglets en parallèle.** `rendre(t)` ne dépend que de `t` : deux onglets
 *    peuvent donc traiter deux moitiés du film sans se gêner, et le résultat est le même.
 *
 * Lancé par worker/outils.ts :
 *   node capturer.mjs <atelier> <page> <images> <fps> <largeur> <hauteur> <sortie> [onglets]
 */
import { chromium } from "playwright"
import { mkdir, writeFile } from "node:fs/promises"
import { availableParallelism } from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

const [atelier, page, images, fps, largeur, hauteur, sortie, onglets] = process.argv.slice(2)
const N = Number(images), F = Number(fps), L = Number(largeur), H = Number(hauteur)
const DOSSIER = path.resolve(atelier, sortie || "images")
/** Plus de 4 onglets : la machine passe son temps à les faire tourner, pas à peindre. */
const PARALLELE = Math.max(1, Math.min(Number(onglets) || availableParallelism() - 1, 4))

if (!atelier || !page || !Number.isFinite(N) || N < 1) {
  console.error("Usage : capturer.mjs <atelier> <page> <images> <fps> <largeur> <hauteur> <sortie> [onglets]")
  process.exit(2)
}

await mkdir(DOSSIER, { recursive: true })
const url = pathToFileURL(path.resolve(atelier, page)).href
const debut = Date.now()

const navigateur = await chromium.launch({
  args: ["--hide-scrollbars", "--disable-lcd-text", "--force-color-profile=srgb"],
})

/** Un onglet traite les images i, i+pas, i+2·pas… Chacune est indépendante des autres. */
async function onglet(depart, pas, premier) {
  const p = await navigateur.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 1 })
  await p.emulateMedia({ reducedMotion: "reduce" })
  await p.goto(url, { waitUntil: "load" })

  if (!(await p.evaluate(() => typeof globalThis.rendre === "function"))) {
    if (premier) {
      console.error(
        "La page n'expose pas « window.rendre(t) ». Sans elle, toutes les images seraient\n"
        + "identiques. Ajoute : window.rendre = (t) => { /* scène à l'instant t, en secondes */ }",
      )
    }
    await p.close()
    return premier ? "sans-rendre" : "ok"
  }

  for (let i = depart; i < N; i += pas) {
    await p.evaluate((t) => globalThis.rendre(t), i / F)
    // Une seule attente de peinture : c'est assez dès que rendre() est synchrone, et
    // en attendre deux doublait le temps de capture pour rien.
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(r)))
    const jpeg = await p.screenshot({ type: "jpeg", quality: 92, animations: "disabled" })
    await writeFile(path.join(DOSSIER, `img-${String(i + 1).padStart(5, "0")}.jpg`), jpeg)
  }
  await p.close()
  return "ok"
}

try {
  const resultats = await Promise.all(
    Array.from({ length: PARALLELE }, (_, k) => onglet(k, PARALLELE, k === 0)),
  )
  if (resultats.includes("sans-rendre")) process.exit(3)
  const s = (Date.now() - debut) / 1000
  console.log(
    `Terminé : ${N} images de ${L}x${H} dans ${sortie || "images"}/ `
    + `(${F} img/s, ${PARALLELE} onglets, ${s.toFixed(1)} s de capture).`,
  )
} finally {
  await navigateur.close()
}
