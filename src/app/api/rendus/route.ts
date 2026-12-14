import { compteConnecte, peutRendreSurServeur } from "@/lib/session"
import { and, eq } from "drizzle-orm"
import { db, formats, projets } from "@/db"
import { creerRendu, rendusDuCompte, terminerRendu } from "@/lib/rendus"
import { coutDuCanal, debiter, etatCredits, plateformeGratuite } from "@/lib/credits"
import { noter } from "@/lib/journal"
import { delaiLisible, rendreVideo, reserverVideo } from "@/lib/limites"
import { refusStudio, signalerContenu, verifierContenu } from "@/lib/moderation"

/**
 * GET /api/rendus → les rendus du compte, les plus récents d'abord.
 * Sert de secours quand le flux SSE (/api/rendus/flux) ne passe pas.
 */
export async function GET() {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  return Response.json(await rendusDuCompte(compte.id), {
    headers: { "Cache-Control": "no-store" },
  })
}

/**
 * POST /api/rendus → met un travail dans la file du canal « worker » : ce sont nos serveurs
 * qui montent la vidéo, l'utilisateur n'a rien à lancer chez lui.
 *
 * Le pendant de l'outil MCP `demarrer_rendu`, qui fait la même chose pour le canal
 * « connecte » (l'agent du créateur). Même file, même journal, même prix d'affichage —
 * seul le canal et le coût changent. Voir docs/architecture-rendu.md §7.
 *
 * Corps : { projet: "<dossier>" } ou { demande: "…" }, au choix.
 */
export async function POST(requete: Request) {
  const compte = await compteConnecte()
  if (!compte) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  if (!peutRendreSurServeur(compte)) {
    return Response.json({ erreur: "Service momentanément indisponible. Vous pouvez connecter votre MCP pour générer des vidéos avec votre agent IA." }, { status: 403 })
  }

  const corps = await requete.json().catch(() => null) as { projet?: string; demande?: string } | null
  const dossier = corps?.projet?.trim()
  const demandeLibre = corps?.demande?.trim()
  if (!dossier && !demandeLibre) {
    return Response.json({ erreur: "Donnez un projet ou une demande." }, { status: 400 })
  }
  const contenu = verifierContenu(demandeLibre)
  if (!contenu.ok) {
    await signalerContenu(compte.id, contenu, "studio", demandeLibre ?? "")
    return Response.json({ erreur: refusStudio(contenu.libelle) }, { status: 422 })
  }

  // Un projet du compte, s'il y en a un : c'est lui qui porte le format et les réglages.
  const [p] = dossier
    ? await db.select({ id: projets.id, formatId: projets.formatId, titre: projets.titre })
        .from(projets).where(and(eq(projets.compteId, compte.id), eq(projets.dossier, dossier)))
    : []
  if (dossier && !p) return Response.json({ erreur: `Projet « ${dossier} » introuvable.` }, { status: 404 })

  const [f] = p?.formatId
    ? await db.select({ slug: formats.slug }).from(formats).where(eq(formats.id, p.formatId))
    : []

  const cout = coutDuCanal("worker")
  const avant = await etatCredits(compte.id)
  if (!avant.illimite && avant.solde < cout && !(await plateformeGratuite())) {
    return Response.json({
      erreur: `Crédits insuffisants : il en reste ${avant.solde} et cette vidéo en coûte ${cout}.`,
      solde: avant.solde, cout,
    }, { status: 402 })
  }

  // Plafond de vidéos par jour (le super admin et les comptes « Illimité » n'en ont pas).
  const limite = { id: compte.id, role: compte.role, illimite: avant.illimite }
  const quota = await reserverVideo(limite)
  if (!quota.ok) {
    return Response.json(
      { erreur: `Limite atteinte : ${quota.limite} vidéos par jour. La prochaine sera possible ${delaiLisible(quota.reessayerDans)}.` },
      { status: 429, headers: quota.entetes },
    )
  }

  const demande = demandeLibre ?? `Monte la vidéo du projet « ${p!.titre} ».`
  const r = await creerRendu({
    compteId: compte.id, projetId: p?.id ?? null, formatId: p?.formatId ?? null,
    demande, canal: "worker",
  })

  const paiement = await debiter(compte.id, cout, {
    motif: "video", detail: demande.slice(0, 200), renduId: r.id,
  })
  if (!paiement.ok) {
    // Un autre rendu a vidé le compte entre-temps : on referme celui-ci proprement.
    await terminerRendu(compte.id, r.id, { statut: "echoue", erreur: "Crédits insuffisants." })
    await rendreVideo(limite)
    return Response.json({ erreur: `Crédits insuffisants : il en reste ${paiement.solde}.` }, { status: 402 })
  }

  await noter(compte.id, "rendu.lance", {
    rendu: r.id, demande, format: f?.slug ?? null, canal: "worker", credits: cout,
  }, { projetId: p?.id ?? null })

  return Response.json({
    rendu: r.id,
    credits: { preleves: cout, solde: paiement.illimite ? "illimité" : paiement.solde },
    suite: "Le worker le prend dès qu'il est libre. Suivez-le dans l'onglet « Rendus ».",
  }, { status: 201, headers: { "Cache-Control": "no-store" } })
}
