import "server-only"
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm"
import { db, projets, rendus, videos } from "@/db"
import { avancerRendu, terminerRendu } from "@/lib/rendus"
import { ajusterRendu, rembourserRendu } from "@/lib/credits"
import { noter } from "@/lib/journal"
import { effacerSurR2, reglagesR2 } from "@/lib/r2"

/** Le rendu, avec ce qu'il faut pour le finir. */
export async function lireRendu(renduId: string) {
  const [r] = await db.select().from(rendus).where(eq(rendus.id, renduId))
  return r ?? null
}

/**
 * Chaque problème du rendu serveur est signalé : à l'admin (/admin/activite, « probleme.signale »)
 * et à l'utilisateur, dans le journal du rendu qu'il suit en direct.
 * Même quand le secours prend le relais et que la vidéo finit par sortir.
 */
export async function signaler(renduId: string, compteId: string, nom: string, message: string, niveau: "alerte" | "erreur" = "alerte") {
  await noter(compteId, "probleme.signale", { nom, extrait: message.slice(0, 1000), rendu: renduId }, { source: "agent" })
  await avancerRendu(compteId, renduId, { lignes: [{ texte: `${nom} : ${message.slice(0, 300)}`, niveau }] }).catch(() => {})
}

/** Durée du lien remis à l'agent. Après, la vidéo n'existe plus chez nous. */
export const LIVRAISON_HEURES = 24

/**
 * Vidéo livrée À L'AGENT : Faceless One ne la garde pas. Mes créations n'en garde que la fiche
 * (titre, durée, crédits, date, « livrée à votre agent »), sans fichier. Le lien vaut 24 h ;
 * le fichier est effacé dès que l'agent dit l'avoir reçu (video_recue), sinon par nettoyerLivraisons
 * et, en dernier filet, par la règle de cycle de vie R2 sur « rendus/ ».
 */
export async function finaliser(renduId: string, v: { cle: string; url: string; taille: number | null; duree: number }) {
  const r = await lireRendu(renduId)
  if (!r || !r.scene) return null
  if (r.statut !== "en-cours" && r.statut !== "en-attente") return r // annulé entre-temps : on ne livre rien
  const s = r.scene
  const ligne = {
    compteId: r.compteId, projetId: r.projetId, fichier: s.fichier, titre: s.titre,
    dureeS: v.duree, largeur: s.largeur, hauteur: s.hauteur, taille: v.taille,
    // Faite sur le site : elle reste dans Mes créations. Remise à un agent : on n'en garde que la fiche.
    ...(r.canal === "site" ? { url: v.url, statut: "montee" } : { url: null, statut: "livree" }),
  }
  const [video] = await db.insert(videos).values(ligne)
    .onConflictDoUpdate({ target: [videos.compteId, videos.fichier], set: ligne }).returning({ id: videos.id })
  if (r.projetId) {
    const [p] = await db.select({ etapes: projets.etapes }).from(projets).where(eq(projets.id, r.projetId))
    if (p && !p.etapes.montage) {
      await db.update(projets).set({ etapes: { ...p.etapes, montage: true }, statut: "monte", majLe: new Date() }).where(eq(projets.id, r.projetId))
    }
  }
  // La facture suit la durée réelle ; l'utilisateur voit les deux dans le journal du rendu.
  const facture = await ajusterRendu(r.compteId, renduId, v.duree)
    .catch(async (e) => { await signaler(renduId, r.compteId, "facture du rendu", String(e?.message ?? e)); return null })
  const expire = new Date(Date.now() + LIVRAISON_HEURES * 3600_000).toISOString()
  if (r.canal === "site") {
    const r2 = await reglagesR2()
    if (r2.ok) await effacerSurR2(r2.r2, `${s.dossier}/index.html`).catch(() => false)
  } else await db.update(rendus).set({ scene: { ...s, livraison: { cle: v.cle, url: v.url, expire, credits: facture?.du ?? null } } }).where(eq(rendus.id, renduId))
  const min = Math.floor(v.duree / 60), sec = Math.round(v.duree % 60)
  const lisible = min ? `${min} min${sec ? ` ${String(sec).padStart(2, "0")} s` : ""}` : `${sec} s`
  await avancerRendu(r.compteId, renduId, {
    etape: "livraison",
    lignes: [{ texte: `Vidéo prête : ${lisible}${facture ? ` · ${facture.du} crédits` : ""}. ${r.canal === "site" ? "Elle est dans Mes créations." : "Elle est remise à votre agent, qui vous la donne ; Faceless One ne la garde pas."}` }],
  })
  const fin = await terminerRendu(r.compteId, renduId, { statut: "reussi", videoId: video.id })
  await noter(r.compteId, "video.rendue", { fichier: s.fichier, titre: s.titre, duree_s: v.duree, livree: r.canal !== "site", methode: r.methode }, { projetId: r.projetId, source: "agent" })
  return fin
}

/** Efface la vidéo livrée d'un rendu (reçue par l'agent, ou lien expiré). Rend true si elle n'est plus là. */
export async function effacerLivraison(renduId: string): Promise<boolean> {
  const r = await lireRendu(renduId)
  const l = r?.scene?.livraison
  if (!r?.scene || !l) return false
  if (l.effacee) return true
  const r2 = await reglagesR2()
  if (!r2.ok) throw new Error(`R2 non configuré : ${r2.manque.join(", ")}`)
  await effacerSurR2(r2.r2, l.cle)
  // La page et les fichiers de la scène ne servent plus non plus.
  await effacerSurR2(r2.r2, `${r.scene.dossier}/index.html`).catch(() => false)
  await db.update(rendus).set({ scene: { ...r.scene, livraison: { ...l, effacee: true } } }).where(eq(rendus.id, renduId))
  return true
}

/** Efface les vidéos livrées dont le lien a expiré. Appelé au passage (etat_rendu, envoyer_scene). */
export async function nettoyerLivraisons() {
  const vieux = await db.select({ id: rendus.id, compteId: rendus.compteId }).from(rendus).where(sql`
    ${rendus.scene} -> 'livraison' is not null
    and coalesce((${rendus.scene} -> 'livraison' ->> 'effacee')::boolean, false) = false
    and (${rendus.scene} -> 'livraison' ->> 'expire')::timestamptz < now()`).limit(20)
  for (const v of vieux) {
    await effacerLivraison(v.id).catch((e) =>
      noter(v.compteId, "probleme.signale", { nom: "effacement d'une vidéo livrée", extrait: String(e?.message ?? e).slice(0, 500), rendu: v.id }, { source: "agent" }))
  }
}

/** Échec définitif (les deux méthodes ont échoué) : signalé, rendu clos, crédits rendus. */
export async function echouer(renduId: string, message: string) {
  const r = await lireRendu(renduId)
  if (!r) return
  await noter(r.compteId, "probleme.signale", { nom: "rendu serveur échoué", extrait: message.slice(0, 1000), rendu: renduId }, { source: "agent" })
  await noter(r.compteId, "rendu.echoue", { rendu: renduId, erreur: message.slice(0, 1000) }, { projetId: r.projetId, source: "agent" })
  const fin = await terminerRendu(r.compteId, renduId, { statut: "echoue", erreur: message.slice(0, 1000) })
  if (fin) await rembourserRendu(r.compteId, renduId, message.slice(0, 200)).catch(() => {})
}

/** Un rendu d'agent sans nouvelle depuis ce délai (et sans scène envoyée) est fermé et remboursé. */
export const ABANDON_AGENT_HEURES = 3
/** Sur le site, l'histoire et la voix prennent moins de 5 minutes : au-delà, la fonction a été coupée. */
const ABANDON_SITE_MINUTES = 12

/**
 * Ferme les rendus lancés par un agent puis laissés en plan (limite de l'agent atteinte, connexion
 * perdue…) : statut « echoue », crédits rendus. Le plan de montage déjà écrit reste rangé avec le
 * projet : la reprise (demarrer_rendu) le retrouve. Appelé au passage par les outils MCP.
 */
export async function fermerRendusAbandonnes() {
  const vieux = await db.select({ id: rendus.id, compteId: rendus.compteId, canal: rendus.canal }).from(rendus).where(and(
    inArray(rendus.statut, ["en-attente", "en-cours"]), isNull(rendus.scene), or(
      and(eq(rendus.canal, "connecte"), lt(rendus.majLe, new Date(Date.now() - ABANDON_AGENT_HEURES * 3600_000))),
      and(eq(rendus.canal, "site"), lt(rendus.majLe, new Date(Date.now() - ABANDON_SITE_MINUTES * 60_000))),
    ),
  )).limit(20)
  for (const v of vieux) {
    const raison = v.canal === "site" ? "La fabrication s'est arrêtée en route. Crédits rendus : relancez la vidéo." : `Abandonné : aucune nouvelle de l'agent depuis ${ABANDON_AGENT_HEURES} h. Crédits rendus ; le travail déjà fait est gardé pour la reprise.`
    const fin = await terminerRendu(v.compteId, v.id, { statut: "echoue", erreur: raison }).catch(() => null)
    if (fin) await rembourserRendu(v.compteId, v.id, raison.slice(0, 200)).catch(() => {})
  }
}
