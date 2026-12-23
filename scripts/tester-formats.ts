/* eslint-disable @typescript-eslint/no-explicit-any -- lit les JSON du catalogue, sans schéma */
/**
 * Banc d'essai du moteur commun : une image par scène, sans voix, sans base, sans rien publier.
 *
 *   npx tsx scripts/tester-formats.ts <dossier-sortie> [format]            → le format, avec ses scènes d'essai
 *   npx tsx scripts/tester-formats.ts <dossier-sortie> styles [n° de lot]  → les styles de la bibliothèque
 *   npx tsx scripts/tester-formats.ts <dossier-sortie> <format> <style>    → un format dans un style donné
 *   npx tsx scripts/tester-formats.ts <dossier-sortie> plan <plan.json>    → vos scènes : { format, style?, scenes, instants? }
 *
 * Même profil, même allure et mêmes contrôles que le serveur (src/lib/montage-format.ts).
 */
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { chromium, type Page } from "playwright"
import { servirExtraits } from "../faceless/kit/extraits.js"
import { allurePour, donneesMoteur, montageDuFormat, pageMoteur, scenesDuFormat } from "../src/lib/montage-format"
import { lireScenes, type TypeScene, verifierScenes } from "../src/lib/plan-motion"

const RACINE = path.resolve(__dirname, "..")
const FORMATS = JSON.parse(fs.readFileSync(path.join(RACINE, "formats/formats.json"), "utf8")) as Record<string, any>
const STYLES = Object.keys(JSON.parse(fs.readFileSync(path.join(RACINE, "formats/styles-allures.json"), "utf8")))

/** Un contenu d'essai par type de scène : ce qu'un agent écrirait. */
const ESSAIS: Record<TypeScene, Record<string, unknown>> = {
  scene: { lieu: "maison", qui: [{ pose: "hausse", humeur: "triste", look: { genre: "h", haut: "vert", tenue: "sweat" } }], choses: [{ objet: "portefeuille", nom: "Vide", effet: "tremble" }], texte: "Plus rien" },
  titre: { texte: "Pourquoi ton argent *disparaît*", sous: "Trois fuites que tu ne vois pas" },
  mot: { texte: "Personne ne *regarde*" },
  chiffre: { valeur: 730000, unite: "F", texte: "par an, juste en *taxis*", chapitre: "Le vrai prix", source: "calcul : 2 000 F × 365 jours" },
  liste: { titre: "À qui ça sert", points: ["Les boulangers", "Les coiffeuses", "Les petits restaurants"] },
  etapes: { titre: "Comment faire", etapes: ["Note chaque dépense", "Coupe la plus inutile", { t: "Mets la somme de côté", sous: "le jour de la paie" }] },
  comparaison: { gauche: { titre: "Sans plan", valeur: "0 F" }, droite: { titre: "Avec un plan", valeur: "365 000 F" } },
  barres: { titre: "Production d'or", unite: "t", donnees: [{ nom: "Ghana", valeur: 135 }, { nom: "Mali", valeur: 67 }, { nom: "Sénégal", valeur: 16 }], source: "exemple d'essai" },
  courbe: { titre: "Ton épargne", points: [0, 3, 7, 12, 20, 33, 52], debut: "Janvier", fin: "Décembre", etiquette: "× 5" },
  anneau: { valeur: 68, texte: "abandonnent en *janvier*" },
  schema: { centre: "Budget", noeuds: ["Loyer", "Repas", "Transport", "Épargne"] },
  frise: { titre: "L'histoire", dates: [{ date: "1994", texte: "Le franc CFA est dévalué" }, { date: "2008", texte: "La crise mondiale" }, { date: "2020", texte: "Le grand confinement" }] },
  citation: { texte: "Celui qui *compte* ne se perd pas", auteur: "Proverbe" },
  fin: { texte: "Et *toi*, tu commences quand ?", sous: "Dis-le en commentaire" },
  dessin: { sur: "Plus tu attends", dessins: [{ personnage: "triste" }, { icone: "smartphone", fort: true }], texte: "Moins tu *sors*", tampon: "PARESSE" },
  photo: { url: "https://images.unsplash.com/photo-1610375461246-83df859d849d?w=1000&h=1200&fit=crop&fm=webp&q=80", texte: "L'or du *Sénégal*", source: "photo Unsplash" },
  calcul: { titre: "Une seule journée", unite: "F", lignes: [{ nom: "Taxi", valeur: 2000 }, { nom: "Déjeuner", valeur: 1500 }, { nom: "Café", valeur: 500 }], total: { nom: "Par jour", valeur: 4000 } },
  sms: { nom: "Léa", messages: [{ moi: false, t: "Tu es où ?" }, { moi: true, t: "Chez moi, pourquoi ?" }, { moi: false, t: "Regarde par la fenêtre. Maintenant." }, { moi: true, t: "Il n'y a personne…" }, { moi: false, t: "Justement. Alors qui vient de sonner chez toi ?" }] },
  post: { pseudo: "@awa_k", texte: "Travailler plus de dix heures par jour ne rend pas plus riche.", valeur: 18400, points: ["La fatigue coûte cher", "Le salaire ne suit pas", "Le temps, lui, se perd"], verdict: "VRAI" },
  quiz: { question: "Quelle est la capitale de l'*Australie* ?", choix: ["Sydney", "Canberra", "Melbourne"], bonne: 2, numero: 2, sur_total: 5, explication: "Sydney est seulement la plus grande ville.", revele: 3 },
  choix: { a: { texte: "Voler comme un oiseau", icone: "bird", valeur: 68 }, b: { texte: "Respirer sous l'eau", icone: "fish", valeur: 32 }, revele: 3 },
  rang: { rang: 3, nom: "Lagos", valeur: 15.9, unite: "M", texte: "d'habitants, et ça monte" },
  recit: {},
  scene3d: { acteurs: [{ geste: "marche", nom: "Awa, 34 ans" }], decor: "ville", moment: "soir" },
  coupe3d: { genre: "immeuble", parties: [{ nom: "Le grenier", objet: "coffre" }, { nom: "La chambre", geste: "dort" }, { nom: "L'atelier", geste: "repare", objet: "engrenage" }] },
  duel3d: { tache: "pousse", unite: "m", couloirs: [{ nom: "Force", methode: "force", valeur: 40 }, { nom: "Méthode", methode: "malin", valeur: 100 }], texte: "Travaille *mieux*" },
  produit3d: { objet: "flacon", vue: "tourne", texte: "Une seule *goutte*", marque: "NOYA" },
  podium3d: { donnees: [{ nom: "Ghana", valeur: 135 }, { nom: "Mali", valeur: 67 }, { nom: "Guinée", valeur: 62 }], unite: "t", texte: "L'or d'*Afrique*" },
  foot3d: { equipes: [{ nom: "Bleus", couleur: "#2456c8" }, { nom: "Rouges", couleur: "#d3342f" }], score: [1, 0], minute: 87, actions: [{ nom: "Le 8", x: 62, y: 40, geste: "passe" }, { nom: "Le 11", x: 82, y: 54, geste: "centre" }, { nom: "Le 9", x: 96, y: 33, geste: "tir", issue: "but" }] },
  carte3d: { pays: [{ nom: "Sénégal" }, { nom: "Mali" }], villes: [{ nom: "Dakar", lat: 14.7, lon: -17.45 }, { nom: "Bamako", lat: 12.65, lon: -8 }], trajet: true },
  extrait: { url: "https://exemple.test/essai.mp4" },
}
const DUREE = 6
const MOTS = "Alors voilà, ce soir je te raconte la fin de cette histoire".split(" ").map((m, i) => [m, i * .5, i * .5 + .45])

const page = (donnees: unknown) => pageMoteur("/faceless/kit/moteur-motion.js", "Essai", donnees)

function plan(slug: string, style: string | null, types?: TypeScene[]) {
  const f = FORMATS[slug]
  const m = montageDuFormat({ slug, nom: f.nom, accroche: f.accroche, technique: f.format, options: f })
  const al = allurePour(m, style)
  const liste = types ?? scenesDuFormat(m)
  const brut = liste.map((type, i) => ({ t: i * DUREE, type, transition: "coupe", ...ESSAIS[type] }))
  const { scenes, erreurs } = lireScenes(brut)
  const pb = [...erreurs, ...verifierScenes(scenes, liste.length * DUREE)]
  if (pb.length) throw new Error(`${slug} : ${pb.join(" | ")}`)
  const horizontal = /^\s*16\s*:\s*9/.test(f.format)
  const mots = liste.flatMap((_, i) => MOTS.map(([a, d, e]) => [a, (d as number) + i * DUREE, (e as number) + i * DUREE]))
  return { liste, nom: al.nom, deduit: m.deduit, donnees: donneesMoteur(m, al, { largeur: horizontal ? 1920 : 1080, hauteur: horizontal ? 1080 : 1920, duree: liste.length * DUREE, scenes, mots }) }
}

async function main() {
  const [sortie, quoi, arg] = process.argv.slice(2)
  if (!sortie) throw new Error("Usage : npx tsx scripts/tester-formats.ts <dossier-sortie> [format | styles] [style | lot]")
  fs.mkdirSync(sortie, { recursive: true })
  let html = ""
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent((q.url ?? "/").split("?")[0])
    if (u === "/") { r.writeHead(200, { "Content-Type": "text/html" }); r.end(html); return }
    const p = path.join(RACINE, u)
    if (!/^(faceless|assets)$/.test(path.relative(RACINE, p).split(path.sep)[0]) || !fs.existsSync(p)) { r.writeHead(404); r.end(); return }
    r.writeHead(200, { "Content-Type": "text/javascript" }); fs.createReadStream(p).pipe(r)
  })
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok))
  const url = `http://127.0.0.1:${(srv.address() as any).port}/`
  const racineNav = path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright")
  const exe = fs.existsSync(racineNav) ? fs.readdirSync(racineNav).filter((n) => /^chromium-\d+$/.test(n)).sort().reverse().map((d) => path.join(racineNav, d, "chrome-win64", "chrome.exe")).find((p) => fs.existsSync(p)) : undefined
  // LOGICIEL=1 : dessine la 3D sans carte graphique, comme le serveur (pour mesurer le temps).
  const nav = await chromium.launch({ executablePath: exe, args: process.env.LOGICIEL ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] })

  // Une vidéo d'essai fabriquée sur place, à la place de l'extrait que fournit l'utilisateur.
  const mire = path.join(sortie, "essai.mp4")
  const extraits = async (pg: Page) => {
    if (!fs.existsSync(mire)) spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=1280x720:r=25:d=20", "-pix_fmt", "yuv420p", mire])
    await servirExtraits(pg, { ffmpeg: "ffmpeg", dossier: path.join(sortie, "extraits"), local: (n) => (n === ESSAIS.extrait.url ? mire : null) })
  }

  async function images(nom: string, p: ReturnType<typeof plan>, instant = 4.6) {
    html = page(p.donnees)
    const pg = await nav.newPage({ viewport: { width: p.donnees.largeur, height: p.donnees.hauteur }, deviceScaleFactor: .4 })
    pg.on("pageerror", (e) => console.log("ERREUR", nom, e.message))
    await extraits(pg)
    await pg.goto(url)
    await pg.waitForFunction(() => (window as any).READY === true, null, { timeout: 60_000 })
    for (const [i, type] of p.liste.entries()) {
      await pg.evaluate((t) => (window as any).rendre(t), i * DUREE + instant)
      await pg.screenshot({ path: path.join(sortie, `${nom}--${String(i + 1).padStart(2, "0")}-${type}.jpg`), type: "jpeg", quality: 82 })
    }
    await pg.close()
  }

  if (quoi === "plan") {
    const o = JSON.parse(fs.readFileSync(arg, "utf8")) as { format: string; style?: string; duree?: number; scenes: { t?: number }[]; instants?: number[]; rendu3d?: string; echelle3d?: number }
    const f = FORMATS[o.format], m = montageDuFormat({ slug: o.format, nom: f.nom, accroche: f.accroche, technique: f.format, options: f }), h = /^\s*16\s*:\s*9/.test(f.format)
    const duree = o.duree ?? o.scenes.length * DUREE, { scenes, erreurs } = lireScenes(o.scenes.map((x, i) => ({ t: i * DUREE, transition: "coupe", ...x })))
    const pb = [...erreurs, ...verifierScenes(scenes, duree)]; if (pb.length) throw new Error(pb.join(" | "))
    html = page({ ...donneesMoteur(m, allurePour(m, o.style), { largeur: h ? 1920 : 1080, hauteur: h ? 1080 : 1920, duree, scenes, mots: [] }), ...(o.rendu3d ? { rendu3d: o.rendu3d } : {}), ...(o.echelle3d ? { echelle3d: o.echelle3d } : {}) })
    const pg = await nav.newPage({ viewport: { width: h ? 1920 : 1080, height: h ? 1080 : 1920 }, deviceScaleFactor: process.env.LOGICIEL ? 1 : .5 }); pg.on("pageerror", (e) => console.log("ERREUR", e.message)); pg.on("console", (x) => { if (x.type() === "error" || x.type() === "warning") console.log(x.text().slice(0, 300)) })
    await extraits(pg); const t0 = Date.now(); await pg.goto(url); await pg.waitForFunction(() => (window as any).READY === true, null, { timeout: 120_000 }); console.log("prête en", Date.now() - t0, "ms")
    for (const [i, t] of (o.instants ?? scenes.map((s) => s.t + 3.6)).entries()) { const a = Date.now(); await pg.evaluate((x) => (window as any).rendre(x), t); const b = Date.now(); await pg.screenshot({ path: path.join(sortie, `${path.basename(arg, ".json")}--${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 85 }); console.log(t, "s :", b - a, "+", Date.now() - b, "ms") }
  } else if (quoi === "styles") {
    const lot = arg ? STYLES.slice((+arg - 1) * 60, +arg * 60) : STYLES
    // Chaque style est essayé dans un format différent : c'est le mélange des deux qui doit tenir.
    const essais: [string, TypeScene][] = [["liste", "chiffre"], ["enigme", "dessin"], ["motion-design", "comparaison"], ["quiz", "quiz"], ["infographie", "barres"], ["marque-tuto", "etapes"], ["demonstration", "calcul"], ["classement", "rang"], ["motion-design", "titre"]]
    for (const [i, s] of lot.entries()) { const [f, t] = essais[i % essais.length]; await images(s, plan(f, `Style (${s})`, ["dessin", t].filter((x, k, l) => l.indexOf(x) === k) as TypeScene[])) }
    console.log(lot.length, "styles")
  } else {
    const slugs = quoi ? [quoi] : Object.keys(FORMATS)
    for (const slug of slugs) {
      const f = FORMATS[slug]
      if (!f) throw new Error(`Format « ${slug} » absent de formats/formats.json`)
      const m = montageDuFormat({ slug, nom: f.nom, accroche: f.accroche, technique: f.format, options: f })
      if (m.moteur !== "motion") { console.log(`${slug} : moteur « ${m.moteur} »${m.pourquoi ? ` (${m.pourquoi})` : ""}`); continue }
      const styles: (string | null)[] = arg ? [arg] : [null, ...Object.keys(m.allures ?? {}).filter((x) => x !== allurePour(m).nom)]
      for (const [i, s] of styles.entries()) { const p = plan(slug, s); await images(styles.length > 1 ? `${slug}-${i + 1}` : slug, p); console.log(`${slug} : ${p.nom}, ${p.liste.length} scènes${p.deduit ? " (profil déduit)" : ""}`) }
    }
  }
  await nav.close(); srv.close()
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1) })
