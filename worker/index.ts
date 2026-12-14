/**
 * Le worker de rendu : il prend les travaux du canal « worker » dans la file Neon et les
 * produit sur notre infrastructure. Voir docs/architecture-rendu.md §3 et §6.
 *
 *   npm run worker              → tourne en boucle
 *   npm run worker -- --une-fois → prend un seul travail puis s'arrête (pratique pour tester)
 *
 * Trois propriétés, tenues ici :
 *  - la file est dans Postgres (`for update skip locked`), rien d'autre à installer ;
 *  - le worker est sans état : on peut le tuer, le relancer, en lancer trois ;
 *  - c'est le même programme sur ton PC et chez l'hébergeur, seules les variables changent.
 */
import { hostname } from "node:os"
import { mkdir, rm } from "node:fs/promises"
import path from "node:path"
import { tmpdir } from "node:os"
import {
  ABANDON_MINUTES, avancerRendu, contexteDuTravail, prendreUnTravail, terminerRendu,
  type Etape,
} from "@/lib/rendus"
import { rembourserRendu } from "@/lib/credits"
import { ProductionImpossible, ceQuiManque, produire, type Travail } from "./produire"
import { db, videos } from "@/db"
import { eq } from "drizzle-orm"

const UNE_FOIS = process.argv.includes("--une-fois")
/** Temps d'attente quand la file est vide. Court : une vidéo lancée doit démarrer tout de suite. */
const REPOS_MS = 3000
/** Au-delà, on arrête d'essayer ce travail et on rembourse. */
const TENTATIVES_MAX = 3

const MOI = `${hostname()}:${process.pid}`
/** Où les ateliers sont créés. En ligne ce sera /travail, monté sur le disque de la machine. */
const RACINE = process.env.FO_DOSSIER_TRAVAIL ?? path.join(tmpdir(), "faceless-travail")

let arret = false
/** Le travail en cours, pour le reposer proprement si on nous demande de nous arrêter. */
let encours: { renduId: string; compteId: string } | null = null

/** Levée quand le rendu a été annulé pendant qu'on y travaillait. */
class Annule extends Error {}

const log = (...m: unknown[]) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...m)

/** Un travail, du début à la fin. Ne lève jamais : un échec est une fin normale. */
async function traiter(j: Awaited<ReturnType<typeof prendreUnTravail>>) {
  if (!j) return
  encours = { renduId: j.id, compteId: j.compteId }
  const atelier = path.join(RACINE, j.id)
  const dire: (e: Etape, t: string) => Promise<void> = async (etape, texte) => {
    log(`  ${etape} · ${texte}`)
    // Plus rien à écrire = la vidéo a été annulée depuis le site : on arrête là.
    if (!(await avancerRendu(j.compteId, j.id, { etape, lignes: [{ texte }] }))) throw new Annule()
  }

  try {
    await mkdir(atelier, { recursive: true })
    const { projet, format } = await contexteDuTravail(j.projetId, j.formatId)
    log(`travail ${j.id.slice(0, 8)} · essai ${j.tentatives} · format ${format?.slug ?? "(aucun)"}`)

    await avancerRendu(j.compteId, j.id, {
      etape: "sujet",
      lignes: [{ texte: `Pris par ${MOI}. Atelier préparé.` }],
    })

    const t: Travail = {
      renduId: j.id, compteId: j.compteId, demande: j.demande,
      projet: projet ? {
        dossier: projet.dossier, titre: projet.titre, notes: projet.notes,
        reglages: projet.reglages,
      } : null,
      format: format ? {
        slug: format.slug, nom: format.nom, technique: format.technique, regles: format.regles,
      } : null,
      atelier,
    }

    // La vidéo entre dans « Mes créations » dès qu'elle est rendue — avant Cloudflare.
    // C'est la ligne de la table videos qui la fait apparaître, pas le fichier déposé.
    const fini = await produire(t, dire, async (v) => {
      const [ligne] = await db.insert(videos).values({
        compteId: j.compteId, projetId: j.projetId,
        fichier: v.fichier, titre: projet?.titre ?? v.fichier,
        taille: v.taille, url: null,
        dureeS: v.dureeS, largeur: v.largeur, hauteur: v.hauteur,
      }).onConflictDoUpdate({
        target: [videos.compteId, videos.fichier],
        set: {
          url: null, taille: v.taille,
          dureeS: v.dureeS, largeur: v.largeur, hauteur: v.hauteur,
        },
      }).returning({ id: videos.id })
      return ligne.id
    })

    // Le fichier est arrivé sur Cloudflare : la ligne reçoit son adresse publique.
    await db.update(videos).set({ url: fini.url }).where(eq(videos.id, fini.videoId))
    const v = { id: fini.videoId }

    await avancerRendu(j.compteId, j.id, {
      etape: "livraison",
      lignes: [
        {
          texte: `Vidéo en ligne en ${fini.secondes} s · ${fini.appels} appel`
            + `${fini.appels > 1 ? "s" : ""} au modèle, ${fini.jetons} jetons · ${fini.url}`,
        },
        // La leçon n'est plus écrite dans l'image : elle revient ici, telle quelle, pour
        // être collée en titre et en description du post.
        { texte: `À poster — titre : ${fini.titre}` },
        { texte: `À poster — description : ${fini.description}` },
      ],
      modele: `${fini.fournisseur}/${fini.modele}`,
      jetons: fini.jetons,
    })
    await terminerRendu(j.compteId, j.id, { statut: "reussi", videoId: v?.id ?? null })
    log(`  fini en ${fini.secondes} s : ${fini.appels} appel(s), ${fini.jetons} jetons (${fini.fournisseur}/${fini.modele})`)
  } catch (e) {
    // Annulée par l'utilisateur : déjà terminée et remboursée par le site, rien à ajouter.
    if (e instanceof Annule) { log("  annulé par l'utilisateur, arrêt."); return }
    const raison = e instanceof Error ? e.message : String(e)
    const reglage = e instanceof ProductionImpossible
    // Un réglage manquant ne se réessaie pas : ça échouerait trois fois pareil.
    const abandon = reglage || j.tentatives >= TENTATIVES_MAX
    log(`  échec${abandon ? "" : " (sera réessayé)"} : ${raison}`)

    if (abandon) {
      await terminerRendu(j.compteId, j.id, { statut: "echoue", erreur: raison })
      // Le compte a payé au lancement : un échec de notre côté se rembourse.
      await rembourserRendu(j.compteId, j.id, raison).catch(() => {})
    } else {
      // On repose le travail : la prochaine prise le reprendra (tentatives a déjà monté).
      await avancerRendu(j.compteId, j.id, {
        lignes: [{ texte: `Échec, nouvelle tentative : ${raison}`, niveau: "alerte" }],
      })
      await reposer(j.compteId, j.id)
    }
  } finally {
    await rm(atelier, { recursive: true, force: true }).catch(() => {})
    encours = null
  }
}

/** Remet un travail en attente, pour qu'un worker le reprenne. */
async function reposer(compteId: string, id: string) {
  const { db, rendus } = await import("@/db")
  const { and, eq } = await import("drizzle-orm")
  await db.update(rendus)
    .set({ statut: "en-attente", prisPar: null, prisLe: null, majLe: new Date() })
    .where(and(eq(rendus.id, id), eq(rendus.compteId, compteId)))
}

async function boucle() {
  const manque = await ceQuiManque()
  log(`worker ${MOI} · ateliers dans ${RACINE}`)
  log(`travaux abandonnés reprise après ${ABANDON_MINUTES} min · ${TENTATIVES_MAX} tentatives max`)
  if (manque.length) {
    log(`⚠ la production échouera tout de suite, il manque : ${manque.join(" · ")}`)
  }

  while (!arret) {
    const j = await prendreUnTravail(MOI).catch((e) => {
      log(`file injoignable : ${e instanceof Error ? e.message : e}`)
      return null
    })
    if (j) await traiter(j)
    if (UNE_FOIS) { log(j ? "un travail traité, j'arrête." : "file vide, j'arrête."); return }
    if (!j) await new Promise((r) => setTimeout(r, REPOS_MS))
  }
}

// Arrêt propre : on repose le travail en cours plutôt que de le laisser bloqué 90 minutes.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    if (arret) process.exit(1)
    arret = true
    log("arrêt demandé…")
    if (encours) {
      await reposer(encours.compteId, encours.renduId).catch(() => {})
      log("travail en cours reposé dans la file.")
    }
    process.exit(0)
  })
}

boucle().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
