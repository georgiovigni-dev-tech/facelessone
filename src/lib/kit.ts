/**
 * La boîte à outils en ligne (R2, sous « kit/ ») que la page écrite par l'agent de l'utilisateur
 * peut charger : rien à installer chez lui. Remplie par `scripts/sync-kit.ts`.
 * Même arborescence que le dépôt : le chemin local X (assets/…, faceless/kit/…) est à <base>/X.
 *
 * ⚠ Pas de `server-only` : partagé avec le script d'envoi.
 */

/** Pages modèles réutilisables, par format : elles ne dépendent que de la boîte à outils. */
export const MODELES: Record<string, string> = {
  "histoire-blocs": "projets/test-bloc/scene.html",
  motivation: "projets/ex-motivation/scene.html",
  demonstration: "projets/ex-demonstration/scene.html",
}

/** Formats qui ne peuvent pas (encore) être rendus par nos serveurs, et pourquoi. */
export const RENDU_IMPOSSIBLE: Record<string, string> = {
  "dessin-anime-3d": "Ce format dépend d'un skill (cartoon-3d-short) et de Remotion installés sur une machine : nos serveurs ne savent pas encore le rendre.",
  "foot-resume": "Ce format monte les vraies images d'un match : il faut les fichiers du match, que nos serveurs ne reçoivent pas encore.",
  "openmotion-copie": "Ce format mesure une vidéo de référence image par image sur une machine : nos serveurs ne savent pas encore le faire.",
}

/** Retire des règles d'un format les consignes d'installation sur une machine : tout se rend sur nos serveurs. */
export function sansInstallation(regles: string | null): string | null {
  if (!regles) return regles
  return regles.replace(/^##[^\n]*Mise en route du poste[\s\S]*?(?=^## |(?![\s\S]))/gm, "")
}

/**
 * Format monté par plan : l'agent n'écrit que le script et une liste de scènes. On retire donc des
 * règles ce que le serveur fait tout seul (images, son, technique) : moins à lire, rien de contradictoire.
 */
export function reglesDuPlan(regles: string | null): string | null {
  const r = sansInstallation(regles)
  if (!r) return r
  return r.split(/^(?=## )/m).filter((bloc) => !/^## +(l['’]image|image|son\b|le son|chez nous|règles communes|fiche technique|le déroulé|la voix|où sort|enregistrer|licences|pièges|exemple fait|nouvelle référence)/i.test(bloc)).join("").trim()
}

/** Ce que l'agent reçoit à la place de l'aide « page » quand le format se monte par plan. */
export const AIDE_PLAN = {
  possible: true,
  methode: "PLAN DE MONTAGE, sans code : tu écris le script, le serveur crée la voix, puis tu envoies une courte liste de scènes (ecrire_plan). "
    + "Le serveur fait les images, les animations, les sous-titres et le rendu. N'écris jamais de page HTML pour ce format, même si ses règles en parlent. "
    + "demarrer_rendu puis lire_voix donnent les scènes possibles : rien d'autre à lire.",
}

/** Ce que l'agent doit savoir pour écrire une page rendue par nos serveurs, pour un format donné. */
export function aideRendu(format: string, urlPublique: string | null) {
  if (RENDU_IMPOSSIBLE[format]) {
    return { possible: false, a_dire_a_l_utilisateur: `${RENDU_IMPOSSIBLE[format]} Propose-lui un autre format.` }
  }
  if (!urlPublique) return { possible: true, kit: null, note: "Boîte à outils indisponible (stockage non configuré) : écris une page autonome." }
  const base = `${urlPublique}/kit`
  return {
    possible: true,
    rien_a_installer: "Tu n'installes rien et tu ne cherches aucun fichier sur une machine : nos serveurs rendent la page. "
      + "Ignore dans les règles toute consigne d'installation, et tout chemin local (projets/…, tools/…, make_video, scene.html sur disque).",
    kit: {
      base,
      index: `${base}/index.json`,
      chemins: `Un chemin local des règles (assets/…, faceless/kit/…) est en ligne à ${base}/<chemin>. Ex. faceless/kit/bloc.js → ${base}/faceless/kit/bloc.js.`,
      three: "La boîte à outils importe « three » : déclare dans la page un importmap vers jsDelivr (voir le modèle), ex. "
        + '{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}',
    },
    ...(MODELES[format] ? { modele: `${base}/modeles/${format}.html`, modele_note: "Page complète de ce format, déjà en ligne : lis-la et pars d'elle. Elle expose window.render et window.READY, acceptés comme window.rendre et window.pret." } : {}),
  }
}
