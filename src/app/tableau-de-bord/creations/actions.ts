"use server"

import { revalidatePath } from "next/cache"
import { and, eq, inArray } from "drizzle-orm"
import { db, projets, rendus, videos } from "@/db"
import { noter } from "@/lib/journal"
import { cleDepuisUrl, effacerSurR2, reglagesR2 } from "@/lib/r2"
import { compteConnecte } from "@/lib/session"

export type EtatSuppression = { erreur?: string; efface?: string }

/**
 * Efface une vidéo : la ligne en base ET le fichier sur Cloudflare.
 *
 * Les deux compagnons de la vidéo partent avec elle : la page qui l'a produite
 * (`.scene.html`) et le texte du post (`.post.txt`). Les laisser derrière reviendrait à
 * payer indéfiniment le stockage de fichiers que plus rien ne désigne.
 *
 * L'ordre est voulu : Cloudflare d'abord, la base ensuite. Si l'effacement du fichier
 * échoue, la ligne reste — l'utilisateur voit que ça n'a pas marché et peut réessayer.
 * Dans l'autre sens, un fichier orphelin resterait sur Cloudflare sans que personne
 * ne puisse plus le retrouver.
 */
export async function supprimerVideo(id: string): Promise<EtatSuppression> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Connexion requise." }

  const [v] = await db.select().from(videos)
    .where(and(eq(videos.id, id), eq(videos.compteId, compte.id)))
  if (!v) return { erreur: "Vidéo introuvable." }

  const echec = await effacerFichiersVideo(v.url)
  if (echec) return { erreur: echec }

  await db.delete(videos).where(and(eq(videos.id, id), eq(videos.compteId, compte.id)))
  await noter(compte.id, "video.supprimee", { fichier: v.fichier, url: v.url }, { projetId: v.projetId })

  revalidatePath("/tableau-de-bord/creations")
  return { efface: v.fichier }
}

/** Efface sur Cloudflare le fichier d'une vidéo et ses deux compagnons. Renvoie l'erreur, ou null. */
async function effacerFichiersVideo(url: string | null): Promise<string | null> {
  if (!url) return null
  const r = await reglagesR2()
  if (!r.ok) return `Réglages Cloudflare incomplets : ${r.manque.join(", ")}.`
  const cle = cleDepuisUrl(r.r2, url)
  if (!cle) return null
  const base = cle.replace(/\.mp4$/, "")
  try {
    await effacerSurR2(r.r2, cle)
    await Promise.all([
      effacerSurR2(r.r2, `${base}.scene.html`).catch(() => null),
      effacerSurR2(r.r2, `${base}.post.txt`).catch(() => null),
    ])
    return null
  } catch (e) {
    return `Le fichier n'a pas pu être effacé sur Cloudflare : ${e instanceof Error ? e.message : String(e)}`
  }
}

/**
 * Efface un projet (une carte de l'onglet Projets) : sa voix et ses vidéos finales sur Cloudflare,
 * les lignes de ses vidéos, puis le projet. Même ordre que pour une vidéo : Cloudflare d'abord.
 * Refusé pendant un rendu : le serveur travaille encore dessus et paierait pour rien.
 */
export async function supprimerProjet(id: string): Promise<EtatSuppression> {
  const compte = await compteConnecte()
  if (!compte) return { erreur: "Connexion requise." }

  const [[p], lesVideos, actifs] = await Promise.all([
    db.select().from(projets).where(and(eq(projets.id, id), eq(projets.compteId, compte.id))),
    db.select({ id: videos.id, url: videos.url }).from(videos).where(and(eq(videos.projetId, id), eq(videos.compteId, compte.id))),
    db.select({ id: rendus.id }).from(rendus).where(and(eq(rendus.projetId, id), eq(rendus.compteId, compte.id), inArray(rendus.statut, ["en-attente", "en-cours"]))),
  ])
  if (!p) return { erreur: "Projet introuvable." }
  if (actifs.length) return { erreur: "Un rendu de ce projet est en cours. Attendez qu'il finisse avant de le supprimer." }

  for (const v of lesVideos) {
    const echec = await effacerFichiersVideo(v.url)
    if (echec) return { erreur: echec }
  }
  if (p.voix?.url) {
    const r = await reglagesR2()
    const cle = r.ok ? cleDepuisUrl(r.r2, p.voix.url) : null
    if (r.ok && cle) await effacerSurR2(r.r2, cle).catch(() => null)
  }

  if (lesVideos.length) await db.delete(videos).where(and(inArray(videos.id, lesVideos.map((v) => v.id)), eq(videos.compteId, compte.id)))
  await db.delete(projets).where(and(eq(projets.id, id), eq(projets.compteId, compte.id)))
  await noter(compte.id, "projet.supprime", { dossier: p.dossier, titre: p.titre, videos: lesVideos.length })

  revalidatePath("/tableau-de-bord/creations")
  return { efface: p.dossier }
}
