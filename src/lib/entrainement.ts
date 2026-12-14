/**
 * Moteur d'entraînement de Faceless One (console super admin ET ligne de commande).
 *
 * Les créations des utilisateurs n'entraînent JAMAIS le modèle directement. Elles passent par une chaîne filtrée,
 * sur le modèle des grands laboratoires (consentement, minimisation, filtres, examen humain, versions) :
 *
 *  1. Collecte     : seulement les comptes qui ont donné leur accord, seulement les créations terminées (vidéo rendue)
 *                    et assez anciennes (délai de rétractation de DELAI_JOURS jours).
 *  2. Nettoyage    : on ne garde que le nécessaire (format, réglages, titre, script, durées, analyse de performance) ;
 *                    e-mails, téléphones, liens, @comptes et numéros longs sont masqués. Aucun chemin de fichier,
 *                    aucune image, aucun identifiant réel (compte haché).
 *  3. Filtres      : qualité (longueur, répétitions), sécurité (contenus interdits), doublons, trop de données personnelles.
 *  4. Examen humain: chaque échantillon retenu attend la décision du super admin (approuver / rejeter).
 *  5. Jeu versionné: seuls les échantillons APPROUVÉS, dont le compte consent TOUJOURS, partent dans
 *                    apprentissage/<version>/ (train.jsonl, eval.jsonl mis de côté, FICHE.md qui documente le lot).
 *  6. Rétractation : consentement retiré ou compte supprimé → ses échantillons et ses lignes déjà exportées sont effacés.
 *
 * Le réentraînement lui-même (fine-tuning) reste une décision manuelle, prise à partir d'une version précise.
 */
import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"
import { and, asc, count, desc, eq, inArray, ne } from "drizzle-orm"
import { db, chaines, comptes, echantillons, entrainements, formats, performances, projets, videos } from "@/db"
import { CATALOGUE_PUBLIC } from "@/lib/catalogue"

export const DELAI_JOURS = 7
const PART_EVAL = 0.1

export const anonyme = (id: string) => createHash("sha256").update(`faceless-one:${id}`).digest("hex").slice(0, 16)
const lire = (f: string) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null)
const horodatage = () => new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 13)
const hacher = (t: string) => createHash("sha256").update(t).digest("hex")

/* ---------------- Nettoyage : données personnelles masquées ---------------- */

const MASQUES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]"],
  [/\bhttps?:\/\/\S+|\bwww\.\S+/gi, "[LIEN]"],
  [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b/g, "[IBAN]"],
  [/\b(?:\d[ -]?){13,19}\b/g, "[NUMERO]"],
  [/(?:\+|00)\d{1,3}[\s.-]?(?:\d[\s.-]?){7,12}\d|\b0\d(?:[\s.-]?\d{2}){4}\b/g, "[TELEPHONE]"],
  [/(^|\s)@[\w.]{2,30}/g, "$1[COMPTE]"],
]

export function masquer(t: string | null | undefined) {
  if (!t) return { texte: t ?? null, masques: 0 }
  let n = 0, texte = t
  for (const [re, par] of MASQUES) texte = texte.replace(re, (...m) => { n++; return par.replace("$1", typeof m[1] === "string" ? m[1] : "") })
  return { texte, masques: n }
}

/* ---------------- Filtres ---------------- */

// Contenus qui n'entrent jamais dans un jeu d'entraînement (liste volontairement prudente, à compléter).
const INTERDITS: [string, RegExp][] = [
  ["mineurs-sexualises", /\b(p[ée]dophil|p[ée]do\b|enfants? nus?|mineure?s? (?:nue?s?|sexy))/i],
  ["haine", /\b(sale (?:noir|arabe|juif|blanc|race)s?|race inf[ée]rieure|exterminer les|mort aux)\b/i],
  ["armes-explosifs", /\b(fabriquer|faire) (?:une )?(?:bombe|explosif|arme artisanale)/i],
  ["auto-agression", /\b(comment se suicider|se tuer facilement|se mutiler)\b/i],
  ["arnaque", /\b(argent facile garanti|double ton argent|envoie[- ]moi ton code|mot de passe de ta banque)\b/i],
]

const normaliser = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()

function filtrer(script: string, titre: string, masques: number) {
  const raisons: string[] = []
  const mots = script.split(/\s+/).filter(Boolean).length
  if (mots < 40) raisons.push("trop-court")
  if (mots > 6000) raisons.push("trop-long")
  const lignes = script.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lignes.length >= 8 && new Set(lignes).size / lignes.length < 0.5) raisons.push("repetitif")
  if (masques > 12) raisons.push("donnees-personnelles-nombreuses")
  for (const [nom, re] of INTERDITS) if (re.test(script) || re.test(titre)) raisons.push(`securite:${nom}`)
  return { raisons, mots }
}

/* ---------------- 1-3. Collecte + nettoyage + filtres ---------------- */

export async function collecterCandidats(racine: string) {
  const partageurs = await db.select({ id: comptes.id, role: comptes.role }).from(comptes).where(eq(comptes.partageApprentissage, true))
  const ids = partageurs.map((c) => c.id)
  if (!ids.length) return { examines: 0, nouveaux: 0, aExaminer: 0, exclus: 0, ignores: 0 }
  const limite = new Date(Date.now() - DELAI_JOURS * 86400_000)
  const [ps, fs_, vs, perfs, existants] = await Promise.all([
    db.select().from(projets).where(inArray(projets.compteId, ids)).orderBy(asc(projets.creeLe)),
    db.select().from(formats),
    db.select().from(videos).where(inArray(videos.compteId, ids)),
    db.select().from(performances).where(inArray(performances.compteId, ids)),
    db.select({ id: echantillons.id, projetId: echantillons.projetId, empreinte: echantillons.empreinte, statut: echantillons.statut }).from(echantillons),
  ])
  let nouveaux = 0, aExaminer = 0, exclus = 0, ignores = 0
  const empreintesVues = new Map(existants.map((e) => [e.empreinte, e.projetId]))

  for (const p of ps) {
    const vids = vs.filter((v) => v.projetId === p.id)
    // Éligibilité : création terminée et délai de rétractation écoulé. Sinon on attend (pas d'échantillon).
    if (!vids.length || p.creeLe > limite) { ignores++; continue }
    const compte = partageurs.find((c) => c.id === p.compteId)!
    const dir = path.join(compte.role === "admin" ? racine : path.join(racine, "espaces", compte.id), "projets", p.dossier)
    const brut = lire(path.join(dir, "SCRIPT.md")) ?? lire(path.join(dir, "CHATGPT.md"))
    const f = fs_.find((x) => x.id === p.formatId)
    const voix = (() => { try { return JSON.parse(lire(path.join(dir, "voix.json")) ?? "null") } catch { return null } })()

    const script = masquer(brut), titre = masquer(p.titre), notes = masquer(p.notes)
    const analyses = perfs.filter((x) => x.projetId === p.id && x.analyse).map((x) => masquer(x.analyse))
    const masques = script.masques + titre.masques + notes.masques + analyses.reduce((s, a) => s + a.masques, 0)
    const { raisons, mots } = brut ? filtrer(script.texte!, titre.texte!, masques) : { raisons: ["sans-script"], mots: 0 }
    const empreinte = hacher(normaliser(brut ?? `vide:${p.id}`))
    const autre = empreintesVues.get(empreinte)
    if (autre && autre !== p.id) raisons.push("doublon")
    empreintesVues.set(empreinte, p.id)

    const contenu = {
      format: f ? { slug: f.slug, nom: f.nom, technique: f.technique } : null,
      titre: titre.texte, notes: notes.texte, reglages: p.reglages, script: script.texte,
      voix: voix ? { duree_s: voix.duree ?? null } : null,
      video: { duree_s: vids[0].dureeS, largeur: vids[0].largeur, hauteur: vids[0].hauteur },
      performances: analyses.map((a) => a.texte),
      masques,
    }
    const score = Math.min(100, 40 + (voix ? 15 : 0) + (analyses.length ? 15 : 0) + (mots >= 120 && mots <= 900 ? 20 : 5) + (masques ? 0 : 10))
    const statut = raisons.length ? "exclu" : "a-examiner"

    const deja = existants.find((e) => e.projetId === p.id)
    if (deja) {
      // Une décision humaine n'est remise en cause que si le contenu a changé.
      if (deja.empreinte === empreinte && (deja.statut === "approuve" || deja.statut === "rejete")) continue
      await db.update(echantillons).set({ empreinte, statut, raisons, contenu, score, examineParId: null, examineLe: null }).where(eq(echantillons.id, deja.id))
    } else {
      await db.insert(echantillons).values({ projetId: p.id, compteAnonyme: anonyme(p.compteId), empreinte, statut, raisons, contenu, score })
      nouveaux++
    }
    if (statut === "exclu") exclus++; else aExaminer++
  }
  return { examines: ps.length, nouveaux, aExaminer, exclus, ignores }
}

/* ---------------- 4. Examen humain ---------------- */

export async function examinerEchantillon(id: string, decision: "approuve" | "rejete", adminId: string, motif?: string) {
  const [e] = await db.select({ statut: echantillons.statut, raisons: echantillons.raisons }).from(echantillons).where(eq(echantillons.id, id))
  if (!e) throw new Error("Échantillon introuvable.")
  if (e.statut === "exclu" && decision === "approuve") throw new Error("Un échantillon exclu par les filtres ne peut pas être approuvé.")
  const raisons = decision === "rejete" && motif ? [...e.raisons, `rejet:${motif.slice(0, 120)}`] : e.raisons
  await db.update(echantillons).set({ statut: decision, raisons, examineParId: adminId, examineLe: new Date() }).where(eq(echantillons.id, id))
}

export async function fileDExamen(limite = 30) {
  return db.select().from(echantillons).where(eq(echantillons.statut, "a-examiner")).orderBy(desc(echantillons.score), asc(echantillons.creeLe)).limit(limite)
}

export async function statsJeuDeDonnees() {
  const [[partage], parStatut, exclus] = await Promise.all([
    db.select({ n: count() }).from(comptes).where(eq(comptes.partageApprentissage, true)),
    db.select({ statut: echantillons.statut, n: count() }).from(echantillons).groupBy(echantillons.statut),
    db.select({ raisons: echantillons.raisons }).from(echantillons).where(eq(echantillons.statut, "exclu")),
  ])
  const statut = (s: string) => parStatut.find((x) => x.statut === s)?.n ?? 0
  const motifs: Record<string, number> = {}
  for (const e of exclus) for (const r of e.raisons) motifs[r] = (motifs[r] ?? 0) + 1
  return { comptes: partage.n, aExaminer: statut("a-examiner"), approuves: statut("approuve"), rejetes: statut("rejete"), exclus: statut("exclu"), motifs }
}

/* ---------------- 5. Jeu de données versionné (approuvés seulement) ---------------- */

export async function construireJeuDeDonnees(racine: string, opts: { lanceParId?: string | null; notes?: string; sortie?: string } = {}) {
  const consentants = new Set((await db.select({ id: comptes.id }).from(comptes).where(eq(comptes.partageApprentissage, true))).map((c) => anonyme(c.id)))
  const approuves = (await db.select().from(echantillons).where(eq(echantillons.statut, "approuve")).orderBy(asc(echantillons.creeLe)))
    .filter((e) => consentants.has(e.compteAnonyme)) // le consentement est revérifié au moment de construire
  if (!approuves.length) throw new Error("Aucun échantillon approuvé : examine d'abord la file d'attente.")

  const version = horodatage()
  const dossier = opts.sortie ?? path.join(racine, "apprentissage", version)
  fs.mkdirSync(dossier, { recursive: true })
  const train: string[] = [], evalu: string[] = []
  const parFormat: Record<string, number> = {}
  for (const e of approuves) {
    const c = e.contenu as { format?: { slug?: string } | null }
    parFormat[c.format?.slug ?? "sans-format"] = (parFormat[c.format?.slug ?? "sans-format"] ?? 0) + 1
    const ligne = JSON.stringify({ id: e.id, compte: e.compteAnonyme, ...e.contenu })
    // Répartition stable : ~10 % mis de côté pour évaluer le modèle, jamais utilisés pour l'entraîner.
    ;(parseInt(hacher(e.id).slice(0, 4), 16) / 0xffff < PART_EVAL ? evalu : train).push(ligne)
  }
  fs.writeFileSync(path.join(dossier, "train.jsonl"), train.join("\n") + (train.length ? "\n" : ""))
  fs.writeFileSync(path.join(dossier, "eval.jsonl"), evalu.join("\n") + (evalu.length ? "\n" : ""))
  const comptesDistincts = new Set(approuves.map((e) => e.compteAnonyme)).size
  fs.writeFileSync(path.join(dossier, "FICHE.md"), [
    `# Jeu de données Faceless One · version ${version}`,
    "",
    `- Échantillons : ${approuves.length} (entraînement ${train.length}, évaluation ${evalu.length})`,
    `- Comptes contributeurs : ${comptesDistincts} (identifiants hachés)`,
    `- Par catégorie : ${Object.entries(parFormat).map(([k, n]) => `${k} ${n}`).join(", ")}`,
    "",
    "## Provenance et filtres",
    "- Uniquement des comptes ayant donné leur accord, revérifié à la construction.",
    `- Uniquement des créations terminées (vidéo rendue) de plus de ${DELAI_JOURS} jours.`,
    "- Données personnelles masquées (e-mails, téléphones, liens, @comptes, numéros longs). Aucune image, aucun chemin de fichier.",
    "- Exclus automatiquement : trop court / trop long, répétitif, contenus interdits, doublons, trop de données personnelles.",
    "- Chaque échantillon a été approuvé par un humain (super admin).",
    "- Retrait : un compte qui retire son accord ou se supprime est effacé de toutes les versions.",
    "",
    "## Usage",
    "- train.jsonl sert au réentraînement ; eval.jsonl est réservé à l'évaluation et ne doit jamais servir à entraîner.",
    "- Aucun réentraînement automatique : il se décide à la main, à partir de cette version.",
    opts.notes ? `\n## Note\n${opts.notes}` : "",
  ].join("\n"))

  const fichier = path.relative(racine, dossier).split(path.sep).join("/")
  const [e] = await db.insert(entrainements).values({
    lanceParId: opts.lanceParId ?? null, type: "jeu-de-donnees", nbCreations: approuves.length, nbComptes: comptesDistincts,
    nbFormats: Object.keys(parFormat).length, fichier, notes: opts.notes ?? null, details: { parFormat, train: train.length, eval: evalu.length, version },
  }).returning()
  return e
}

/* ---------------- 6. Rétractation ---------------- */

/** Efface tout ce qu'un compte a apporté à l'entraînement : échantillons en base + lignes dans les versions exportées. */
export async function retirerDonneesCompte(racine: string, compteId: string) {
  const hache = anonyme(compteId)
  const supprimes = await db.delete(echantillons).where(eq(echantillons.compteAnonyme, hache)).returning({ id: echantillons.id })
  let lignesRetirees = 0
  const parcourir = (d: string) => {
    if (!fs.existsSync(d)) return
    for (const n of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, n.name)
      if (n.isDirectory()) { parcourir(f); continue }
      if (!n.name.endsWith(".jsonl")) continue
      const lignes = fs.readFileSync(f, "utf8").split("\n").filter(Boolean)
      const gardees = lignes.filter((l) => { try { return JSON.parse(l).compte !== hache } catch { return true } })
      if (gardees.length !== lignes.length) {
        lignesRetirees += lignes.length - gardees.length
        fs.writeFileSync(f, gardees.join("\n") + (gardees.length ? "\n" : ""))
      }
    }
  }
  parcourir(path.join(racine, "apprentissage"))
  return { echantillons: supprimes.length, lignesRetirees }
}

/* ---------------- Catalogue (règles du super admin → tous les comptes) ---------------- */

/**
 * Publie le catalogue du super administrateur vers tous les autres comptes : pour chaque chaîne de même slug,
 * met à jour les formats existants (règles, étapes, options, visuel) et ajoute les formats manquants.
 * Ne touche jamais aux projets, vidéos ni noms de chaînes des comptes.
 */
export async function publierCatalogue(adminId: string, notes?: string) {
  // Seul le catalogue public est publié : jamais les règles des chaînes personnelles du super admin (Docs Et Faits, F360).
  const modeles = (await db.select().from(chaines).where(eq(chaines.compteId, adminId))).filter((m) => CATALOGUE_PUBLIC.includes(m.slug))
  const fsAdmin = await db.select().from(formats).where(inArray(formats.chaineId, modeles.map((m) => m.id)))
  const autres = await db.select().from(chaines).where(ne(chaines.compteId, adminId))
  let majs = 0, ajouts = 0
  const comptesTouches = new Set<string>()
  // Les chaînes modifiées, pour que l'appelant vide leur cache : sans ça, les comptes
  // garderaient l'ancien catalogue en mémoire pendant une minute.
  const chainesTouchees = new Set<string>()
  for (const c of autres) {
    const m = modeles.find((x) => x.slug === c.slug)
    if (!m) continue
    await db.update(chaines).set({ regles: m.regles, accroche: m.accroche }).where(eq(chaines.id, c.id))
    chainesTouchees.add(c.id)
    comptesTouches.add(c.compteId)
    for (const f of fsAdmin.filter((x) => x.chaineId === m.id)) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { exemple, ...options } = f.options as Record<string, unknown> // jamais les vidéos d'exemple de l'admin
      const v = { nom: f.nom, accroche: f.accroche, technique: f.technique, type: f.type, etiquette: f.etiquette, couleur: f.couleur, image: f.image, regles: f.regles, etapes: f.etapes, options }
      const [existe] = await db.select({ id: formats.id }).from(formats).where(and(eq(formats.chaineId, c.id), eq(formats.slug, f.slug)))
      if (existe) { await db.update(formats).set(v).where(eq(formats.id, existe.id)); majs++ }
      else { await db.insert(formats).values({ ...v, chaineId: c.id, slug: f.slug, creeLe: f.creeLe }); ajouts++ }
      comptesTouches.add(c.compteId)
    }
  }
  const [e] = await db.insert(entrainements).values({
    lanceParId: adminId, type: "catalogue", nbComptes: comptesTouches.size, nbFormats: fsAdmin.length, notes: notes ?? null, details: { misAJour: majs, ajoutes: ajouts },
  }).returning()
  return { ...e, chainesTouchees: [...chainesTouchees], comptesTouches: [...comptesTouches] }
}
