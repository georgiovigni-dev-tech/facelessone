"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Copy, Loader2, Mic, Play, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Creation } from "@/lib/studio"
import type { VideoLecture } from "./lecteur-video"

export function demandeAgent(c: Pick<Creation, "dossier" | "format">, chaine: string) {
  return `On travaille sur le projet ${c.dossier} (chaîne ${chaine}${c.format ? `, format ${c.format.nom}` : ""}).`
}

/** Une création en cours ou terminée, telle qu'on la voit grandir dans le studio. */
export function CarteCreation({ c, chaine, grande = false, compacte = false, onLire, onSupprimer, suppression = false }: { c: Creation; chaine: string; grande?: boolean; compacte?: boolean; onLire?: () => void; onSupprimer?: () => void; suppression?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [copie, setCopie] = useState(false)
  const pct = c.etapes.length ? Math.round((100 * c.faites) / c.etapes.length) : 0
  const rendu = c.rendu ? Math.floor((100 * c.rendu.fait) / Math.max(1, c.rendu.total)) : null
  const fond = c.rendu?.image ?? c.format?.image

  // Studio : comme Google Flow, l'image et le titre, rien d'autre.
  if (compacte) {
    return (
      <article className="group">
        <div className={cn("relative aspect-[9/16] overflow-hidden rounded-2xl bg-muted", c.video && onLire && "cursor-pointer")}
          onClick={() => c.video && onLire?.()}
          onMouseEnter={() => video.current?.play().catch(() => {})}
          onMouseLeave={() => { if (video.current) { video.current.pause(); video.current.currentTime = 3 } }}>
          {c.video ? (
            <video ref={video} src={`${c.video}#t=3`} muted loop playsInline preload="metadata" className="size-full object-cover" aria-label={`Vidéo : ${c.titre}`} />
          ) : fond ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fond} alt="" width={270} height={480} loading="lazy" className="size-full object-cover opacity-50" />
          ) : null}
          {!c.video && rendu !== null ? <span className="absolute top-2.5 right-2.5 rounded-full bg-black/70 px-2.5 py-1 text-[13px] font-semibold tabular-nums text-white">{rendu} %</span> : null}
        </div>
        <p className="mt-2 truncate text-[13px] text-foreground/70" title={c.titre}>{c.titre}</p>
      </article>
    )
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.35)]">
      <div
        className={cn("relative overflow-hidden bg-[#111]", grande ? "aspect-video" : "aspect-[4/3]", c.video && onLire && "cursor-pointer")}
        onClick={() => c.video && onLire?.()}
        onMouseEnter={() => video.current?.play().catch(() => {})}
        onMouseLeave={() => { if (video.current) { video.current.pause(); video.current.currentTime = 3 } }}
      >
        {c.video ? (
          <video ref={video} src={`${c.video}#t=3`} muted loop playsInline preload="metadata"
            className="size-full object-cover" aria-label={`Vidéo : ${c.titre}`} />
        ) : fond ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fond} alt={c.rendu?.image ? `Dernière image rendue de « ${c.titre} »` : `Aperçu du format ${c.format?.nom}`} width={640} height={480} loading="lazy"
            className={cn("size-full object-cover", !c.rendu?.image && "opacity-55 saturate-50")} />
        ) : null}

        <span className="absolute top-3 left-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[10.5px] tracking-widest text-white uppercase backdrop-blur">
          {c.format?.etiquette ?? c.format?.nom ?? "Vidéo"}
        </span>
        {c.reglages.duree ? <span className="absolute top-3 right-3 rounded-md bg-black/55 px-2 py-1 text-xs font-medium text-white backdrop-blur">{c.reglages.duree}</span> : null}

        {c.video ? (
          <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-white/90 text-foreground shadow transition-opacity group-hover:opacity-0"><Play className="size-4 fill-current" /></span>
        ) : rendu !== null ? (
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/65 p-3 text-white backdrop-blur">
            <p className="flex items-center gap-2 text-sm font-medium"><span className="size-2 animate-pulse rounded-full bg-brand" /> Rendu en cours · {rendu} %</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-brand transition-[width] duration-700" style={{ width: `${rendu}%` }} /></div>
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-medium shadow">
              {!c.etapes.length ? "Format à choisir" : c.suivante ? `Prochaine étape : ${c.suivante}` : "Prête"}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-[-0.01em]">{c.titre}</h3>
        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
          {[c.reglages.style, c.reglages.voix && `voix ${c.reglages.voix.toLowerCase()}`].filter(Boolean).join(" · ") || c.dossier}
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: c.format?.couleur ?? "var(--brand)" }} />
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">{c.faites}/{c.etapes.length}</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
          <ImporterVoix c={c} />
          <button
            type="button"
            onClick={() => { navigator.clipboard.writeText(demandeAgent(c, chaine)); setCopie(true); setTimeout(() => setCopie(false), 1600) }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium hover:bg-muted"
          >
            {copie ? <><Check className="size-3.5" /> Copiée</> : <><Copy className="size-3.5" /> Demande pour l&apos;agent</>}
          </button>
          {onSupprimer ? (
            <button type="button" onClick={onSupprimer} disabled={suppression}
              aria-label={`Supprimer ${c.titre}`} title="Supprimer définitivement"
              className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-60">
              {suppression ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}

/** Une création terminée, prête pour le lecteur plein écran. */
export function versLecture(c: Creation): VideoLecture {
  return {
    url: c.video!, titre: c.titre, fichier: `${c.dossier}.mp4`, format: c.format?.nom, couleur: c.format?.couleur, vertical: c.vertical,
    infos: [c.reglages.style, c.reglages.voix && `Voix ${c.reglages.voix.toLowerCase()}`, c.reglages.texte && `Texte : ${c.reglages.texte.toLowerCase()}`].filter(Boolean) as string[],
    etapes: c.etapes.map((e) => ({ nom: e.nom, fait: e.fait })),
  }
}

/**
 * Import de la voix off d'un projet, y compris d'un projet créé par l'agent. Faceless One ne
 * fabrique pas de voix : l'utilisateur la génère où il veut (l'agent lui donne le prompt), puis
 * l'importe ici. Un clic sur « Voix reçue » la remplace.
 */
function ImporterVoix({ c }: { c: Pick<Creation, "dossier" | "voix"> }) {
  const router = useRouter()
  const [etat, setEtat] = useState<"repos" | "envoi" | "erreur">("repos")
  const [erreur, setErreur] = useState("")
  const [alerte, setAlerte] = useState<string | null>(null)
  async function envoyer(fichier: File | undefined) {
    if (!fichier) return
    setEtat("envoi"); setAlerte(null)
    const r = await fetch(`/api/projets/${c.dossier}/voix?nom=${encodeURIComponent(fichier.name)}`, { method: "POST", body: fichier }).catch(() => null)
    const j = await r?.json().catch(() => null) as { erreur?: string; alerte?: string | null } | null
    if (r?.ok) { setEtat("repos"); setAlerte(j?.alerte ?? null); router.refresh(); return }
    setErreur(j?.erreur ?? "Envoi impossible, réessayez.")
    setEtat("erreur")
  }
  return (
    <div className="grid min-w-0 gap-1.5">
    <label title={etat === "erreur" ? erreur : c.voix ? "Remplacer la voix off" : "Importer la voix off (MP3)"}
      className={cn("inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs hover:bg-muted",
        etat === "erreur" ? "text-destructive" : c.voix ? "text-foreground" : "font-medium text-foreground")}>
      {etat === "envoi" ? <Loader2 className="size-3.5 animate-spin" /> : <Mic className="size-3.5" />}
      <span className="truncate">
        {etat === "envoi" ? "Envoi de la voix…" : etat === "erreur" ? erreur
          : c.voix ? `Voix reçue${c.voix.duree ? ` · ${Math.round(c.voix.duree)} s` : ""}` : "Importer la voix"}
      </span>
      <input type="file" accept="audio/*" hidden disabled={etat === "envoi"} onChange={(e) => { envoyer(e.target.files?.[0]); e.target.value = "" }} />
    </label>
    {alerte ? (
      <p role="alert" className="px-2 text-xs text-destructive">
        {alerte} <a href="/tarifs" className="font-medium underline underline-offset-4">Recharger</a>
      </p>
    ) : null}
    </div>
  )
}
