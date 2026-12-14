/**
 * Offres de Faceless One (page /tarifs). Prix validés par l'utilisateur le 2026-12-01 : 0 / 29 / 49 $ par mois,
 * annuel = 2 mois offerts (10 mois payés).
 *
 * L'usage est compté en CRÉDITS (src/lib/credits.ts). Depuis le 2026-12-14, une vidéo produite
 * par un agent est facturée à la minute : 5 crédits la minute. Chaque offre donne une réserve
 * mensuelle, et les minutes annoncées en découlent : crédits ÷ 5.
 *
 * Paiement : Moneroo (src/lib/moneroo.ts), en paiement unique — pas d'abonnement. Un achat
 * mensuel crédite `credits`, un achat annuel `credits × 12` pour 10 mois payés.
 */
export type Periode = "jour" | "semaine" | "mois"
export const LIBELLE_PERIODE: Record<Periode, string> = { jour: "par jour", semaine: "par semaine", mois: "par mois" }
/** Même valeur que CREDITS_PAR_MINUTE (src/lib/credits.ts), recopiée pour rester importable côté client. */
export const CREDITS_PAR_MINUTE_TARIF = 5

export type Offre = {
  id: "gratuit" | "createur" | "pro" | "entreprise"
  nom: string
  mensuel: number | null // null = sur devis
  /** Prix mensuel en francs CFA (FedaPay ne prend que le XOF). Arrondi, à ajuster ici. */
  mensuelXof?: number
  /** Réserve de crédits rechargée à chaque période. null = sans limite (sur devis). */
  credits: number | null
  /** Rythme de recharge des crédits (réglable dans /admin/offres). Par défaut : chaque mois. */
  periode?: Periode
  pour: string
  bouton: string
  populaire?: boolean
  titreListe: string
  points: string[]
  reprend?: string
}

export const annuelParMois = (m: number) => Math.round(((m * 10) / 12) * 100) / 100

export const OFFRES: Offre[] = [
  {
    id: "gratuit", nom: "Gratuit", mensuel: 0, credits: 30, pour: "Pour essayer", bouton: "Commencer",
    titreListe: "Découvrez le studio",
    points: ["6 minutes de vidéo par mois, avec filigrane", "Vidéos jusqu'à 1 minute", "1 chaîne", "Tout le catalogue de formats", "Mode ChatGPT (prompts prêts à copier)"],
  },
  {
    id: "createur", nom: "Créateur", mensuel: 29, mensuelXof: 17500, credits: 300, pour: "Pour publier chaque semaine", bouton: "Choisir Créateur",
    titreListe: "Pour une chaîne qui tourne", reprend: "Tout Gratuit, plus :",
    points: ["60 minutes de vidéo par mois", "Vidéos jusqu'à 10 minutes", "Sans filigrane, export 1080p", "3 chaînes, plusieurs réseaux par chaîne", "Formats 9:16, 16:9 et 1:1", "Votre propre voix off, calée mot par mot"],
  },
  {
    id: "pro", nom: "Pro", mensuel: 49, mensuelXof: 29500, credits: 1000, pour: "Pour produire en volume", bouton: "Choisir Pro", populaire: true,
    titreListe: "Votre agent IA aux commandes", reprend: "Tout Créateur, plus :",
    points: ["200 minutes de vidéo par mois", "Vidéos jusqu'à 30 minutes", "10 chaînes", "Agent IA branché (Claude Code, ChatGPT, Kimi, Cursor…)", "Analyse de vos performances", "Analyse de références par lot", "Rendu prioritaire"],
  },
  {
    id: "entreprise", nom: "Entreprise", mensuel: null, credits: null, pour: "Pour les studios et les agences", bouton: "Demander un devis",
    titreListe: "Sur mesure", reprend: "Tout Pro, plus :",
    points: ["Vidéos et chaînes sans limite", "Plusieurs membres dans l'équipe", "Formats créés sur mesure", "Accompagnement dédié"],
  },
]

/** Tableau comparatif : une valeur par offre (true = inclus, false = non inclus, texte = détail). */
export type LigneComparatif = { nom: string; valeurs: [string | boolean, string | boolean, string | boolean, string | boolean] }
export const COMPARATIF: { rubrique: string; lignes: LigneComparatif[] }[] = [
  {
    rubrique: "Création vidéo",
    lignes: [
      { nom: "Crédits", valeurs: ["", "", "", "Sans limite"] },
      { nom: "Minutes de vidéo (5 crédits la minute)", valeurs: ["", "", "", "Sans limite"] },
      { nom: "Durée maximale par vidéo", valeurs: ["1 min", "10 min", "30 min", "Sur mesure"] },
      { nom: "Filigrane retiré", valeurs: [false, true, true, true] },
      { nom: "Export", valeurs: ["720p", "1080p", "1080p", "1080p"] },
      { nom: "Formats 9:16, 16:9 et 1:1", valeurs: [true, true, true, true] },
      { nom: "Vitesse de rendu", valeurs: ["Standard", "Rapide", "Prioritaire", "Prioritaire"] },
    ],
  },
  {
    rubrique: "Formats et chaînes",
    lignes: [
      { nom: "Catalogue de formats", valeurs: [true, true, true, true] },
      { nom: "Chaînes", valeurs: ["1", "3", "10", "Sans limite"] },
      { nom: "Réseaux par chaîne (YouTube, TikTok, Instagram, Facebook)", valeurs: [true, true, true, true] },
      { nom: "Formats créés sur mesure", valeurs: [false, false, false, true] },
    ],
  },
  {
    rubrique: "Voix, agents IA et outils",
    lignes: [
      { nom: "Mode ChatGPT", valeurs: [true, true, true, true] },
      { nom: "Voix off importée, calée mot par mot", valeurs: [false, true, true, true] },
      { nom: "Agent IA branché (MCP)", valeurs: [false, false, true, true] },
      { nom: "Analyse des performances", valeurs: [false, false, true, true] },
      { nom: "Analyse de références par lot", valeurs: [false, false, true, true] },
    ],
  },
  {
    rubrique: "Équipe et accompagnement",
    lignes: [
      { nom: "Membres", valeurs: ["1", "1", "1", "Plusieurs"] },
      { nom: "Support", valeurs: ["Communauté", "E-mail", "Prioritaire", "Dédié"] },
    ],
  },
]

/** Le comparatif avec les deux premières lignes calculées à partir des offres réglées. */
export function comparatifDe(offres: Offre[]) {
  const val = (o: Offre, minutes: boolean): string =>
    o.credits === null ? "Sans limite"
      : `${(minutes ? Math.floor(o.credits / CREDITS_PAR_MINUTE_TARIF) : o.credits).toLocaleString("fr-FR")} ${LIBELLE_PERIODE[o.periode ?? "mois"]}`
  return COMPARATIF.map((r, i) => i !== 0 ? r : {
    ...r,
    lignes: r.lignes.map((l, j) => j > 1 ? l : { ...l, valeurs: offres.map((o) => val(o, j === 1)) as LigneComparatif["valeurs"] }),
  })
}

/** FAQ avec les chiffres de l'offre Gratuite tels que réglés. */
export function faqTarifs(offres: Offre[]) {
  const g = offres.find((o) => o.id === "gratuit")
  const min = g?.credits != null ? Math.floor(g.credits / CREDITS_PAR_MINUTE_TARIF) : 0
  const per = LIBELLE_PERIODE[g?.periode ?? "mois"]
  return FAQ_TARIFS.map((f, i) =>
    i === 0 ? { ...f, r: `Oui. L'offre Gratuite vous donne ${min} minute${min > 1 ? "s" : ""} de vidéo ${per} et tout le catalogue de formats, sans carte bancaire.` } : f)
}

export const FAQ_TARIFS = [
  { q: "Puis-je essayer Faceless One gratuitement ?", r: "Oui. L'offre Gratuite vous donne 6 minutes de vidéo par mois et tout le catalogue de formats, sans carte bancaire." },
  { q: "Comment sont comptés les crédits ?", r: "À la minute de vidéo produite : 5 crédits la minute, comptés par tranches de 12 secondes. Un Short de 60 secondes coûte 5 crédits. Les projets non rendus et les rendus échoués ne coûtent rien." },
  { q: "Les crédits non utilisés sont-ils reportés ?", r: "Non : la réserve de crédits est remise à niveau au début de chaque période (jour, semaine ou mois selon l'offre). Elle ne s'additionne pas." },
  { q: "Quelle différence entre mensuel et annuel ?", r: "Le même contenu. En annuel, vous payez 10 mois au lieu de 12 : deux mois sont offerts." },
  { q: "Puis-je changer d'offre ou arrêter quand je veux ?", r: "Oui. Le passage à une offre supérieure est immédiat ; un changement vers une offre inférieure ou un arrêt prend effet à la fin de la période en cours." },
  { q: "Que deviennent mes vidéos si j'arrête ?", r: "Elles restent dans votre bibliothèque et téléchargeables. Vous repassez simplement aux limites de l'offre Gratuite." },
]
