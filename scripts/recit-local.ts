/**
 * Essaie ici, sans rien envoyer, ce que le site ferait d'une histoire : mise en scène, page, sous-titres.
 *
 *   npx tsx --conditions=react-server scripts/recit-local.ts <dossier> <format>
 *
 * Lit projets/<dossier>/recit.json et audio/<dossier>.mp3, écrit plan.json et scene.html.
 * Ensuite : tools/faire_video.sh <dossier> [--test]
 */
import { config } from "dotenv"; config({ path: ".env" }); config({ path: ".env.local" })
import fs from "node:fs"
;(async () => {
  const [dossier, slug, orientation] = process.argv.slice(2), d = `projets/${dossier}`, audio = `audio/${dossier}.mp3`
  const { db, formats } = await import("../src/db"); const { eq } = await import("drizzle-orm")
  const { montageDuFormat, allurePour, pageMoteur, donneesMoteur } = await import("../src/lib/montage-format")
  const R = await import("../src/lib/realisateur"); const P = await import("../src/lib/production"); const M = await import("../src/lib/plan-montage")
  const { blocsDeParole } = await import("../src/lib/voix"); const { calerTexte } = await import("../src/lib/voix-ia")
  const { execFileSync } = await import("node:child_process")
  const [f] = await db.select().from(formats).where(eq(formats.slug, slug)).limit(1)
  // Le profil écrit ici (formats/formats.json) passe avant celui du site : on l'essaie avant de l'envoyer.
  const ici = JSON.parse(fs.readFileSync("formats/formats.json", "utf8"))[slug]?.montage; if (ici) f.options = { ...(f.options as object), montage: ici } as never
  const recit = JSON.parse(fs.readFileSync(`${d}/recit.json`, "utf8")), montage = montageDuFormat(f), titre = fs.readFileSync(`${d}/SCRIPT.md`, "utf8").split("\n")[0].replace(/^# /, "")
  let voix = null, duree = 0
  if (fs.existsSync(audio)) {
    duree = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]).toString())
    const blocs = await blocsDeParole(audio, duree); voix = { duree, blocs, ...calerTexte(R.scriptDuRecit(recit), blocs) } as never
  } else duree = recit.moments.reduce((n: number, m: { s?: number }) => n + (Number(m.s) || 3), 0)
  duree = Math.round((duree + (voix ? .7 : 0)) * 100) / 100
  const b = await P.brouillonDuRecit(recit, f, voix, duree), [largeur, hauteur] = P.cadreVideo({ orientation }, f.technique), mots = M.sousTitres(b as never, voix, duree)
  const pb = montage.moteur === "blocs" ? M.verifierPlan(b as never, duree) : []; if (pb.length) console.log("PLAN :", pb.join(" ; "))
  const donnees = montage.moteur === "blocs"
    ? { largeur, hauteur, duree, musique: b.musique ?? "espoir", ...M.mondeDuBrouillon(b), personnages: b.personnages, plans: b.plans!.map(({ dit: _d, ...p }) => { void _d; return p }), mots }
    : donneesMoteur(montage, allurePour(montage, process.argv[5]), { largeur, hauteur, duree, scenes: b.scenes ?? [], mots, musique: b.musique })
  fs.writeFileSync(`${d}/plan.json`, JSON.stringify(donnees)); void pageMoteur
  const moteur = `/faceless/kit/moteur-${montage.moteur === "blocs" ? "village" : "motion"}.js`
  fs.writeFileSync(`${d}/scene.html`, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script></head><body>
<script type="module">
import { lancer } from '${moteur}';
try {
  const PLAN = await (await fetch('./plan.json')).json();
  await lancer(PLAN);
  window.TEST_TIMES = (PLAN.plans || PLAN.scenes).map((p, i, l) => p.t + Math.min(1, ((l[i + 1]?.t ?? PLAN.duree) - p.t) * .6));
} catch (e) { console.error('MOTEUR', e.stack); throw e; }
</script></body></html>
`)
  console.log(`${titre} · ${largeur}x${hauteur} · ${duree} s · musique ${b.musique ?? "par défaut"} · monde ${b.univers ?? "village"}`)
  for (const p of b.plans ?? []) console.log(` ${p.t.toFixed(1).padStart(5)} ${p.decor}/${p.cadre} ${p.sujet ?? "-"}:${p.action ?? ""}:${p.expression ?? ""}${p.autres ? ` +${p.autres.map((x) => x.qui)}` : ""}${p.foule ? ` foule=${p.foule}` : ""}${p.objet ? ` ${p.objet.type}${p.objet.texte ? `«${p.objet.texte}»` : ""}` : ""}${p.incrust ? ` [${p.incrust.map((x) => `${x.style}:${x.t}`)}]` : ""} | ${p.dit}`)
  for (const x of b.scenes ?? []) console.log(` ${x.t.toFixed(1).padStart(5)}`, JSON.stringify({ ...x, t: undefined }).slice(0, 170))
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
