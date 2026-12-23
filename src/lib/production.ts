import "server-only"
import { and, desc, eq } from "drizzle-orm"
import { db, chaines, formats, projets, rendus } from "@/db"
import { creditsPourDuree, creditsPourVideo, debiter, DUREE_PAR_DEFAUT_S, dureeEnSecondes, etatCredits, plateformeGratuite } from "@/lib/credits"
import { cerveauxDisponibles, discuterAvecReprise } from "@/lib/ia/cerveau"
import { type Message } from "@/lib/ia/client"
import { noter } from "@/lib/journal"
import { delaiLisible, rendreVideo, reserverVideo } from "@/lib/limites"
import { choisirMonde, estUnivers, type MondeChoisi, TRAMES } from "@/lib/mondes"
import { type Allure, allurePour, montageDuFormat, MUSIQUES_FOND } from "@/lib/montage-format"
import { verifierContenu } from "@/lib/moderation"
import { piecesParSlug } from "@/lib/pieces"
import { dureeDuReleve, paysInconnus, SCENES_3D } from "@/lib/plan-3d"
import { type Brouillon, ecrireBrouillon, MOTEURS, pageDuPlan, piecesDuPlan, sousTitres, verifierPlan } from "@/lib/plan-montage"
import { pictosInconnus, verifierScenes } from "@/lib/plan-motion"
import { deposerSurR2, reglagesR2 } from "@/lib/r2"
import { guideRecit, mettreEnScene, MOTS_PAR_SECONDE, type Recit, scenesDuRecit, scriptDuRecit, verifierRecit } from "@/lib/realisateur"
import { avancerRendu, creerRendu, terminerRendu } from "@/lib/rendus"
import { echouer } from "@/lib/rendu-serveur/finir"
import { adresseSite, jetonRendu, typeMime } from "@/lib/rendu-serveur/outils"
import { recevoirVoix } from "@/lib/voix"
import { creerVoix, voixPourReglage, VoixIndisponible } from "@/lib/voix-ia"

/**
 * LA CHAÎNE DE PRODUCTION, la même pour le site et pour un agent (MCP) :
 *   récit (l'histoire, écrite par l'IA) → voix → mise en scène (realisateur.ts) → page de nos moteurs → rendu.
 * Aucune IA n'écrit d'image ni de code : c'est ce qui donne la même qualité avec Claude, Gemini ou un petit modèle.
 */

type Rendu = typeof rendus.$inferSelect
type Projet = typeof projets.$inferSelect
type Format = { slug: string; nom: string; accroche: string | null; technique: string | null; options: unknown; regles?: string | null }
export type CompteProduction = { id: string; role: string; illimite?: boolean }

export const styleDuProjet = (reglages: unknown) => { const s = (reglages as Record<string, unknown> | null)?.style; return typeof s === "string" ? s : null }
/** La durée choisie par l'utilisateur (réglage « duree » du projet), en secondes. */
export const dureeDuProjet = (p?: { reglages?: unknown } | null) => dureeEnSecondes((p?.reglages as Record<string, unknown> | null)?.duree) ?? null

/** Le cadre de la vidéo : celui choisi dans le projet, sinon celui du format (« 16:9 · 1920x1080 »). */
export function cadreVideo(reglages: unknown, technique?: string | null): [number, number] {
  const r = (reglages ?? {}) as Record<string, unknown>
  for (const x of [r.orientation, r.type, technique]) {
    const s = String(x ?? "")
    if (/horizontal|paysage|^\s*16\s*:\s*9/i.test(s)) return [1920, 1080]
    if (/carr[eé]|^\s*1\s*:\s*1/i.test(s)) return [1080, 1080]
    if (/vertical|portrait|^\s*9\s*:\s*16/i.test(s)) return [1080, 1920]
  }
  return [1080, 1920]
}

/* ---------- Ouvrir un rendu : crédits, plafond du jour, carte visible sur le site ---------- */

export async function ouvrirRendu(compte: CompteProduction, o: { projet?: Projet | null; formatId?: string | null; formatSlug?: string | null; demande: string; canal: "connecte" | "site" }):
  Promise<{ ok: true; rendu: Rendu; credits: { preleves: number; solde: number | "illimité" } } | { ok: false; statut: number; erreur: string; entetes?: Record<string, string> }> {
  // Facturé à la minute de vidéo : avance sur la durée prévue, ajustée à la durée réelle à la livraison.
  const prevue = dureeDuProjet(o.projet) ?? DUREE_PAR_DEFAUT_S, cout = creditsPourDuree(prevue)
  const avant = await etatCredits(compte.id)
  if (!avant.illimite && avant.solde < cout && !(await plateformeGratuite())) {
    return { ok: false, statut: 402, erreur: `Crédits insuffisants : il en reste ${avant.solde} et cette vidéo (${Math.round(prevue)} s prévues) en demande ${cout}.` }
  }
  const limite = { id: compte.id, role: compte.role, illimite: compte.illimite ?? avant.illimite }
  const quota = await reserverVideo(limite)
  if (!quota.ok) return { ok: false, statut: 429, erreur: `Limite atteinte : ${quota.limite} vidéos par jour. La prochaine sera possible ${delaiLisible(quota.reessayerDans)}.`, entetes: quota.entetes }
  const rendu = await creerRendu({ compteId: compte.id, projetId: o.projet?.id ?? null, formatId: o.formatId ?? o.projet?.formatId ?? null, demande: o.demande, canal: o.canal })
  const paiement = await debiter(compte.id, cout, { motif: "video", detail: o.demande.slice(0, 200), renduId: rendu.id })
  if (!paiement.ok) {
    // Un autre rendu a vidé le compte entre-temps : on referme celui-ci proprement.
    await terminerRendu(compte.id, rendu.id, { statut: "echoue", erreur: "Crédits insuffisants." })
    await rendreVideo(limite)
    return { ok: false, statut: 402, erreur: `Crédits insuffisants : il en reste ${paiement.solde} et cette vidéo en coûte ${cout}.` }
  }
  await noter(compte.id, "rendu.lance", { rendu: rendu.id, demande: o.demande, format: o.formatSlug ?? null, canal: o.canal, credits: cout }, { projetId: o.projet?.id ?? null, ...(o.canal === "connecte" ? { source: "agent" as const } : {}) })
  return { ok: true, rendu, credits: { preleves: cout, solde: paiement.illimite ? "illimité" : paiement.solde } }
}

/* ---------- Du plan rangé à la vidéo ---------- */

/** Écrit la page d'un brouillon complet : un de nos moteurs, des données. Rend l'erreur en clair s'il manque quelque chose. */
export async function pageDuBrouillon(b: Brouillon, fmt: Format, projet: Projet | null | undefined, duree: number, titre?: string):
  Promise<{ ok: true; html: string; largeur: number; hauteur: number; lourde: boolean; pieces: string[] } | { ok: false; erreur: string }> {
  const montage = montageDuFormat(fmt), motion = montage.moteur !== "blocs"
  const manque = motion ? verifierScenes(b.scenes ?? [], duree) : verifierPlan(b, duree)
  if (manque.length) return { ok: false, erreur: `Plan incomplet : ${manque.join(" ; ")}.` }
  const slugs = piecesDuPlan(b), trouvees = await piecesParSlug(slugs), absentes = slugs.filter((x) => !trouvees.has(x))
  if (absentes.length) return { ok: false, erreur: `Décors ou objets inconnus : ${absentes.join(", ")}. Prends-en un du catalogue.` }
  const r2 = await reglagesR2()
  if (!r2.ok) return { ok: false, erreur: "Le stockage des vidéos n'est pas configuré." }
  const [largeur, hauteur] = cadreVideo(projet?.reglages, fmt.technique), style = styleDuProjet(projet?.reglages), al = allurePour(montage, style)
  const html = pageDuPlan({
    moteur: `${r2.r2.urlPublique}/kit/${MOTEURS[motion ? "motion" : "blocs"]}`, titre: titre ?? projet?.titre ?? "Vidéo",
    largeur, hauteur, duree, brouillon: b, mots: sousTitres(b, projet?.voix ?? null, duree), pieces: Object.fromEntries(trouvees), style,
    ...(motion ? { motion: { montage, allure: b.allure ? { ...al, allure: b.allure as Allure } : al } } : {}),
  })
  // La 3D (histoire en blocs comprise) se dessine lentement sans carte graphique : morceaux d'une seconde.
  return { ok: true, html, largeur, hauteur, lourde: !motion || (b.scenes ?? []).some((x) => x.type in SCENES_3D), pieces: slugs }
}

/** Dépose la page sur R2 et lance la fabrication sur nos serveurs. En cas d'échec, le rendu est clos et remboursé. */
export async function lancerFabrication(r: Rendu, v: { html: string; largeur: number; hauteur: number; duree: number; voix: string | null; titre: string; dossierProjet?: string | null; lourde?: boolean; fps?: number }): Promise<string | null> {
  const r2 = await reglagesR2()
  if (!r2.ok) {
    await noter(r.compteId, "probleme.signale", { nom: "R2 non configuré (rendu)", extrait: r2.manque.join(", "), rendu: r.id }, { source: "agent" })
    return "Le stockage des vidéos n'est pas configuré."
  }
  // « rendus/ » s'efface tout seul après 24 h (vidéo remise à un agent). Une vidéo faite sur le site reste dans Mes créations.
  const dossier = `${r.canal === "site" ? "videos" : "rendus"}/${r.compteId}/${r.id}`
  await deposerSurR2(r2.r2, `${dossier}/index.html`, Buffer.from(v.html), typeMime("index.html"))
  const scene = {
    page: `${r2.r2.urlPublique}/${dossier}/index.html`, dossier, duree: v.duree, fps: v.fps ?? (v.lourde ? 24 : 30), // la 3D coûte cher par image : cadence du cinéma
    largeur: v.largeur, hauteur: v.hauteur, voix: v.voix, titre: v.titre,
    ...(v.lourde ? { lourde: true } : {}), fichier: `${v.dossierProjet ?? "video"}-${r.id.slice(0, 8)}.mp4`,
  }
  // Annulé pendant l'écriture : on ne fabrique pas.
  const avance = await avancerRendu(r.compteId, r.id, { etape: "montage", lignes: [{ texte: `Montage prêt (${v.largeur}x${v.hauteur}, ${Math.round(v.duree)} s). Le serveur fabrique la vidéo.` }] })
  if (!avance) return "Ce rendu a été annulé."
  await db.update(rendus).set({ scene, majLe: new Date() }).where(eq(rendus.id, r.id))
  try {
    await appeler("lancer", r.id, {})
    return null
  } catch (e) {
    await echouer(r.id, `Le lancement du rendu sur le serveur a échoué : ${String((e as Error)?.message ?? e)}`)
    return "Le rendu n'a pas pu démarrer sur le serveur. Les crédits sont rendus."
  }
}

async function appeler(route: "lancer" | "produire", rendu: string, corps: Record<string, unknown>) {
  const rep = await fetch(`${adresseSite()}/api/rendu-serveur/${route}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...corps, rendu, jeton: jetonRendu(rendu) }), signal: AbortSignal.timeout(20_000),
  })
  if (!rep.ok) throw new Error(`HTTP ${rep.status} ${(await rep.text()).slice(0, 200)}`)
}

/* ---------- De l'histoire à la vidéo ---------- */

/** Ce que reçoit la route produire : l'histoire écrite par l'agent, ou rien (le site l'écrit), et un texte de départ. */
export type Travail = { recit?: Recit; source?: string; voix?: string }

/** Lance la production en arrière-plan : la réponse à l'utilisateur (ou à l'agent) n'attend pas la voix. */
export async function lancerProduction(renduId: string, t: Travail): Promise<string | null> {
  try { await appeler("produire", renduId, { travail: t }); return null } catch (e) {
    await echouer(renduId, `La production n'a pas pu démarrer : ${String((e as Error)?.message ?? e)}`)
    return "La production n'a pas pu démarrer. Les crédits sont rendus."
  }
}

/** Au-delà, une IA gratuite écrit mal d'un seul trait et la voix prend toute la réserve du jour. */
export const DUREE_MAX_SITE_S = 180

const SYSTEME = "Tu écris l'histoire de vidéos courtes sans visage, en français, pour les réseaux sociaux. Le serveur fait la voix, les images, les cadrages et le montage : "
  + "tu ne donnes que l'histoire, dans le JSON demandé, sans rien autour. Écris comme on parle : phrases courtes, mots simples, des situations concrètes et visuelles, de l'humour ou de la tension, jamais de remplissage. "
  + "Contenus interdits : sexe, haine, violence graphique, automutilation, drogues, arnaque, diffamation d'une vraie personne."

function lireJson(t: string): Record<string, unknown> | null {
  const a = t.indexOf("{"), b = t.lastIndexOf("}")
  if (a < 0 || b <= a) return null
  const s = t.slice(a, b + 1)
  for (const x of [s, s.replace(/,\s*([}\]])/g, "$1")]) { try { return JSON.parse(x) as Record<string, unknown> } catch { /* on essaie la version nettoyée */ } }
  return null
}

/**
 * Le monde et la trame de cette vidéo (histoire en blocs), choisis une fois puis rangés dans le projet : une
 * reprise garde les mêmes. Ce qui a servi dans les dernières vidéos du compte passe après le reste.
 */
export async function mondeDuProjet(p: Projet, fmt: Format): Promise<MondeChoisi | null> {
  if (montageDuFormat(fmt).moteur !== "blocs") return null
  // Rangé en une ligne (« monde|trame|noms »), comme tous les réglages d'un projet.
  const lu = (x: unknown): MondeChoisi | null => { const [univers, trame, noms] = String((x as { monde?: string } | null)?.monde ?? "").split("|"); return estUnivers(univers) ? { univers, trame: trame in TRAMES ? trame : "regle", noms: (noms ?? "").split(",").filter(Boolean) } : null }
  const deja = lu(p.reglages)
  if (deja) return deja
  const l = await db.select({ id: projets.id, reglages: projets.reglages }).from(projets).where(and(eq(projets.compteId, p.compteId), eq(projets.formatId, p.formatId!))).orderBy(desc(projets.creeLe)).limit(12)
  const monde = choisirMonde({ sujet: `${p.titre} ${p.notes ?? ""}`, style: styleDuProjet(p.reglages), graine: p.id, recents: l.filter((x) => x.id !== p.id).flatMap((x) => lu(x.reglages) ?? []) })
  await db.update(projets).set({ reglages: { ...(p.reglages ?? {}), monde: [monde.univers, monde.trame, monde.noms.join(",")].join("|") } }).where(eq(projets.id, p.id))
  return monde
}

/** L'IA du site écrit l'histoire. Un deuxième essai si le JSON est illisible ou la longueur fausse ; pas plus. */
export async function ecrireRecit(o: { format: Format; titre: string; notes?: string | null; source?: string | null; texteVoix?: string | null; duree: number | null; style?: string | null; monde?: MondeChoisi | null }, dire?: (t: string) => Promise<void>):
  Promise<{ recit: Recit; modele: string; jetons: number; essais: number }> {
  const montage = montageDuFormat(o.format), guide = guideRecit({ slug: o.format.slug, nom: o.format.nom, montage, regles: o.format.regles, duree: o.duree, monde: o.monde })
  let cerveaux = await cerveauxDisponibles()
  const messages: Message[] = [{ role: "humain", texte: [
    `Sujet de la vidéo : ${o.titre}`, o.notes ? `Précisions : ${o.notes}` : "",
    o.texteVoix ? `La voix est DÉJÀ enregistrée. Les « dit » reprennent exactement ce texte, dans l'ordre, sans rien changer : ${o.texteVoix}` : "",
    o.source ? `Texte déjà préparé, à garder (reprends son script tel quel, ajuste seulement la longueur) : ${o.source.slice(0, 9000)}` : "",
    `Guide : ${JSON.stringify(guide)}`,
    `Réponds par un seul objet JSON : {${montage.moteur === "blocs" ? "\"fil\": \"en 4 phrases : la règle ou la situation ; ce que veut le héros ; ce qui l'en empêche ; la fin et pourquoi elle est logique\", \"personnages\": {…}, " : ""}"moments": […], "musique": une parmi ${MUSIQUES_FOND.join(", ")}}`,
  ].filter(Boolean).join("\n\n") }]
  let jetons = 0, meilleur: Recit | null = null, modele = ""
  for (let essai = 1; essai <= 2; essai++) {
    const { reponse, cerveau } = await discuterAvecReprise(cerveaux, { systeme: SYSTEME, messages, maxJetons: 10_000, delaiMs: 45_000 }, dire)
    // La correction repart du modèle qui vient de répondre : les autres étaient occupés il y a une minute.
    cerveaux = [cerveau, ...cerveaux.filter((c) => c !== cerveau)]
    jetons += reponse.jetons.entree + reponse.jetons.sortie; modele = `${cerveau.fournisseur.nom} (${cerveau.modele})`
    const j = lireJson(reponse.texte), moments = Array.isArray(j?.moments) ? (j.moments as Recit["moments"]).filter((m) => m && typeof m === "object") : []
    const recit: Recit = { moments, personnages: j?.personnages, musique: j?.musique, univers: o.monde?.univers }
    const pb = moments.length ? (o.texteVoix ? [] : verifierRecit(recit, { duree: o.duree, sansVoix: montage.sans_voix })) : ["la réponse n'est pas un objet JSON avec « moments »"]
    if (!pb.length) return { recit, modele, jetons, essais: essai }
    if (moments.length && scriptDuRecit(recit)) meilleur = recit
    messages.push({ role: "modele", texte: reponse.texte.slice(0, 20_000) }, { role: "humain", texte: `À corriger : ${pb.join(" ; ")}. Renvoie l'objet JSON complet corrigé, rien d'autre.` })
  }
  // Longueur encore un peu fausse : la voix s'ajuste (et la vidéo dure ce que dure la voix).
  if (meilleur) return { recit: meilleur, modele, jetons, essais: 2 }
  throw new Error("L'IA n'a pas rendu d'histoire utilisable.")
}

/** L'histoire → un brouillon complet et vérifié, calé sur la voix. Pur calcul : même résultat à chaque fois. */
export async function brouillonDuRecit(recit: Recit, fmt: Format, voix: Projet["voix"], duree: number): Promise<Partial<Brouillon>> {
  const montage = montageDuFormat(fmt), musique = MUSIQUES_FOND.find((x) => x === recit.musique)
  if (montage.moteur === "blocs") return { ...mettreEnScene(recit, voix, duree), musique }
  let scenes = scenesDuRecit(recit, montage, voix, duree)
  const pictos = await pictosInconnus(scenes)
  if (pictos.length) scenes = scenesDuRecit(recit, montage, voix, duree, { pictos })
  const pays = new Set(paysInconnus(scenes))
  if (pays.size) scenes = scenes.map((s) => (s.pays ? { ...s, pays: s.pays.filter((p) => !pays.has(p.nom)) } : s))
  return { scenes, musique }
}

/** Tout le travail, dans la route produire. Ne lève jamais : un échec est signalé, le rendu clos et remboursé. */
export async function produire(renduId: string, t: Travail) {
  const [l] = await db.select({ r: rendus, p: projets, f: formats }).from(rendus)
    .leftJoin(projets, eq(rendus.projetId, projets.id)).leftJoin(formats, eq(formats.id, projets.formatId)).where(eq(rendus.id, renduId))
  if (!l || l.r.scene || !["en-attente", "en-cours"].includes(l.r.statut)) return
  const { r, f } = l
  let p = l.p
  const dire = async (texte: string, etape?: "sujet" | "script" | "voix" | "storyboard", plus: { modele?: string; jetons?: number } = {}) => {
    if (!(await avancerRendu(r.compteId, r.id, { ...(etape ? { etape } : {}), lignes: [{ texte }], ...plus }))) throw new Annule()
  }
  try {
    if (!p || !f) throw new Error("Ce rendu n'a pas de projet ou de format.")
    const montage = montageDuFormat(f)
    let recit = t.recit, duree = dureeDuProjet(p)
    const monde = await mondeDuProjet(p, f)
    if (recit && monde) recit = { ...recit, univers: monde.univers }
    if (!recit?.moments?.length) {
      if (p.voix && !p.voix.texte) throw new Lisible("Votre voix a bien été reçue, mais son texte n'a pas pu être lu. Collez le script dans l'onglet « Avec ChatGPT », ou laissez le site créer la voix.")
      await dire("Écriture de l'histoire.", "sujet")
      const e = await ecrireRecit({ format: f, titre: p.titre, notes: p.notes, source: t.source, texteVoix: p.voix?.texte, duree: p.voix ? null : duree, monde }, (x) => dire(x))
      recit = e.recit
      await dire(`Histoire écrite : ${recit.moments.length} moments.`, "script", { modele: e.modele, jetons: e.jetons })
    }
    const contenu = verifierContenu(JSON.stringify(recit))
    if (!contenu.ok) throw new Lisible(`Faceless One n'autorise pas ce type de vidéo (${contenu.libelle}).`)

    if (!montage.sans_voix && !p.voix) {
      const script = scriptDuRecit(recit)
      await dire("Création de la voix.", "script")
      const nom = t.voix ?? voixPourReglage((p.reglages as { voix?: string } | null)?.voix)
      await recevoirVoix(r.compteId, p, `${nom}.wav`, await creerVoix(script, nom, duree), script)
      p = (await db.select().from(projets).where(eq(projets.id, p.id)))[0]
      await dire(`Voix prête : ${Math.round(p.voix?.duree ?? 0)} s.`, "voix")
    }
    // La voix tient dans la durée choisie, ou c'est elle qui fixe la durée : jamais coupée, jamais de fin muette.
    const dv = montage.sans_voix ? null : p.voix?.duree ?? null
    if (dv && (!duree || dv > duree - .1 || dv < duree - 1.2)) duree = Math.round((dv + .45) * 10) / 10
    duree ??= Math.min(60, recit.moments.length * 3)

    const b0 = await brouillonDuRecit(recit, f, p.voix, duree)
    duree = dureeDuReleve(b0.scenes ?? []) ?? duree
    const credits = await creditsPourVideo(r.compteId, duree, r.id)
    if (!credits.suffisant) throw new Lisible(credits.message ?? "Crédits insuffisants.")
    const b = await ecrireBrouillon(r.compteId, p.id, { format: f.slug, personnages: b0.personnages, plans: b0.plans, scenes: b0.scenes, musique: b0.musique, univers: b0.univers, mots_jaunes: b0.mots_jaunes, repartir_de_zero: true })
    await dire(b.scenes ? `Mise en scène : ${b.scenes.length} scènes.` : `Mise en scène : ${b.plans.length} plans, ${Object.keys(b.personnages).length} personnages.`, "storyboard")
    const page = await pageDuBrouillon(b, f, p, duree)
    if (!page.ok) throw new Error(page.erreur)
    await lancerFabrication(r, { ...page, duree, voix: montage.sans_voix ? null : p.voix?.url ?? null, titre: p.titre, dossierProjet: p.dossier })
  } catch (e) {
    if (e instanceof Annule) return
    await echouer(r.id, e instanceof Lisible ? e.message : e instanceof VoixIndisponible ? "La voix gratuite n'est pas disponible maintenant (limite du jour atteinte, ou service occupé). Réessayez plus tard, ou déposez votre propre voix." : String((e as Error)?.message ?? e))
  }
}
class Annule extends Error {}
/** Une raison à montrer telle quelle à l'utilisateur. */
class Lisible extends Error {}

/** Le format d'un compte, avec sa chaîne : la chaîne demandée, sinon la première qui a ce format. */
export async function formatDuCompte(compteId: string, slug: string, chaine?: string) {
  const l = await db.select({ f: formats, chaine: chaines.slug }).from(formats).innerJoin(chaines, eq(formats.chaineId, chaines.id)).where(and(eq(chaines.compteId, compteId), eq(formats.slug, slug)))
  return (chaine ? l.find((x) => x.chaine === chaine) : l[0])?.f
}
export { MOTS_PAR_SECONDE }
