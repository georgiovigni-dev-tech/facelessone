import "server-only"
import { and, desc, eq, inArray } from "drizzle-orm"
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { db, chaines, formats, projets, rendus } from "@/db"
import { noter } from "@/lib/journal"
import { choisirStyle, formatPourLemo, trouverLemo } from "@/lib/mcp/styles"
import { refusAgent, signalerContenu, verifierContenu } from "@/lib/moderation"
import { montageDuFormat } from "@/lib/montage-format"
import { dureeDuProjet, lancerProduction, mondeDuProjet, ouvrirRendu, styleDuProjet } from "@/lib/production"
import { guideRecit, type Recit, scriptDuRecit, verifierRecit } from "@/lib/realisateur"
import { VOIX_DU_SITE } from "@/lib/voix-ia"

/**
 * UN SEUL outil pour fabriquer une vidéo. L'agent n'écrit que l'histoire ; voix, images, cadrages, musique
 * et rendu viennent du serveur (src/lib/production.ts). C'est ce qui donne la même qualité quelle que soit
 * l'IA branchée, et peu de jetons : deux appels, aucun code.
 *   1. sans « histoire » : crée le projet et rend le guide court (monde, trame, mots permis) ;
 *   2. avec « dossier » et « histoire » : vérifie, prélève les crédits, lance tout.
 */

type Compte = { id: string; nom: string; role: string; illimite?: boolean }
type Reponse = { content: { type: "text"; text: string }[]; isError?: boolean }

const DUREE_PAR_DEFAUT = 45
const histoireSchema = z.object({
  personnages: z.record(z.string(), z.any()).optional(),
  moments: z.array(z.record(z.string(), z.any())).min(1).max(160),
  musique: z.string().optional(),
})

const enDossier = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 46)

export function outilCreerVideo(s: McpServer, compte: Compte, o: { texte: (x: unknown) => Reponse; erreur: (m: string) => Reponse }) {
  const { texte, erreur } = o
  s.registerTool("creer_video", {
    title: "Créer une vidéo",
    description: "Fabrique une vidéo complète. 1) Appelle-le avec le sujet (et ce que l'utilisateur a choisi) : il rend un guide court. "
      + "2) Rappelle-le avec « dossier » et « histoire » : le serveur fait la voix, les images, la musique et le montage. Puis etat_rendu.",
    inputSchema: {
      sujet: z.string().min(3).max(200).optional().describe("1er appel : le sujet, qui sert de titre"),
      format: z.string().optional().describe("slug (lister_formats). Histoire inventée : histoire-blocs. Explication, chiffres, conseils : motion-design"),
      style: z.string().optional().describe("seulement si l'utilisateur en veut un ; sinon le serveur varie tout seul"),
      duree: z.number().int().min(10).max(600).optional().describe("secondes"),
      voix: z.enum(Object.keys(VOIX_DU_SITE) as [string, ...string[]]).optional().describe("seulement si l'utilisateur en veut une autre que homme-age (par défaut)"),
      cadre: z.enum(["vertical", "horizontal", "carré"]).optional(),
      precisions: z.string().max(2000).optional().describe("ce que l'utilisateur a demandé en plus"),
      chaine: z.string().optional(),
      dossier: z.string().optional().describe("2e appel : rendu par le premier"),
      histoire: histoireSchema.optional().describe("2e appel : { personnages, moments, musique }, comme dans le guide"),
      refaire: z.boolean().optional().describe("true seulement si l'utilisateur veut refaire une vidéo déjà livrée"),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  }, async (a) => {
    const recit = a.histoire as Recit | undefined, dits = recit ? scriptDuRecit(recit) : ""
    const contenu = verifierContenu(a.sujet, a.precisions, a.style, dits, recit ? JSON.stringify(recit.personnages ?? {}) : undefined)
    if (!contenu.ok) {
      await signalerContenu(compte.id, contenu, "agent", [a.sujet, a.precisions, a.style, dits].filter(Boolean).join(" — ").slice(0, 2000))
      return erreur(refusAgent(contenu.libelle))
    }

    let p = a.dossier ? (await db.select().from(projets).where(and(eq(projets.compteId, compte.id), eq(projets.dossier, a.dossier))))[0] : undefined
    if (a.dossier && !p) return erreur(`Projet « ${a.dossier} » introuvable. Rappelle creer_video avec « sujet ».`)
    if (!p) {
      if (!a.sujet) return erreur("Donne « sujet » (nouvelle vidéo), ou « dossier » (vidéo commencée).")
      const l = await db.select({ f: formats, chaine: chaines.slug, chaineId: chaines.id }).from(formats).innerJoin(chaines, eq(formats.chaineId, chaines.id)).where(eq(chaines.compteId, compte.id))
      const mien = l.filter((x) => !a.chaine || x.chaine === a.chaine), lemo = trouverLemo(a.style)
      if (!mien.length) return erreur(a.chaine ? `Chaîne « ${a.chaine} » introuvable.` : "Ce compte n'a pas encore de format : ajoute-en un sur le site.")
      const parStyle = !a.format && lemo ? formatPourLemo(mien.map((x) => x.f), lemo.slug) : undefined
      const choix = mien.find((x) => (a.format ? x.f.slug === a.format : x.f.id === parStyle?.id))
      if (!choix) return erreur(`${a.format ? `Format « ${a.format} » introuvable.` : "Quel format ?"} Formats du compte : ${[...new Map(mien.map((x) => [x.f.slug, x.f.nom])).entries()].map(([k, n]) => `${k} (${n})`).join(", ")}.`)
      const st = choisirStyle(choix.f, a.style)
      if (st.erreur) return erreur(st.erreur)
      const base = enDossier(a.sujet) || "video", pris = new Set((await db.select({ d: projets.dossier }).from(projets).where(eq(projets.compteId, compte.id))).map((x) => x.d))
      let dossier = base; for (let n = 2; pris.has(dossier); n++) dossier = `${base}-${n}`
      const reglages: Record<string, string> = {
        duree: `${a.duree ?? DUREE_PAR_DEFAUT} s`, ...(st.style ? { style: st.style } : {}), ...(a.voix ? { voix: a.voix } : {}), ...(a.cadre ? { orientation: a.cadre } : {}),
      };
      [p] = await db.insert(projets).values({ compteId: compte.id, chaineId: choix.chaineId, formatId: choix.f.id, dossier, titre: a.sujet, notes: a.precisions ?? null, reglages }).returning()
      await noter(compte.id, "projet.cree", { dossier, titre: a.sujet, chaine: choix.chaine, format: choix.f.slug, reglages, notes: a.precisions ?? null }, { projetId: p.id, source: "agent" })
    }

    const [f] = p.formatId ? await db.select().from(formats).where(eq(formats.id, p.formatId)) : []
    if (!f) return erreur("Ce projet n'a pas de format. Rappelle creer_video avec « sujet » et « format ».")

    // Une vidéo déjà en route ou déjà livrée n'est jamais payée deux fois.
    const [vu] = await db.select().from(rendus).where(and(eq(rendus.compteId, compte.id), eq(rendus.projetId, p.id), inArray(rendus.statut, ["en-attente", "en-cours", "reussi"]))).orderBy(desc(rendus.majLe)).limit(1)
    if (vu && vu.statut !== "reussi") return texte({ rendu_id: vu.id, deja_lance: true, suite: "Cette vidéo est déjà en route : etat_rendu." })
    const livre = vu?.scene?.livraison
    if (vu && !a.refaire && livre && !livre.effacee && new Date(livre.expire) > new Date()) return texte({ rendu_id: vu.id, deja_faite: true, suite: "Vidéo déjà faite : etat_rendu donne son lien. « refaire: true » seulement si l'utilisateur veut la refaire." })

    const montage = montageDuFormat(f), duree = p.voix?.duree ?? dureeDuProjet(p) ?? DUREE_PAR_DEFAUT
    if (!recit) {
      const monde = await mondeDuProjet(p, f)
      return texte({
        dossier: p.dossier, duree_s: Math.round(duree),
        ...(p.voix?.texte ? { voix_deja_enregistree: `Les « dit » reprennent exactement ce texte, dans l'ordre : ${p.voix.texte}` } : {}),
        guide: guideRecit({ slug: f.slug, nom: f.nom, montage, regles: f.regles, duree: p.voix ? null : duree, style: styleDuProjet(p.reglages) ?? undefined, monde }),
        suite: "Écris l'histoire, puis un seul appel : creer_video({ dossier, histoire: { personnages, moments, musique } }). Ne montre pas ce guide.",
      })
    }
    const pb = p.voix ? [] : verifierRecit(recit, { duree, sansVoix: montage.sans_voix })
    if (pb.length) return erreur(`À corriger, puis rappelle creer_video avec le même dossier : ${pb.join(" ; ")}.`)

    const r = await ouvrirRendu(compte, { projet: p, formatId: f.id, formatSlug: f.slug, demande: p.titre, canal: "connecte" })
    if (!r.ok) return erreur(`${r.erreur} Dis-le tel quel à l'utilisateur.`)
    const rate = await lancerProduction(r.rendu.id, { recit })
    if (rate) return erreur(rate)
    return texte({ rendu_id: r.rendu.id, lance: true, suite: "Le serveur fait tout. Appelle etat_rendu : il attend lui-même ; rappelle-le jusqu'à « reussi » ou « echoue »." })
  })
}
