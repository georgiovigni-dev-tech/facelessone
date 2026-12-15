import { compteConnecte } from "@/lib/session"
import { chainesDuCompte } from "@/lib/studio"
import { ajouterAuLot, creerLot, espaceDe, supprimerLotSiVide, typeDe } from "@/lib/atelier"
import { dossiersSurveilles, supprimerDoublons } from "@/lib/empreintes"
import { noter } from "@/lib/journal"

/** Chaîne active du compte connecté + son espace de fichiers (jamais celui d'un autre compte). */
async function contexte() {
  const compte = await compteConnecte()
  // Seul le super admin entraîne le modèle.
  if (!compte || compte.role !== "admin") return null
  const { active, chaines } = await chainesDuCompte(compte)
  if (!active?.dossierReferences) return null
  return {
    compte, chaine: active, base: espaceDe(compte), refs: active.dossierReferences,
    // Le contrôle de doublon regarde TOUTES les chaînes du compte, pas seulement l'active.
    surveilles: dossiersSurveilles(chaines.map((c) => c.dossierReferences), compte.role),
  }
}

/**
 * POST { nom, demande } → crée un lot dans <références>/lots/<id>/ avec DEMANDE.md.
 *
 * Avant de créer le lot, le projet est débarrassé de ses doublons : un seul exemplaire de
 * chaque fichier reste sur le disque. C'est le moment choisi parce qu'il arrive juste
 * avant un envoi, et que le registre rend le contrôle quasi instantané.
 *
 * Les fichiers d'un travail en cours sont épargnés (voir `proteges` dans empreintes.ts) :
 * un montage qui tourne ne doit jamais perdre ses brouillons en plein milieu.
 */
export async function POST(req: Request) {
  const c = await contexte()
  if (!c) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const b = await req.json().catch(() => ({}))
  const nom = (String(b.nom ?? "").trim() || "Analyse").slice(0, 80), demande = String(b.demande ?? "").slice(0, 4000)

  const menage = await supprimerDoublons(c.base, c.surveilles, true)

  const lot = creerLot(c.base, c.refs, c.chaine.nom, nom, demande)
  await noter(c.compte.id, "references.envoyees", {
    lot: lot.id, nom, demande, chaine: c.chaine.slug,
    // Trace des fichiers effacés : sans ça, une suppression automatique serait invisible.
    ...(menage.supprimes.length ? { doublonsSupprimes: menage.supprimes } : {}),
    ...(menage.reportes.length ? { doublonsReportes: menage.reportes } : {}),
  })
  return Response.json({
    ...lot,
    doublonsSupprimes: menage.supprimes.length,
    // Doublons laissés parce qu'un travail est en cours : ils partiront au prochain lot.
    doublonsReportes: menage.reportes.length,
  })
}

/** PUT ?lot=<id>&nom=<fichier>[&remplacer=1] (corps = fichier brut) → ajoute le fichier au lot.
 *  Un contenu déjà présent dans le projet n'est pas écrit : la réponse dit { doublon: true, deja }.
 *  Refusé (415) : tout ce qui n'est ni photo ni vidéo, sauf l'audio envoyé avec audio=1 (voix d'un lot).
 *  remplacer=1 : les audios déjà présents sont SUPPRIMÉS du disque (confirmé par l'utilisateur côté interface). */
export async function PUT(req: Request) {
  const c = await contexte()
  if (!c) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const u = new URL(req.url), lot = u.searchParams.get("lot"), nom = u.searchParams.get("nom")
  if (!lot || !nom) return Response.json({ erreur: "lot et nom requis" }, { status: 400 })
  // Références : photos et vidéos seulement. Le son n'entre que par « Importer audio » d'un lot (audio=1).
  const type = typeDe(nom)
  if (!(type === "image" || type === "video" || (type === "audio" && u.searchParams.get("audio") === "1")))
    return Response.json({ erreur: "Seules les photos et les vidéos sont acceptées." }, { status: 415 })
  try {
    const donnees = Buffer.from(await req.arrayBuffer())
    return Response.json(await ajouterAuLot(c.base, c.refs, lot, nom, donnees, u.searchParams.get("remplacer") === "1", c.surveilles))
  } catch (e) {
    return Response.json({ erreur: (e as Error).message }, { status: 404 })
  }
}

/** DELETE ?lot=<id> → retire le lot s'il ne contient aucun média (tout était en doublon). */
export async function DELETE(req: Request) {
  const c = await contexte()
  if (!c) return Response.json({ erreur: "Connexion requise" }, { status: 401 })
  const lot = new URL(req.url).searchParams.get("lot")
  if (!lot) return Response.json({ erreur: "lot requis" }, { status: 400 })
  return Response.json({ supprime: supprimerLotSiVide(c.base, c.refs, lot) })
}
