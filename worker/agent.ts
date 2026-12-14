/**
 * La boucle d'agent du worker.
 *
 * Pourquoi écrite ici et pas le Claude Agent SDK : le SDK ne parle qu'à Claude. La
 * plateforme doit accepter ChatGPT, Gemini, OpenRouter et les autres. La boucle d'un agent
 * tient en cinquante lignes — parler au modèle, exécuter ce qu'il demande, recommencer —
 * et c'est le seul moyen d'être vraiment indépendant du fournisseur.
 *
 * Deux garde-fous : un nombre de tours maximum, et un plafond de jetons. Un modèle qui
 * tourne en rond coûte de l'argent ; il s'arrête avant de coûter trop cher.
 */
import { discuter, ErreurIA, type AppelOutil, type Message } from "@/lib/ia/client"
import type { Cerveau } from "@/lib/ia/cerveau"
import { boiteAOutils } from "./outils"

/** Un modèle qui n'a pas fini en 60 tours ne finira pas. */
const TOURS_MAX = 60
/** Plafond de jetons par vidéo. Au-delà, on arrête et on le dit. */
const JETONS_MAX = 2_000_000
/** Combien de fois on réessaie un appel qui a échoué pour une raison passagère. */
const REPRISES = 3

export type Compte = { entree: number; sortie: number; tours: number; fournisseur: string; modele: string }

export class AgentBloque extends Error {}

export type Journalier = (texte: string) => Promise<void>

/**
 * Fait travailler le modèle jusqu'à ce qu'il annonce avoir fini.
 * Renvoie le dernier texte du modèle et ce que ça a coûté.
 */
export async function travailler(opts: {
  cerveaux: Cerveau[]
  systeme: string
  consigne: string
  atelier: string
  dire: Journalier
  /** Appelé à chaque fichier écrit : le worker suit l'avancement sans attendre la fin. */
  surFichier?: (chemin: string) => void
}): Promise<{ texte: string; compte: Compte; fichiers: string[] }> {
  const boite = boiteAOutils(opts.atelier)
  const messages: Message[] = [{ role: "humain", texte: opts.consigne }]
  let entree = 0, sortie = 0
  let courant = 0 // index dans opts.cerveaux

  for (let tour = 1; tour <= TOURS_MAX; tour++) {
    if (entree + sortie > JETONS_MAX) {
      throw new AgentBloque(`Plafond de jetons atteint (${entree + sortie}). Travail arrêté pour ne pas coûter plus.`)
    }

    const r = await appelerAvecReprise(opts.cerveaux, courant, {
      systeme: opts.systeme, messages, outils: boite.outils,
    }, opts.dire)
    courant = r.index
    entree += r.reponse.jetons.entree
    sortie += r.reponse.jetons.sortie

    const { texte, appels, raison } = r.reponse

    // Ce que le modèle raconte entre deux outils, c'est ce que l'utilisateur lit en direct.
    if (texte.trim()) await opts.dire(resume(texte))

    if (!appels.length) {
      if (raison === "limite") {
        // Il s'est fait couper au milieu : on le laisse continuer là où il en était.
        messages.push({ role: "modele", texte })
        messages.push({ role: "humain", texte: "Tu as été coupé. Continue exactement où tu t'es arrêté." })
        continue
      }
      const compte: Compte = {
        entree, sortie, tours: tour,
        fournisseur: opts.cerveaux[courant].fournisseur.id,
        modele: opts.cerveaux[courant].modele,
      }
      return { texte, compte, fichiers: [...boite.ecrits] }
    }

    messages.push({ role: "modele", texte, appels })
    for (const a of appels) {
      const resultat = await executerEtRaconter(a, boite, opts)
      messages.push({ role: "outil", pour: a.id, nom: a.nom, resultat })
    }
  }

  throw new AgentBloque(`${TOURS_MAX} tours sans finir. Travail arrêté.`)
}

async function executerEtRaconter(
  a: AppelOutil,
  boite: ReturnType<typeof boiteAOutils>,
  opts: { dire: Journalier; surFichier?: (c: string) => void },
) {
  const avant = boite.ecrits.size
  const resultat = await boite.executer(a.nom, a.arguments)
  if (boite.ecrits.size > avant) {
    const dernier = [...boite.ecrits].at(-1)!
    opts.surFichier?.(dernier)
    await opts.dire(`Fichier écrit : ${dernier}`)
  } else if (a.nom === "executer") {
    const c = String(a.arguments.commande ?? "").slice(0, 120)
    const rate = /code de retour : [^0]/.test(resultat)
    await opts.dire(`${rate ? "⚠ " : ""}Commande : ${c}`)
  }
  return resultat
}

/**
 * Appelle le modèle, et sait quoi faire quand ça rate :
 *  - panne passagère (429, 5xx, réseau) : on attend et on réessaie, chez le même ;
 *  - après trois échecs : on passe au fournisseur suivant, s'il y en a un ;
 *  - erreur de notre côté (400, clé invalide) : on s'arrête, réessayer n'y changerait rien.
 */
async function appelerAvecReprise(
  cerveaux: Cerveau[],
  depart: number,
  d: { systeme: string; messages: Message[]; outils: ReturnType<typeof boiteAOutils>["outils"] },
  dire: Journalier,
) {
  let derniere: unknown = null

  for (let index = depart; index < cerveaux.length; index++) {
    const c = cerveaux[index]
    if (index !== depart) {
      await dire(`Le fournisseur précédent ne répond plus. On passe à ${c.fournisseur.nom} (${c.modele}).`)
    }

    for (let essai = 1; essai <= REPRISES; essai++) {
      try {
        const reponse = await discuter({
          fournisseur: c.fournisseur, cle: c.cle, modele: c.modele,
          systeme: d.systeme, messages: d.messages, outils: d.outils,
        })
        return { reponse, index }
      } catch (e) {
        derniere = e
        const passager = e instanceof ErreurIA && e.reessayable
        if (!passager) break // inutile d'insister : on tente le fournisseur suivant
        if (essai < REPRISES) await new Promise((r) => setTimeout(r, essai * 2000))
      }
    }
  }

  throw derniere instanceof Error ? derniere : new Error(String(derniere))
}

/** Le journal doit rester lisible : une ligne, pas un paragraphe. */
function resume(texte: string) {
  const t = texte.trim().replace(/\s+/g, " ")
  return t.length > 220 ? t.slice(0, 217) + "…" : t
}
