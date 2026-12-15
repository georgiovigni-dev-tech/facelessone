import { jetonValide } from "@/lib/rendu-serveur/outils"
import { echouer, finaliser, lireRendu, signaler } from "@/lib/rendu-serveur/finir"
import { reglagesR2 } from "@/lib/r2"

export const maxDuration = 60

/**
 * Retour de la Sandbox (méthode de secours) : elle a déposé la vidéo sur R2 elle-même,
 * ou elle dit pourquoi elle n'a pas pu.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({})) as { rendu?: string; jeton?: string; ok?: boolean; taille?: number; erreur?: string; etape?: string }
  if (!jetonValide(b.rendu, b.jeton)) return Response.json({ erreur: "Jeton invalide" }, { status: 403 })
  const r = await lireRendu(b.rendu!)
  if (!r?.scene) return Response.json({ erreur: "Scène introuvable" }, { status: 404 })

  // Simple nouvelle d'avancement (« images faites », « encodage »…).
  if (b.etape && b.ok === undefined) {
    const { avancerRendu } = await import("@/lib/rendus")
    await avancerRendu(r.compteId, r.id, { lignes: [{ texte: b.etape.slice(0, 300) }] })
    return Response.json({ recu: true })
  }

  // C'est fini, dans un sens ou dans l'autre : la machine n'a plus rien à faire.
  const { arreterSandbox } = await import("@/lib/rendu-serveur/sandbox")
  await arreterSandbox(r.prisPar)

  if (!b.ok) {
    await signaler(r.id, r.compteId, "Sandbox en échec", b.erreur ?? "sans détail", "erreur")
    await echouer(r.id, `Les deux méthodes ont échoué. Sandbox : ${b.erreur ?? "sans détail"}`)
    return Response.json({ recu: true })
  }
  const r2 = await reglagesR2()
  if (!r2.ok) {
    await echouer(r.id, `R2 non configuré : ${r2.manque.join(", ")}`)
    return Response.json({ recu: true })
  }
  const cle = `${r.scene.dossier}/${r.scene.fichier}`
  const url = `${r2.r2.urlPublique}/${cle.split("/").map(encodeURIComponent).join("/")}`
  await finaliser(r.id, { cle, url, taille: b.taille ?? null, duree: r.scene.duree })
  return Response.json({ recu: true })
}
