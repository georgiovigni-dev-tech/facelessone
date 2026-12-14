import { neon, neonConfig } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as schema from "./schema"

const url = process.env.DATABASE_URL
if (!url) throw new Error("DATABASE_URL manquant dans .env")

/**
 * Le pilote neon-http fait un simple `fetch`. Si la base sort de veille ou si le réseau
 * hoquette, le fetch échoue d'un coup et Drizzle n'affiche que la requête, jamais la
 * cause. On réessaie sur les seules erreurs de transport et sur les 5xx de la passerelle
 * Neon (jamais sur une erreur SQL, qui revient en HTTP 400 et ne doit pas être rejouée).
 *
 * Les attentes montent jusqu'à ~2 s au total : un réveil de base ou une coupure réseau
 * d'une seconde ne doit pas casser la page.
 *
 * Un essai rattrapé n'est pas une panne : il part en `warn`, sinon le hoquet d'une
 * seconde ouvre un bandeau rouge en développement alors que la page s'est affichée.
 * Seul l'abandon part en `error`. Et `fetch` de Node dit « fetch failed » sans dire
 * pourquoi : la vraie raison est dans `cause`, on la déplie.
 */
const ATTENTES = [200, 500, 1300] // ms entre les essais

/** Message lisible : « fetch failed » seul ne sert à personne. */
function pourquoi(e: unknown): string {
  if (!(e instanceof Error)) return String(e)
  const dessous = e.cause instanceof Error ? e.cause : null
  const code = dessous && "code" in dessous ? ` (${String(dessous.code)})` : ""
  return dessous ? `${e.message} — ${dessous.message}${code}` : e.message
}

const fetchAvecReprise: typeof fetch = async (entree, init) => {
  let derniere: unknown
  for (let essai = 0; essai <= ATTENTES.length; essai++) {
    try {
      const r = await fetch(entree, init)
      if (r.status < 500) return r
      derniere = new Error(`HTTP ${r.status} ${r.statusText}`)
    } catch (e) {
      derniere = e
    }
    const reste = ATTENTES.length - essai
    const ligne = `[base] essai ${essai + 1} échoué : ${pourquoi(derniere)}`
    if (reste > 0) {
      console.warn(`${ligne} — nouvel essai dans ${ATTENTES[essai]} ms`)
      await new Promise((r) => setTimeout(r, ATTENTES[essai]))
    } else {
      console.error(`${ligne} — abandon après ${ATTENTES.length + 1} essais`)
    }
  }
  // Le message renvoyé reste neutre : le visiteur n'a pas à savoir qu'il y a une base
  // derrière, ni laquelle. La cause réelle est déjà dans le terminal, ligne du dessus.
  throw new Error("Erreur serveur")
}

neonConfig.fetchFunction = fetchAvecReprise

export const db = drizzle(neon(url), { schema })
export * from "./schema"
