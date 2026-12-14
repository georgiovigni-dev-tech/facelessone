/**
 * Entraînement filtré en ligne de commande (même moteur que la console super admin).
 *   npx tsx scripts/export-apprentissage.ts collecter   → collecte + nettoyage + filtres (remplit la file d'examen)
 *   npx tsx scripts/export-apprentissage.ts construire  → version du jeu à partir des seuls échantillons APPROUVÉS
 * L'examen humain (approuver / rejeter) se fait dans la console : /admin/entrainement.
 */
import "dotenv/config"
import path from "node:path"
import { collecterCandidats, construireJeuDeDonnees } from "../src/lib/entrainement"

const racine = path.resolve(__dirname, "..")
const commande = process.argv[2] ?? "collecter"
const tache = commande === "construire"
  ? construireJeuDeDonnees(racine, { notes: "Lancé en ligne de commande" }).then((e) => `${e.nbCreations} échantillon(s) approuvé(s), ${e.nbComptes} compte(s) → ${e.fichier}`)
  : collecterCandidats(racine).then((r) => `${r.examines} création(s) : ${r.aExaminer} à examiner, ${r.exclus} exclue(s), ${r.ignores} pas encore éligible(s)`)
tache.then((m) => { console.log(m); process.exit(0) }, (err) => { console.error(err); process.exit(1) })
