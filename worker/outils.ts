/**
 * Les mains de l'agent : lire, écrire, lister, exécuter.
 *
 * Tout est enfermé dans l'atelier du travail (`/travail/<renduId>`). Un chemin qui en sort,
 * un lien symbolique qui pointe ailleurs, un `..` : refusé. Le modèle n'a aucun accès au
 * reste de la machine, et surtout pas aux projets des autres comptes.
 */
import { exec } from "node:child_process"
import { mkdir, readFile, readdir, realpath, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Outil } from "@/lib/ia/client"

/** Au-delà, une commande est coupée : un ffmpeg parti en boucle ne doit pas tenir le worker. */
const DELAI_COMMANDE_MS = 15 * 60 * 1000
/** Ce qu'on rend au modèle d'une sortie de commande. Au-delà, on coupe : ça coûte des jetons. */
const SORTIE_MAX = 20_000
/** Un fichier plus gros que ça ne se lit pas d'un coup. */
const LECTURE_MAX = 400_000

/**
 * Interdit partout dans la ligne de commande, pas seulement en premier mot : `pip install`
 * déposerait des paquets dans le Python de la machine, donc hors de l'atelier. L'agent
 * travaille avec ce qui est déjà installé.
 */
const MOTIFS_INTERDITS: { motif: RegExp; raison: string }[] = [
  { motif: /(^|[\s;&|])pip\b|-m\s+pip\b|easy_install\b|\bnpm\s+(i|install|add)\b|\bnpx\s+--yes\b/i,
    raison: "installer un paquet toucherait la machine, hors de l'atelier. Utilise ce qui est déjà là." },
  { motif: /\bcurl\b|\bwget\b|\bInvoke-WebRequest\b|\bftp\b/i,
    raison: "l'atelier n'a pas accès au réseau." },
]

/** Les commandes que l'agent peut lancer. Tout le reste est refusé, nommément. */
const COMMANDES_PERMISES = [
  "ffmpeg", "ffprobe", "python", "python3", "node", "npx",
  "ls", "dir", "cat", "head", "tail", "wc", "cp", "mv", "mkdir", "rm", "echo", "find",
]

export class SortieDAtelier extends Error {}

/**
 * Transforme un chemin donné par le modèle en chemin réel, et vérifie qu'il reste dedans.
 * On compare les chemins *résolus* : c'est la seule façon d'attraper un lien symbolique.
 */
async function dansLAtelier(atelier: string, relatif: string) {
  if (path.isAbsolute(relatif)) throw new SortieDAtelier("Donne un chemin relatif à l'atelier.")
  const vise = path.resolve(atelier, relatif)
  const racine = await realpath(atelier)
  // Le fichier n'existe pas encore (écriture) : on vérifie le dossier parent, qui existe.
  const aVerifier = await realpath(vise).catch(() => null)
  const reel = aVerifier ?? path.join(await realpath(path.dirname(vise)).catch(() => racine), path.basename(vise))
  if (reel !== racine && !reel.startsWith(racine + path.sep)) {
    throw new SortieDAtelier(`« ${relatif} » sort de l'atelier. Tout doit rester dedans.`)
  }
  // Le relatif se calcule depuis la racine RÉSOLUE, jamais depuis `atelier` : sous Windows,
  // realpath rend la forme longue (« HP RYZEN 7 ») là où `atelier` garde la forme courte
  // (« HPRYZE~1 »), et path.relative entre les deux produit un chemin absurde.
  return { reel, relatif: path.relative(racine, reel).split(path.sep).join("/") }
}

export type Boite = {
  /** Ce que l'agent peut appeler, au format attendu par le modèle. */
  outils: Outil[]
  /** Exécute un appel et rend le texte à renvoyer au modèle. Ne lève jamais. */
  executer(nom: string, args: Record<string, unknown>): Promise<string>
  /** Les fichiers produits, pour que le worker sache quoi livrer. */
  ecrits: Set<string>
}

export function boiteAOutils(atelier: string): Boite {
  const ecrits = new Set<string>()

  const outils: Outil[] = [
    {
      nom: "ecrire_fichier",
      description:
        "Écrit un fichier dans l'atelier (le remplace s'il existe). Crée les dossiers manquants. "
        + "Sert à poser le script, la scène HTML, un script Python de montage…",
      parametres: {
        type: "object",
        properties: {
          chemin: { type: "string", description: "Chemin relatif à l'atelier, ex. scene.html" },
          contenu: { type: "string", description: "Le contenu complet du fichier" },
        },
        required: ["chemin", "contenu"],
      },
    },
    {
      nom: "lire_fichier",
      description: "Lit un fichier de l'atelier.",
      parametres: {
        type: "object",
        properties: { chemin: { type: "string", description: "Chemin relatif à l'atelier" } },
        required: ["chemin"],
      },
    },
    {
      nom: "lister",
      description: "Liste le contenu d'un dossier de l'atelier, avec la taille des fichiers.",
      parametres: {
        type: "object",
        properties: { chemin: { type: "string", description: "Chemin relatif, « . » pour la racine" } },
        required: [],
      },
    },
    {
      nom: "capturer",
      description:
        "Photographie une page HTML image par image et rend une suite de PNG. C'est la façon "
        + "de fabriquer les images ici : tu n'as pas à chercher un navigateur, il est fourni. "
        + "La page doit exposer « window.rendre = (t) => {…} » qui place la scène à l'instant t "
        + "(en secondes). Ensuite, assemble les PNG en mp4 avec ffmpeg.",
      parametres: {
        type: "object",
        properties: {
          page: { type: "string", description: "Chemin relatif de la page, ex. scene.html" },
          images: { type: "number", description: "Nombre d'images à produire (durée × fps)" },
          fps: { type: "number", description: "Images par seconde, 30 d'ordinaire" },
          largeur: { type: "number", description: "Largeur en pixels, ex. 1080" },
          hauteur: { type: "number", description: "Hauteur en pixels, ex. 1920" },
          sortie: { type: "string", description: "Dossier où ranger les PNG, « images » par défaut" },
        },
        required: ["page", "images", "fps", "largeur", "hauteur"],
      },
    },
    {
      nom: "executer",
      description:
        `Lance une commande dans l'atelier. Commandes permises : ${COMMANDES_PERMISES.join(", ")}. `
        + "Rend la sortie et le code de retour. Aucun accès au réseau n'est garanti.",
      parametres: {
        type: "object",
        properties: {
          commande: { type: "string", description: "La ligne de commande complète" },
        },
        required: ["commande"],
      },
    },
  ]

  async function executer(nom: string, args: Record<string, unknown>): Promise<string> {
    try {
      switch (nom) {
        case "ecrire_fichier": {
          const chemin = String(args.chemin ?? "")
          const contenu = String(args.contenu ?? "")
          if (!chemin) return "Erreur : il manque le chemin."
          const f = await dansLAtelier(atelier, chemin)
          await mkdir(path.dirname(f.reel), { recursive: true })
          await writeFile(f.reel, contenu, "utf8")
          ecrits.add(f.relatif)
          return `Écrit : ${chemin} (${contenu.length} caractères).`
        }

        case "lire_fichier": {
          const chemin = String(args.chemin ?? "")
          if (!chemin) return "Erreur : il manque le chemin."
          const { reel } = await dansLAtelier(atelier, chemin)
          const info = await stat(reel)
          if (info.size > LECTURE_MAX) {
            return `Erreur : ${chemin} fait ${info.size} octets, trop gros à lire d'un coup. `
              + "Utilise « executer » avec head ou tail."
          }
          return await readFile(reel, "utf8")
        }

        case "lister": {
          const chemin = String(args.chemin ?? ".") || "."
          const { reel } = await dansLAtelier(atelier, chemin)
          const entrees = await readdir(reel, { withFileTypes: true })
          if (!entrees.length) return `${chemin} est vide.`
          const lignes = await Promise.all(entrees.map(async (e) => {
            if (e.isDirectory()) return `${e.name}/`
            const i = await stat(path.join(reel, e.name)).catch(() => null)
            return `${e.name}  ${i ? i.size : "?"} o`
          }))
          return lignes.join("\n")
        }

        case "capturer": {
          const page = String(args.page ?? "")
          if (!page) return "Erreur : il manque le nom de la page."
          // On vérifie que la page est bien dans l'atelier avant de lancer le navigateur.
          await dansLAtelier(atelier, page)
          const sortie = String(args.sortie ?? "images") || "images"
          await dansLAtelier(atelier, sortie)
          const n = Math.min(Math.max(Number(args.images) || 0, 1), IMAGES_MAX)
          if (!Number(args.images)) return "Erreur : il manque le nombre d'images."
          const script = path.join(import.meta.dirname, "capturer.mjs")
          const r = await lancer(
            [
              "node", JSON.stringify(script), JSON.stringify(atelier), JSON.stringify(page),
              String(n), String(Number(args.fps) || 30),
              String(Number(args.largeur) || 1080), String(Number(args.hauteur) || 1920),
              JSON.stringify(sortie),
            ].join(" "),
            atelier,
            // Le navigateur a besoin du vrai environnement pour trouver Chromium.
            true,
          )
          if (n < Number(args.images)) {
            return `${r}
[limité à ${IMAGES_MAX} images : au-delà, le rendu ne finit jamais]`
          }
          return r
        }

        case "executer": {
          const commande = String(args.commande ?? "").trim()
          if (!commande) return "Erreur : il manque la commande."
          for (const { motif, raison } of MOTIFS_INTERDITS) {
            if (motif.test(commande)) return `Erreur : refusé — ${raison}`
          }
          const premier = commande.split(/\s+/)[0].replace(/\.exe$/i, "")
          if (!COMMANDES_PERMISES.includes(path.basename(premier))) {
            return `Erreur : « ${premier} » n'est pas permis. Commandes permises : ${COMMANDES_PERMISES.join(", ")}.`
          }
          return await lancer(commande, atelier)
        }

        default:
          return `Erreur : outil « ${nom} » inconnu.`
      }
    } catch (e) {
      // Une erreur d'outil se raconte au modèle, elle ne fait pas tomber le travail :
      // il doit pouvoir se reprendre tout seul.
      return `Erreur : ${e instanceof Error ? e.message : String(e)}`
    }
  }

  return { outils, executer, ecrits }
}

/** Au-delà, un rendu ne finit jamais : 3 minutes à 30 img/s. */
const IMAGES_MAX = 5400

function lancer(commande: string, cwd: string, environnementComplet = false) {
  return new Promise<string>((resoudre) => {
    exec(commande, {
      cwd, timeout: DELAI_COMMANDE_MS, maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
      // L'agent n'hérite pas de notre environnement : pas de DATABASE_URL, pas de clés d'API.
      env: environnementComplet
        // Seul notre propre script de capture y a droit : Chromium a besoin de HOME,
        // LOCALAPPDATA… pour se lancer. L'agent, lui, n'y a jamais accès.
        ? { ...process.env, DATABASE_URL: "", DATABASE_URL_UNPOOLED: "", AUTH_SECRET: "" }
        : {
            PATH: process.env.PATH ?? "", SYSTEMROOT: process.env.SYSTEMROOT ?? "",
            TEMP: cwd, TMP: cwd, NODE_ENV: "production",
            PIP_REQUIRE_VIRTUALENV: "1", PYTHONDONTWRITEBYTECODE: "1",
          },
    }, (erreur: Error | null, sortie: string, erreurs: string) => {
      const code = erreur && "code" in erreur ? erreur.code : 0
      const tout = [
        sortie && `--- sortie ---\n${sortie}`,
        erreurs && `--- erreurs ---\n${erreurs}`,
        `--- code de retour : ${code ?? 0} ---`,
      ].filter(Boolean).join("\n")
      resoudre(tout.length > SORTIE_MAX
        ? tout.slice(0, SORTIE_MAX) + `\n[…coupé, ${tout.length - SORTIE_MAX} caractères de plus]`
        : tout)
    })
  })
}
