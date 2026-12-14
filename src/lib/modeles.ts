import { STYLES_LEMO } from "@/lib/styles-lemo"

/**
 * La galerie de modèles : des recettes prêtes à lancer en un clic (idée reprise de vsub.io,
 * pas son site).
 *
 * Un modèle = un format existant + (parfois) un des 99 styles + une STRUCTURE de script + un
 * exemple de titre. Il n'invente aucun format : il pré-remplit le studio. Le choix va jusqu'au
 * bout : studio → projets.reglages (`modele`, `structure`) → projet.json → MCP `lire_projet`
 * → consigne du worker.
 *
 * Arbitrage : les règles du FORMAT l'emportent toujours ; la structure ne fait que guider
 * l'ordre du script, et le style ne décide que de l'allure des images.
 *
 * Catalogue en code (comme les styles) : rien à lire en base, la page ne coûte aucune requête.
 */
export type Modele = {
  slug: string
  nom: string
  categorie: Categorie
  description: string
  /** Chaîne qui porte le format (les catégories de base de chaque compte). */
  chaine: string
  format: string
  /** Slug d'un des 99 styles, ou null = le rendu d'origine du format. */
  style: string | null
  duree?: string
  titreExemple: string
  /** L'ordre du script, en lignes courtes. Part dans les réglages du projet. */
  structure: string[]
}

export const CATEGORIES = ["Réseaux sociaux", "Dessins animés", "Histoires", "Quiz et dilemmes", "Argent", "Savoir", "Actu", "Motivation"] as const
export type Categorie = (typeof CATEGORIES)[number]

export const MODELES: Modele[] = [
  {
    slug: "stickman", nom: "Stickman", categorie: "Dessins animés",
    description: "Des bonshommes bâtons expliquent une idée, simple et drôle.",
    chaine: "faceless-ia", format: "lemo-studio", style: "stick-explainer", duree: "60 s",
    titreExemple: "Pourquoi tu procrastines (et comment arrêter)",
    structure: ["Le personnage face au problème", "Ce qu'il essaie et qui rate", "Le déclic", "La leçon en une phrase"],
  },
  {
    slug: "stickman-histoire", nom: "Stickman Histoire", categorie: "Dessins animés",
    description: "Un bonhomme bâton vit une époque passée : Égypte, Rome, Moyen Âge.",
    chaine: "faceless-ia", format: "lemo-studio", style: "stick-explainer", duree: "1 min 30",
    titreExemple: "Une journée de travail en Égypte ancienne",
    structure: ["Le lieu et l'époque", "Le réveil et le travail", "Le danger du jour", "Ce qu'il en reste aujourd'hui"],
  },
  {
    slug: "explainer-education", nom: "Explainer / Éducation", categorie: "Dessins animés",
    description: "Une notion expliquée au tableau blanc, dessinée au rythme de la voix.",
    chaine: "faceless-ia", format: "lemo-studio", style: "whiteboard", duree: "60 s",
    titreExemple: "Comment ton téléphone sait où tu es",
    structure: ["La question", "Le principe dessiné", "Un exemple concret", "Le schéma qui résume"],
  },
  {
    slug: "cartoon-annees-50", nom: "Cartoon 1", categorie: "Dessins animés",
    description: "Un dessin animé coloré façon années 50 pour raconter une histoire du quotidien.",
    chaine: "faceless-ia", format: "lemo-studio", style: "midcentury-toon", duree: "60 s",
    titreExemple: "Il a refusé un crédit et ça lui a sauvé la vie",
    structure: ["Le personnage et sa situation", "Le problème", "Le retournement", "La morale"],
  },
  {
    slug: "cartoon-annees-30", nom: "Cartoon 2", categorie: "Dessins animés",
    description: "Un dessin animé rétro aux bras en caoutchouc, rythmé et burlesque.",
    chaine: "faceless-ia", format: "lemo-studio", style: "rubber-hose", duree: "45 s",
    titreExemple: "La course folle d'un salarié un lundi matin",
    structure: ["Le départ", "Les obstacles qui s'enchaînent", "La chute", "La chute finale qui fait rire"],
  },
  {
    slug: "cartoon-bd", nom: "Cartoon 3", categorie: "Dessins animés",
    description: "Une histoire vraie racontée en cases de bande dessinée.",
    chaine: "faceless-ia", format: "lemo-studio", style: "comic-history", duree: "1 min 30",
    titreExemple: "La région qui a changé quatre fois de pays",
    structure: ["Le point de départ", "Les étapes clés, une case chacune", "Le moment décisif", "Où on en est aujourd'hui"],
  },
  {
    slug: "paper-diorama", nom: "Paper Diorama", categorie: "Dessins animés",
    description: "Une maquette miniature qui change sous nos yeux, en une seule prise.",
    chaine: "faceless-ia", format: "lemo-studio", style: "memphis-diorama", duree: "60 s",
    titreExemple: "Un même village, quatre saisons",
    structure: ["Le décor posé", "Le premier changement", "Les étapes suivantes", "Le plan large final"],
  },
  {
    slug: "livre-papier", nom: "Livre animé en papier", categorie: "Dessins animés",
    description: "Un livre pop-up s'ouvre et le récit sort des pages.",
    chaine: "faceless-ia", format: "lemo-studio", style: "paper-popup", duree: "60 s",
    titreExemple: "Le voyage du premier bateau à faire le tour du monde",
    structure: ["Le livre s'ouvre", "Le héros et son but", "L'épreuve", "La dernière page"],
  },
  {
    slug: "faux-sms", nom: "Faux SMS", categorie: "Réseaux sociaux",
    description: "Une conversation qui s'affiche message par message, jusqu'à la chute.",
    chaine: "faceless-ia", format: "faux-sms", style: null, duree: "45 s",
    titreExemple: "Mon coloc m'a écrit à 3 h du matin…",
    structure: ["Premier message choc", "10 à 16 messages courts, A et B alternés", "2 ou 3 relances de tension", "La chute en un seul message"],
  },
  {
    slug: "post-commente", nom: "Post commenté", categorie: "Réseaux sociaux",
    description: "Une publication qui fait réagir, décortiquée en 30 secondes.",
    chaine: "faceless-ia", format: "tweet-x", style: null, duree: "30 s",
    titreExemple: "« Le salariat, c'est l'esclavage moderne » : vrai ou faux ?",
    structure: ["La publication lue", "« Est-ce que c'est vrai ? »", "3 arguments courts", "Le verdict + une question"],
  },
  {
    slug: "histoire-reddit", nom: "Histoire façon Reddit", categorie: "Réseaux sociaux",
    description: "Un récit de forum lu avec de gros sous-titres sur un fond hypnotique.",
    chaine: "faceless-ia", format: "histoire-reddit", style: null, duree: "1 min",
    titreExemple: "J'ai découvert que mon voisin vivait dans mon grenier",
    structure: ["Le titre du post", "L'histoire à la 1re personne", "Un rebondissement toutes les 15 s", "La révélation + « t'en penses quoi ? »"],
  },
  {
    slug: "tu-preferes", nom: "Tu préfères… ?", categorie: "Quiz et dilemmes",
    description: "Cinq dilemmes A ou B, compte à rebours, pourcentages.",
    chaine: "faceless-ia", format: "tu-preferes", style: null, duree: "45 s",
    titreExemple: "Tu préfères ne plus jamais dormir ou ne plus jamais manger ?",
    structure: ["« Tu préfères… ? Réponds vite. »", "5 dilemmes : A, B, 3-2-1, pourcentage", "« Commente ton score »"],
  },
  {
    slug: "quiz-chrono", nom: "Quiz chrono", categorie: "Quiz et dilemmes",
    description: "Question, trois choix, trois secondes : le spectateur joue.",
    chaine: "faceless-ia", format: "quiz", style: null, duree: "45 s",
    titreExemple: "5 questions que 90 % des gens ratent",
    structure: ["« 5 questions, combien tu en trouves ? »", "Question, A/B/C, 3-2-1, réponse + explication", "« Ton score en commentaire »"],
  },
  {
    slug: "classement-top10", nom: "Classement top 10", categorie: "Savoir",
    description: "Du 10e au 1er, un chiffre par rang, le numéro 1 en apothéose.",
    chaine: "faceless-ia", format: "classement", style: null, duree: "1 min",
    titreExemple: "Les 10 pays où le salaire va le plus loin",
    structure: ["La promesse", "Du 10e au 1er : rang, nom, un chiffre", "Le top 3 en deux phrases", "« Tu aurais mis qui en premier ? »"],
  },
  {
    slug: "histoire-vraie-sombre", nom: "Histoire vraie qui glace", categorie: "Histoires",
    description: "Un fait réel raconté comme un thriller, en images de documentaire sombre.",
    chaine: "faceless-ia", format: "lemo-studio", style: "dark-documentary", duree: "1 min 30",
    titreExemple: "L'homme qui a survécu 76 jours seul en mer",
    structure: ["Accroche : la fin choc en une phrase", "Le contexte : qui, où, quand", "Le moment où tout bascule", "La lutte, étape par étape", "La chute : ce qu'on a appris ensuite"],
  },
  {
    slug: "conte-aquarelle", nom: "Conte en aquarelle", categorie: "Histoires",
    description: "Une légende ou une fable, douce et lente, peinte à l'aquarelle.",
    chaine: "faceless-ia", format: "lemo-studio", style: "watercolor", duree: "1 min 30",
    titreExemple: "La légende du lac qui ne gèle jamais",
    structure: ["Il était une fois : le lieu et le héros", "Le problème", "Trois tentatives", "La solution inattendue", "La morale en une phrase"],
  },
  {
    slug: "mythe-ukiyoe", nom: "Mythe japonais", categorie: "Histoires",
    description: "Un mythe ou un fait historique du Japon en estampes ukiyo-e.",
    chaine: "faceless-ia", format: "lemo-studio", style: "ukiyoe", duree: "1 min 30",
    titreExemple: "Pourquoi les samouraïs craignaient la pleine lune",
    structure: ["Question d'ouverture", "Le récit d'origine", "Ce que l'histoire dit vraiment", "Ce qu'il en reste aujourd'hui"],
  },
  {
    slug: "histoire-blocs", nom: "Histoire en blocs 3D", categorie: "Histoires",
    description: "Un enfant raconte sa journée hors du commun, dans un monde en blocs.",
    chaine: "faceless-ia", format: "histoire-blocs", style: null, duree: "2 min",
    titreExemple: "J'ai passé une nuit enfermé dans le supermarché",
    structure: ["« Je… » : la situation en une phrase", "Le premier problème", "Ça empire", "Le retournement", "Fin : ce que j'ai compris"],
  },
  {
    slug: "quiz-jeu-tele", nom: "Quiz jeu télé", categorie: "Quiz et dilemmes",
    description: "Cinq questions, trois choix, un compte à rebours : le spectateur joue.",
    chaine: "faceless-ia", format: "lemo-studio", style: "game-show", duree: "1 min 30",
    titreExemple: "Seuls 3 % trouvent les 5 réponses",
    structure: ["Défi d'ouverture : « tu tiens jusqu'au bout ? »", "5 questions : question, 3 choix, 3 secondes, réponse", "Une explication courte après chaque réponse", "Fin : « combien de bonnes réponses ? »"],
  },
  {
    slug: "dilemme", nom: "Que ferais-tu ?", categorie: "Quiz et dilemmes",
    description: "Un dilemme illustré qui pousse à commenter.",
    chaine: "faceless-ia", format: "enigme", style: null, duree: "2 min",
    titreExemple: "1 million maintenant ou 10 000 € par mois à vie ?",
    structure: ["Le choix posé en une phrase", "Option A : ce qu'elle donne vraiment", "Option B : ce qu'elle donne vraiment", "Le piège caché", "Question au spectateur"],
  },
  {
    slug: "lecon-argent", nom: "Leçon d'argent", categorie: "Argent",
    description: "Une règle d'argent simple, illustrée en aplats.",
    chaine: "faceless-ia", format: "illustration", style: null, duree: "60 s",
    titreExemple: "Pourquoi les riches n'achètent jamais de voiture neuve",
    structure: ["L'idée reçue", "Le calcul qui la casse", "Ce que font les riches", "Ce que tu peux faire dès ce mois-ci"],
  },
  {
    slug: "calcul-argent", nom: "Le calcul démontré", categorie: "Argent",
    description: "Des chiffres posés à l'écran, étape par étape.",
    chaine: "faceless-ia", format: "demonstration", style: null, duree: "2 min",
    titreExemple: "Ce que 5 € par jour deviennent en 30 ans",
    structure: ["La question chiffrée", "Hypothèses claires", "Calcul étape par étape", "Le résultat comparé", "Ce qu'il faut retenir"],
  },
  {
    slug: "business-neon", nom: "Idée business", categorie: "Argent",
    description: "Un business expliqué vite, sur fond noir et néons.",
    chaine: "faceless-ia", format: "neon", style: null, duree: "1 min 20",
    titreExemple: "Le business à 0 € que personne ne fait en Afrique",
    structure: ["Le chiffre qui accroche", "Le problème que ça règle", "Comment ça marche", "Combien ça rapporte", "Comment démarrer"],
  },
  {
    slug: "top-liste", nom: "Top 5", categorie: "Savoir",
    description: "Cinq idées en texte géant animé, du 5e au 1er.",
    chaine: "faceless-ia", format: "liste", style: null, duree: "60 s",
    titreExemple: "5 habitudes qui rendent intelligent",
    structure: ["Promesse en une phrase", "Du n° 5 au n° 1, une phrase chacun", "Le n° 1 le plus surprenant", "Appel : « lequel tu fais déjà ? »"],
  },
  {
    slug: "corps-humain", nom: "Ton corps en 3D", categorie: "Savoir",
    description: "Ce qui se passe dans le corps, montré en 3D.",
    chaine: "faceless-ia", format: "corps-3d", style: null, duree: "45 s",
    titreExemple: "Ce qui arrive à ton corps si tu ne dors pas 3 jours",
    structure: ["La situation (« si tu… »)", "Heure par heure ou jour par jour", "Le chiffre clé", "Le conseil final"],
  },
  {
    slug: "tableau-blanc", nom: "Leçon au tableau blanc", categorie: "Savoir",
    description: "Une main dessine l'idée au feutre, au rythme de la voix.",
    chaine: "faceless-ia", format: "tableau-blanc", style: null, duree: "60 s",
    titreExemple: "La règle des 2 minutes qui tue la procrastination",
    structure: ["Le problème dessiné", "La règle en une phrase", "Un exemple concret", "Le schéma final qui résume"],
  },
  {
    slug: "enquete-archives", nom: "Enquête en archives", categorie: "Savoir",
    description: "On démonte une date ou un fait avec de vraies archives.",
    chaine: "faceless-ia", format: "lemo-studio", style: "archive-lighttable", duree: "1 min 30",
    titreExemple: "La photo célèbre qui a menti pendant 80 ans",
    structure: ["Ce que tout le monde croit", "La pièce qui cloche", "Les preuves une à une", "La vérité", "Pourquoi l'erreur a tenu"],
  },
  {
    slug: "actu-carte", nom: "Actu sur la carte", categorie: "Actu",
    description: "Une actualité expliquée sur une carte satellite, sources à l'écran.",
    chaine: "faceless-ia", format: "infographie", style: null, duree: "2 min",
    titreExemple: "Pourquoi ce détroit fait trembler le prix de l'essence",
    structure: ["Le fait du jour", "Où ça se passe (carte)", "Les acteurs", "Les chiffres et sources", "Ce qui peut arriver ensuite"],
  },
  {
    slug: "actu-briefing", nom: "Briefing satellite", categorie: "Actu",
    description: "Une situation lue comme un rapport de renseignement.",
    chaine: "faceless-ia", format: "lemo-studio", style: "satellite-briefing", duree: "1 min 30",
    titreExemple: "Ce que les images satellites montrent de ce chantier géant",
    structure: ["Objectif du briefing", "Image 1 : avant", "Image 2 : après", "Ce que ça signifie", "Point à surveiller"],
  },
  {
    slug: "motivation", nom: "Avant / après", categorie: "Motivation",
    description: "Deux chemins côte à côte, en boucle, sans voix.",
    chaine: "faceless-ia", format: "motivation", style: null, duree: "30 s",
    titreExemple: "Lui a lu 10 pages par jour, l'autre a scrollé",
    structure: ["Deux personnages, même départ", "Un choix différent chaque jour", "Les compteurs qui s'écartent", "Le résultat après un an"],
  },
]

export const modeleDe = (slug?: string | null) => MODELES.find((m) => m.slug === slug)

/** Le style au format que le studio écrit dans les réglages : « Nom français (slug) ». */
export function styleDuModele(m: Modele) {
  const s = m.style ? STYLES_LEMO.find((x) => x.slug === m.style) : undefined
  return s ? { libelle: `${s.nom} (${s.slug})`, nom: s.nom, apercu: s.apercu } : null
}

/** Ce que le studio reçoit pour se pré-remplir. */
export type ModeleStudio = { slug: string; nom: string; titreExemple: string; structure: string; style: string | null; duree: string | null }

export function versStudio(m: Modele): ModeleStudio {
  return {
    slug: m.slug, nom: m.nom, titreExemple: m.titreExemple,
    structure: m.structure.map((l, i) => `${i + 1}. ${l}`).join("\n"),
    style: styleDuModele(m)?.libelle ?? null, duree: m.duree ?? null,
  }
}
