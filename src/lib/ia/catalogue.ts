/**
 * La liste des modèles réellement disponibles chez un fournisseur, demandée au fournisseur.
 *
 * Pourquoi pas une liste écrite à la main : elle se périme. Le 2026-12-08, le catalogue
 * codé en dur annonçait « gemini-3-pro » et « gemini-2.5-pro » — le premier n'existe pas,
 * le second n'est plus ouvert aux nouveaux comptes. On demande donc, on ne devine pas.
 *
 * ⚠ Pas de `server-only` : partagé avec le worker.
 */
import type { Fournisseur } from "./fournisseurs"

export type ModeleDispo = {
  id: string
  nom: string
  /** Fenêtre de contexte, 0 si le fournisseur ne la dit pas. */
  contexte: number
  /** Vrai quand l'entrée ET la sortie sont à zéro : aucun crédit consommé. */
  gratuit: boolean
  /** Prix pour un million de jetons, en dollars. null si inconnu. */
  prixEntree: number | null
  prixSortie: number | null
  /** Sait appeler des outils. Indicatif : le chemin express n'en a pas besoin. */
  outils: boolean | null
}

const DELAI_MS = 20_000
/** Le catalogue ne bouge pas d'une minute à l'autre ; on évite de le redemander à chaque clic. */
const CACHE_MS = 10 * 60 * 1000
const cache = new Map<string, { le: number; modeles: ModeleDispo[] }>()

export async function modelesDisponibles(f: Fournisseur, cle: string | null): Promise<
  { ok: true; modeles: ModeleDispo[] } | { ok: false; erreur: string }
> {
  if (!cle) return { ok: false, erreur: "aucune clé posée" }

  const enCache = cache.get(f.id)
  if (enCache && Date.now() - enCache.le < CACHE_MS) return { ok: true, modeles: enCache.modeles }

  try {
    const modeles = await demander(f, cle)
    cache.set(f.id, { le: Date.now(), modeles })
    return { ok: true, modeles }
  } catch (e) {
    return { ok: false, erreur: e instanceof Error ? e.message : String(e) }
  }
}

export function oublierCatalogue(id?: string) {
  if (id) cache.delete(id)
  else cache.clear()
}

async function demander(f: Fournisseur, cle: string): Promise<ModeleDispo[]> {
  const url = f.forme === "gemini" ? `${f.base}/models?pageSize=1000` : `${f.base}/models`
  const entetes: Record<string, string> = f.forme === "gemini"
    ? { "x-goog-api-key": cle }
    : f.forme === "anthropic"
      ? { "x-api-key": cle, "anthropic-version": "2023-06-01" }
      : { authorization: `Bearer ${cle}` }

  const r = await fetch(url, { headers: entetes, signal: AbortSignal.timeout(DELAI_MS) })
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text().catch(() => "")).slice(0, 160)}`)
  const j = await r.json() as Record<string, unknown>

  if (f.forme === "gemini") {
    const l = (j.models ?? []) as { name: string; displayName?: string; inputTokenLimit?: number; supportedGenerationMethods?: string[] }[]
    return l
      // Seuls ceux qui savent produire du texte nous intéressent : la liste contient aussi
      // des modèles d'image, de musique et de transcription.
      .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
      .filter((m) => !/-(tts|image|transcribe)(-|$)|^models\/(lyria|imagen|veo)/.test(m.name))
      .map((m) => ({
        id: m.name.replace(/^models\//, ""),
        nom: m.displayName ?? m.name.replace(/^models\//, ""),
        contexte: m.inputTokenLimit ?? 0,
        // Le palier gratuit de Gemini n'est pas un prix par modèle mais un quota de compte :
        // on ne peut donc rien promettre ici.
        gratuit: false, prixEntree: null, prixSortie: null, outils: null,
      }))
      .sort((a, b) => a.id.localeCompare(b.id))
  }

  if (f.forme === "anthropic") {
    const l = (j.data ?? []) as { id: string; display_name?: string }[]
    return l.map((m) => ({
      id: m.id, nom: m.display_name ?? m.id, contexte: 0,
      gratuit: false, prixEntree: null, prixSortie: null, outils: true,
    }))
  }

  // OpenAI et tous ses imitateurs. OpenRouter ajoute les prix et le contexte.
  const l = (j.data ?? []) as {
    id: string; name?: string; context_length?: number
    pricing?: { prompt?: string; completion?: string }
    supported_parameters?: string[]
  }[]
  return l
    .map((m) => {
      const e = m.pricing?.prompt !== undefined ? Number(m.pricing.prompt) : null
      const s = m.pricing?.completion !== undefined ? Number(m.pricing.completion) : null
      return {
        id: m.id, nom: m.name ?? m.id, contexte: m.context_length ?? 0,
        gratuit: e === 0 && s === 0,
        // Le prix est donné par jeton : on l'affiche par million, c'est le seul lisible.
        prixEntree: e === null ? null : e * 1_000_000,
        prixSortie: s === null ? null : s * 1_000_000,
        outils: m.supported_parameters ? m.supported_parameters.includes("tools") : null,
      }
    })
    // Les gratuits d'abord : c'est ce qu'on cherche en premier chez OpenRouter.
    .sort((a, b) => Number(b.gratuit) - Number(a.gratuit) || a.id.localeCompare(b.id))
}
