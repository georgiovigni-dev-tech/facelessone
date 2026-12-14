/**
 * Capture et assemblage : les deux étapes qui ne coûtent rien.
 *
 * Appelées directement par le worker, pas par le modèle. L'ancienne version passait par les
 * outils de l'agent ; ce n'est plus nécessaire depuis que le modèle n'écrit qu'une page et
 * ne pilote plus rien.
 */
import { execFile } from "node:child_process"
import { readdir } from "node:fs/promises"
import path from "node:path"

/** Trois minutes à 30 img/s : au-delà, un rendu ne finit jamais. */
export const IMAGES_MAX = 5400
const DELAI_MS = 15 * 60 * 1000

function lancer(programme: string, args: string[], cwd: string, environnementComplet = false) {
  return new Promise<{ sortie: string; erreurs: string }>((resoudre, rejeter) => {
    execFile(programme, args, {
      cwd, timeout: DELAI_MS, maxBuffer: 8 * 1024 * 1024, windowsHide: true,
      env: environnementComplet
        // Chromium a besoin de HOME, LOCALAPPDATA… pour démarrer. On lui retire seulement
        // ce qui n'a rien à faire là : les accès à la base et le secret de session.
        ? { ...process.env, DATABASE_URL: "", DATABASE_URL_UNPOOLED: "", AUTH_SECRET: "" }
        : {
            PATH: process.env.PATH ?? "", SYSTEMROOT: process.env.SYSTEMROOT ?? "",
            TEMP: cwd, TMP: cwd, NODE_ENV: "production",
          },
    }, (erreur: Error | null, sortie: string, erreurs: string) => {
      if (erreur) {
        // On remonte la fin de la sortie d'erreur : c'est là que ffmpeg dit ce qui cloche,
        // et c'est ce texte qu'on renverra au modèle pour qu'il corrige.
        const fin = String(erreurs || sortie).trim().split("\n").slice(-6).join(" · ")
        rejeter(new Error(`${path.basename(programme)} a échoué : ${fin || erreur.message}`))
        return
      }
      resoudre({ sortie: String(sortie), erreurs: String(erreurs) })
    })
  })
}

/** Photographie la page image par image. Rend le nombre d'images réellement écrites. */
export async function capturer(atelier: string, o: {
  page: string; images: number; fps: number; largeur: number; hauteur: number; sortie?: string
}) {
  const images = Math.min(Math.max(Math.round(o.images), 1), IMAGES_MAX)
  const sortie = o.sortie ?? "images"
  const script = path.join(import.meta.dirname, "capturer.mjs")

  const r = await lancer("node", [
    script, atelier, o.page, String(images), String(o.fps),
    String(o.largeur), String(o.hauteur), sortie,
  ], atelier, true)

  const fichiers = (await readdir(path.join(atelier, sortie)).catch(() => []))
    .filter((f) => /\.jpe?g$/i.test(f))
  if (fichiers.length < images) {
    throw new Error(`capture incomplète : ${fichiers.length} images sur ${images} attendues`)
  }
  return { images: fichiers.length, resume: r.sortie.trim().split("\n").at(-1) ?? `${fichiers.length} images capturées.` }
}

/**
 * Assemble les images en mp4 lisible partout.
 *
 * `yuv420p` et `+faststart` ne sont pas décoratifs : sans le premier, Safari et les
 * téléphones refusent la vidéo ; sans le second, la lecture ne démarre qu'une fois le
 * fichier entièrement téléchargé.
 */
export async function assembler(atelier: string, o: {
  fps: number; sortie?: string; images?: string; audio?: string
}) {
  const sortie = o.sortie ?? "final.mp4"
  const args = [
    "-nostdin", "-hide_banner", "-y",
    "-framerate", String(o.fps),
    "-i", path.join(o.images ?? "images", "img-%05d.jpg"),
    ...(o.audio ? ["-i", o.audio, "-c:a", "aac", "-b:a", "192k", "-shortest"] : []),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    sortie,
  ]
  const r = await lancer("ffmpeg", args, atelier)
  const duree = await mesurer(atelier, sortie)
  return { resume: `mp4 assemblé : ${duree.duree.toFixed(1)} s, ${duree.largeur}x${duree.hauteur}.`, ...duree, brut: r.erreurs }
}

/** Ce que le fichier contient vraiment, d'après ffprobe — pas d'après ce qu'on espérait. */
export async function mesurer(atelier: string, fichier: string) {
  const r = await lancer("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height,nb_frames:format=duration",
    "-of", "default=nw=1", fichier,
  ], atelier)
  const lire = (cle: string) => Number(new RegExp(`${cle}=([\\d.]+)`).exec(r.sortie)?.[1] ?? 0)
  return { largeur: lire("width"), hauteur: lire("height"), images: lire("nb_frames"), duree: lire("duration") }
}
