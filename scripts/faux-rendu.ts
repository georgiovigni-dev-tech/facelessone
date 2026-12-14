/**
 * Crée un faux rendu qui avance tout seul, pour voir le studio bouger en direct.
 * Sert à tester l'affichage avant que le worker existe.
 *
 *   npx tsx scripts/faux-rendu.ts                  → canal « worker »
 *   npx tsx scripts/faux-rendu.ts --canal connecte → comme si ça venait d'un Claude Code
 *   npx tsx scripts/faux-rendu.ts --echec          → finit en échec, pour voir l'affichage d'erreur
 *
 * Ouvre http://localhost:3000/tableau-de-bord/creer puis l'onglet « Rendus ».
 */
import "dotenv/config"
import { eq } from "drizzle-orm"
import { db, comptes } from "../src/db"
import { avancerRendu, creerRendu, terminerRendu, type Etape } from "../src/lib/rendus"

const A = process.argv.slice(2)
const canal = (A.includes("--canal") ? A[A.indexOf("--canal") + 1] : "worker") as "worker" | "connecte"
const echec = A.includes("--echec")

const SCENARIO: { etape: Etape; lignes: string[]; pause: number }[] = [
  { etape: "sujet", pause: 2000, lignes: ["Sujet retenu : la ville qui tient dans un seul immeuble.", "Titre vérifié : des vues existent sur YouTube."] },
  { etape: "script", pause: 3000, lignes: ["Structure choisie : paradoxe, puis une phrase par plan.", "8 phrases écrites.", "Relecture : aucune affirmation sans source."] },
  { etape: "voix", pause: 2500, lignes: ["Voix ElevenLabs déposée (34,2 s).", "Découpage mot à mot récupéré."] },
  { etape: "storyboard", pause: 3000, lignes: ["6 plans clés dessinés.", "Caméra continue, 2 coupes au maximum."] },
  { etape: "montage", pause: 3500, lignes: ["Scène montée en 1080x1920.", "Images calées sur la voix.", "Musique posée, -18 LUFS."] },
  { etape: "rendu", pause: 3000, lignes: ["1 026 images rendues.", "Assemblage ffmpeg terminé."] },
  { etape: "livraison", pause: 1500, lignes: ["Vidéo envoyée sur R2."] },
]

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const email = process.env.FO_ADMIN_EMAIL
  const [compte] = email
    ? await db.select().from(comptes).where(eq(comptes.email, email))
    : await db.select().from(comptes).limit(1)
  if (!compte) throw new Error("Aucun compte en base. Lance d'abord npx tsx scripts/import-db.ts")

  const r = await creerRendu({
    compteId: compte.id,
    canal,
    demande: "Short 3D : la ville qui tient dans un seul immeuble",
  })
  console.log(`rendu créé : ${r.id} (canal ${canal})`)
  console.log("ouvre /tableau-de-bord/creer puis l'onglet « Rendus »\n")

  let jetons = 0
  for (const [i, s] of SCENARIO.entries()) {
    await dormir(s.pause)
    jetons += Math.round(8000 + Math.random() * 12000)
    await avancerRendu(compte.id, r.id, {
      etape: s.etape,
      lignes: s.lignes.map((texte) => ({ texte })),
      modele: "claude-opus-5",
      jetons,
      coutEstime: Number((jetons * 0.000018).toFixed(2)),
    })
    console.log(`  ${s.etape} (${i + 1}/${SCENARIO.length})`)
    if (echec && s.etape === "montage") {
      await terminerRendu(compte.id, r.id, { statut: "echoue", erreur: "ffmpeg : flux audio plus court que la vidéo (0,8 s)" })
      console.log("  → échec volontaire")
      return
    }
  }
  await terminerRendu(compte.id, r.id, { statut: "reussi", jetons, coutEstime: Number((jetons * 0.000018).toFixed(2)) })
  console.log("  → réussi")
}

main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1 })
