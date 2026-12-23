import { and, desc, eq, inArray, sql } from "drizzle-orm"
import { db, formats, projets, rendus, videos } from "@/db"

/**
 * Les rendus : un travail de production, de la demande au mp4.
 * Deux producteurs écrivent ici (le worker, et le Claude Code du créateur par MCP).
 * Voir docs/architecture-rendu.md.
 *
 * ⚠ Ne PAS ajouter `import "server-only"` ici. Ce fichier est partagé entre Next.js et le
 * worker, qui est un process Node ordinaire : `server-only` le ferait planter au démarrage.
 * Ce module ne doit jamais être importé par un composant client — les composants passent
 * par /api/rendus et /api/rendus/flux.
 */

export const ETAPES = ["sujet", "script", "voix", "storyboard", "montage", "rendu", "livraison"] as const
export type Etape = (typeof ETAPES)[number]

export const EN_VIE = ["en-attente", "en-cours"] as const
/** Les fins possibles d'un rendu. */
export type Fin = "reussi" | "echoue" | "annule"

export type LigneJournal = { le: string; etape?: string; texte: string; niveau?: "info" | "alerte" | "erreur" }

/** Ce que le studio affiche. Volontairement petit : ça part dans un flux SSE toutes les 2 s. */
export type RenduVue = {
  id: string
  canal: string
  statut: string
  demande: string | null
  etape: string | null
  progression: number
  journal: LigneJournal[]
  apercus: string[]
  format: string | null
  modele: string | null
  jetons: number | null
  coutEstime: number | null
  erreur: string | null
  /** La vidéo livrée, pour la lire directement dans le studio. */
  video: string | null
  creeLe: string
  majLe: string
}

/** Progression déduite de l'étape, quand le producteur ne la donne pas lui-même. */
export function progressionDe(etape?: string | null) {
  const i = ETAPES.indexOf(etape as Etape)
  return i < 0 ? 0 : Math.round(((i + 1) / ETAPES.length) * 100)
}

/** Crée un rendu en attente. Le worker ou l'agent du créateur le prendra ensuite. */
export async function creerRendu(v: {
  compteId: string
  projetId?: string | null
  formatId?: string | null
  demande?: string | null
  canal?: "worker" | "connecte" | "site"
}) {
  const [r] = await db.insert(rendus).values({
    compteId: v.compteId,
    projetId: v.projetId ?? null,
    formatId: v.formatId ?? null,
    demande: v.demande ?? null,
    canal: v.canal ?? "worker",
  }).returning()
  return r
}

/**
 * Fait avancer un rendu : nouvelle étape, lignes de journal, aperçus.
 * Les lignes et les aperçus s'ajoutent à ce qui est déjà là, ils ne remplacent pas.
 * L'ajout se fait en SQL pour qu'il n'y ait pas de course entre deux écritures.
 */
export async function avancerRendu(compteId: string, id: string, v: {
  etape?: Etape | null
  progression?: number
  lignes?: { texte: string; niveau?: LigneJournal["niveau"] }[]
  apercus?: string[]
  modele?: string | null
  jetons?: number | null
  coutEstime?: number | null
}) {
  const etape = v.etape ?? undefined
  const nouvelles: LigneJournal[] = (v.lignes ?? []).map((l) => ({
    le: new Date().toISOString(), etape: etape ?? undefined, texte: l.texte, niveau: l.niveau ?? "info",
  }))
  const [r] = await db.update(rendus).set({
    ...(etape ? { etape } : {}),
    progression: v.progression ?? (etape ? progressionDe(etape) : undefined),
    ...(nouvelles.length ? { journal: sql`${rendus.journal} || ${JSON.stringify(nouvelles)}::jsonb` } : {}),
    ...(v.apercus?.length ? { apercus: sql`${rendus.apercus} || ${JSON.stringify(v.apercus)}::jsonb` } : {}),
    ...(v.modele !== undefined ? { modele: v.modele } : {}),
    ...(v.jetons !== undefined ? { jetons: v.jetons } : {}),
    ...(v.coutEstime !== undefined ? { coutEstime: v.coutEstime } : {}),
    statut: "en-cours",
    demarreLe: sql`coalesce(${rendus.demarreLe}, now())`,
    majLe: new Date(),
  }).where(and(eq(rendus.id, id), eq(rendus.compteId, compteId), inArray(rendus.statut, [...EN_VIE]))).returning()
  // undefined = le rendu n'est plus en vie (annulé depuis le site) : le producteur doit s'arrêter.
  return r
}

/** Termine un rendu : réussi, échoué ou annulé. */
export async function terminerRendu(compteId: string, id: string, v: {
  statut: Fin
  videoId?: string | null
  erreur?: string | null
  jetons?: number | null
  coutEstime?: number | null
}) {
  const ligne: LigneJournal = {
    le: new Date().toISOString(),
    texte: v.statut === "reussi" ? "Vidéo livrée." : v.statut === "annule" ? "Rendu annulé." : `Échec : ${v.erreur ?? "raison inconnue"}`,
    niveau: v.statut === "echoue" ? "erreur" : "info",
  }
  const [r] = await db.update(rendus).set({
    statut: v.statut,
    progression: v.statut === "reussi" ? 100 : undefined,
    videoId: v.videoId ?? undefined,
    erreur: v.erreur ?? null,
    ...(v.jetons !== undefined ? { jetons: v.jetons } : {}),
    ...(v.coutEstime !== undefined ? { coutEstime: v.coutEstime } : {}),
    journal: sql`${rendus.journal} || ${JSON.stringify([ligne])}::jsonb`,
    finiLe: new Date(),
    majLe: new Date(),
  }).where(and(eq(rendus.id, id), eq(rendus.compteId, compteId), inArray(rendus.statut, [...EN_VIE]))).returning()
  return r
}

/**
 * Ce que le studio doit afficher : tout ce qui tourne, plus les derniers terminés.
 * Un seul aller-retour en base, parce que c'est appelé en boucle par le flux SSE.
 */
export async function rendusDuCompte(compteId: string, limite = 12): Promise<RenduVue[]> {
  const lignes = await db.select({ r: rendus, format: formats.slug, videoUrl: videos.url, videoFichier: videos.fichier })
    .from(rendus).leftJoin(formats, eq(rendus.formatId, formats.id)).leftJoin(videos, eq(rendus.videoId, videos.id))
    .where(eq(rendus.compteId, compteId))
    .orderBy(desc(rendus.majLe))
    .limit(limite)
  return lignes.map(({ r, format, videoUrl, videoFichier }) => ({
    id: r.id, canal: r.canal, statut: r.statut, demande: r.demande, etape: r.etape,
    progression: r.progression, journal: r.journal, apercus: r.apercus, format,
    modele: r.modele, jetons: r.jetons, coutEstime: r.coutEstime, erreur: r.erreur,
    video: videoUrl ?? (videoFichier ? `/api/medias/videos/${videoFichier}` : null),
    creeLe: r.creeLe.toISOString(), majLe: r.majLe.toISOString(),
  }))
}

/** Une empreinte courte de l'état : si elle ne bouge pas, le flux SSE n'envoie rien. */
export function empreinte(vues: RenduVue[]) {
  return vues.map((v) => `${v.id}:${v.majLe}:${v.statut}:${v.progression}:${v.journal.length}`).join("|")
}

/** Annulation demandée depuis le studio. */
export async function annulerRendu(compteId: string, id: string) {
  const [r] = await db.select().from(rendus)
    .where(and(eq(rendus.id, id), eq(rendus.compteId, compteId)))
  if (!r) return null
  if (!(EN_VIE as readonly string[]).includes(r.statut)) return r
  return terminerRendu(compteId, id, { statut: "annule" })
}

/** Les rendus encore en vie, pour savoir s'il faut continuer à écouter. */
export async function rendusEnVie(compteId: string) {
  const lignes = await db.select({ id: rendus.id }).from(rendus)
    .where(and(eq(rendus.compteId, compteId), inArray(rendus.statut, [...EN_VIE])))
  return lignes.length
}

/* ---------------- La file d'attente, côté worker ---------------- */

/** Au-delà de ce délai sans nouvelle, un travail « en-cours » est considéré abandonné. */
export const ABANDON_MINUTES = 90

/**
 * Prend un travail dans la file, sans course entre workers.
 *
 * Tout tient dans UN SEUL ordre SQL : le `for update skip locked` du sous-select verrouille
 * la ligne choisie et fait passer les autres workers à la suivante. Pas de transaction à
 * ouvrir, donc ça marche aussi par le driver HTTP de Neon.
 *
 * Deux sortes de travaux sont prises :
 *  - ceux en attente ;
 *  - ceux qu'un worker a pris puis abandonnés (mort, redémarrage) depuis plus de 90 minutes.
 *
 * Seul le canal « worker » est pris : le canal « connecte » appartient au Claude Code du
 * créateur, qui le fait avancer lui-même par MCP.
 */
export async function prendreUnTravail(workerId: string) {
  const r = await db.execute(sql`
    update rendus set
      statut = 'en-cours',
      pris_par = ${workerId},
      pris_le = now(),
      tentatives = tentatives + 1,
      demarre_le = coalesce(demarre_le, now()),
      maj_le = now()
    where id = (
      select id from rendus
      where canal = 'worker'
        and (statut = 'en-attente'
          or (statut = 'en-cours' and pris_le < now() - interval '${sql.raw(String(ABANDON_MINUTES))} minutes'))
      order by cree_le
      limit 1
      for update skip locked
    )
    returning id, compte_id as "compteId", projet_id as "projetId", format_id as "formatId",
              demande, tentatives
  `)
  const lignes = (Array.isArray(r) ? r : r.rows) as {
    id: string; compteId: string; projetId: string | null; formatId: string | null
    demande: string | null; tentatives: number
  }[]
  return lignes[0] ?? null
}

/**
 * Tout ce dont l'agent a besoin pour produire : les règles du format, les réglages du projet,
 * le titre, les notes. Le savoir reste dans `formats.regles` — le worker ne le recopie pas.
 */
export async function contexteDuTravail(projetId: string | null, formatId: string | null) {
  const [p] = projetId
    ? await db.select({
        dossier: projets.dossier, titre: projets.titre, notes: projets.notes,
        reglages: projets.reglages, etapes: projets.etapes,
      }).from(projets).where(eq(projets.id, projetId))
    : []
  const [f] = formatId
    ? await db.select({
        slug: formats.slug, nom: formats.nom, technique: formats.technique,
        regles: formats.regles, etapes: formats.etapes, options: formats.options,
      }).from(formats).where(eq(formats.id, formatId))
    : []
  return { projet: p ?? null, format: f ?? null }
}
