import {
  pgTable, uuid, text, timestamp, jsonb, integer, bigint, real, boolean, uniqueIndex, index,
} from "drizzle-orm/pg-core"

/** Crédits donnés à l'inscription, le temps de faire ses premières vidéos. */
export const CREDITS_OFFERTS = 300

/** Un compte utilisateur du SaaS (chaque créateur branche son agent IA dessus). */
export const comptes = pgTable("comptes", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  nom: text("nom").notNull(),
  /** Ancien mot de passe (hash scrypt « sel:hash »). Vide depuis le passage à Clerk : la connexion passe par Clerk. */
  motDePasse: text("mot_de_passe"),
  /** L'utilisateur Clerk lié à ce compte (connexion Google ou e-mail). Posé à la première connexion. */
  clerkId: text("clerk_id").unique(),
  role: text("role").notNull().default("membre"), // admin | membre
  cleApi: text("cle_api").unique(), // empreinte SHA-256 de la clé API (MCP), jamais la clé elle-même
  cleApiDebut: text("cle_api_debut"), // début lisible de la clé, ex. « fo_live_ab12… »
  cleApiCreeeLe: timestamp("cle_api_creee_le", { withTimezone: true }),
  /**
   * Le secret porté par l'URL du serveur MCP : https://…/api/mcp/m_<jetonMcp>.
   * Stocké en clair, à la différence de cleApi : il faut pouvoir le réafficher à chaque
   * visite de la page Agents IA, puisque l'utilisateur colle l'URL entière dans son agent.
   * C'est bien une authentification : sans compte, pas de jeton ; jeton inconnu, accès refusé.
   */
  jetonMcp: text("jeton_mcp").unique(),
  jetonMcpCreeLe: timestamp("jeton_mcp_cree_le", { withTimezone: true }),
  /**
   * Un compte ne sert à rien tant qu'un administrateur ne l'a pas approuvé.
   * Toute inscription arrive en « en-attente » : ni session, ni accès au studio, ni MCP.
   */
  statut: text("statut").notNull().default("en-attente"), // en-attente | actif | refuse | suspendu
  approuveLe: timestamp("approuve_le", { withTimezone: true }),
  /** Solde de crédits. Chaque vidéo en consomme ; le détail est dans mouvementsCredits. */
  credits: integer("credits").notNull().default(CREDITS_OFFERTS),
  /**
   * Compte sans limite (le super administrateur) : les crédits sont comptés et affichés,
   * mais ne bloquent jamais et le solde ne baisse pas.
   */
  illimite: boolean("illimite").notNull().default(false),
  /**
   * Offre du compte (src/lib/offres.ts) : sa réserve de crédits repart à chaque période
   * (jour, semaine ou mois, réglé dans /admin/offres). Une offre payante expire à `offreFin`,
   * le compte repasse alors en « gratuit ». `rechargeLe` = début de la période déjà servie.
   */
  offre: text("offre").notNull().default("gratuit"),
  offreFin: timestamp("offre_fin", { withTimezone: true }),
  rechargeLe: timestamp("recharge_le", { withTimezone: true }),
  /**
   * Questionnaire d'accueil (5 étapes facultatives, juste après l'inscription) : réponses en JSON,
   * et date de passage. `bienvenueLe` null = pas encore passé, on le montre avant tout le reste.
   */
  profil: jsonb("profil").$type<Record<string, string | string[]>>(),
  bienvenueLe: timestamp("bienvenue_le", { withTimezone: true }),
  /**
   * Rendu automatique par nos serveurs (le worker). Coûteux en IA : réservé au super
   * administrateur, qui l'ouvre compte par compte dans /admin/utilisateurs. Sans lui,
   * le compte produit ses vidéos avec son propre agent IA branché au MCP.
   */
  rendusServeur: boolean("rendus_serveur").notNull().default(false),
  // Consentement explicite : ses créations peuvent servir à réentraîner les modèles Faceless One.
  partageApprentissage: boolean("partage_apprentissage").notNull().default(true),
  partageApprentissageLe: timestamp("partage_apprentissage_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
})

/** Une chaîne YouTube d'un compte (Docs Et Faits, F360, Faceless IA…). */
export const chaines = pgTable("chaines", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  slug: text("slug").notNull(),
  nom: text("nom").notNull(),
  lettre: text("lettre"),
  accroche: text("accroche"),
  youtube: text("youtube"),
  couleurs: jsonb("couleurs").$type<string[]>().notNull().default([]),
  // « catalogue » = les catégories de la plateforme (pas une chaîne YouTube) ; « chaine » = une vraie chaîne de l'utilisateur.
  type: text("type").notNull().default("chaine"),
  // Comptes de réseaux sociaux de la chaîne : la même vidéo peut être publiée sur plusieurs.
  reseaux: jsonb("reseaux").$type<{ plateforme: string; url: string }[]>().notNull().default([]),
  dossierReferences: text("dossier_references"),
  regles: text("regles"), // contenu markdown des règles de la chaîne
  exemple: text("exemple"),
  image: text("image"),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("chaines_compte_slug").on(t.compteId, t.slug)])

/** Un format de vidéo propre à une chaîne (Short 3D, Documentaire 3D, Énigme…). */
export const formats = pgTable("formats", {
  id: uuid("id").primaryKey().defaultRandom(),
  chaineId: uuid("chaine_id").notNull().references(() => chaines.id, { onDelete: "cascade" }),
  slug: text("slug").notNull(),
  nom: text("nom").notNull(),
  accroche: text("accroche"),
  technique: text("technique"), // ex. « 9:16 · 1080x1920 · 35 s »
  type: text("type"),
  etiquette: text("etiquette"),
  couleur: text("couleur"),
  image: text("image"),
  regles: text("regles"), // contenu markdown de formats/<slug>.md
  etapes: jsonb("etapes").$type<{ id: string; nom: string; auto?: string }[]>().notNull().default([]),
  options: jsonb("options").$type<Record<string, unknown>>().notNull().default({}), // durées, styles, voix, textes, exemples…
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("formats_chaine_slug").on(t.chaineId, t.slug)])

/** Un projet de vidéo (un sujet en cours de production). */
export const projets = pgTable("projets", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  chaineId: uuid("chaine_id").references(() => chaines.id, { onDelete: "set null" }),
  formatId: uuid("format_id").references(() => formats.id, { onDelete: "set null" }),
  dossier: text("dossier").notNull(),
  titre: text("titre").notNull(),
  notes: text("notes"),
  reglages: jsonb("reglages").$type<Record<string, string>>().notNull().default({}),
  etapes: jsonb("etapes").$type<Record<string, boolean>>().notNull().default({}),
  /** La voix off importée, rangée sur R2 (le disque du serveur est en lecture seule en ligne). */
  voix: jsonb("voix").$type<{
    url: string; nom: string; duree: number | null; recu: string
    /** Transcription faite à l'import : l'agent découpe le montage sur ce qui est dit. */
    texte?: string | null
    phrases?: { d: number; f: number; t: string }[]
    mots?: [string, number, number][]
    /** Sans transcription : moments où la voix parle, entre deux pauses (ffmpeg, sans clé). */
    blocs?: { d: number; f: number }[]
  } | null>(),
  statut: text("statut").notNull().default("en-cours"), // en-cours | monte | publie
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  majLe: timestamp("maj_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("projets_compte_dossier").on(t.compteId, t.dossier), index("projets_chaine").on(t.chaineId)])

/** Une vidéo rendue (fichier final). */
export const videos = pgTable("videos", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  projetId: uuid("projet_id").references(() => projets.id, { onDelete: "set null" }),
  fichier: text("fichier").notNull(),
  titre: text("titre").notNull(),
  dureeS: real("duree_s"),
  largeur: integer("largeur"),
  hauteur: integer("hauteur"),
  taille: bigint("taille", { mode: "number" }),
  url: text("url"), // URL R2 une fois envoyée
  statut: text("statut").notNull().default("montee"), // montee | publiee | livree (remise à l'agent, fichier non gardé)
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("videos_compte_fichier").on(t.compteId, t.fichier)])

/**
 * Journal de production : chaque action de création (projet créé, voix reçue, étape faite, vidéo rendue,
 * références envoyées…) avec ses données. Sert au suivi et, pour les comptes qui ont donné leur accord
 * (comptes.partage_apprentissage), à réentraîner les modèles.
 */
export const journal = pgTable("journal", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  projetId: uuid("projet_id").references(() => projets.id, { onDelete: "set null" }),
  type: text("type").notNull(), // projet.cree | voix.recue | etapes.cochees | video.rendue | references.envoyees
  source: text("source").notNull().default("studio"), // studio | agent (MCP)
  donnees: jsonb("donnees").$type<Record<string, unknown>>().notNull().default({}),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("journal_compte").on(t.compteId, t.creeLe), index("journal_type").on(t.type)])

/**
 * Entraînements lancés par le super administrateur : export du jeu de données (créations des comptes qui partagent)
 * ou publication du catalogue (règles à jour) vers tous les comptes.
 */
export const entrainements = pgTable("entrainements", {
  id: uuid("id").primaryKey().defaultRandom(),
  lanceParId: uuid("lance_par_id").references(() => comptes.id, { onDelete: "set null" }),
  type: text("type").notNull(), // jeu-de-donnees | catalogue
  statut: text("statut").notNull().default("termine"), // en-cours | termine | echec
  nbCreations: integer("nb_creations").notNull().default(0),
  nbComptes: integer("nb_comptes").notNull().default(0),
  nbFormats: integer("nb_formats").notNull().default(0),
  fichier: text("fichier"),
  notes: text("notes"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Échantillons candidats à l'entraînement. Rien ne va au modèle directement :
 * collecte (consentement + éligibilité) → nettoyage (données personnelles masquées) → filtres qualité / sécurité / doublons
 * → examen humain (super admin) → seuls les « approuve » entrent dans un jeu de données versionné.
 */
export const echantillons = pgTable("echantillons", {
  id: uuid("id").primaryKey().defaultRandom(),
  projetId: uuid("projet_id").references(() => projets.id, { onDelete: "cascade" }),
  compteAnonyme: text("compte_anonyme").notNull(),
  empreinte: text("empreinte").notNull(), // hachage du script normalisé : dédoublonnage
  statut: text("statut").notNull().default("a-examiner"), // a-examiner | approuve | rejete | exclu
  raisons: jsonb("raisons").$type<string[]>().notNull().default([]), // filtres déclenchés / motif de rejet
  contenu: jsonb("contenu").$type<Record<string, unknown>>().notNull().default({}), // version NETTOYÉE uniquement
  score: integer("score").notNull().default(0), // qualité 0-100
  examineParId: uuid("examine_par_id").references(() => comptes.id, { onDelete: "set null" }),
  examineLe: timestamp("examine_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("echantillons_projet").on(t.projetId), index("echantillons_statut").on(t.statut), index("echantillons_empreinte").on(t.empreinte)])

/** Registre anonyme des comptes supprimés (aucune donnée personnelle : identifiant haché + compteurs). */
export const suppressions = pgTable("suppressions", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteAnonyme: text("compte_anonyme").notNull(),
  par: text("par").notNull(), // utilisateur | super-admin
  nbProjets: integer("nb_projets").notNull().default(0),
  nbVideos: integer("nb_videos").notNull().default(0),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Performances publiées : captures des statistiques YouTube (vues, rétention, abonnés…) déposées par un compte
 * pour une de ses chaînes, éventuellement pour une vidéo précise. L'agent IA les analyse ; son analyse est gardée ici.
 * Fichiers : <espace du compte>/<dossier>/.
 */
export const performances = pgTable("performances", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  chaineId: uuid("chaine_id").notNull().references(() => chaines.id, { onDelete: "cascade" }),
  projetId: uuid("projet_id").references(() => projets.id, { onDelete: "set null" }),
  plateforme: text("plateforme").notNull().default("youtube"), // youtube | tiktok | instagram | facebook | x | autre
  titre: text("titre").notNull(),
  notes: text("notes"),
  dossier: text("dossier").notNull(), // chemin relatif à l'espace du compte
  fichiers: jsonb("fichiers").$type<string[]>().notNull().default([]),
  analyse: text("analyse"),
  analyseLe: timestamp("analyse_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("performances_chaine").on(t.chaineId, t.creeLe)])

/**
 * Un rendu de vidéo : un travail de production, de la demande au mp4.
 *
 * Deux producteurs écrivent ici, et c'est voulu (voir docs/architecture-rendu.md § 10) :
 *  - le worker, qui rend sur notre infrastructure (canal automatique) ;
 *  - le Claude Code du créateur, par les outils MCP (canal connecté).
 * Une seule table, donc le studio les affiche ensemble sans cas particulier.
 *
 * Sert aussi de file d'attente : un worker prend un travail avec FOR UPDATE SKIP LOCKED.
 */
export const rendus = pgTable("rendus", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  projetId: uuid("projet_id").references(() => projets.id, { onDelete: "set null" }),
  formatId: uuid("format_id").references(() => formats.id, { onDelete: "set null" }),
  canal: text("canal").notNull().default("worker"), // site (nos serveurs, depuis le studio) | connecte (agent, par MCP) | worker (ancien)
  statut: text("statut").notNull().default("en-attente"), // en-attente | en-cours | reussi | echoue | annule
  demande: text("demande"), // ce que l'utilisateur a demandé, en clair
  etape: text("etape"), // sujet | script | voix | storyboard | montage | rendu | livraison
  progression: integer("progression").notNull().default(0), // 0 à 100
  /** Le journal de l'agent, en clair : c'est ce que le studio affiche en direct. */
  journal: jsonb("journal").$type<{ le: string; etape?: string; texte: string; niveau?: "info" | "alerte" | "erreur" }[]>().notNull().default([]),
  /** Aperçus produits avant la vidéo (storyboard, images clés) : URL R2 ou chemins. */
  apercus: jsonb("apercus").$type<string[]>().notNull().default([]),
  videoId: uuid("video_id").references(() => videos.id, { onDelete: "set null" }),
  modele: text("modele"), // ex. claude-opus-5
  jetons: integer("jetons"),
  coutEstime: real("cout_estime"),
  erreur: text("erreur"),
  /**
   * La scène écrite par l'agent de l'utilisateur et envoyée par MCP (envoyer_scene) :
   * notre serveur la photographie et l'assemble. Voir docs/architecture-rendu.md §13.
   */
  scene: jsonb("scene").$type<{
    page: string; dossier: string; duree: number; fps: number; largeur: number; hauteur: number
    /** Scènes 3D ou vraies vidéos : des morceaux plus courts. */
    lourde?: boolean
    voix: string | null; titre: string; fichier: string
    /**
     * La vidéo finie, remise à l'agent : elle n'est PAS gardée. Lien valable 24 h, effacée de R2
     * dès que l'agent dit l'avoir reçue (video_recue), sinon au plus tard par la règle R2 « rendus/ ».
     */
    livraison?: { cle: string; url: string; expire: string; credits: number | null; effacee?: boolean }
  } | null>(),
  /** Qui fabrique : « morceaux » (fonctions Vercel en parallèle) puis « sandbox » en secours. */
  methode: text("methode"),
  /** Morceaux déjà rendus (indices), pour le rendu par morceaux. */
  morceaux: jsonb("morceaux").$type<number[]>().notNull().default([]),
  tentatives: integer("tentatives").notNull().default(0),
  prisPar: text("pris_par"), // identifiant du worker, pour libérer un travail abandonné
  prisLe: timestamp("pris_le", { withTimezone: true }),
  demarreLe: timestamp("demarre_le", { withTimezone: true }),
  finiLe: timestamp("fini_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  majLe: timestamp("maj_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("rendus_compte").on(t.compteId, t.creeLe),
  // L'index de la file d'attente : le worker ne lit que les travaux à prendre.
  index("rendus_file").on(t.statut, t.creeLe),
])

/**
 * Les fiches complètes des styles de Lemo-Opuscar et d'explainer-video (STYLE.md), servies à
 * l'agent par lire_style : il n'installe rien. Licence réglée par l'utilisateur le 2026-12-15.
 * Remplies par `npx tsx scripts/sync-fiches-styles.ts` et `scripts/sync-styles-explainer.ts`.
 */
export const fichesStyles = pgTable("fiches_styles", {
  slug: text("slug").primaryKey(),
  contenu: text("contenu").notNull(),
  majLe: timestamp("maj_le", { withTimezone: true }).notNull().defaultNow(),
})

/**
 * L'historique du compteur de crédits : une ligne par mouvement, jamais modifiée.
 * Le solde vit dans comptes.credits pour être lu d'un coup ; cette table dit pourquoi.
 */
export const mouvementsCredits = pgTable("mouvements_credits", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  /** Négatif = consommé, positif = rechargé ou remboursé. */
  variation: integer("variation").notNull(),
  /** Le solde juste après ce mouvement, pour relire l'historique sans tout recalculer. */
  solde: integer("solde").notNull(),
  motif: text("motif").notNull(), // video | remboursement | offert | achat | ajustement
  detail: text("detail"),
  renduId: uuid("rendu_id").references(() => rendus.id, { onDelete: "set null" }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("mouvements_compte").on(t.compteId, t.creeLe)])

// --- OAuth : « coller l'URL déclenche l'authentification » -----------------------------
// Flux standard du protocole MCP (OAuth 2.1 + PKCE + enregistrement dynamique).
// L'agent ne connaît qu'une adresse publique ; c'est la personne qui autorise, dans son
// navigateur, et qui choisit ce que l'agent peut faire. Détail : docs/oauth-mcp.md

/** Les portées qu'un agent peut demander. L'utilisateur coche ce qu'il accorde. */
export const PORTEES = ["lecture", "ecriture", "rendu"] as const
export type Portee = (typeof PORTEES)[number]

/**
 * Un agent enregistré (Claude, ChatGPT, Cursor…). Créé tout seul par l'agent lui-même, au
 * premier branchement, via l'enregistrement dynamique (RFC 7591) : rien à faire à la main.
 * Client « public » : pas de secret, c'est PKCE qui protège l'échange.
 */
export const clientsOauth = pgTable("clients_oauth", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: text("client_id").notNull().unique(),
  nom: text("nom").notNull(),
  /** Adresses de retour autorisées, vérifiées à l'identique : rien d'autre n'est accepté. */
  redirections: jsonb("redirections").$type<string[]>().notNull().default([]),
  siteUri: text("site_uri"),
  logoUri: text("logo_uri"),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Un code d'autorisation : la preuve, valable une minute et une seule fois, que la personne
 * vient d'accorder l'accès. Il ne vaut rien sans le « code_verifier » de PKCE.
 */
export const codesOauth = pgTable("codes_oauth", {
  id: uuid("id").primaryKey().defaultRandom(),
  empreinte: text("empreinte").notNull().unique(), // SHA-256 du code, jamais le code
  clientOauthId: uuid("client_oauth_id").notNull().references(() => clientsOauth.id, { onDelete: "cascade" }),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  redirection: text("redirection").notNull(),
  defi: text("defi").notNull(), // code_challenge (S256)
  portees: jsonb("portees").$type<string[]>().notNull().default([]),
  ressource: text("ressource"), // RFC 8707 : à quel serveur le jeton servira
  expireLe: timestamp("expire_le", { withTimezone: true }).notNull(),
  utiliseLe: timestamp("utilise_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("codes_oauth_expire").on(t.expireLe)])

/** Un jeton d'accès (courte durée) ou de rafraîchissement, stocké seulement en empreinte. */
export const jetonsOauth = pgTable("jetons_oauth", {
  id: uuid("id").primaryKey().defaultRandom(),
  empreinte: text("empreinte").notNull().unique(),
  genre: text("genre").notNull(), // acces | rafraichissement
  clientOauthId: uuid("client_oauth_id").notNull().references(() => clientsOauth.id, { onDelete: "cascade" }),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  portees: jsonb("portees").$type<string[]>().notNull().default([]),
  ressource: text("ressource"),
  expireLe: timestamp("expire_le", { withTimezone: true }),
  revoqueLe: timestamp("revoque_le", { withTimezone: true }),
  dernierUsageLe: timestamp("dernier_usage_le", { withTimezone: true }),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("jetons_oauth_compte").on(t.compteId, t.creeLe)])

/**
 * Ce que la personne a accordé à un agent, pour ne pas lui reposer la question à chaque
 * branchement — et pour qu'elle puisse tout retirer d'un clic depuis son compte.
 */
export const accordsOauth = pgTable("accords_oauth", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  clientOauthId: uuid("client_oauth_id").notNull().references(() => clientsOauth.id, { onDelete: "cascade" }),
  portees: jsonb("portees").$type<string[]>().notNull().default([]),
  accordeLe: timestamp("accorde_le", { withTimezone: true }).notNull().defaultNow(),
  retireLe: timestamp("retire_le", { withTimezone: true }),
}, (t) => [uniqueIndex("accords_compte_client").on(t.compteId, t.clientOauthId)])

/**
 * Les réglages de la plateforme : clés d'API des fournisseurs d'IA, clés R2, etc.
 * Une ligne par clé. La valeur est **chiffrée** (AES-256-GCM, voir src/lib/secrets.ts) :
 * même avec un accès en lecture à la base, on n'obtient pas les clés.
 *
 * Pourquoi en base et pas dans le .env : le super administrateur doit pouvoir les poser
 * depuis la console, sans redéployer, et le worker doit les voir au prochain travail.
 */
export const reglagesPlateforme = pgTable("reglages_plateforme", {
  cle: text("cle").primaryKey(), // ex. ANTHROPIC_API_KEY, R2_ACCESS_KEY_ID, IA_FOURNISSEUR_DEFAUT
  /** Valeur chiffrée, au format « v1:<iv base64>:<étiquette base64>:<secret base64> ». */
  valeur: text("valeur").notNull(),
  /** Les 4 derniers caractères en clair, pour reconnaître la clé sans la révéler. */
  fin: text("fin"),
  majPar: uuid("maj_par").references(() => comptes.id, { onDelete: "set null" }),
  majLe: timestamp("maj_le", { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Un achat de crédits par Moneroo ou FedaPay (paiement unique : pas d'abonnement).
 * Une offre achetée = ses crédits d'un mois, ou de 12 mois en annuel (10 mois payés).
 * `statut` ne passe à « reussi » qu'une fois, dans une seule requête : c'est ce qui empêche
 * de créditer deux fois si le retour du client et le webhook arrivent ensemble.
 */
export const paiements = pgTable("paiements", {
  id: uuid("id").primaryKey().defaultRandom(),
  compteId: uuid("compte_id").notNull().references(() => comptes.id, { onDelete: "cascade" }),
  offre: text("offre").notNull(), // createur | pro
  periode: text("periode").notNull(), // mensuel | annuel
  montant: integer("montant").notNull(), // en unités de la devise (29 = 29 $)
  devise: text("devise").notNull(),
  credits: integer("credits").notNull(),
  statut: text("statut").notNull().default("en-attente"), // en-attente | reussi | echoue
  monerooId: text("moneroo_id"),
  fournisseur: text("fournisseur").notNull().default("moneroo"), // moneroo | fedapay
  fedapayId: text("fedapay_id"),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  payeLe: timestamp("paye_le", { withTimezone: true }),
}, (t) => [index("paiements_compte").on(t.compteId, t.creeLe), uniqueIndex("paiements_moneroo").on(t.monerooId), uniqueIndex("paiements_fedapay").on(t.fedapayId)])

/**
 * La bibliothèque PARTAGÉE de pièces : ce qu'un agent a dû écrire parce que nos kits ne l'avaient
 * pas (un décor, un objet, un effet, un module de page…). Rangée une fois, elle sert d'office aux
 * vidéos suivantes de TOUS les comptes : plus personne ne la réécrit. Le code est sur R2
 * (kit/pieces/<slug>.js), un module « export default function (outils, o) » sans import.
 * Formats et styles vides = valable partout.
 */
export const pieces = pgTable("pieces", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  nom: text("nom").notNull(),
  type: text("type").notNull(), // decor | objet | personnage | effet | module
  description: text("description").notNull(), // ce qu'elle fait et les options de « o »
  formats: jsonb("formats").$type<string[]>().notNull().default([]),
  styles: jsonb("styles").$type<string[]>().notNull().default([]),
  url: text("url").notNull(),
  auteurId: uuid("auteur_id").references(() => comptes.id, { onDelete: "set null" }),
  utilisations: integer("utilisations").notNull().default(0),
  statut: text("statut").notNull().default("active"), // active | retiree
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("pieces_slug").on(t.slug), index("pieces_type").on(t.type, t.statut)])
