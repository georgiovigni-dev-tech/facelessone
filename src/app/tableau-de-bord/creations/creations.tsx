"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { useDirect } from "@/lib/use-direct"
import { Loader2, Play, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Creation } from "@/lib/studio"
import { CarteCreation, versLecture } from "../carte-creation"
import { LecteurVideo, type VideoLecture } from "../lecteur-video"
import { supprimerVideo } from "./actions"

type Video = { id: string; titre: string; fichier: string; url: string | null; credits: number | null; dureeS: number | null; vertical: boolean; statut: string; exemple: boolean; creeLe: string; format: { nom: string; couleur: string | null } | null }

const duree = (s: number | null) => (s == null ? "" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`)

const versLectureVideo = (v: Video & { url: string }): VideoLecture => ({ url: v.url, titre: v.titre, fichier: v.fichier, format: v.format?.nom, couleur: v.format?.couleur, duree: v.dureeS, vertical: v.vertical, infos: v.exemple ? ["Vidéo d’exemple du format"] : [] })

export function Creations({ chaine, creations, videos }: { chaine: string; creations: Creation[]; videos: Video[] }) {
  const [vue, setVue] = useState<"projets" | "videos">("projets")
  const [lecture, setLecture] = useState<{ liste: VideoLecture[]; index: number } | null>(null)
  const [filtre, setFiltre] = useState<"tout" | "cours" | "finies">("tout")
  const [categorie, setCategorie] = useState<string | null>(null)
  // Les vidéos effacées disparaissent tout de suite, sans attendre le rechargement : sinon
  // on clique, rien ne bouge pendant une seconde, et on reclique.
  const [effacees, setEffacees] = useState<string[]>([])
  const [efface, setEfface] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  function effacer(v: Video) {
    if (!confirm(`Supprimer définitivement « ${v.titre} » ?

La vidéo sera retirée de Mes créations ET effacée de Cloudflare. C'est sans retour.`)) return
    setEfface(v.id)
    setErreur(null)
    demarrer(async () => {
      const r = await supprimerVideo(v.id)
      setEfface(null)
      if (r.erreur) setErreur(r.erreur)
      else setEffacees((x) => [...x, v.id])
    })
  }
  const categories = [...new Set([...creations.map((c) => c.format?.nom), ...videos.map((v) => v.format?.nom)].filter(Boolean) as string[])]
  const memeCategorie = (nom?: string | null) => !categorie || nom === categorie

  useDirect(4000, !!lecture)

  const liste = creations.filter((c) => memeCategorie(c.format?.nom) && (filtre === "tout" || (filtre === "cours" ? !c.video : !!c.video)))
  const lesVideos = videos.filter((v) => memeCategorie(v.format?.nom) && !effacees.includes(v.id))
  // Seules les vidéos gardées se lisent ; celles livrées à l'agent n'ont plus que leur fiche.
  const lisibles = lesVideos.filter((v): v is Video & { url: string } => !!v.url)

  return (
    <div className="mx-auto max-w-[1680px] p-4">
      <div className="rounded-3xl border bg-background p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">{chaine}</p>
            <h1 className="mt-2 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1] font-semibold tracking-[-0.055em]">Mes <span className="text-brand">créations</span></h1>
          </div>
          <Link href="/tableau-de-bord/creer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-[0_3px_0_0_oklch(0.5_0.2_33)]"><Plus className="size-4" /> Nouvelle vidéo</Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {([["projets", `Projets · ${creations.length}`], ["videos", `Vidéos · ${videos.length - effacees.length}`]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setVue(k)} className={cn("rounded-lg px-4 py-2 text-sm font-medium transition", vue === k ? "bg-card shadow-sm" : "text-foreground/55 hover:text-foreground")}>{l}</button>
            ))}
          </div>
          {vue === "projets" ? (
            <div className="flex gap-1">
              {([["tout", "Tout"], ["cours", "En cours"], ["finies", "Terminées"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setFiltre(k)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium", filtre === k ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>{l}</button>
              ))}
            </div>
          ) : null}
          <span className="ml-auto inline-flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2 animate-pulse rounded-full bg-emerald-500" /> Mis à jour en direct</span>
        </div>

        {categories.length > 1 ? (
          <div role="group" aria-label="Catégorie" className="mt-4 flex flex-wrap gap-1.5">
            {[null, ...categories].map((k) => (
              <button key={k ?? "toutes"} onClick={() => setCategorie(k)} aria-pressed={categorie === k}
                className={cn("rounded-xl px-3.5 py-2 text-sm font-medium transition", categorie === k ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70 hover:text-foreground")}>
                {k ?? "Toutes les catégories"}
              </button>
            ))}
          </div>
        ) : null}

        {erreur ? (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{erreur}</p>
        ) : null}

        {vue === "projets" ? (
          liste.length ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {liste.map((c) => {
                const finies = liste.filter((x) => x.video)
                return <CarteCreation key={c.id} c={c} chaine={chaine} onLire={() => setLecture({ liste: finies.map(versLecture), index: finies.indexOf(c) })} />
              })}
            </div>
          ) : <p className="mt-10 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Rien ici pour l&apos;instant. <Link href="/tableau-de-bord/creer" className="font-medium text-foreground underline underline-offset-4">Crée ta première vidéo</Link>.</p>
        ) : (
          <div className="mt-6 columns-1 gap-4 sm:columns-2 xl:columns-3 2xl:columns-4">
            {lesVideos.map((v) => !v.url ? (
              <div key={v.id} className="mb-4 w-full break-inside-avoid rounded-2xl border bg-card p-5 text-left">
                <p className="line-clamp-2 text-sm font-semibold">{v.titre}</p>
                <p className="mt-1 text-xs text-muted-foreground">{[v.format?.nom, duree(v.dureeS), v.credits != null && `${v.credits} crédits`, new Date(v.creeLe).toLocaleDateString("fr-FR")].filter(Boolean).join(" · ")}</p>
                <p className="mt-3 text-xs text-muted-foreground">Livrée à votre agent. Faceless One ne garde pas cette vidéo.</p>
              </div>
            ) : (
              <div key={v.id} className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-[#111] text-left">
                <button type="button" onClick={() => setLecture({ liste: lisibles.map(versLectureVideo), index: lisibles.findIndex((x) => x.id === v.id) })} className="block w-full text-left" aria-label={`Lire ${v.titre}`}>
                  <video src={`${v.url}#t=3`} muted playsInline preload="metadata" className={cn("w-full object-cover", v.vertical ? "aspect-[9/16]" : "aspect-video")}
                    onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 3 }} aria-hidden="true" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-12 text-white">
                    <p className="line-clamp-2 text-sm font-semibold">{v.titre}</p>
                    <p className="mt-1 text-xs text-white/70">{[v.format?.nom, duree(v.dureeS), v.exemple && "exemple"].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-foreground shadow transition-opacity group-hover:opacity-0"><Play className="size-4 fill-current" /></span>
                </button>
                {/* Discret tant qu'on ne survole pas : effacer n'est pas l'action principale. */}
                <button type="button" onClick={() => effacer(v)} disabled={enCours && efface === v.id}
                  aria-label={`Supprimer ${v.titre}`} title="Supprimer définitivement"
                  className="absolute top-3 left-3 grid size-9 place-items-center rounded-full bg-black/60 text-white opacity-0 transition hover:bg-destructive focus-visible:opacity-100 group-hover:opacity-100 disabled:opacity-60">
                  {enCours && efface === v.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {lecture ? <LecteurVideo liste={lecture.liste} index={lecture.index} onChange={(i) => setLecture({ ...lecture, index: i })} onFermer={() => setLecture(null)} /> : null}
    </div>
  )
}
