#!/usr/bin/env node
/**
 * Prépare le poste de travail d'un créateur Faceless One.
 *
 * Le serveur Faceless One ne monte aucune vidéo : c'est l'agent du créateur, sur SA machine,
 * qui fabrique. Ce script vérifie que cette machine a tout ce qu'il faut, et l'installe.
 * Objectif : un créateur connecte son agent au SaaS, lance ça une fois, et produit.
 *
 *   node tools/preparer_poste.mjs              → diagnostic seul, n'installe rien
 *   node tools/preparer_poste.mjs --installer  → installe ce qui manque
 *   node tools/preparer_poste.mjs --json       → sortie machine, pour un agent
 *
 * Tout est idempotent : relancer ne casse rien.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import os from "node:os"

const ARGS = new Set(process.argv.slice(2))
const INSTALLER = ARGS.has("--installer")
const JSON_OUT = ARGS.has("--json")
const WIN = process.platform === "win32"

const log = (...a) => { if (!JSON_OUT) console.log(...a) }

/**
 * Lance une commande et renvoie { ok, sortie }. N'échoue jamais en levant.
 * Jamais de `shell` : les outils visés (ffmpeg, uv, sh) sont des exécutables que Node résout
 * seul dans le PATH. Le shell casserait sur les chemins à espaces et ouvrirait une injection
 * d'arguments — et Node le déprécie quand on lui passe des arguments séparés.
 */
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts })
  const sortie = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim()
  return { ok: r.status === 0, sortie, status: r.status }
}

/** Premier nombre de version trouvé dans un texte, en tableau de nombres. */
function version(texte) {
  const m = texte?.match(/(\d+)\.(\d+)(?:\.(\d+))?/)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)] : null
}

const auMoins = (v, min) => {
  if (!v) return false
  for (let i = 0; i < min.length; i++) {
    if ((v[i] ?? 0) > min[i]) return true
    if ((v[i] ?? 0) < min[i]) return false
  }
  return true
}

const fmt = (v) => (v ? v.join(".") : "absent")

// --- 1. Outils système -------------------------------------------------------
// Ils ne s'installent pas sans l'accord de l'utilisateur : on signale, on n'impose pas.

const SYSTEME = [
  {
    cle: "node", nom: "Node.js", min: [20, 0, 0],
    lire: () => version(process.versions.node), // ce script tourne déjà sous Node : pas de sous-processus
    pourquoi: "fait tourner les pages qui dessinent chaque image",
    commeInstaller: WIN ? "winget install OpenJS.NodeJS.LTS" : "https://nodejs.org",
  },
  {
    cle: "ffmpeg", nom: "ffmpeg", min: [7, 0, 0],
    lire: () => version(run("ffmpeg", ["-version"]).sortie),
    pourquoi: "assemble les images, la voix et la musique ; la version 6 fausse la durée du son",
    commeInstaller: WIN ? "winget install Gyan.FFmpeg" : "https://ffmpeg.org/download.html",
  },
  {
    cle: "uv", nom: "uv", min: [0, 4, 0],
    lire: () => version(run("uv", ["--version"]).sortie),
    pourquoi: "fournit aux skills leur propre Python, sans toucher au Python du système",
    commeInstaller: WIN
      ? 'powershell -c "irm https://astral.sh/uv/install.ps1 | iex"'
      : "curl -LsSf https://astral.sh/uv/install.sh | sh",
  },
]

// --- 2. Le plugin Lemo-Opuscar et sa bibliothèque ---------------------------

const LIB = path.join(os.homedir(), "lemo-opuscar")
const MARQUEURS = { core: ".venv/.lemo-core", music: ".venv/.lemo-music" }

function trouverSetup() {
  const cache = path.join(os.homedir(), ".claude", "plugins", "cache", "lemolab", "lemo-opuscar")
  if (!fs.existsSync(cache)) return null
  for (const v of fs.readdirSync(cache)) {
    const s = path.join(cache, v, "skills", "lemo-opuscar", "scripts", "setup.sh")
    if (fs.existsSync(s)) return s
  }
  return null
}

// --- Diagnostic --------------------------------------------------------------

const rapport = { systeme: [], lemo: {}, pret: false, aFaire: [] }

log("\n  Poste de travail Faceless One\n  " + "─".repeat(46) + "\n")
log("  Outils système")

for (const o of SYSTEME) {
  const v = o.lire()
  const ok = auMoins(v, o.min)
  rapport.systeme.push({ cle: o.cle, nom: o.nom, version: fmt(v), minimum: o.min.join("."), ok })
  log(`   ${ok ? "✓" : "✗"} ${o.nom.padEnd(10)} ${fmt(v).padEnd(12)} (minimum ${o.min.join(".")})`)
  if (!ok) {
    log(`     ${o.pourquoi}`)
    log(`     → ${o.commeInstaller}`)
    rapport.aFaire.push({ quoi: o.nom, commande: o.commeInstaller, manuel: true })
  }
}

const systemeOk = rapport.systeme.every((s) => s.ok)

log("\n  Bibliothèque des 99 styles (Lemo-Opuscar)")

const setup = trouverSetup()
rapport.lemo.plugin = Boolean(setup)
log(`   ${setup ? "✓" : "✗"} plugin lemo-opuscar@lemolab ${setup ? "installé" : "absent"}`)
if (!setup) {
  const cmds = [
    "claude plugin marketplace add https://github.com/lemomo-ai/lemo-opuscar.git",
    "claude plugin install lemo-opuscar@lemolab",
  ]
  cmds.forEach((c) => log(`     → ${c}`))
  rapport.aFaire.push({ quoi: "plugin Lemo-Opuscar", commande: cmds.join(" && "), manuel: true })
}

rapport.lemo.bibliotheque = fs.existsSync(path.join(LIB, "styles"))
const nbStyles = rapport.lemo.bibliotheque
  ? fs.readdirSync(path.join(LIB, "styles")).filter((d) => !d.startsWith("_") && !d.includes(".")).length
  : 0
rapport.lemo.styles = nbStyles
log(`   ${rapport.lemo.bibliotheque ? "✓" : "✗"} bibliothèque ${rapport.lemo.bibliotheque ? `(${nbStyles} styles)` : "absente"}`)

for (const [tier, marqueur] of Object.entries(MARQUEURS)) {
  const ok = fs.existsSync(path.join(LIB, marqueur))
  rapport.lemo[tier] = ok
  log(`   ${ok ? "✓" : "✗"} paquets « ${tier} »`)
}
log("   · paquets « voice » volontairement ignorés : on produit la voix avec ElevenLabs")

// --- Installation ------------------------------------------------------------

const lemoAFaire = setup && (!rapport.lemo.bibliotheque || !rapport.lemo.core || !rapport.lemo.music)

if (lemoAFaire && INSTALLER) {
  if (!systemeOk) {
    log("\n  ⚠ Outils système manquants : installe-les d'abord, puis relance.")
  } else {
    log("\n  Installation de la bibliothèque (quelques minutes)…\n")
    const etapes = [
      ["bibliothèque", []],
      ["paquets core", ["deps"]],
      ["paquets music", ["deps", "music"]],
    ]
    for (const [nom, extra] of etapes) {
      log(`   … ${nom}`)
      const r = run("sh", [setup, ...extra], { stdio: JSON_OUT ? "pipe" : "inherit", timeout: 20 * 60 * 1000 })
      if (!r.ok) {
        log(`   ✗ échec sur « ${nom} ». Relancer : sh "${setup}" ${extra.join(" ")}`)
        rapport.erreur = `échec sur ${nom}`
        break
      }
    }
    rapport.lemo.bibliotheque = fs.existsSync(path.join(LIB, "styles"))
    for (const [tier, m] of Object.entries(MARQUEURS)) rapport.lemo[tier] = fs.existsSync(path.join(LIB, m))
  }
} else if (lemoAFaire) {
  log("\n  À installer : relance avec --installer")
  rapport.aFaire.push({ quoi: "bibliothèque Lemo", commande: "node tools/preparer_poste.mjs --installer", manuel: false })
}

// --- Verdict -----------------------------------------------------------------

rapport.pret = systemeOk && rapport.lemo.plugin && rapport.lemo.bibliotheque && rapport.lemo.core && rapport.lemo.music

if (JSON_OUT) {
  console.log(JSON.stringify(rapport, null, 2))
} else {
  log("\n  " + "─".repeat(46))
  log(rapport.pret
    ? "  ✓ Poste prêt. Demande ta vidéo, le format « lemo-studio » est disponible.\n"
    : "  ✗ Poste incomplet. Règle les points ✗ ci-dessus, puis relance.\n")
}

process.exitCode = rapport.pret ? 0 : 1
