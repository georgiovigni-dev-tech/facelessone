import catalogue from "../../formats/lemo-styles.json"

/**
 * Les 99 styles de la bibliothèque Lemo-Opuscar.
 *
 * ⚠ Ce qu'on expose ici, ce sont uniquement les **données** de `style.json` (slug, numéro,
 * nom anglais, famille, titre du film de démo). Elles sont sous licence MIT, qui n'exige
 * que la mention d'attribution — affichée en bas de la page (voir
 * `formats/lemo-styles.NOTICE.md`).
 *
 * Les **descriptions** des styles (les `STYLE.md`) ne sont PAS dans ce dépôt : elles sont
 * rangées dans la table `fiches_styles` (droits réglés par le propriétaire le 2026-12-15),
 * remplie par `scripts/sync-fiches-styles.ts`, et servies à l'agent par `lire_style`.
 */
export type StyleLemo = {
  slug: string
  num: number
  /** Le nom en français : c'est lui qu'on affiche. */
  nom: string
  /** Le nom d'origine, en anglais : c'est lui que l'agent donne à la bibliothèque. */
  nomEn: string
  famille: string
  demo: string
  ligne: string
  apercu: string
  /** Ce que ce style raconte bien — une phrase écrite ici, pas reprise de la bibliothèque. */
  bon: string
  /** Ce que ce style rate — même règle. */
  eviter: string
}

type Brut = {
  num: string
  nom: string
  nomEn: string
  famille: string
  demo: string
  ligne: string
  bon: string
  eviter: string
}

/**
 * Les images des films de démo (`styleboard/img/<slug>_0.jpg`, 1280×720) sont sous
 * CC BY 4.0 : on a le droit de les montrer, avec la mention d'attribution.
 *
 * Elles ne sont ni dans le dépôt ni sur une machine : servies par jsDelivr depuis le dépôt
 * public de la bibliothèque, figées sur un commit pour qu'une mise à jour amont ne casse
 * jamais la page. Même URL en local et en ligne — rien à envoyer avant une mise en ligne.
 *
 * Pour passer à R2 un jour : remplacer BASE_APERCUS par `${R2_PUBLIC_URL}/lemo` et pousser
 * les fichiers sous ce préfixe. Rien d'autre à changer.
 */
const COMMIT_LEMO = "439b98af08b04400f8fd8a8dd19cd773c0c96532"
const BASE_APERCUS = `https://cdn.jsdelivr.net/gh/lemomo-ai/lemo-opuscar@${COMMIT_LEMO}/styleboard/img`

export const STYLES_LEMO: StyleLemo[] = Object.entries(catalogue as Record<string, Brut>)
  .map(([slug, s]) => ({
    slug, num: Number(s.num), nom: s.nom, nomEn: s.nomEn, famille: s.famille, demo: s.demo, ligne: s.ligne,
    bon: s.bon, eviter: s.eviter,
    apercu: `${BASE_APERCUS}/${slug}_0.jpg`,
  }))
  .sort((a, b) => a.num - b.num)

/** Les familles, de la plus fournie à la plus petite. */
export const FAMILLES_LEMO: { nom: string; nombre: number }[] = Object.entries(
  STYLES_LEMO.reduce<Record<string, number>>((acc, s) => {
    acc[s.famille] = (acc[s.famille] ?? 0) + 1
    return acc
  }, {}),
)
  .map(([nom, nombre]) => ({ nom, nombre }))
  .sort((a, b) => b.nombre - a.nombre || a.nom.localeCompare(b.nom))

/** Mentions exigées : MIT pour les `style.json`, CC BY 4.0 pour les affiches. */
export const ATTRIBUTION_LEMO = {
  texte: "Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab",
  lien: "https://github.com/lemomo-ai/lemo-opuscar",
  contributions: [
    { slug: "memphis-diorama", texte: "Copyright (c) 2026 EianLu et Lemomo (LemoLab)" },
    { slug: "crayon-world", texte: "Copyright (c) 2026 2nd1st et Lemomo (LemoLab)" },
  ],
}
