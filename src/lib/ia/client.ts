/**
 * Un seul appel pour tous les fournisseurs.
 *
 * Trois formes d'API existent (Anthropic, Gemini, OpenAI) et elles disent la même chose
 * dans trois dialectes. Ce fichier traduit dans les deux sens, pour que le reste du code
 * — l'agent du worker — n'ait jamais à savoir qui répond.
 *
 * ⚠ Pas de `server-only` : partagé avec le worker.
 */
import { type Fournisseur } from "./fournisseurs"

/** Un outil que le modèle peut appeler. `parametres` est un JSON Schema. */
export type Outil = {
  nom: string
  description: string
  parametres: Record<string, unknown>
}

export type AppelOutil = {
  id: string
  nom: string
  arguments: Record<string, unknown>
  /**
   * Donnée opaque que le fournisseur exige de récupérer avec l'appel quand on rejoue
   * l'historique. Gemini 3 l'impose (« thoughtSignature ») et refuse la requête sans elle.
   * On ne la lit jamais : on la rend telle quelle.
   */
  signature?: string
}

export type Message =
  | { role: "humain"; texte: string }
  | { role: "modele"; texte?: string; appels?: AppelOutil[] }
  | { role: "outil"; pour: string; nom: string; resultat: string }

export type Reponse = {
  texte: string
  appels: AppelOutil[]
  jetons: { entree: number; sortie: number }
  /** « fin » = le modèle a terminé ; « outils » = il attend le résultat de ses appels. */
  raison: "fin" | "outils" | "limite" | "autre"
}

export class ErreurIA extends Error {
  constructor(message: string, readonly statut?: number, readonly reessayable = false) {
    super(message)
  }
}

export type Demande = {
  fournisseur: Fournisseur
  cle: string
  modele: string
  systeme: string
  messages: Message[]
  outils?: Outil[]
  maxJetons?: number
  /** Coupe l'appel au bout de ce délai. Un modèle qui ne répond pas bloquerait le worker. */
  delaiMs?: number
}

// 4 min : une page de vidéo complète sort en 1 à 2 min. Au-delà, le fournisseur est bloqué :
// mieux vaut passer au suivant que d'attendre.
const DELAI_DEFAUT = 4 * 60 * 1000

/** Appelle le modèle. Traduit la demande, lit la réponse, uniformise les erreurs. */
export async function discuter(d: Demande): Promise<Reponse> {
  const traducteur = d.fournisseur.forme === "anthropic" ? anthropic
    : d.fournisseur.forme === "gemini" ? gemini : openai
  const { url, entetes, corps } = traducteur.demande(d)

  const stop = AbortSignal.timeout(d.delaiMs ?? DELAI_DEFAUT)
  let r: Response
  try {
    r = await fetch(url, { method: "POST", headers: entetes, body: JSON.stringify(corps), signal: stop })
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e)
    // Réseau coupé ou délai dépassé : ça vaut la peine de réessayer.
    throw new ErreurIA(`${d.fournisseur.nom} injoignable : ${m}`, undefined, true)
  }

  if (!r.ok) {
    const brut = await r.text().catch(() => "")
    // 429 = trop de demandes, 5xx = panne chez eux : réessayable. 4xx = notre faute.
    const reessayable = r.status === 429 || r.status >= 500
    throw new ErreurIA(
      `${d.fournisseur.nom} a refusé (HTTP ${r.status}) : ${raisonLisible(brut) || brut.slice(0, 300)}`,
      r.status, reessayable,
    )
  }

  return traducteur.reponse(await r.json())
}

/** Sort le message d'erreur du JSON, quelle que soit la façon dont le fournisseur l'emballe. */
function raisonLisible(brut: string) {
  try {
    const j = JSON.parse(brut)
    return j?.error?.message ?? j?.error?.[0]?.message ?? j?.message ?? j?.detail ?? ""
  } catch { return "" }
}

/** Vérifie qu'une clé répond, sans rien produire. Pour le bouton « Tester » de la console. */
export async function tester(f: Fournisseur, cle: string, modele?: string) {
  try {
    const r = await discuter({
      fournisseur: f, cle, modele: modele || f.modeleDefaut,
      systeme: "Réponds par un seul mot.",
      messages: [{ role: "humain", texte: "Dis « ok »." }],
      maxJetons: 16, delaiMs: 30_000,
    })
    return { ok: true as const, modele: modele || f.modeleDefaut, reponse: r.texte.trim().slice(0, 80) }
  } catch (e) {
    return { ok: false as const, erreur: e instanceof Error ? e.message : String(e) }
  }
}

/* ======================= Anthropic (API Messages) ======================= */

const anthropic = {
  demande(d: Demande) {
    type Bloc = Record<string, unknown>
    const messages: { role: "user" | "assistant"; content: Bloc[] }[] = []

    for (const m of d.messages) {
      if (m.role === "humain") {
        messages.push({ role: "user", content: [{ type: "text", text: m.texte }] })
      } else if (m.role === "modele") {
        const content: Bloc[] = []
        if (m.texte) content.push({ type: "text", text: m.texte })
        for (const a of m.appels ?? []) content.push({ type: "tool_use", id: a.id, name: a.nom, input: a.arguments })
        if (content.length) messages.push({ role: "assistant", content })
      } else {
        // Les résultats d'outils voyagent dans un message « user », et plusieurs résultats
        // d'affilée doivent tenir dans UN SEUL message : sinon Anthropic refuse.
        const bloc: Bloc = { type: "tool_result", tool_use_id: m.pour, content: m.resultat }
        const dernier = messages.at(-1)
        if (dernier?.role === "user" && dernier.content.every((b) => b.type === "tool_result")) {
          dernier.content.push(bloc)
        } else {
          messages.push({ role: "user", content: [bloc] })
        }
      }
    }

    return {
      url: `${d.fournisseur.base}/messages`,
      entetes: {
        "content-type": "application/json",
        "x-api-key": d.cle,
        "anthropic-version": "2023-06-01",
      } as Record<string, string>,
      corps: {
        model: d.modele,
        max_tokens: d.maxJetons ?? 8192,
        system: d.systeme,
        messages,
        ...(d.outils?.length
          ? { tools: d.outils.map((o) => ({ name: o.nom, description: o.description, input_schema: o.parametres })) }
          : {}),
      },
    }
  },

  reponse(j: Record<string, unknown>): Reponse {
    const blocs = (j.content ?? []) as { type: string; text?: string; id?: string; name?: string; input?: unknown }[]
    const u = (j.usage ?? {}) as { input_tokens?: number; output_tokens?: number }
    const arret = j.stop_reason as string | undefined
    return {
      texte: blocs.filter((b) => b.type === "text").map((b) => b.text ?? "").join(""),
      appels: blocs.filter((b) => b.type === "tool_use").map((b) => ({
        id: b.id!, nom: b.name!, arguments: (b.input ?? {}) as Record<string, unknown>,
      })),
      jetons: { entree: u.input_tokens ?? 0, sortie: u.output_tokens ?? 0 },
      raison: arret === "tool_use" ? "outils" : arret === "max_tokens" ? "limite" : arret === "end_turn" ? "fin" : "autre",
    }
  },
}

/* ======================= OpenAI et tous ses imitateurs ======================= */

const openai = {
  demande(d: Demande) {
    type Msg = Record<string, unknown>
    const messages: Msg[] = [{ role: "system", content: d.systeme }]

    for (const m of d.messages) {
      if (m.role === "humain") {
        messages.push({ role: "user", content: m.texte })
      } else if (m.role === "modele") {
        messages.push({
          role: "assistant",
          content: m.texte ?? null,
          ...(m.appels?.length
            ? {
                tool_calls: m.appels.map((a) => ({
                  id: a.id, type: "function",
                  function: { name: a.nom, arguments: JSON.stringify(a.arguments) },
                })),
              }
            : {}),
        })
      } else {
        messages.push({ role: "tool", tool_call_id: m.pour, content: m.resultat })
      }
    }

    return {
      url: `${d.fournisseur.base}/chat/completions`,
      entetes: {
        "content-type": "application/json",
        authorization: `Bearer ${d.cle}`,
        // OpenRouter demande à savoir qui l'appelle ; les autres ignorent ces en-têtes.
        ...(d.fournisseur.id === "openrouter" ? { "x-title": "Faceless One" } : {}),
      } as Record<string, string>,
      corps: {
        model: d.modele,
        max_completion_tokens: d.maxJetons ?? 8192,
        messages,
        ...(d.outils?.length
          ? {
              tools: d.outils.map((o) => ({
                type: "function",
                function: { name: o.nom, description: o.description, parameters: o.parametres },
              })),
            }
          : {}),
      },
    }
  },

  reponse(j: Record<string, unknown>): Reponse {
    const choix = ((j.choices ?? []) as Record<string, unknown>[])[0] ?? {}
    const msg = (choix.message ?? {}) as {
      content?: string | null
      tool_calls?: { id: string; function: { name: string; arguments: string } }[]
    }
    const u = (j.usage ?? {}) as { prompt_tokens?: number; completion_tokens?: number }
    const fin = choix.finish_reason as string | undefined
    return {
      texte: msg.content ?? "",
      appels: (msg.tool_calls ?? []).map((a) => ({
        id: a.id, nom: a.function.name,
        // Un modèle rend parfois des arguments mal formés : on ne fait pas tomber le worker
        // pour ça, l'agent répondra « arguments illisibles » et le modèle se reprendra.
        arguments: json(a.function.arguments),
      })),
      jetons: { entree: u.prompt_tokens ?? 0, sortie: u.completion_tokens ?? 0 },
      raison: fin === "tool_calls" ? "outils" : fin === "length" ? "limite" : fin === "stop" ? "fin" : "autre",
    }
  },
}

/* ======================= Gemini ======================= */

const gemini = {
  demande(d: Demande) {
    type Part = Record<string, unknown>
    const contents: { role: "user" | "model"; parts: Part[] }[] = []

    for (const m of d.messages) {
      if (m.role === "humain") {
        contents.push({ role: "user", parts: [{ text: m.texte }] })
      } else if (m.role === "modele") {
        const parts: Part[] = []
        if (m.texte) parts.push({ text: m.texte })
        for (const a of m.appels ?? []) {
          parts.push({
            functionCall: { name: a.nom, args: a.arguments, ...(a.id ? { id: a.id } : {}) },
            // Sans elle, Gemini 3 répond HTTP 400 et le travail s'arrête.
            ...(a.signature ? { thoughtSignature: a.signature } : {}),
          })
        }
        if (parts.length) contents.push({ role: "model", parts })
      } else {
        // On rend l'identifiant quand on en a un : l'appariement par le seul nom se trompe
        // dès que le modèle appelle deux fois le même outil dans le même tour.
        const part: Part = {
          functionResponse: {
            name: m.nom, response: { resultat: m.resultat },
            ...(m.pour && !m.pour.startsWith("gemini-") ? { id: m.pour } : {}),
          },
        }
        const dernier = contents.at(-1)
        if (dernier?.role === "user" && dernier.parts.every((p) => "functionResponse" in p)) {
          dernier.parts.push(part)
        } else {
          contents.push({ role: "user", parts: [part] })
        }
      }
    }

    return {
      // La clé passe par un en-tête, jamais dans l'URL : une URL se retrouve dans les journaux.
      url: `${d.fournisseur.base}/models/${d.modele}:generateContent`,
      entetes: { "content-type": "application/json", "x-goog-api-key": d.cle } as Record<string, string>,
      corps: {
        systemInstruction: { parts: [{ text: d.systeme }] },
        contents,
        generationConfig: { maxOutputTokens: d.maxJetons ?? 8192 },
        ...(d.outils?.length
          ? {
              tools: [{
                functionDeclarations: d.outils.map((o) => ({
                  name: o.nom, description: o.description, parameters: o.parametres,
                })),
              }],
            }
          : {}),
      },
    }
  },

  reponse(j: Record<string, unknown>): Reponse {
    const cand = ((j.candidates ?? []) as Record<string, unknown>[])[0] ?? {}
    const parts = (((cand.content ?? {}) as Record<string, unknown>).parts ?? []) as {
      text?: string
      thoughtSignature?: string
      functionCall?: { name: string; args?: Record<string, unknown>; id?: string }
    }[]
    const u = (j.usageMetadata ?? {}) as { promptTokenCount?: number; candidatesTokenCount?: number }
    const appels = parts.filter((p) => p.functionCall).map((p, i) => ({
      // Gemini donne un identifiant depuis la version 3 ; on en fabrique un seulement s'il manque.
      id: p.functionCall!.id ?? `gemini-${i}-${p.functionCall!.name}`,
      nom: p.functionCall!.name,
      arguments: p.functionCall!.args ?? {},
      signature: p.thoughtSignature,
    }))
    const fin = cand.finishReason as string | undefined
    return {
      texte: parts.filter((p) => p.text).map((p) => p.text!).join(""),
      appels,
      jetons: { entree: u.promptTokenCount ?? 0, sortie: u.candidatesTokenCount ?? 0 },
      raison: appels.length ? "outils" : fin === "MAX_TOKENS" ? "limite" : fin === "STOP" ? "fin" : "autre",
    }
  },
}

function json(s: string): Record<string, unknown> {
  try {
    const v = JSON.parse(s || "{}")
    return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : { valeur: v }
  } catch { return {} }
}
