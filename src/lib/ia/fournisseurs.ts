/**
 * Les fournisseurs d'IA acceptés par la plateforme.
 *
 * Trois formes d'API seulement, et c'est tout ce qui nous intéresse :
 *  - « anthropic » : l'API Messages de Claude ;
 *  - « gemini »    : generateContent de Google ;
 *  - « openai »    : /chat/completions, que presque tous les autres imitent
 *                    (OpenAI, OpenRouter, DeepSeek, Mistral, Groq, xAI…).
 *
 * Ajouter un fournisseur compatible OpenAI = ajouter une ligne dans ce tableau. Rien d'autre.
 *
 * ⚠ Pas de `server-only` : partagé avec le worker.
 */

export type FormeApi = "anthropic" | "gemini" | "openai"

export type Fournisseur = {
  id: string
  nom: string
  forme: FormeApi
  /** La variable où sa clé est rangée (base d'abord, .env en secours). */
  cle: string
  base: string
  /** Modèle utilisé par défaut quand on ne demande rien de précis. */
  modeleDefaut: string
  /** Quelques modèles connus, pour la liste déroulante de la console. */
  modeles: string[]
  /** Même clé, autres modèles : essayés dans cet ordre quand le premier est saturé ou à sa limite. */
  secours?: string[]
  /** Où la personne va chercher sa clé. */
  obtenir: string
  /** Sait-il appeler des outils ? Sans ça, il ne peut pas monter une vidéo. */
  outils: boolean
}

export const FOURNISSEURS: Fournisseur[] = [
  {
    id: "anthropic", nom: "Claude (Anthropic)", forme: "anthropic",
    cle: "ANTHROPIC_API_KEY", base: "https://api.anthropic.com/v1",
    modeleDefaut: "claude-opus-5",
    modeles: ["claude-opus-5", "claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"],
    obtenir: "https://console.anthropic.com/settings/keys", outils: true,
  },
  {
    id: "openai", nom: "ChatGPT (OpenAI)", forme: "openai",
    cle: "OPENAI_API_KEY", base: "https://api.openai.com/v1",
    modeleDefaut: "gpt-5.1",
    modeles: ["gpt-5.1", "gpt-5.1-mini", "gpt-5", "gpt-4.1"],
    obtenir: "https://platform.openai.com/api-keys", outils: true,
  },
  {
    id: "gemini", nom: "Gemini (Google)", forme: "gemini",
    cle: "GEMINI_API_KEY", base: "https://generativelanguage.googleapis.com/v1beta",
    // Relevés le 2026-12-08 sur ListModels, pas devinés. Les modèles « pro » existent mais
    // le palier gratuit n'y donne pas de quota (HTTP 429) : le défaut est donc un « flash ».
    modeleDefaut: "gemini-3.5-flash",
    modeles: [
      "gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash",
      "gemini-3.1-pro-preview", "gemini-pro-latest", "gemini-flash-latest",
      "gemini-4-neon", "gemini-4-argon", "gemini-3.5-flash-lite",
    ],
    secours: ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.6-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"],
    obtenir: "https://aistudio.google.com/apikey", outils: true,
  },
  {
    id: "openrouter", nom: "OpenRouter (tous les modèles)", forme: "openai",
    cle: "OPENROUTER_API_KEY", base: "https://openrouter.ai/api/v1",
    modeleDefaut: "anthropic/claude-opus-4.5",
    modeles: [
      "anthropic/claude-opus-4.5", "anthropic/claude-sonnet-4.5",
      "openai/gpt-5.1", "google/gemini-3-pro-preview",
      "deepseek/deepseek-chat", "qwen/qwen3-max", "x-ai/grok-4",
    ],
    obtenir: "https://openrouter.ai/keys", outils: true,
  },
  {
    id: "deepseek", nom: "DeepSeek", forme: "openai",
    cle: "DEEPSEEK_API_KEY", base: "https://api.deepseek.com/v1",
    modeleDefaut: "deepseek-chat",
    modeles: ["deepseek-chat", "deepseek-reasoner"],
    obtenir: "https://platform.deepseek.com/api_keys", outils: true,
  },
  {
    id: "mistral", nom: "Mistral", forme: "openai",
    cle: "MISTRAL_API_KEY", base: "https://api.mistral.ai/v1",
    modeleDefaut: "mistral-large-latest",
    modeles: ["mistral-large-latest", "mistral-medium-latest"],
    obtenir: "https://console.mistral.ai/api-keys", outils: true,
  },
  {
    id: "groq", nom: "Groq (très rapide)", forme: "openai",
    cle: "GROQ_API_KEY", base: "https://api.groq.com/openai/v1",
    modeleDefaut: "llama-3.3-70b-versatile",
    modeles: ["llama-3.3-70b-versatile", "qwen/qwen3-32b"],
    obtenir: "https://console.groq.com/keys", outils: true,
  },
  {
    id: "xai", nom: "Grok (xAI)", forme: "openai",
    cle: "XAI_API_KEY", base: "https://api.x.ai/v1",
    modeleDefaut: "grok-4",
    modeles: ["grok-4", "grok-3"],
    obtenir: "https://console.x.ai", outils: true,
  },
]

export const fournisseurParId = (id: string) => FOURNISSEURS.find((f) => f.id === id) ?? null

/** Les clés d'IA, pour la console et pour l'état du worker. */
export const CLES_IA = FOURNISSEURS.map((f) => f.cle)

/* ---------------- Les autres réglages de la plateforme ---------------- */

/** Quel fournisseur le worker essaie en premier. Vide = le premier qui a une clé. */
export const CLE_FOURNISSEUR_DEFAUT = "IA_FOURNISSEUR_DEFAUT"
/** Quel modèle, chez ce fournisseur. Vide = son modèle par défaut. */
export const CLE_MODELE_DEFAUT = "IA_MODELE_DEFAUT"

/** Les clés nécessaires pour déposer le mp4. */
export const CLES_R2 = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"]

/** Tout ce que la console d'administration sait poser. */
/** Paiement Moneroo (même liste que src/lib/moneroo.ts, recopiée pour ne pas importer du serveur ici). */
export const CLES_MONEROO = ["MONEROO_SECRET_KEY", "MONEROO_WEBHOOK_SECRET"]

/** Paiement FedaPay (src/lib/fedapay.ts). Clé sk_sandbox_… = mode test, sk_live_… = réel. */
export const CLES_FEDAPAY = ["FEDAPAY_SECRET_KEY", "FEDAPAY_WEBHOOK_SECRET"]

/** Agrégateurs de paiement allumés, séparés par des virgules (ex. « moneroo,fedapay »). Vide = tous. */
export const CLE_PAIEMENTS_ACTIFS = "PAIEMENTS_ACTIFS"
/** « non » = plateforme payante. Absent ou autre valeur = gratuite (réglage par défaut). */
export const CLE_GRATUITE = "PLATEFORME_GRATUITE"

/** Voix off du worker (worker/voix.ts). */
export const CLES_VOIX = ["ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID"]

export const CLES_PLATEFORME = [...CLES_IA, ...CLES_R2, ...CLES_MONEROO, ...CLES_FEDAPAY, ...CLES_VOIX, CLE_PAIEMENTS_ACTIFS, CLE_GRATUITE, CLE_FOURNISSEUR_DEFAUT, CLE_MODELE_DEFAUT]
