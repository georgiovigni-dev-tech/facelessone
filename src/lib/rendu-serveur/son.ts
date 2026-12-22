import "server-only"
import { writeFile } from "node:fs/promises"
import path from "node:path"
import { enWav, fabriquerBruitages, fabriquerMusique, lireBruitages, melange, MUSIQUES } from "../../../faceless/kit/son.js"

/**
 * Le son d'une vidéo : voix, musique et bruitages. La page dit elle-même ce qu'elle veut entendre
 * (window.MUSIQUE et window.SFX) ; tout est fabriqué par calcul ici, sans fichier ni licence.
 * Une page qui ne dit rien garde sa voix seule, comme avant.
 */
export type SonDePage = { sfx: [number, string][]; musique: string | null }

/** Lit ce que la page annonce ; rien de ce qui vient d'elle n'est cru sans contrôle. */
export function lireSonDePage(brut: unknown, duree: number): SonDePage {
  const b = (brut ?? {}) as { sfx?: unknown; musique?: unknown }
  const musique = typeof b.musique === "string" && b.musique in MUSIQUES && b.musique !== "aucune" ? b.musique : null
  return { sfx: lireBruitages(b.sfx, duree) as [number, string][], musique }
}

/** Écrit les pistes dans `dossier` et rend les arguments ffmpeg (entrées à placer après la vidéo). */
export async function pistesSon(dossier: string, son: SonDePage, voix: string | null, duree: number): Promise<{ entrees: string[]; sortie: string[] }> {
  const entrees: string[] = []
  let n = 1
  const n1: { voix: number | null; musique: number | null; bruitages: number | null } = { voix: null, musique: null, bruitages: null }
  if (voix) { entrees.push("-i", voix); n1.voix = n++ }
  if (son.musique) {
    const f = path.join(dossier, "musique.wav")
    await writeFile(f, enWav(fabriquerMusique(son.musique).pcm, 2))
    entrees.push("-stream_loop", "-1", "-i", f); n1.musique = n++
  }
  if (son.sfx.length) {
    const f = path.join(dossier, "bruitages.wav")
    await writeFile(f, enWav(fabriquerBruitages(son.sfx, duree), 1))
    entrees.push("-i", f); n1.bruitages = n++
  }
  // Voix seule : on ne la retouche pas.
  if (!son.musique && !son.sfx.length) return { entrees, sortie: voix ? ["-map", "1:a", "-c:a", "aac", "-b:a", "192k"] : [] }
  const filtre = melange({ ...n1, duree })!
  return { entrees, sortie: ["-filter_complex", filtre, "-map", "[son]", "-c:a", "aac", "-b:a", "192k"] }
}
