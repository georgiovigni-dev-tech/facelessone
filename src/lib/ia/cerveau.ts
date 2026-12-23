/**
 * Quel modèle fait le travail, et avec quelle clé.
 *
 * On ne force personne : le super administrateur pose les clés qu'il veut dans la console,
 * désigne son fournisseur préféré, et le worker prend le premier qui répond. Si celui-là
 * tombe en panne au milieu d'un travail, le suivant prend la suite.
 *
 * ⚠ Pas de `server-only` : partagé avec le worker.
 */
import { discuter, ErreurIA, type Demande, type Reponse } from "./client"
import { secrets } from "@/lib/secrets"
import {
  CLES_IA, CLE_FOURNISSEUR_DEFAUT, CLE_MODELE_DEFAUT, FOURNISSEURS, fournisseurParId,
  type Fournisseur,
} from "./fournisseurs"

export type Cerveau = { fournisseur: Fournisseur; cle: string; modele: string }

/**
 * Tous les cerveaux utilisables, dans l'ordre où il faut les essayer :
 * le fournisseur désigné dans la console d'abord, puis les autres.
 */
export async function cerveauxDisponibles(): Promise<Cerveau[]> {
  const s = await secrets(...CLES_IA, CLE_FOURNISSEUR_DEFAUT, CLE_MODELE_DEFAUT)
  const prefereId = s[CLE_FOURNISSEUR_DEFAUT]
  const modelePrefere = s[CLE_MODELE_DEFAUT]

  const prets = FOURNISSEURS
    .filter((f) => s[f.cle])
    .flatMap((f) => {
      // Le modèle choisi dans la console ne vaut que pour le fournisseur choisi : un nom de
      // modèle Claude n'a aucun sens chez Gemini.
      const premier = f.id === prefereId && modelePrefere ? modelePrefere : f.modeleDefaut
      return [premier, ...(f.secours ?? []).filter((m) => m !== premier)].map((modele) => ({ fournisseur: f, cle: s[f.cle]!, modele }))
    })

  // Le préféré passe devant. Tri stable : les autres gardent l'ordre du catalogue.
  return prets.sort((a, b) =>
    Number(b.fournisseur.id === prefereId) - Number(a.fournisseur.id === prefereId))
}

/** Le cerveau à utiliser, ou null si aucune clé n'est posée. */
export async function cerveau(): Promise<Cerveau | null> {
  return (await cerveauxDisponibles())[0] ?? null
}

/** Pour la console et le journal du worker : qui est prêt, qui ne l'est pas. */
export async function etatDesCerveaux() {
  const prets = await cerveauxDisponibles()
  return {
    prets: prets.map((c) => ({ id: c.fournisseur.id, nom: c.fournisseur.nom, modele: c.modele })),
    aucun: prets.length === 0,
    /** Le fournisseur qui travaillera, sauf panne. */
    premier: prets[0] ? { id: prets[0].fournisseur.id, nom: prets[0].fournisseur.nom, modele: prets[0].modele } : null,
  }
}

export { fournisseurParId, FOURNISSEURS }

/* ---------------- Appeler, avec reprise et bascule ---------------- */

/** Combien de fois on réessaie chez le même fournisseur avant de passer au suivant. */
const REPRISES = 3

/**
 * Appelle le premier cerveau qui répond.
 *
 *  - panne passagère (429, 503, réseau, délai) : on attend et on réessaie, chez le même ;
 *  - après trois échecs : on passe au fournisseur suivant. C'est là que les modèles gratuits
 *    d'OpenRouter servent de filet quand Gemini est saturé ;
 *  - erreur de notre côté (400, clé invalide, modèle inconnu) : on passe au suivant tout de
 *    suite, insister ne changerait rien.
 *
 * `dire` sert à prévenir l'utilisateur dans le journal du rendu : il doit comprendre pourquoi
 * sa vidéo met plus longtemps.
 */
export async function discuterAvecReprise(
  cerveaux: Cerveau[],
  demande: Omit<Demande, "fournisseur" | "cle" | "modele">,
  dire?: (texte: string) => Promise<void>,
): Promise<{ reponse: Reponse; cerveau: Cerveau }> {
  if (!cerveaux.length) throw new Error("Aucune clé d'IA posée : rien pour travailler.")
  let derniere: unknown = null

  for (const [index, c] of cerveaux.entries()) {
    if (index > 0) {
      await dire?.(`On passe à ${c.fournisseur.nom} (${c.modele}).`)
    }
    for (let essai = 1; essai <= REPRISES; essai++) {
      const debut = Date.now()
      try {
        const reponse = await discuter({ ...demande, fournisseur: c.fournisseur, cle: c.cle, modele: c.modele })
        return { reponse, cerveau: c }
      } catch (e) {
        derniere = e
        console.warn(`[ia] ${c.modele} : ${e instanceof ErreurIA ? e.statut ?? "" : ""} ${(e as Error).message.slice(0, 160)} (${Math.round((Date.now() - debut) / 1000)} s)`)
        if (!(e instanceof ErreurIA && e.reessayable)) break
        // Un autre modèle du même fournisseur attend : on le prend tout de suite, sans insister sur celui-ci.
        if (cerveaux[index + 1]?.fournisseur.id === c.fournisseur.id) {
          await dire?.(`${c.modele} est occupé.`)
          break
        }
        // Quota atteint (429) ou délai dépassé : attendre ne sert à rien, on passe au suivant tout de suite.
        if (e.statut === 429 || /timeout|aborted|délai/i.test(e.message)) {
          await dire?.(e.statut === 429 ? `${c.fournisseur.nom} : limite atteinte.` : `${c.fournisseur.nom} ne répond pas à temps.`)
          break
        }
        if (essai < REPRISES) {
          await dire?.(`${c.fournisseur.nom} est occupé (essai ${essai} sur ${REPRISES}). J'attends et je reprends.`)
          // L'attente grandit : 3 s, puis 9 s. Une saturation ne passe pas en une seconde.
          await new Promise((r) => setTimeout(r, essai * essai * 3000))
        }
      }
    }
  }
  // Plus personne : on arrête net, avec la raison, au lieu de laisser la vidéo en attente.
  const raison = derniere instanceof Error ? derniere.message : String(derniere)
  throw new Error(`Aucune IA disponible pour le moment (${raison.slice(0, 160)}). Réessayez plus tard ou ajoutez une clé dans /admin/cles.`)
}
