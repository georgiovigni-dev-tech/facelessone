/**
 * Vérification générale : cherche les photos, vidéos et sons présents plus d'une fois
 * dans les dossiers de références, et retire les copies.
 *
 *   npx tsx --conditions=react-server --env-file=.env scripts/verifier-doublons.ts
 *   npx tsx --conditions=react-server --env-file=.env scripts/verifier-doublons.ts --appliquer
 *
 * Sans --appliquer : rapport seul, rien n'est touché. Avec : les copies sont supprimées.
 * Le raccourci `pnpm doublons` fait la même chose, mais pnpm refuse de démarrer tant que
 * `pnpm approve-builds` n'a pas été passé sur esbuild. L'option --conditions=react-server
 * est obligatoire : sans elle, Node refuse les modules marqués « server-only ».
 *
 * Un seul exemplaire de chaque contenu reste dans le projet. Toutes les autres copies
 * sont supprimées, où qu'elles soient : n'importe quel lot, n'importe quelle chaîne,
 * branding, rushes, video_reference.
 *
 * L'exemplaire gardé est, dans l'ordre : celui qui est HORS d'un dossier « lots » (les
 * scripts de montage l'appellent par son chemin), sinon le plus ancien.
 *
 * Hors du champ : projets/, audio/ et sorties/ (fichiers de production, pas des
 * références) et les dossiers de travail `_*` comme _clips, où les fichiers identiques
 * sont produits par les outils de montage et lus par leur nom.
 */
import path from "node:path"
import { db } from "../src/db/index"
import { comptes, chaines } from "../src/db/schema"
import { RACINE } from "../src/lib/atelier"
import { dossiersSurveilles, supprimerDoublons } from "../src/lib/empreintes"

const appliquer = process.argv.includes("--appliquer")

async function main() {
  const tous = await db.select({ id: comptes.id, email: comptes.email, role: comptes.role }).from(comptes)
  const toutesChaines = await db.select({ compteId: chaines.compteId, refs: chaines.dossierReferences }).from(chaines)

  let totalCopies = 0

  for (const c of tous) {
    const base = c.role === "admin" ? RACINE : path.join(RACINE, "espaces", c.id)
    const surveilles = dossiersSurveilles(toutesChaines.filter((x) => x.compteId === c.id).map((x) => x.refs), c.role)
    if (!surveilles.length) continue

    // Un seul passage : on supprime (ou pas) et on raconte exactement ce qui s'est passé.
    const r = await supprimerDoublons(base, surveilles, appliquer)
    if (!r.groupes.length) { console.log(`
${c.email} : aucun doublon.`); continue }

    const laisses = new Set(r.reportes)
    console.log(`
${c.email} — ${r.groupes.length} contenu(s) en double dans : ${surveilles.join(", ")}`)
    for (const g of r.groupes) {
      console.log(`  gardé   ${g.garde}`)
      for (const copie of g.copies) {
        console.log(laisses.has(copie)
          ? `  laissé   ${copie}  (travail en cours)`
          : `  ${appliquer ? "SUPPRIMÉ" : "à retirer"} ${copie}`)
      }
    }
    totalCopies += r.supprimes.length
    if (r.reportes.length) console.log(`  ${r.reportes.length} copie(s) laissée(s) : écrites il y a moins de 30 min. Relance plus tard.`)
  }

  console.log(
    totalCopies
      ? appliquer
        ? `\n${totalCopies} copie(s) supprimée(s).`
        : `\n${totalCopies} copie(s) à supprimer. Relance avec --appliquer pour le faire.`
      : "\nRien à supprimer.",
  )
}

main().then(() => process.exit(0)).catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
