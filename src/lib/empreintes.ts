import "server-only"
import fs from "node:fs"
import fsp from "node:fs/promises"
import path from "node:path"
import { createHash } from "node:crypto"

/**
 * Registre des empreintes : « ce fichier est-il déjà dans le projet ? »
 *
 * Toute photo, vidéo ou son envoyé pour l'analyse passe par ici. On compare le CONTENU
 * (sha256), jamais le nom : la même capture renommée dix fois est reconnue. Un fichier
 * déjà présent n'est pas enregistré une deuxième fois, quel que soit le lot ou la chaîne
 * où se trouve l'original.
 *
 * Deux limites à connaître :
 *  - Comparaison exacte, octet par octet. Une capture ré-enregistrée en JPEG, une vidéo
 *    ré-encodée ou une image redimensionnée sont des fichiers DIFFÉRENTS et passent.
 *  - Le registre est un simple fichier JSON à côté des médias. S'il est supprimé, il se
 *    reconstruit tout seul au prochain envoi (plus lent une fois, puis normal).
 *
 * Pourquoi un registre et pas une relecture à chaque fois : avec quelques milliers de
 * fichiers et des vidéos de plusieurs centaines de méga-octets, re-hacher le disque à
 * chaque envoi prendrait des minutes. Ici chaque fichier n'est lu qu'UNE fois ; ensuite
 * sa taille et sa date de modification suffisent à savoir que son empreinte est bonne.
 */

const NOM_REGISTRE = ".empreintes.json"
/** Jamais hachés : ce sont les fiches du lot, pas des médias. */
const IGNORES = new Set(["lot.json", "DEMANDE.md", NOM_REGISTRE])
/** Jamais parcourus, même s'ils se trouvent sous un dossier surveillé. */
const DOSSIERS_EXCLUS = new Set(["node_modules", ".git", ".next", "build", "images", "cache"])
/**
 * TOUT fichier des dossiers surveillés est suivi, pas seulement les photos et les vidéos.
 * Décidé le 2026-12-08 : aucun doublon ne reste dans le projet, sans exception.
 *
 * Y compris les dossiers de travail des outils de montage (`_clips`) : ce sont des
 * brouillons que `tools/montage_resume.py` réécrit entièrement à chaque exécution.
 * Un dossier de travail encore actif est protégé — voir `proteges`.
 */

type Entree = { taille: number; mtime: number; hash: string }
type Registre = { version: 1; fichiers: Record<string, Entree> }

/** Un fichier reconnu comme déjà présent. */
export type DejaLa = { chemin: string; lot: string | null }

const vide = (): Registre => ({ version: 1, fichiers: {} })

/**
 * Dossiers de médias déjà analysés qui n'appartiennent à aucune chaîne. Ils comptent pour
 * la DÉTECTION (on n'importe pas deux fois la même capture) mais jamais pour la
 * suppression : ces fichiers servent au montage.
 */
export const DOSSIERS_HISTORIQUES = ["video_reference"]

/** Tous les dossiers à surveiller pour un compte : ses chaînes, plus l'historique pour l'admin. */
export function dossiersSurveilles(refs: (string | null | undefined)[], role: string) {
  const l = refs.filter((x): x is string => !!x)
  return [...new Set(role === "admin" ? [...l, ...DOSSIERS_HISTORIQUES] : l)]
}

/* ----------------------------- lecture / écriture ----------------------------- */

function lire(base: string): Registre {
  try {
    const r = JSON.parse(fs.readFileSync(path.join(base, NOM_REGISTRE), "utf8")) as Registre
    return r?.version === 1 && r.fichiers ? r : vide()
  } catch {
    return vide() // absent ou illisible : on repart de zéro, il se reconstruit.
  }
}

function ecrire(base: string, r: Registre) {
  const f = path.join(base, NOM_REGISTRE), tmp = `${f}.part`
  fs.writeFileSync(tmp, JSON.stringify(r))
  fs.renameSync(tmp, f) // écriture atomique : jamais de registre à moitié écrit.
}

/** Le registre chargé, gardé en mémoire : un envoi de 50 fichiers ne relit pas 50 fois le JSON. */
const EN_MEMOIRE = new Map<string, Registre>()
const registre = (base: string) => {
  let r = EN_MEMOIRE.get(base)
  if (!r) EN_MEMOIRE.set(base, (r = lire(base)))
  return r
}

/* ----------------------------------- hachage ---------------------------------- */

/** Empreinte d'un fichier, lu par morceaux : une vidéo de 2 Go ne passe jamais en mémoire. */
export async function hacherFichier(f: string) {
  const h = createHash("sha256")
  const flux = fs.createReadStream(f, { highWaterMark: 1 << 20 })
  for await (const morceau of flux) h.update(morceau as Buffer)
  return h.digest("hex")
}

export const hacherDonnees = (d: Buffer) => createHash("sha256").update(d).digest("hex")

/* ------------------------------- parcours du disque --------------------------- */

function* parcourir(racine: string): Generator<string> {
  let noms: fs.Dirent[]
  try {
    noms = fs.readdirSync(racine, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of noms) {
    const f = path.join(racine, e.name)
    if (e.isDirectory()) {
      if (!DOSSIERS_EXCLUS.has(e.name) && !e.name.startsWith(".")) yield* parcourir(f)
    } else if (e.isFile() && !IGNORES.has(e.name) && !e.name.endsWith(".part") && !e.name.startsWith(".")) {
      yield f
    }
  }
}

/**
 * Met le registre à jour pour les dossiers donnés : les fichiers disparus sortent, les
 * nouveaux et les modifiés sont hachés. Renvoie l'empreinte de chaque fichier présent.
 *
 * Les dossiers sont donnés en relatif à `base` (ex. « foot », « yout/lots »).
 */
export async function rafraichir(base: string, dossiers: string[]) {
  const r = registre(base)
  const vus = new Set<string>()
  let nouveaux = 0

  for (const d of dossiers) {
    const racine = path.resolve(base, d)
    if (!racine.startsWith(path.resolve(base)) || !fs.existsSync(racine)) continue
    for (const f of parcourir(racine)) {
      const rel = path.relative(base, f).split(path.sep).join("/")
      vus.add(rel)
      const s = fs.statSync(f)
      const connu = r.fichiers[rel]
      // Taille ET date inchangées : l'empreinte enregistrée est encore bonne, on ne relit pas.
      if (connu && connu.taille === s.size && connu.mtime === Math.floor(s.mtimeMs)) continue
      r.fichiers[rel] = { taille: s.size, mtime: Math.floor(s.mtimeMs), hash: await hacherFichier(f) }
      nouveaux++
    }
  }

  // Un fichier supprimé à la main ne doit plus bloquer un nouvel envoi du même contenu.
  let partis = 0
  for (const rel of Object.keys(r.fichiers)) {
    if (vus.has(rel)) continue
    const dedans = dossiers.some((d) => rel === d || rel.startsWith(`${d}/`))
    if (dedans) { delete r.fichiers[rel]; partis++ }
  }

  if (nouveaux || partis) ecrire(base, r)
  return r
}

/** Où se trouve déjà ce contenu, ou null. `lot` est renseigné si l'original est dans un lot. */
export async function chercher(base: string, dossiers: string[], hash: string): Promise<DejaLa | null> {
  const r = await rafraichir(base, dossiers)
  for (const [rel, e] of Object.entries(r.fichiers)) {
    if (e.hash !== hash) continue
    const m = /(?:^|\/)lots\/([^/]+)\//.exec(rel)
    return { chemin: rel, lot: m ? m[1] : null }
  }
  return null
}

/** Enregistre un fichier qui vient d'être écrit, sans reparcourir le disque. */
export function enregistrer(base: string, fichier: string, hash: string) {
  const r = registre(base)
  const s = fs.statSync(fichier)
  r.fichiers[path.relative(base, fichier).split(path.sep).join("/")] = { taille: s.size, mtime: Math.floor(s.mtimeMs), hash }
  ecrire(base, r)
}

/** Retire une entrée (fichier supprimé par le studio). */
export function oublier(base: string, fichier: string) {
  const r = registre(base)
  delete r.fichiers[path.relative(base, fichier).split(path.sep).join("/")]
  ecrire(base, r)
}

/* --------------------------- vérification générale ---------------------------- */

export type Groupe = { hash: string; garde: string; copies: string[] }

/** Un fichier dans un dossier « lots » est une référence envoyée ; ailleurs, c'est un fichier de travail. */
const dansUnLot = (rel: string) => rel.includes("/lots/")

/**
 * Tous les contenus présents plus d'une fois dans les dossiers surveillés.
 *
 * `garde` = l'exemplaire conservé, `copies` = ceux à supprimer. Le gardé est choisi dans
 * cet ordre :
 *   1. hors d'un dossier « lots » (branding, rushes, video_reference) — ce sont les
 *      fichiers que les scripts de montage appellent par leur chemin ;
 *   2. le plus ancien ;
 *   3. le chemin le plus court, pour que le résultat soit toujours le même.
 */
export async function groupesDoublons(base: string, dossiers: string[]): Promise<Groupe[]> {
  const r = await rafraichir(base, dossiers)
  const par = new Map<string, { rel: string; mtime: number }[]>()
  for (const [rel, e] of Object.entries(r.fichiers)) {
    const l = par.get(e.hash) ?? []
    l.push({ rel, mtime: e.mtime })
    par.set(e.hash, l)
  }
  return [...par.entries()]
    .filter(([, l]) => l.length > 1)
    .map(([hash, l]) => {
      const tri = l.sort((a, b) =>
        Number(dansUnLot(a.rel)) - Number(dansUnLot(b.rel)) || a.mtime - b.mtime || a.rel.localeCompare(b.rel))
      return { hash, garde: tri[0].rel, copies: tri.slice(1).map((x) => x.rel) }
    })
    .sort((a, b) => b.copies.length - a.copies.length)
}

/**
 * Combien de temps un fichier est protégé après sa dernière écriture.
 *
 * Un montage en cours écrit ses brouillons au fil de l'eau : si le ménage passait à ce
 * moment-là, il effacerait des fichiers dont ffmpeg a encore besoin. Trente minutes sans
 * aucune écriture = le travail est fini, on peut nettoyer.
 */
const QUARANTAINE_MS = 30 * 60 * 1000

/** Le dossier de travail qui contient ce fichier, ou null. */
function racineDeTravail(rel: string) {
  const parts = rel.split("/")
  const i = parts.findIndex((d, k) => k < parts.length - 1 && d.startsWith("_"))
  return i === -1 ? null : parts.slice(0, i + 1).join("/")
}

/**
 * Les fichiers qu'on ne touche pas : ceux écrits il y a moins de QUARANTAINE_MS, et TOUT
 * le contenu d'un dossier de travail encore actif. Un dossier de travail est traité en
 * bloc : ffmpeg lit ses fichiers par leur nom, il ne doit pas en manquer un seul pendant
 * que le montage tourne.
 */
function proteges(fichiers: Record<string, Entree>, maintenant = Date.now()) {
  const limite = maintenant - QUARANTAINE_MS
  const dossiersActifs = new Set<string>()
  for (const [rel, e] of Object.entries(fichiers)) {
    if (e.mtime <= limite) continue
    const racine = racineDeTravail(rel)
    if (racine) dossiersActifs.add(racine)
  }
  const set = new Set<string>()
  for (const [rel, e] of Object.entries(fichiers)) {
    const racine = racineDeTravail(rel)
    if (e.mtime > limite || (racine && dossiersActifs.has(racine))) set.add(rel)
  }
  return set
}

/**
 * Supprime TOUS les doublons des dossiers surveillés : un seul exemplaire de chaque
 * contenu reste dans le projet, où qu'il se trouve (lot, branding, rushes,
 * video_reference). Décidé le 2026-12-08 : « il n'y aura pas de doublon dans le projet ».
 *
 * Attention : un script de montage qui appelait la copie supprimée par son chemin ne la
 * trouvera plus. C'est pour ça que l'exemplaire gardé est, en priorité, celui qui est
 * HORS d'un dossier « lots » — voir `groupesDoublons`.
 *
 * Les dossiers de travail (`_clips` et tout dossier commençant par « _ ») restent hors
 * du champ : les fichiers identiques y sont produits par les outils de montage, qui les
 * lisent par leur nom. En supprimer un casserait le rendu.
 */
export async function supprimerDoublons(base: string, dossiers: string[], pourDeVrai: boolean) {
  const r = await rafraichir(base, dossiers)
  const intouchables = proteges(r.fichiers)
  const groupes = await groupesDoublons(base, dossiers)
  const supprimes: string[] = [], reportes: string[] = []
  for (const g of groupes) {
    for (const rel of g.copies) {
      // Travail en cours : on repasse plus tard, la copie reste.
      if (intouchables.has(rel)) { reportes.push(rel); continue }
      if (pourDeVrai) {
        await fsp.rm(path.resolve(base, rel), { force: true })
        oublier(base, path.resolve(base, rel))
      }
      supprimes.push(rel)
    }
  }
  return { groupes, supprimes, reportes }
}
