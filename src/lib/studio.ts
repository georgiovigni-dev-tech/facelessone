import "server-only"
import { cookies } from "next/headers"
import { cacheLife, cacheTag } from "next/cache"
import { etiquetteChaines, etiquetteFormats } from "@/lib/cache"
import { and, desc, eq, getTableColumns, sql } from "drizzle-orm"
import { db, chaines, formats, projets, rendus, videos } from "@/db"
import { espaceDe, etatLocal, imageFormat } from "@/lib/atelier"
import { provisionnerCompte } from "@/lib/provision"

export type CompteStudio = { id: string; role: string }

export const COOKIE_CHAINE = "fo_chaine"
export const CHAINE_PAR_DEFAUT = "faceless-ia"

export type FormatStudio = {
  id: string; slug: string; nom: string; accroche: string | null; technique: string | null; type: string | null
  etiquette: string | null; couleur: string | null; image: string | null; court: string | null; regles: string | null
  durees: string[]; styles: string[]; voix: string[]; textes: string[]; reperes: string[]; exemple: string | null
  etapes: { id: string; nom: string; auto?: string }[]
  /** Ce format tire son rendu de la bibliothèque de styles : c'est son rendu par défaut. */
  bibliothequeStyles: boolean
  /** Styles que ce format refuse (ses règles l'expliquent). */
  stylesInterdits: string[]
  /**
   * Liste blanche. `null` = pas de liste blanche, donc les 99 moins les interdits. Un tableau,
   * même vide, fait loi : ce format ne propose QUE ces styles-là, et un tableau vide veut dire
   * « aucun style de la bibliothèque ». Sert aux formats qui partent de vraies images
   * (football) ou qui copient une référence mesurée (OpenMotion).
   */
  stylesAutorises: string[] | null
}

const liste = (v: unknown) => (Array.isArray(v) ? v.map(String) : [])

/**
 * Les chaînes d'un compte, mises en cache.
 *
 * La base est à 250 ms d'ici : refaire cette requête à chaque affichage, alors qu'une chaîne
 * change une fois par mois, c'est un quart de seconde jeté à chaque page. L'étiquette permet
 * de vider le cache tout de suite dès qu'une chaîne bouge (voir `oublierChaines`).
 */
async function chainesDe(compteId: string) {
  "use cache"
  cacheTag(etiquetteChaines(compteId))
  cacheLife("minutes")
  return db.select().from(chaines).where(eq(chaines.compteId, compteId)).orderBy(chaines.creeLe)
}

/** Chaîne active (cookie) + toutes les chaînes du compte. Un nouveau compte reçoit d'abord les catégories de base. */
export async function chainesDuCompte(compte: CompteStudio) {
  let cs = await chainesDe(compte.id)
  // Liste vide : soit le compte est tout neuf, soit le cache a gardé un « vide » périmé.
  // Dans les deux cas on relit en direct — c'est rare, et ça évite un studio vide à tort.
  if (!cs.length) {
    if (compte.role !== "admin") await provisionnerCompte(compte.id)
    cs = await db.select().from(chaines).where(eq(chaines.compteId, compte.id)).orderBy(chaines.creeLe)
  }
  const voulue = (await cookies()).get(COOKIE_CHAINE)?.value
  // Sans choix enregistré, le studio s'ouvre sur la chaîne « Faceless IA créative ».
  const active = cs.find((c) => c.slug === voulue) ?? cs.find((c) => c.slug === CHAINE_PAR_DEFAUT) ?? cs[0]
  return { chaines: cs, active }
}

export async function formatsDe(chaineId: string): Promise<FormatStudio[]> {
  "use cache"
  cacheTag(etiquetteFormats(chaineId))
  cacheLife("minutes")
  const fs = await db.select().from(formats).where(eq(formats.chaineId, chaineId)).orderBy(formats.creeLe)
  return fs.map((f) => {
    const o = f.options as Record<string, unknown>
    return {
      id: f.id, slug: f.slug, nom: f.nom, accroche: f.accroche, technique: f.technique, type: f.type, etiquette: f.etiquette,
      couleur: f.couleur, image: imageFormat(f.image), court: (o.court as string) ?? null,
      // `regles` vient de la même ligne : inutile de la redemander dans une 2e requête.
      regles: f.regles,
      durees: liste(o.durees), styles: liste(o.styles), voix: liste(o.voix), textes: liste(o.textes), reperes: liste(o.reperes),
      exemple: (o.exemple as string) ?? null, etapes: f.etapes,
      bibliothequeStyles: !!o.catalogueStyles,
      stylesInterdits: liste(o.stylesInterdits),
      stylesAutorises: Array.isArray(o.stylesAutorises) ? liste(o.stylesAutorises) : null,
    }
  })
}

export type Creation = ReturnType<typeof assemblerCreations>[number]

/**
 * Les projets d'une chaîne, bruts. Séparé du reste exprès : la base est à 250 ms d'ici, donc
 * cette requête doit pouvoir partir EN MÊME TEMPS que celle des formats, dont elle ne
 * dépend pas. C'est seulement l'assemblage qui a besoin des deux.
 */
export async function projetsDeChaine(compteId: string, chaineId: string) {
  return db.select({
    ...getTableColumns(projets),
    // Vidéo montée sur nos serveurs : le fichier est sur R2, pas sur ce disque. Lu ici dans la
    // MÊME requête (la base est loin). Noms de tables écrits en entier : interpoler une colonne
    // Drizzle dans une sous-requête perd le préfixe de table et la condition devient toujours fausse.
    videoUrl: sql<string | null>`(select v.url from videos v where v.projet_id = projets.id and v.url is not null order by v.cree_le desc limit 1)`,
  }).from(projets)
    .where(and(eq(projets.compteId, compteId), eq(projets.chaineId, chaineId)))
    .orderBy(desc(projets.creeLe))
}

type ProjetBrut = Awaited<ReturnType<typeof projetsDeChaine>>[number]

/**
 * Compte les créations encore en cours, pour la pastille de la barre du haut.
 * Ne charge PAS les formats : « en cours » veut dire « pas de fichier de sortie », ce qui
 * se lit sur le disque (1 ms) et n'a jamais eu besoin du catalogue.
 */
export async function compterEnCours(compte: CompteStudio, chaineId: string) {
  const base = espaceDe(compte)
  const ps = await db.select({
    dossier: projets.dossier,
    surR2: sql<boolean>`exists (select 1 from videos v where v.projet_id = projets.id and v.url is not null)`,
  }).from(projets)
    .where(and(eq(projets.compteId, compte.id), eq(projets.chaineId, chaineId)))
  // « En cours » = ni fichier local, ni vidéo déposée sur R2 par le worker.
  return ps.filter((p) => !p.surR2 && !etatLocal(p.dossier, base).sortie).length
}

/** Projets de la chaîne, enrichis de l'état des fichiers (voix, rendu en cours, vidéo finale). */
export async function creationsDe(compte: CompteStudio, chaineId: string, lesFormats: FormatStudio[]) {
  return assemblerCreations(compte, await projetsDeChaine(compte.id, chaineId), lesFormats)
}

/** L'assemblage, sans aucune requête : projets + formats + état du disque. */
export function assemblerCreations(compte: CompteStudio, ps: ProjetBrut[], lesFormats: FormatStudio[]) {
  const base = espaceDe(compte)
  const parId = new Map(lesFormats.map((f) => [f.id, f]))
  return ps.map((p) => {
    const f = p.formatId ? parId.get(p.formatId) : undefined
    const local = etatLocal(p.dossier, base)
    const fait = (e: { id: string; auto?: string }) =>
      !!p.etapes[e.id] || (e.auto === "audio" && (!!p.voix || local.audio)) || (e.auto === "sortie" && (local.sortie || !!p.videoUrl))
    const etapes = (f?.etapes ?? []).map((e) => ({ ...e, fait: fait(e) }))
    const suivante = etapes.find((e) => !e.fait) ?? null
    return {
      id: p.id, dossier: p.dossier, titre: p.titre, notes: p.notes, reglages: p.reglages, creeLe: p.creeLe.toISOString(),
      format: f ? { slug: f.slug, nom: f.nom, etiquette: f.etiquette, couleur: f.couleur, image: f.image } : null,
      etapes, faites: etapes.filter((e) => e.fait).length, suivante: suivante?.nom ?? null,
      video: p.videoUrl ?? (local.sortie ? `/api/medias/videos/${p.dossier}.mp4` : null),
      vertical: /9:16/.test(f?.technique ?? '') || /vertical/i.test(p.reglages.type ?? ''),
      // La voix rangée sur R2 (site en ligne) passe avant l'ancien fichier sur le disque.
      voix: p.voix ? { fichier: p.voix.nom, duree: p.voix.duree, nom: p.voix.nom, url: p.voix.url }
        : local.voix ? { ...local.voix, url: `/api/medias/audio/${local.voix.fichier}` } : null,
      rendu: local.rendu,
    }
  })
}

/** Vidéos finales du compte pour une chaîne (liées à ses projets) + vidéos d'exemple de ses formats. */
export async function videosDe(compte: CompteStudio, chaineId: string, lesFormats: FormatStudio[]) {
  const compteId = compte.id
  // Même requête qu'avant : la jointure sur rendus ne sert qu'aux vidéos livrées à l'agent (crédits payés).
  const lignes = await db.select({
    v: videos, chaineId: projets.chaineId, formatId: projets.formatId,
    credits: sql<number | null>`(${rendus.scene} -> 'livraison' ->> 'credits')::int`,
  }).from(videos)
    .leftJoin(projets, eq(videos.projetId, projets.id))
    .leftJoin(rendus, eq(rendus.videoId, videos.id))
    .where(eq(videos.compteId, compteId)).orderBy(desc(videos.creeLe))
  const exemples = new Map(lesFormats.filter((f) => f.exemple).map((f) => [f.exemple!, f]))
  const parId = new Map(lesFormats.map((f) => [f.id, f]))
  return lignes
    .filter((l) => l.chaineId === chaineId || exemples.has(l.v.fichier))
    .map(({ v, formatId, credits }) => {
      const f = (formatId && parId.get(formatId)) || exemples.get(v.fichier)
      return {
        // Vidéo livrée à l'agent : Faceless One ne la garde pas, il n'y a rien à lire ici.
        id: v.id, titre: v.titre, fichier: v.fichier, url: v.statut === "livree" ? null : (v.url ?? `/api/medias/videos/${v.fichier}`), dureeS: v.dureeS,
        credits: v.statut === "livree" ? credits : null,
        vertical: (v.hauteur ?? 0) > (v.largeur ?? 0), statut: v.statut, exemple: !formatId && exemples.has(v.fichier),
        format: f ? { nom: f.nom, couleur: f.couleur } : null, creeLe: v.creeLe.toISOString(),
      }
    })
}
