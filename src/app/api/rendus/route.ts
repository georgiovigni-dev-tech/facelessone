import { after } from "next/server"
import { and, eq } from "drizzle-orm"
import { compteConnecte, peutRendreSurServeur } from "@/lib/session"
import { db, formats, projets } from "@/db"
import { refusStudio, signalerContenu, verifierContenu } from "@/lib/moderation"
import { montageDuFormat } from "@/lib/montage-format"
import { DUREE_MAX_SITE_S, dureeDuProjet, lancerProduction, ouvrirRendu } from "@/lib/production"
import { rendusDuCompte } from "@/lib/rendus"
import { surveillerCompte } from "@/lib/rendu-serveur/surveiller"

/**
 * GET /api/rendus → les rendus du compte, les plus récents d'abord.
 * Sert de secours quand le flux SSE (/api/rendus/flux) ne passe pas.
 */
export async function GET() {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  after(() => surveillerCompte(compte.id).catch(() => {}))
  return Response.json(await rendusDuCompte(compte.id), {
    headers: { "Cache-Control": "no-store" },
  })
}

/**
 * POST /api/rendus → « Créer la vidéo » du studio, sans agent : l'IA du site écrit l'histoire, le serveur
 * fait la voix, les images et le montage. Même chaîne que l'outil MCP creer_video (src/lib/production.ts) ;
 * seul le canal change : la vidéo reste dans Mes créations.
 *
 * Corps : { projet: "<dossier>", source?: "texte déjà préparé (réponse de ChatGPT)" }
 */
export async function POST(requete: Request) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  if (!peutRendreSurServeur(compte)) {
    return Response.json({ erreur: "Service momentanément indisponible. Vous pouvez connecter votre MCP pour générer des vidéos avec votre agent IA." }, { status: 403 })
  }

  const corps = await requete.json().catch(() => null) as { projet?: string; source?: string } | null
  const dossier = typeof corps?.projet === "string" ? corps.projet.trim() : "", source = typeof corps?.source === "string" ? corps.source.trim().slice(0, 20_000) : ""
  if (!dossier) return Response.json({ erreur: "Donnez un projet." }, { status: 400 })

  const [l] = await db.select({ p: projets, f: formats }).from(projets).leftJoin(formats, eq(formats.id, projets.formatId))
    .where(and(eq(projets.compteId, compte.id), eq(projets.dossier, dossier)))
  if (!l) return Response.json({ erreur: `Projet « ${dossier} » introuvable.` }, { status: 404 })
  const { p, f } = l
  if (!f) return Response.json({ erreur: "Ce projet n'a pas de format." }, { status: 422 })

  const contenu = verifierContenu(p.titre, p.notes ?? undefined, source || undefined)
  if (!contenu.ok) {
    await signalerContenu(compte.id, contenu, "studio", [p.titre, p.notes, source].filter(Boolean).join(" — ").slice(0, 2000))
    return Response.json({ erreur: refusStudio(contenu.libelle) }, { status: 422 })
  }

  // Dit avant de prélever quoi que ce soit : ce que le site ne sait pas encore faire tout seul.
  if (montageDuFormat(f).scenes?.slice(0, 2).includes("extrait")) {
    return Response.json({ erreur: `Le format « ${f.nom} » se monte avec de vraies vidéos : passez par votre agent IA et donnez-lui les liens.` }, { status: 422 })
  }
  const duree = p.voix?.duree ?? dureeDuProjet(p)
  if (duree && duree > DUREE_MAX_SITE_S) {
    return Response.json({ erreur: `Le studio fabrique des vidéos de ${DUREE_MAX_SITE_S / 60} minutes au plus. Choisissez une durée plus courte dans les réglages.` }, { status: 422 })
  }

  const r = await ouvrirRendu(compte, { projet: p, formatId: f.id, formatSlug: f.slug, demande: p.titre, canal: "site" })
  if (!r.ok) return Response.json({ erreur: r.erreur }, { status: r.statut, headers: r.entetes })
  const rate = await lancerProduction(r.rendu.id, source ? { source } : {})
  if (rate) return Response.json({ erreur: rate }, { status: 502 })
  return Response.json({ rendu: r.rendu.id, credits: r.credits }, { status: 201, headers: { "Cache-Control": "no-store" } })
}
