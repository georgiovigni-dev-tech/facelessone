"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"
import { db, videos } from "@/db"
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

  if (v.url) {
    const r = await reglagesR2()
    if (!r.ok) return { erreur: `Réglages Cloudflare incomplets : ${r.manque.join(", ")}.` }
    const cle = cleDepuisUrl(r.r2, v.url)
    if (cle) {
      const base = cle.replace(/\.mp4$/, "")
      try {
        await effacerSurR2(r.r2, cle)
        await Promise.all([
          effacerSurR2(r.r2, `${base}.scene.html`).catch(() => null),
          effacerSurR2(r.r2, `${base}.post.txt`).catch(() => null),
        ])
      } catch (e) {
        return { erreur: `Le fichier n'a pas pu être effacé sur Cloudflare : ${e instanceof Error ? e.message : String(e)}` }
      }
    }
  }

  await db.delete(videos).where(and(eq(videos.id, id), eq(videos.compteId, compte.id)))
  await noter(compte.id, "video.supprimee", { fichier: v.fichier, url: v.url }, { projetId: v.projetId })

  revalidatePath("/tableau-de-bord/creations")
  return { efface: v.fichier }
}
