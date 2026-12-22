/**
 * Copie les fiches STYLE.md d'explainer-video (MIT) dans la table fiches_styles, pour que
 * lire_style les serve à l'agent. Seuls les styles de formats/explainer-styles.json sont copiés.
 *
 *   npx tsx scripts/sync-styles-explainer.ts <dossier styles/ du dépôt explainer-video>
 *
 * Ré-exécutable. La fiche cite le moteur d'origine, absent chez nous : un en-tête le dit à l'agent.
 */
import "dotenv/config"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { sql } from "drizzle-orm"
import { db, fichesStyles } from "../src/db"
import catalogue from "../formats/explainer-styles.json"

const dossier = process.argv[2]
if (!dossier || !existsSync(dossier)) throw new Error("Donne le dossier styles/ du dépôt explainer-video.")

const ENTETE = `> À lire d'abord (Faceless One)
> - Prends ici l'allure : couleurs, matière, trait, lumière, caméra, cadrage 16:9 et 9:16.
> - Le film décrit est un EXEMPLE : garde ton sujet, ton script et ton découpage calé sur la voix.
> - ExplainerStage, st.drawText, readcheck et /core/runtime n'existent pas ici. Écris la page selon le contrat
>   donné par demarrer_rendu (window.rendre(t) synchrone, window.pret), en Canvas 2D, SVG ou Three.js.
> - Ne reprends jamais le nom, le logo, les personnages ni les images d'une chaîne citée, ni le visage d'une vraie personne.

`

async function main() {
  const lignes = Object.entries(catalogue).map(([slug, s]) => {
    const f = path.join(dossier, s.origine, "STYLE.md")
    if (!existsSync(f)) throw new Error(`Fiche absente : ${f}`)
    return { slug, contenu: ENTETE + readFileSync(f, "utf8"), majLe: new Date() }
  })
  for (let i = 0; i < lignes.length; i += 20) {
    await db.insert(fichesStyles).values(lignes.slice(i, i + 20))
      .onConflictDoUpdate({ target: fichesStyles.slug, set: { contenu: sql`excluded.contenu`, majLe: sql`excluded.maj_le` } })
  }
  console.log(`${lignes.length} fiches de style copiées.`)
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1) })
