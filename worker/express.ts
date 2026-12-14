/**
 * La production « express » : UN SEUL appel au modèle pour toute la vidéo.
 *
 * Pourquoi : une boucle d'agent qui explore, teste et tâtonne demande 20 à 60 appels par
 * vidéo. Ici le modèle ne fait qu'une chose, celle qu'il fait bien — écrire le code de la
 * vidéo — et tout le reste (capture, assemblage, dépôt) est mécanique, donc gratuit.
 *
 * Coût : 1 appel si le code est bon du premier coup, 3 au pire. Un modèle gratuit suffit,
 * et c'est volontaire.
 *
 * Le contrat avec le modèle est une page HTML qui expose `window.rendre(t)`. Rien d'autre.
 * Pas d'outils, pas de système de fichiers, pas de shell : les modèles gratuits ne savent
 * souvent pas appeler d'outils, et ici ils n'en ont pas besoin.
 */
import type { Message } from "@/lib/ia/client"
import { discuterAvecReprise, type Cerveau } from "@/lib/ia/cerveau"

/** Au-delà, le modèle n'a pas compris la consigne : insister coûterait pour rien. */
const REPARATIONS_MAX = 2

export type Plan = {
  script: string
  duree: number
  fps: number
  largeur: number
  hauteur: number
  scene: string
  /** Le titre à poster, écrit par le modèle. Jamais affiché dans l'image. */
  titre: string
  /** La leçon, à coller en description du post. Jamais affichée dans l'image. */
  description: string
  /** Ce que le modèle a dépensé, cumulé sur tous les appels. */
  jetons: { entree: number; sortie: number }
  appels: number
  fournisseur: string
  modele: string
}

export class PlanInvalide extends Error {}

const SYSTEME = `Tu écris des vidéos verticales sous forme d'UNE page HTML autonome.

Tu réponds UNIQUEMENT par un objet JSON, sans texte autour, sans bloc de code markdown :

{
  "script": "le texte dit ou affiché, en clair",
  "titre": "le titre du post, court et percutant",
  "description": "la leçon à retenir, en clair, pour la description du post",
  "duree": 20,
  "fps": 25,
  "largeur": 1080,
  "hauteur": 1920,
  "scene": "<!DOCTYPE html>…la page complète…"
}

« titre » et « description » ne sont JAMAIS dessinés dans la vidéo. Ils servent à publier :
l'auteur les copie tels quels pour son post. La leçon, la morale, la conclusion, le conseil
final — tout ce qui se résume — va là, et nulle part ailleurs.

Les règles de la page « scene », elles ne se négocient pas :
1. Elle expose « window.rendre = (t) => {…} », t en secondes depuis le début.
   Cette fonction place la scène à l'instant t. C'est elle, et elle seule, qui anime.
2. AUCUNE animation autonome : pas de @keyframes, pas de transition CSS, pas de
   setInterval, pas de requestAnimationFrame. Tout dépend de t, sinon la vidéo saute.
3. Rien d'extérieur : pas de fichier, pas d'image, pas de police, pas de bibliothèque,
   pas de réseau. Uniquement du HTML, du CSS et du JavaScript écrits là.
   Les polices disponibles : system-ui, Georgia, Impact, 'Courier New', Arial.
4. Le corps fait exactement largeur × hauteur pixels, fond opaque, « overflow: hidden ».
5. Appelle « window.rendre(0) » à la fin du script, pour que la page soit juste dès l'ouverture.

Ce qui fait une vidéo propre, et non une page web :
- du très gros texte, lisible sur un téléphone : au moins 60 px, souvent 120 et plus ;
- peu d'éléments à l'écran, beaucoup de vide, un contraste franc. Mais le vide sert à
  respirer, il ne laisse pas un tiers de l'écran mort : répartis le peu que tu montres sur
  toute la hauteur, et donne à l'élément principal la place du milieu ;
- du mouvement continu et simple, piloté par t : une translation, une échelle, une
  opacité. Jamais plus de deux choses qui bougent en même temps ;
- aucun texte coupé ni débordant : vérifie tes tailles contre la largeur donnée.

La géométrie, c'est là que ça rate presque toujours. Trois règles :
6. UNE SEULE SOURCE POUR LE SOL. Un personnage ou un objet posé sur un décor (sol, marche,
   escalier, colline, courbe) n'a pas de hauteur à lui. Tu écris d'abord une fonction, par
   exemple « solY(x) », ou une liste de points calculée une fois ; le décor est dessiné avec
   elle, et la position du personnage est lue avec elle. Si le décor vient d'une formule et
   le personnage d'une autre, il marchera à côté du décor : c'est faux, et ça se voit.
   Un escalier monte par marches : les pieds sont posés sur une marche, jamais entre deux,
   jamais dans le vide. Place les pieds, pas le centre du corps.
7. RIEN NE SORT DU CADRE. Tout ce qui bouge reste entier, visible, du début à la fin,
   avec au moins 48 px entre lui et chaque bord. Borne chaque position
   (Math.min / Math.max) contre la largeur et la hauteur données. Un personnage coupé par
   le bord au départ, ou disparu à l'arrivée, est un défaut.
8. AUCUNE LEÇON DANS L'IMAGE. Pas de bandeau « LA LEÇON », « LA MORALE », « À RETENIR »,
   pas de pavé de conclusion, pas de conseil final écrit à l'écran. La vidéo MONTRE, elle
   ne commente pas : si la démonstration a besoin d'une phrase explicative sous elle pour
   être comprise, c'est la démonstration qu'il faut refaire. Ce que tu voulais écrire là,
   mets-le dans « description ».
9. VÉRIFIE TROIS INSTANTS avant de répondre : t = 0, t = duree/2, t = duree. À chacun,
   chaque élément est visible, entier, et posé là où il doit être. Refais le calcul à la
   main pour le personnage sur son décor, ne te fie pas à l'intention.`

function consigne(d: {
  titre: string; format?: string | null; technique?: string | null; regles?: string | null
  notes?: string | null; reglages?: Record<string, string>
  /** Consigne du style des images (worker/style.ts). Passe après les règles du format, et les corrige. */
  style?: string | null
}) {
  const r = Object.entries(d.reglages ?? {}).map(([k, v]) => `- ${k} : ${v}`).join("\n")
  return [
    `Titre de la vidéo : ${d.titre}`,
    d.format ? `Format : ${d.format}${d.technique ? ` — ${d.technique}` : ""}` : "",
    r ? `Réglages choisis :\n${r}` : "",
    d.notes ? `Notes de l'auteur : ${d.notes}` : "",
    d.regles ? `\n# Les règles du format — elles font loi${d.style ? " (sauf pour l'allure des images : voir le style plus bas)" : ""}\n\n${d.regles}` : "",
    d.style ? `\n# Le style des images — il décide de l'allure\n\n${d.style}` : "",
    `\nRends le JSON maintenant.`,
  ].filter(Boolean).join("\n")
}

/** Sort l'objet JSON d'une réponse, même emballée dans du markdown ou du bavardage. */
function extraireJson(texte: string): Record<string, unknown> {
  const sansCloture = texte.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "")
  const essais = [sansCloture, texte]
  for (const t of essais) {
    try { return JSON.parse(t) } catch { /* on tente la découpe */ }
    const d = t.indexOf("{"), f = t.lastIndexOf("}")
    if (d >= 0 && f > d) {
      try { return JSON.parse(t.slice(d, f + 1)) } catch { /* perdu */ }
    }
  }
  throw new PlanInvalide("La réponse du modèle n'est pas du JSON lisible.")
}

/** Vérifie le plan avant de lancer quoi que ce soit. Rend la liste des reproches. */
function reproches(p: Record<string, unknown>): string[] {
  const m: string[] = []
  const scene = typeof p.scene === "string" ? p.scene : ""
  if (!scene) m.push("le champ « scene » est vide ou absent")
  else {
    if (!/window\s*\.\s*rendre\s*=|globalThis\s*\.\s*rendre\s*=/.test(scene)) {
      m.push("la page n'expose pas « window.rendre = (t) => … »")
    }
    if (!/<!DOCTYPE|<html/i.test(scene)) m.push("la page n'est pas un document HTML complet")
    if (/@keyframes|setInterval\s*\(|requestAnimationFrame\s*\(/.test(scene)) {
      m.push("la page s'animerait toute seule (@keyframes, setInterval ou requestAnimationFrame) : tout doit dépendre de t")
    }
    if (/<(img|script|link)[^>]+(src|href)\s*=\s*["']?https?:/i.test(scene)) {
      m.push("la page va chercher un fichier sur le réseau : tout doit être écrit dedans")
    }
  }
  const duree = Number(p.duree)
  if (!Number.isFinite(duree) || duree < 3 || duree > 600) m.push("« duree » doit être un nombre de secondes entre 3 et 600")
  if (typeof p.script !== "string" || !p.script.trim()) m.push("le champ « script » est vide")
  if (typeof p.titre !== "string" || !p.titre.trim()) m.push("le champ « titre » est vide : c'est le titre du post")
  if (typeof p.description !== "string" || !p.description.trim()) {
    m.push("le champ « description » est vide : c'est la leçon, à coller dans le post")
  }
  // La leçon se lit sous la vidéo, pas dedans. Un bandeau de morale dans la page est le
  // réflexe le plus tenace du modèle : on le refuse ici, sinon il revient à chaque fois.
  if (/LA\s+LE[ÇC]ON|LA\s+MORALE|À\s+RETENIR|A\s+RETENIR/i.test(scene)) {
    m.push("la page affiche un bandeau de leçon ou de morale : rien de tout ça dans l'image, ça va dans « description »")
  }
  return m
}

/**
 * Demande le plan au modèle, et le renvoie corrigé s'il est fautif.
 * `verifier` permet au worker d'ajouter ses propres reproches après coup (capture ratée,
 * ffmpeg en erreur) : le plan repart alors au modèle avec l'erreur réelle.
 */
export async function demanderPlan(
  cerveaux: Cerveau[],
  d: Parameters<typeof consigne>[0],
  dire: (texte: string) => Promise<void>,
): Promise<Plan> {
  const messages: Message[] = [{ role: "humain", texte: consigne(d) }]
  let entree = 0, sortie = 0, appels = 0
  let dernier: string[] = []

  for (let essai = 0; essai <= REPARATIONS_MAX; essai++) {
    // La reprise et la bascule vers un autre fournisseur sont gérées là : un Gemini saturé
    // (HTTP 503) part chez OpenRouter plutôt que de faire échouer la vidéo.
    const { reponse: r, cerveau: c } = await discuterAvecReprise(cerveaux, {
      systeme: SYSTEME, messages,
      // Une page complète tient large dans 32 k ; en dessous, le modèle se fait couper.
      maxJetons: 32_000, delaiMs: 6 * 60 * 1000,
    }, dire)
    appels++
    entree += r.jetons.entree
    sortie += r.jetons.sortie

    try {
      const brut = extraireJson(r.texte)
      dernier = reproches(brut)
      if (!dernier.length) {
        const largeur = Math.round(Number(brut.largeur) || 1080)
        const hauteur = Math.round(Number(brut.hauteur) || 1920)
        // On borne les images par seconde : le modèle propose parfois 60, ce qui double le
        // temps de capture sans rien apporter à l'écran.
        const fps = Math.min(Math.max(Math.round(Number(brut.fps) || 25), 12), 30)
        await dire(`Code de la vidéo reçu en ${appels} appel${appels > 1 ? "s" : ""}`
          + ` (${entree + sortie} jetons) · ${Math.round(Number(brut.duree))} s à ${fps} img/s.`)
        return {
          script: String(brut.script), duree: Math.round(Number(brut.duree)), fps,
          largeur, hauteur, scene: String(brut.scene),
          titre: String(brut.titre).trim(), description: String(brut.description).trim(),
          jetons: { entree, sortie }, appels,
          fournisseur: c.fournisseur.id, modele: c.modele,
        }
      }
    } catch (e) {
      dernier = [e instanceof Error ? e.message : String(e)]
    }

    if (essai === REPARATIONS_MAX) break
    await dire(`Code à corriger : ${dernier.join(" ; ")}`)
    messages.push({ role: "modele", texte: r.texte })
    messages.push({
      role: "humain",
      texte: `Ta réponse est refusée pour ces raisons :\n- ${dernier.join("\n- ")}\n\n`
        + "Renvoie le JSON entier, corrigé. Uniquement le JSON.",
    })
  }

  throw new PlanInvalide(`Le modèle n'a pas rendu de page utilisable après ${appels} appels : ${dernier.join(" ; ")}`)
}

/** Une correction ciblée, quand c'est la capture ou ffmpeg qui s'est plaint. */
export async function reparerScene(
  cerveaux: Cerveau[],
  plan: Plan,
  erreur: string,
  dire: (texte: string) => Promise<void>,
): Promise<Plan> {
  await dire(`La vidéo n'est pas sortie : ${erreur.slice(0, 180)}. Je fais corriger la page.`)
  const { reponse: r, cerveau: c } = await discuterAvecReprise(cerveaux, {
    systeme: SYSTEME,
    messages: [
      { role: "humain", texte: `Voici une page que tu as écrite :\n\n${plan.scene}` },
      { role: "modele", texte: "(page rendue)" },
      {
        role: "humain",
        texte: `Elle a échoué au rendu avec cette erreur :\n${erreur}\n\n`
          + "Corrige-la et renvoie le JSON entier (script, duree, fps, largeur, hauteur, scene). Uniquement le JSON.",
      },
    ],
    maxJetons: 32_000, delaiMs: 6 * 60 * 1000,
  }, dire)
  const brut = extraireJson(r.texte)
  const m = reproches(brut)
  if (m.length) throw new PlanInvalide(`La page corrigée est encore fautive : ${m.join(" ; ")}`)
  return {
    script: String(brut.script), duree: Math.round(Number(brut.duree)),
    fps: Math.min(Math.max(Math.round(Number(brut.fps) || plan.fps), 12), 30),
    largeur: Math.round(Number(brut.largeur) || plan.largeur),
    hauteur: Math.round(Number(brut.hauteur) || plan.hauteur),
    scene: String(brut.scene),
    titre: String(brut.titre).trim(), description: String(brut.description).trim(),
    jetons: { entree: plan.jetons.entree + r.jetons.entree, sortie: plan.jetons.sortie + r.jetons.sortie },
    appels: plan.appels + 1,
    fournisseur: c.fournisseur.id, modele: c.modele,
  }
}
