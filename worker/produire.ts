/**
 * La production : d'une demande à un mp4 déposé sur R2.
 *
 * Le modèle n'intervient qu'une fois, pour écrire le code de la vidéo (voir worker/express.ts).
 * Tout ce qui suit — capture, assemblage, dépôt — est mécanique et ne coûte rien. C'est ce
 * qui permet de tourner sur un modèle gratuit.
 *
 * Le savoir ne change pas de place : les règles du format (`formats.regles`, le contenu de
 * `formats/<slug>.md`) sont données telles quelles au modèle.
 */
import { readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { cerveauxDisponibles } from "@/lib/ia/cerveau"
import { deposerSurR2, reglagesR2 } from "@/lib/r2"
import type { Etape } from "@/lib/rendus"
import { assembler, capturer } from "./montage"
import { PlanInvalide, demanderPlan, reparerScene, type Plan } from "./express"
import { CONSIGNE_VOIX, besoins, habillerScene, synthese, voixDisponible } from "./voix"
import { consigneStyle } from "./style"

export type Travail = {
  renduId: string
  compteId: string
  demande: string | null
  projet: { dossier: string; titre: string; notes: string | null; reglages: Record<string, string> } | null
  format: { slug: string; nom: string; technique: string | null; regles: string | null } | null
  /** Dossier de travail isolé. */
  atelier: string
}

export type Rapporteur = (etape: Etape, texte: string) => Promise<void>

export class ProductionImpossible extends Error {}

/** Au-delà, ce n'est plus une coupure passagère : inutile d'insister. */
const ENVOIS_MAX = 3

/**
 * Inscrit la vidéo dans « Mes créations » et rend l'identifiant de sa ligne.
 * Appelée dès que le mp4 est rendu, AVANT le moindre envoi sur Cloudflare.
 */
export type Enregistrer = (v: {
  fichier: string; taille: number; dureeS: number; largeur: number; hauteur: number
  titre: string; description: string
}) => Promise<string>

export type Resultat = {
  url: string
  /** La page HTML qui a produit la vidéo, gardée à côté du mp4 pour pouvoir la corriger. */
  urlScene: string | null
  /** La ligne créée dans « Mes créations », avant tout envoi sur Cloudflare. */
  videoId: string
  /** Le titre à poster, et la leçon à coller en description. Jamais dans l'image. */
  titre: string
  description: string
  fichier: string
  taille: number
  dureeS: number
  largeur: number
  hauteur: number
  jetons: number
  appels: number
  fournisseur: string
  modele: string
  /** Temps passé, en secondes, pour pouvoir le dire à l'utilisateur. */
  secondes: number
}

/** Ce qui manque pour produire. Vide = tout est là. */
export async function ceQuiManque() {
  const manque: string[] = []
  if (!(await cerveauxDisponibles()).length) {
    manque.push("une clé d'IA (Claude, ChatGPT, Gemini, OpenRouter…) — à poser dans /admin/cles")
  }
  const r2 = await reglagesR2()
  if (!r2.ok) manque.push(`les réglages R2 : ${r2.manque.join(", ")} — à poser dans /admin/cles`)
  return manque
}

export async function produire(t: Travail, dire: Rapporteur, enregistrer: Enregistrer): Promise<Resultat> {
  const depart = Date.now()
  const manque = await ceQuiManque()
  if (manque.length) throw new ProductionImpossible(`Production impossible : il manque ${manque.join(" ; ")}.`)

  const cerveaux = await cerveauxDisponibles()
  const r2 = await reglagesR2()
  if (!r2.ok) throw new ProductionImpossible(`Réglages R2 incomplets : ${r2.manque.join(", ")}.`)

  const c = cerveaux[0]
  await dire("sujet", `Cerveau : ${c.fournisseur.nom} · ${c.modele}`
    + (cerveaux.length > 1 ? ` (${cerveaux.length - 1} de secours)` : ""))

  // Voix off : demandée par les réglages ET clé ElevenLabs posée. Sinon, vidéo muette (dit).
  const veut = besoins(t.projet?.reglages)
  const acces = veut.voix ? await voixDisponible() : null
  if (veut.voix && !acces) await dire("voix", "Pas de clé ElevenLabs dans /admin/cles : la vidéo sortira sans voix off.")

  /* -------- 1. Le seul appel payant : le code de la vidéo -------- */

  let plan: Plan
  try {
    plan = await demanderPlan(cerveaux, {
      titre: t.projet?.titre ?? t.demande ?? "sans titre",
      format: t.format?.nom, technique: t.format?.technique, regles: t.format?.regles,
      notes: [t.projet?.notes, acces ? CONSIGNE_VOIX : ""].filter(Boolean).join("\n") || null, reglages: t.projet?.reglages,
      style: await consigneStyle(t.projet?.reglages),
    }, (texte) => dire("script", texte))
  } catch (e) {
    if (e instanceof PlanInvalide) throw new ProductionImpossible(e.message)
    throw e
  }

  await writeFile(path.join(t.atelier, "script.txt"), plan.script, "utf8")

  /* -------- 1 bis. Voix + sous-titres : un appel ElevenLabs, aucune IA de plus -------- */

  let voix: Awaited<ReturnType<typeof synthese>> | null = null
  if (acces && plan.script.trim()) {
    try {
      await dire("voix", "Voix off ElevenLabs…")
      voix = await synthese(t.atelier, plan.script, acces)
      await dire("voix", `Voix off prête : ${voix.duree.toFixed(1)} s, ${voix.mots.length} mots calés.`)
    } catch (e) {
      await dire("voix", `Voix off impossible (${e instanceof Error ? e.message.slice(0, 160) : e}) : vidéo sans voix.`)
    }
  }
  const dureeFinale = voix ? voix.duree : plan.duree

  /* -------- 2 et 3. Capture puis assemblage : aucune IA, donc gratuits -------- */

  const mp4 = path.join(t.atelier, "final.mp4")
  let derniereErreur = ""

  // Deux tentatives : si la page ne rend rien d'exploitable, on fait corriger le code une
  // fois — avec l'erreur réelle — puis on s'arrête. Insister coûterait sans rien changer.
  for (let essai = 1; essai <= 2; essai++) {
    const scene = voix
      ? habillerScene(plan.scene, { facteur: plan.duree / voix.duree, mots: voix.mots, sousTitres: veut.sousTitres, hauteur: plan.hauteur })
      : plan.scene
    await writeFile(path.join(t.atelier, "scene.html"), scene, "utf8")
    const images = Math.max(1, Math.round(dureeFinale * plan.fps))

    try {
      await dire("storyboard", `Capture de ${images} images en ${plan.largeur}x${plan.hauteur}…`)
      const cap = await capturer(t.atelier, {
        page: "scene.html", images, fps: plan.fps, largeur: plan.largeur, hauteur: plan.hauteur,
      })
      await dire("montage", cap.resume)

      await dire("rendu", "Assemblage en mp4…")
      const asm = await assembler(t.atelier, { fps: plan.fps, sortie: "final.mp4", audio: voix?.fichier })
      await dire("rendu", asm.resume)

      const info = await stat(mp4)
      if (info.size < 10_000) throw new Error(`le mp4 ne fait que ${info.size} octets`)
      break
    } catch (e) {
      derniereErreur = e instanceof Error ? e.message : String(e)
      if (essai === 2) {
        throw new ProductionImpossible(`La vidéo n'a pas pu être rendue : ${derniereErreur}`)
      }
      try {
        plan = await reparerScene(cerveaux, plan, derniereErreur, (x) => dire("storyboard", x))
      } catch (err) {
        throw new ProductionImpossible(err instanceof Error ? err.message : String(err))
      }
    }
  }

  /* -------- 4. La vidéo entre d'abord dans « Mes créations » -------- */

  // L'ordre compte. La vidéo est enregistrée AVANT de partir sur Cloudflare : elle existe
  // donc pour son auteur dès qu'elle est rendue, et un envoi qui échoue ne la fait pas
  // disparaître — il se rejoue. L'inverse perdait une vidéo entière sur une coupure réseau.
  const info = await stat(mp4)
  const nom = `${t.projet?.dossier ?? "video"}-${t.renduId.slice(0, 8)}.mp4`
  const videoId = await enregistrer({
    fichier: nom, taille: info.size, dureeS: dureeFinale,
    largeur: plan.largeur, hauteur: plan.hauteur,
    titre: plan.titre, description: plan.description,
  })
  await dire("livraison", `Vidéo enregistrée dans « Mes créations » : ${nom} (${Math.round(info.size / 1024)} ko).`)

  /* -------- 5. Puis le fichier part sur Cloudflare -------- */

  const corps = await readFile(mp4)
  let url = ""
  for (let essai = 1; essai <= ENVOIS_MAX; essai++) {
    try {
      url = await deposerSurR2(r2.r2, `videos/${t.compteId}/${nom}`, corps, "video/mp4")
      break
    } catch (e) {
      const raison = e instanceof Error ? e.message : String(e)
      if (essai === ENVOIS_MAX) {
        throw new ProductionImpossible(
          `La vidéo est enregistrée dans « Mes créations » mais n'a pas pu être envoyée sur `
          + `Cloudflare après ${ENVOIS_MAX} essais : ${raison}`,
        )
      }
      await dire("livraison", `Envoi raté (essai ${essai}/${ENVOIS_MAX}) : ${raison.slice(0, 140)}. Je réessaie.`)
      await new Promise((r) => setTimeout(r, essai * 3000))
    }
  }

  // La page qui a produit la vidéo part avec elle. L'atelier est effacé juste après : sans
  // ça, une vidéo ratée n'est plus diagnosticable ni réparable, il faut tout refaire payer.
  const urlScene = await deposerSurR2(
    r2.r2, `videos/${t.compteId}/${nom.replace(/\.mp4$/, "")}.scene.html`,
    Buffer.from(plan.scene, "utf8"), "text/html; charset=utf-8",
  ).catch(() => null)

  // Le texte du post part aussi à côté de la vidéo : quand l'auteur revient chercher son
  // mp4 des semaines plus tard, le titre et la leçon sont encore là.
  await deposerSurR2(
    r2.r2, `videos/${t.compteId}/${nom.replace(/\.mp4$/, "")}.post.txt`,
    Buffer.from(`${plan.titre}\n\n${plan.description}\n`, "utf8"), "text/plain; charset=utf-8",
  ).catch(() => null)

  return {
    url, urlScene, videoId, titre: plan.titre, description: plan.description,
    fichier: nom, taille: info.size,
    dureeS: dureeFinale, largeur: plan.largeur, hauteur: plan.hauteur,
    jetons: plan.jetons.entree + plan.jetons.sortie, appels: plan.appels,
    fournisseur: plan.fournisseur, modele: plan.modele,
    secondes: Math.round((Date.now() - depart) / 1000),
  }
}
