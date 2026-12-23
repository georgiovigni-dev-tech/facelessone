"use client"

import Link from "next/link"
import { useActionState, useEffect, useMemo, useRef, useState } from "react"
import { RendusDirect } from "./rendus-direct"
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, Check, ChevronDown, Copy, FolderClock, Loader2, Mic, Palette, Pencil, Search, Settings2, Sparkles, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { ORIENTATIONS, plateforme, type Reseau } from "@/lib/reseaux"
import type { Creation, FormatStudio } from "@/lib/studio"
import type { StyleLemo } from "@/lib/styles-lemo"
import { accepteStyle, formatPourStyle } from "./style-seul"
import type { PromptFormat } from "@/lib/atelier"
import type { ModeleStudio } from "@/lib/modeles"
import { creerVideo, type EtatCreation } from "../actions"
import { CarteCreation, versLecture } from "../carte-creation"
import { LecteurVideo } from "../lecteur-video"
import { useDirect } from "@/lib/use-direct"
import { VideoVitrine } from "@/components/landing/video-vitrine"
import { APERCUS_FORMATS } from "@/lib/apercus-formats"

type Chaine = { slug: string; nom: string; exemple: string | null; couleurs: string[]; reseaux: Reseau[] }

/* ---------------- Sélecteur de format (grande grille) ---------------- */

/** Le cadre partagé par les deux vues : le choix du format et celui du style. */
function Fenetre({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onFermer()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [onFermer])
  return (
    <div role="dialog" aria-modal="true" aria-label={titre} className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:p-10" onClick={onFermer}>
      <div className="w-full max-w-6xl rounded-2xl bg-card p-6 shadow-2xl sm:p-8" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

function SelecteurFormat({ formats, actuel, onChoisir, onStyles, onFermer, nombreStyles, onPartirStyle, nombreStylesSeuls = 0 }: {
  formats: FormatStudio[]; actuel: string; onChoisir: (s: string) => void; onStyles: () => void; onFermer: () => void
  /** Ouvre la liste des styles sans format : absent si aucun format de la chaîne n'en porte. */
  onPartirStyle?: () => void; nombreStylesSeuls?: number
  /** Combien de styles ce format accepte. À zéro, on ne propose pas le choix. */
  nombreStyles: number
}) {
  return (
    <>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[17px] leading-6">Choisissez un format</h2>
            <p className="mt-1 text-muted-foreground">Chaque format a son style, sa voix et ses règles. Ils ne se mélangent jamais.</p>
          </div>
          <button onClick={onFermer} aria-label="Fermer" className="grid size-10 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        {onPartirStyle ? (
          <button type="button" onClick={onPartirStyle}
            className="mt-6 flex w-full min-w-0 items-center gap-3 rounded-2xl border bg-muted/50 p-4 text-left transition hover:border-foreground/40">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background"><Palette className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Ou partez d&apos;un style</span>
              <span className="block text-sm text-muted-foreground">Choisissez l&apos;allure des images parmi {nombreStylesSeuls} styles, puis écrivez votre sujet. Le format est choisi pour vous.</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        ) : null}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {formats.map((f) => (
            <button key={f.slug} onClick={() => onChoisir(f.slug)}
              className={cn("group overflow-hidden rounded-2xl border bg-card text-left transition hover:border-[#c4c4c4] hover:bg-white", f.slug === actuel && "ring-2 ring-brand ring-offset-2 ring-offset-background")}>
              <div className="relative aspect-video overflow-hidden bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {f.image ? <img src={f.image} alt={`Exemple du format ${f.nom}`} width={480} height={270} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /> : null}
                {/* Aperçu vidéo par-dessus l'image : tant qu'il n'est pas chargé (ou s'il manque), l'image reste visible. */}
                {APERCUS_FORMATS.has(f.slug) ? <div className="absolute inset-0"><VideoVitrine nom={`formats/${f.slug}`} alt={`Aperçu du format ${f.nom}`} /></div> : null}
                <span className="absolute bottom-3 left-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[10.5px] tracking-widest text-white uppercase backdrop-blur">{f.etiquette ?? f.type}</span>
                {f.slug === actuel ? <span className="absolute top-3 right-3 grid size-7 place-items-center rounded-full bg-brand text-white"><Check className="size-4" /></span> : null}
              </div>
              <div className="p-4">
                <p className="font-semibold">{f.nom}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{f.court ?? f.accroche}</p>
                <p className="mt-3 font-mono text-[11px] text-foreground/60">{f.technique}</p>
              </div>
            </button>
          ))}
        </div>
        {/* Le style vient APRÈS le format, et sous lui : le format dit quoi raconter et
            comment la vidéo est montée, le style dit seulement à quoi les images ressemblent.
            Les formats qui partent de vraies images n'en acceptent qu'une poignée, parfois aucun. */}
        {nombreStyles ? (
        <div className="mt-8 border-t pt-6">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Et ensuite, si vous voulez</p>
          <button type="button" onClick={onStyles}
            className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed p-4 text-left transition hover:border-foreground/40 hover:bg-muted/50">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background"><Palette className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Choisir le style des images</span>
              <span className="block text-sm text-muted-foreground">
                {nombreStyles} styles pour ce format. Le style ne remplace pas le format : il change l&apos;allure
                des images, jamais le propos, la durée ni le montage.
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </div>
        ) : null}
    </>
  )
}


/* ---------------- Sélecteur de style des images (les 99) ---------------- */

/** Ce qu'on écrit dans les options de la vidéo : le nom lu par l'utilisateur, l'identifiant lu par l'agent. */
export const libelleStyle = (s: StyleLemo) => `${s.nom} (${s.slug})`

function SelecteurStyle({ styles, familles, actuel, onChoisir, onRetirer, onRetour, nomFormat }: {
  styles: StyleLemo[]; familles: { nom: string; nombre: number }[]; actuel: string
  onChoisir: (s: StyleLemo) => void
  /** Revenir au rendu d'origine du format. Absent quand aucun style n'est posé. */
  onRetirer?: () => void
  onRetour: () => void; nomFormat?: string
}) {
  const [recherche, setRecherche] = useState("")
  const [famille, setFamille] = useState<string | null>(null)
  const carteActive = useRef<HTMLButtonElement>(null)
  // À l'ouverture, on amène le style déjà choisi sous les yeux : sur des dizaines de cartes, le
  // retrouver à la main est pénible. On ne le refait pas quand on filtre ensuite.
  useEffect(() => { carteActive.current?.scrollIntoView({ block: "center" }) }, [])
  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return styles.filter((s) =>
      (!famille || s.famille === famille)
      && (!q || s.nom.toLowerCase().includes(q) || s.nomEn.toLowerCase().includes(q)
        || s.slug.includes(q) || s.famille.toLowerCase().includes(q) || s.ligne.toLowerCase().includes(q)),
    )
  }, [styles, recherche, famille])

  return (
    <>
      <div className="flex items-start gap-3">
        <button onClick={onRetour} aria-label="Revenir aux formats" className="mt-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="size-5" /></button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-6">Le style des images</h2>
          <p className="mt-1 text-muted-foreground">
            {styles.length} styles{nomFormat ? ` du format « ${nomFormat} »` : ""}. Le style décide de l&apos;allure des
            images ; le format garde ses règles, sa durée et son montage.
          </p>
        </div>
        {onRetirer ? (
          <button type="button" onClick={onRetirer}
            className="mt-1 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium hover:bg-muted">
            <X className="size-4" /> Retirer le style
          </button>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-80">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)}
            placeholder="Chercher un style, une famille…" aria-label="Chercher un style"
            className="h-11 w-full rounded-xl border bg-card pr-3 pl-9 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">{visibles.length} style{visibles.length > 1 ? "s" : ""}</p>
      </div>

      <div className="mt-4 overflow-x-auto [scrollbar-width:none]">
        <div className="flex w-max gap-2 pb-1">
          <button type="button" onClick={() => setFamille(null)}
            className={cn("h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
              famille === null ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>Toutes</button>
          {familles.map((x) => (
            <button key={x.nom} type="button" onClick={() => setFamille(famille === x.nom ? null : x.nom)}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap",
                famille === x.nom ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
              {x.nom}<span className="text-xs opacity-60 tabular-nums">{x.nombre}</span>
            </button>
          ))}
        </div>
      </div>

      {visibles.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibles.map((s) => {
            const actif = libelleStyle(s) === actuel
            return (
              <button key={s.slug} ref={actif ? carteActive : undefined} onClick={() => onChoisir(s)}
                className={cn("group overflow-hidden rounded-2xl border bg-card text-left transition hover:border-[#c4c4c4] hover:bg-white", actif && "ring-2 ring-brand ring-offset-2 ring-offset-background")}>
                <div className="relative aspect-video overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.apercu} alt={`Image du style ${s.nom}`} width={1280} height={720} loading="lazy" decoding="async"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  {actif ? <span className="absolute top-3 right-3 grid size-7 place-items-center rounded-full bg-brand text-white"><Check className="size-4" /></span> : null}
                </div>
                <div className="p-4">
                  <p className="text-[15px] leading-tight font-semibold">{s.nom}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{s.famille}</p>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-foreground/70">{s.ligne}</p>
                </div>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-muted-foreground">Aucun style ne correspond.</p>
      )}
    </>
  )
}

/* ---------------- Petits éléments du panneau ---------------- */

function Segments({ options, valeur, onChange, nom }: { options: string[]; valeur: string; onChange: (v: string) => void; nom: string }) {
  return (
    <div role="radiogroup" aria-label={nom} className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-1.5">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === valeur} onClick={() => onChange(o)}
          className={cn("h-8 min-w-0 truncate rounded-lg border px-2 text-[13px] font-medium whitespace-nowrap transition-colors", o === valeur ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background text-muted-foreground hover:text-foreground")}>
          {o}
        </button>
      ))}
    </div>
  )
}

/**
 * La durée de la vidéo : une de celles du format, une durée libre (« Autre »), ou aucune
 * (« Selon la voix ») : la vidéo dure alors comme la voix off. La durée choisie fait loi au rendu ;
 * dans tous les cas, la facture suit la durée réelle de la vidéo livrée.
 */
function ChoixDuree({ options, valeur, onChange }: { options: string[]; valeur: string; onChange: (v: string) => void }) {
  const libre = valeur !== "" && !options.includes(valeur)
  const [mode, setMode] = useState<"format" | "libre" | "voix">(valeur === "" ? "voix" : libre ? "libre" : "format")
  const lu = /(\d+)\s*min(?:\s*(\d+)\s*s)?/.exec(valeur)
  const [min, setMin] = useState(lu?.[1] ?? "1")
  const [sec, setSec] = useState(lu?.[2] ?? "0")
  const valeurLibre = (m: string, s: string) => {
    const mm = Math.max(0, Math.min(15, parseInt(m) || 0)), ss = Math.max(0, Math.min(59, parseInt(s) || 0))
    return mm || ss ? `${mm} min${ss ? ` ${ss} s` : ""}` : ""
  }
  const segments = [...options, "Autre", "Selon la voix"]
  const actif = mode === "voix" ? "Selon la voix" : mode === "libre" ? "Autre" : valeur
  return (
    <div className="grid gap-2">
      <Segments nom="Durée" options={segments} valeur={actif} onChange={(o) => {
        if (o === "Selon la voix") { setMode("voix"); onChange("") }
        else if (o === "Autre") { setMode("libre"); onChange(valeurLibre(min, sec)) }
        else { setMode("format"); onChange(o) }
      }} />
      {mode === "libre" ? (
        <div className="flex items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="number" inputMode="numeric" min={0} max={15} value={min} aria-label="Minutes"
              onChange={(e) => { setMin(e.target.value); onChange(valeurLibre(e.target.value, sec)) }}
              className="h-10 w-16 rounded-xl border bg-card px-3 tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/40" /> min
          </label>
          <label className="flex items-center gap-1.5">
            <input type="number" inputMode="numeric" min={0} max={59} value={sec} aria-label="Secondes"
              onChange={(e) => { setSec(e.target.value); onChange(valeurLibre(min, e.target.value)) }}
              className="h-10 w-16 rounded-xl border bg-card px-3 tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/40" /> s
          </label>
        </div>
      ) : null}
      {mode === "voix" ? <p className="text-xs text-muted-foreground">La vidéo durera exactement comme votre voix off. Vous payez la durée réelle, en crédits, à la fin.</p> : null}
      {mode === "libre" ? <p className="text-xs text-muted-foreground">La vidéo fera exactement cette durée (15 min au plus). Vous payez la durée réelle, en crédits, à la fin.</p> : null}
    </div>
  )
}

function Choix({ id, label, options, valeur, onChange }: { id: string; label: string; options: string[]; valeur: string; onChange: (v: string) => void }) {
  if (!options.length) return null
  return (
    <label htmlFor={id} className="grid gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <select id={id} name={id} value={valeur} onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border bg-card bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23777%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[position:right_12px_center] bg-no-repeat px-3 pr-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  )
}

/* ---------------- Voix off (glisser-déposer) ---------------- */

function ZoneVoix({ fichier, onFichier, requise, auto }: { fichier: File | null; onFichier: (f: File | null) => void; requise?: boolean; auto?: boolean }) {
  const entree = useRef<HTMLInputElement>(null)
  const [survol, setSurvol] = useState(false)
  return (
    <div
      role="button" tabIndex={0} aria-label="Ajouter la voix off"
      onClick={() => entree.current?.click()} onKeyDown={(e) => e.key === "Enter" && entree.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
      onDrop={(e) => { e.preventDefault(); setSurvol(false); const x = e.dataTransfer.files[0]; if (x?.type.startsWith("audio")) onFichier(x) }}
      className={cn("relative flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed p-3 transition", survol ? "border-brand bg-brand/5" : "border-border hover:bg-muted/60", fichier && "border-solid border-foreground/20 bg-card")}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">{fichier ? <Check className="size-4 text-emerald-600" /> : <Mic className="size-4" />}</span>
      <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{fichier ? fichier.name : <>Voix off{auto ? <span className="font-normal text-muted-foreground"> · créée pour vous, ou la vôtre</span> : requise ? null : <span className="font-normal text-muted-foreground"> · facultatif</span>}</>}</p>
      {fichier ? (
        <button type="button" aria-label="Retirer la voix off" onClick={(e) => { e.stopPropagation(); onFichier(null) }}
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
      ) : null}
      <input ref={entree} type="file" accept="audio/*" hidden onChange={(e) => { onFichier(e.target.files?.[0] ?? null); e.target.value = "" }} />
    </div>
  )
}

/* ---------------- Onglet « Avec ChatGPT » ---------------- */

/** Une catégorie sans voix (ex. motivation) le dit dans ses consignes. */
const voixRequise = (p?: PromptFormat) => !!p && !p.apres.some((a) => /pas de voix/i.test(a))

function AvecChatGPT({ prompt, format, titre, setTitre, reponse, setReponse, fichierVoix, setFichierVoix, voixAuto, style, onStyle, onRetirerStyle }: {
  prompt?: PromptFormat; format: FormatStudio; style?: StyleLemo; onStyle: () => void; onRetirerStyle: () => void
  titre: string; setTitre: (t: string) => void
  reponse: string; setReponse: (t: string) => void
  fichierVoix: File | null; setFichierVoix: (f: File | null) => void; voixAuto?: boolean
}) {
  const [sujet, setSujet] = useState("")
  const [copie, setCopie] = useState<string | null>(null)
  const [voir, setVoir] = useState<string | null>(null)
  const [titreTouche, setTitreTouche] = useState(false)
  if (!prompt) {
    return <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">Pas de prompt ChatGPT pour le format {format.nom}. Décrivez simplement votre vidéo dans l&apos;onglet « Créer une vidéo ».</p>
  }
  const avecVoix = voixRequise(prompt)
  // Les consignes d'origine renvoient au bouton de l'ancien studio : on garde ce qui se fait hors d'ici.
  const consignes = prompt.apres.filter((a) => !/colle ci-dessous|pas de voix/i.test(a) && !(voixAuto && /elevenlabs/i.test(a)))
  const n = prompt.etapes.length
  return (
    <div className="grid gap-4">
      {/* Sans style choisi, ChatGPT ne sait pas pour quel rendu il cherche des idées. */}
      {format.bibliothequeStyles && !style ? (
        <button type="button" onClick={onStyle}
          className="flex items-center gap-3 rounded-2xl border border-dashed p-4 text-left transition hover:bg-muted/50">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background"><Palette className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold">Choisissez d&apos;abord le style</span>
            <span className="block text-xs text-muted-foreground">ChatGPT proposera des sujets faits pour ce rendu-là.</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : null}
      {style ? (
        <p className="rounded-2xl border bg-card p-3 text-xs text-muted-foreground">
          Les prompts ci-dessous sont écrits pour le style <span className="font-semibold text-foreground">{style.nom}</span>.
          <button type="button" onClick={onStyle} className="ml-1 underline underline-offset-2 hover:text-foreground">Changer</button>
          <span aria-hidden className="mx-1">·</span>
          <button type="button" onClick={onRetirerStyle} className="underline underline-offset-2 hover:text-foreground">Retirer</button>
        </p>
      ) : null}
      <label className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Votre sujet <span className="font-normal">— laissez vide si vous n&apos;en avez pas encore : l&apos;étape 1 vous en propose</span>
        </span>
        <input value={sujet} placeholder={prompt.etapes.find((e) => e.exemple)?.exemple ?? "Écrivez ici le sujet choisi"}
          onChange={(e) => { setSujet(e.target.value); if (!titreTouche) setTitre(e.target.value) }}
          className="h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
      </label>
      {prompt.etapes.map((e, i) => {
        // [SUJET] vient de la case du haut ; [STYLE] vient du style choisi, pour que ChatGPT
        // propose des idées qui tirent parti de ce rendu-là et pas d'un autre.
        let texte = e.variable ? e.texte.split(`[${e.variable}]`).join(sujet.trim() || "[SUJET]") : e.texte
        if (style) {
          // On donne aussi le film de démo du style : un exemple concret vaut mieux qu'un nom
          // seul pour que ChatGPT comprenne ce que ce rendu sait raconter.
          const fiche = `« ${style.nom} » (nom d'origine : ${style.nomEn}), famille « ${style.famille} ».
`
            + `CE STYLE RACONTE BIEN : ${style.bon}.
`
            + (style.eviter ? `CE STYLE RATE : ${style.eviter}.
` : "")
            + `Pour te donner le ton, voici le film de démonstration de ce style${style.demo ? ` — « ${style.demo} »` : ""} : ${style.ligne}`
          if (texte.includes("[STYLE]")) texte = texte.split("[STYLE]").join(fiche)
          // Les autres formats n'ont pas de [STYLE] dans leur prompt : on ajoute la fiche à la
          // première étape, celle qui cherche les sujets. Le format garde ses règles ; le style
          // ne décide que de l'allure des images.
          else if (i === 0) texte += `

LE STYLE DES IMAGES EST IMPOSÉ : ${fiche}
`
            + `Garde entièrement les règles du format ci-dessus (propos, durée, montage). `
            + `Choisis des sujets que ce style-là sait montrer.`
        }
        return (
          <div key={e.id} className="rounded-2xl border bg-card p-4">
            <p className="text-sm font-semibold"><span className="mr-2 font-mono text-brand">{String(i + 1).padStart(2, "0")}</span>{e.titre}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{e.aide}</p>
            {voir === e.id ? <pre className="mt-3 max-h-56 overflow-y-auto rounded-xl bg-muted p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap">{texte}</pre> : null}
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={!!e.variable && !sujet.trim()}
                onClick={() => { navigator.clipboard.writeText(texte); setCopie(e.id); setTimeout(() => setCopie(null), 1600) }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-40">
                {copie === e.id ? <><Check className="size-3.5" /> Copié</> : <><Copy className="size-3.5" /> Copier le prompt</>}
              </button>
              <button type="button" onClick={() => setVoir(voir === e.id ? null : e.id)} className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                {voir === e.id ? "Masquer" : "Voir le prompt"}
              </button>
            </div>
            {e.variable && !sujet.trim() ? <p className="mt-2 text-[11px] text-muted-foreground">Écrivez d&apos;abord votre sujet dans la case au-dessus.</p> : null}
          </div>
        )
      })}

      <div className="grid gap-3 rounded-2xl border bg-card p-4">
        <p className="text-sm font-semibold"><span className="mr-2 font-mono text-brand">{String(n + 1).padStart(2, "0")}</span>Envoyer</p>
        {consignes.length ? (
          <ol className="grid gap-1 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            {consignes.map((a, i) => <li key={i}>{i + 1}. {a}</li>)}
          </ol>
        ) : null}
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Titre de la vidéo</span>
          <input name="titre" required value={titre} onChange={(e) => { setTitreTouche(true); setTitre(e.target.value) }} placeholder="Ex. : Les six verres du marché"
            className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Réponse complète de ChatGPT</span>
          <textarea name="chatgpt" required value={reponse} onChange={(e) => setReponse(e.target.value)} rows={7}
            placeholder="Collez ici tout ce que ChatGPT vous a répondu (A, B, C)…"
            className="w-full resize-y rounded-xl border bg-background p-3 text-sm leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
          {reponse.trim() ? <span className="text-[11px] text-muted-foreground tabular-nums">{reponse.trim().split(/\s+/).length} mots collés</span> : null}
        </label>
        {avecVoix ? (
          <div className="grid gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{voixAuto ? "Voix off" : "Voix off générée"}</span>
            <ZoneVoix fichier={fichierVoix} onFichier={setFichierVoix} requise auto={voixAuto} />
          </div>
        ) : <p className="text-xs text-muted-foreground">Pas de voix pour cette catégorie : la musique est ajoutée automatiquement.</p>}
      </div>
    </div>
  )
}

/* ---------------- Studio ---------------- */

export function Studio({ chaine, formats, creations: toutes, prompts, formatInitial, styleInitial, ideeInitiale, modele: modeleInitial, couts = {}, rendusServeur = true, voixAuto = false, stylesLemo, famillesLemo }: {
  /** Crédits pour chaque durée proposée ; vide quand la plateforme est gratuite. */
  couts?: Record<string, number>
  /** Rendu par nos serveurs ouvert pour ce compte ? Sinon : l'agent IA de l'utilisateur, via le MCP. */
  rendusServeur?: boolean
  /** Le site crée la voix : le fichier n'est plus demandé. */
  voixAuto?: boolean
  chaine: Chaine; formats: FormatStudio[]; creations: Creation[]; prompts: Record<string, PromptFormat>; formatInitial?: string
  /** Slug d'un style de la bibliothèque : la vidéo part de ce style (lien « Créer dans ce style »). */
  styleInitial?: string
  /** Texte écrit dans la case de l'accueil. */
  ideeInitiale?: string
  modele?: ModeleStudio | null
  stylesLemo: StyleLemo[]; famillesLemo: { nom: string; nombre: number }[]
}) {
  const [slug, setSlug] = useState(formats.some((f) => f.slug === formatInitial) ? formatInitial! : formats[0]?.slug)
  const f = formats.find((x) => x.slug === slug) ?? formats[0]
  // L'historique ne montre que la catégorie choisie : rien ne se mélange.
  const creations = toutes.filter((c) => c.format?.slug === f?.slug)
  const [onglet, setOnglet] = useState<"creer" | "chatgpt">("creer")
  const [vue, setVue] = useState<"historique" | "rendus" | "aide">(creations.length ? "historique" : "aide")
  const [etatRendus, setEtatRendus] = useState({ total: 0, actifs: 0 })
  const [choix, setChoix] = useState<"formats" | "styles" | "style-seul" | null>(null)
  const [reglages, setReglages] = useState(false)
  // Un modèle pré-remplit la durée, le style et la structure ; il s'enlève d'un clic.
  const [modele, setModele] = useState(modeleInitial ?? null)
  const [duree, setDuree] = useState(modeleInitial?.duree && f?.durees.includes(modeleInitial.duree) ? modeleInitial.duree : f?.durees[0] ?? "")
  const [style, setStyle] = useState(() => {
    const depart = stylesLemo.find((x) => x.slug === styleInitial)
    return modeleInitial?.style ?? (depart ? libelleStyle(depart) : f?.styles[0] ?? "")
  })
  const [voix, setVoix] = useState(f?.voix[0] ?? "")
  const [texte, setTexte] = useState(f?.textes[0] ?? "")
  const [titre, setTitre] = useState(ideeInitiale ?? "")
  const [fichierVoix, setFichierVoix] = useState<File | null>(null)
  const [reponse, setReponse] = useState("")
  const [envoi, setEnvoi] = useState<string | null>(null)
  const [demande, setDemande] = useState<string | null>(null)
  const [lecture, setLecture] = useState<number | null>(null)
  // Format de sortie (par défaut celui de la catégorie) et réseaux de publication (ceux de la chaîne).
  const orientationDe = (x?: FormatStudio) => (/^16:9/.test(x?.technique ?? "") ? "horizontal" : /^1:1/.test(x?.technique ?? "") ? "carre" : "vertical")
  const [orientation, setOrientation] = useState(orientationDe(f))
  const reseauxChaine = [...new Set(chaine.reseaux.map((r) => r.plateforme))]
  const [publier, setPublier] = useState<string[]>(reseauxChaine)
  useDirect(4000, lecture !== null)
  const finies = creations.filter((c) => c.video)
  const entree = useRef<HTMLInputElement>(null)
  const prompt = prompts[f?.slug ?? ""]
  const cout = couts[duree] ?? couts[""] ?? 0
  const pret = onglet === "chatgpt"
    ? !!prompt && !!titre.trim() && !!reponse.trim() && (voixAuto || !voixRequise(prompt) || !!fichierVoix)
    : !!titre.trim()
  // Création, puis (si déposée) envoi de la voix off, et on montre la création qui avance en direct.
  const [etat, action, enCours] = useActionState<EtatCreation, FormData>(async (avant, form) => {
    const r = await creerVideo(avant, form)
    if (!r.dossier) return r
    // « Créer la vidéo » : le site fait tout, histoire comprise. L'autre bouton prépare
    // seulement la demande pour l'agent IA de l'utilisateur.
    const auto = form.get("canal") === "site"
    let texte = r.demande ?? ""
    // La voix part avant de copier la demande : l'agent reçoit le chemin et la durée exacts.
    if (fichierVoix) {
      setEnvoi("Envoi de la voix off…")
      const j = await fetch(`/api/projets/${r.dossier}/voix?nom=${encodeURIComponent(fichierVoix.name)}`, { method: "POST", body: fichierVoix })
        .then((x) => x.json()).catch(() => ({ erreur: "Envoi de la voix impossible." }))
      if (!j.erreur && j.fichier) texte += ` ; voix : ${j.fichier}${j.duree ? ` (${Math.floor(j.duree / 60)} min ${String(Math.round(j.duree % 60)).padStart(2, "0")} s)` : ""}`
      setEnvoi(j.erreur ?? j.alerte ?? "Voix off reçue ✔"); setFichierVoix(null)
      if (!j.alerte) setTimeout(() => setEnvoi(null), 4000)
    }
    if (auto) {
      const j = await fetch("/api/rendus", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projet: r.dossier, ...(onglet === "chatgpt" ? { source: reponse } : {}) }) })
        .then((x) => x.json()).catch(() => ({ erreur: "Lancement du rendu impossible. Le projet est créé : relancez-le depuis l'historique." }))
      if (j.erreur) return { ...r, erreur: j.erreur }
      setVue("rendus"); setTitre(""); setReponse("")
      return r
    }
    texte = texte.replace(/\.?$/, ".")
    setDemande(texte); navigator.clipboard.writeText(texte).catch(() => {})
    setVue("historique"); setTitre(""); setReponse("")
    return r
  }, {})

  const choisir = (s: string) => {
    const n = formats.find((x) => x.slug === s)!
    // Un style de la bibliothèque survit au changement de format — sauf si le nouveau format
    // le refuse. Les styles propres à un format, eux, ne veulent rien dire ailleurs.
    const lemo = stylesLemo.find((x) => libelleStyle(x) === style)
    const accepte = !!lemo && (n.stylesAutorises
      ? n.stylesAutorises.includes(lemo.slug)
      : !n.stylesInterdits.includes(lemo.slug))
    const garde = accepte ? style : (n.styles[0] ?? "")
    setModele(null)
    setSlug(s); setOrientation(orientationDe(n)); setVue(toutes.some((c) => c.format?.slug === s) ? "historique" : "aide"); setDuree(n.durees[0] ?? ""); setStyle(garde); setVoix(n.voix[0] ?? ""); setTexte(n.textes[0] ?? ""); setChoix(null)
  }

  /**
   * Le style s'applique au format en cours : le format décide du propos, du montage et de la
   * durée, le style décide de l'allure des images. On ne change donc plus de format ici.
   */
  const choisirStyle = (x: StyleLemo) => {
    setStyle(libelleStyle(x))
    setChoix(null)
  }
  /** Partir d'un style seul : le format qui l'accepte est pris pour vous (« 99 styles » d'abord). */
  const partirDuStyle = (x: StyleLemo) => {
    const porteur = formatPourStyle(formats, x.slug)
    if (!porteur) return
    choisir(porteur.slug)
    setStyle(libelleStyle(x))
    setChoix(null)
  }
  /** Annuler : la vidéo repart sur le rendu d'origine du format. */
  const retirerStyle = () => {
    setStyle(f?.styles[0] ?? "")
    setChoix(null)
  }
  /**
   * Les styles que CE format accepte. Une liste blanche, quand il y en a une, prime : les
   * formats qui partent de vraies images n'ont rien à faire d'une aquarelle. Sinon, les 99
   * moins ceux que ses règles refusent.
   */
  // 99 entrées : filtrer à chaque rendu ne coûte rien, et ça évite une mémoïsation fragile.
  const permis = f?.stylesAutorises ?? null
  const interdits = f?.stylesInterdits ?? []
  const stylesProposes = permis
    ? stylesLemo.filter((x) => permis.includes(x.slug))
    : interdits.length ? stylesLemo.filter((x) => !interdits.includes(x.slug)) : stylesLemo
  // Tous les styles qu'au moins un format de la chaîne sait porter : c'est la liste « partir d'un style ».
  const stylesSeuls = stylesLemo.filter((x) => formats.some((fm) => fm.bibliothequeStyles && accepteStyle(fm, x.slug)))
  const comptesSeuls: Record<string, number> = {}
  for (const x of stylesSeuls) comptesSeuls[x.famille] = (comptesSeuls[x.famille] ?? 0) + 1
  const famillesSeules = famillesLemo.filter((x) => comptesSeuls[x.nom]).map((x) => ({ nom: x.nom, nombre: comptesSeuls[x.nom] }))
  const comptes: Record<string, number> = {}
  for (const x of stylesProposes) comptes[x.famille] = (comptes[x.famille] ?? 0) + 1
  const famillesProposees = famillesLemo.filter((x) => comptes[x.nom]).map((x) => ({ nom: x.nom, nombre: comptes[x.nom] }))
  const styleLemoActif = useMemo(() => stylesLemo.find((x) => libelleStyle(x) === style), [stylesLemo, style])

  if (!f) return <p className="p-10 text-muted-foreground">Aucun format pour cette chaîne.</p>
  const exemple = f.exemple && /.mp4$/i.test(f.exemple) ? `/api/medias/videos/${f.exemple}` : creations.find((c) => c.video && c.format?.slug === f.slug)?.video ?? null

  return (
    <div className="grid lg:h-svh lg:grid-cols-[380px_minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[460px_minmax(0,1fr)]">
      {lecture !== null ? <LecteurVideo liste={finies.map(versLecture)} index={lecture} onChange={setLecture} onFermer={() => setLecture(null)} /> : null}
      {choix ? (
        <Fenetre titre={choix === "formats" ? "Choisir un format" : choix === "style-seul" ? "Partir d'un style" : `Le style des images · format « ${f.nom} »`} onFermer={() => setChoix(null)}>
          {choix === "formats"
            ? <SelecteurFormat formats={formats} actuel={f.slug} onChoisir={choisir} onStyles={() => setChoix("styles")} onFermer={() => setChoix(null)} nombreStyles={stylesProposes.length}
                onPartirStyle={stylesSeuls.length ? () => setChoix("style-seul") : undefined} nombreStylesSeuls={stylesSeuls.length} />
            : choix === "style-seul"
            ? <SelecteurStyle styles={stylesSeuls} familles={famillesSeules} actuel={style}
                onChoisir={partirDuStyle} onRetour={() => setChoix("formats")} />
            : <SelecteurStyle styles={stylesProposes} familles={famillesProposees} actuel={style}
                onChoisir={choisirStyle} onRetirer={styleLemoActif ? retirerStyle : undefined}
                onRetour={() => setChoix("formats")} nomFormat={f.nom} />}
        </Fenetre>
      ) : null}

      {/* -------- Panneau Créer -------- */}
      <section aria-label="Créer une vidéo" className="flex min-h-0 flex-col border-b bg-card lg:border-r lg:border-b-0">
        <h1 className="text-[20px] leading-7 px-4 pt-4 text-[18px]">Vidéo</h1>
        <div role="tablist" className="flex gap-2 px-4 pt-3">
          {([["creer", "Créer une vidéo"], ["chatgpt", "Avec ChatGPT"]] as const).map(([id, l]) => (
            <button key={id} role="tab" aria-selected={onglet === id} onClick={() => setOnglet(id)}
              className={cn("h-10 rounded-xl border px-3.5 text-[14px] font-semibold transition-colors", onglet === id ? "border-transparent bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              {l}
            </button>
          ))}
        </div>

        <form action={action} className="flex min-h-0 flex-1 flex-col">
          <input type="hidden" name="format" value={f.slug} />
          <input type="hidden" name="type" value={f.type ?? ""} />
          <input type="hidden" name="duree" value={duree} />
          <input type="hidden" name="orientation" value={orientation} />
          <input type="hidden" name="plateformes" value={publier.join(",")} />

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-4 [scrollbar-width:thin]">
            {/* Carte du format. La grande image est TOUJOURS celle du format : c'est lui qui
                décide du propos, de la durée et du montage. L'aperçu du style ne vient qu'en
                vignette sur sa ligne — en grand il écrasait le format et son texte d'origine
                se mélangeait au nôtre. */}
            <div className="relative aspect-[16/8] overflow-hidden rounded-2xl bg-[#111]">
              {f.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.image} alt={`Exemple du format ${f.nom}`} width={880} height={440} className="size-full object-cover" />
              ) : null}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              {/* Deux boutons distincts : « Changer » seul laissait croire qu'on remplaçait
                  l'un par l'autre, alors que les deux choix se cumulent. */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                <button type="button" onClick={() => setChoix("formats")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-black/50 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-md hover:bg-black/70">
                  <Pencil className="size-3.5" /> Format
                </button>
                {stylesProposes.length ? (
                  <button type="button" onClick={() => setChoix("styles")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-black/50 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-md hover:bg-black/70">
                    <Palette className="size-3.5" /> Style
                  </button>
                ) : null}
              </div>
              <div className="absolute inset-x-4 bottom-3.5 text-white">
                <p className="text-[20px] leading-tight font-semibold">{f.nom}</p>
                {styleLemoActif ? (
                  <span className="mt-2 inline-flex max-w-full items-center gap-2 rounded-lg bg-black/55 py-1 pr-2.5 pl-1 backdrop-blur">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={styleLemoActif.apercu} alt="" width={1280} height={720}
                      className="h-6 w-10 shrink-0 rounded-md object-cover" />
                    <span className="truncate text-xs font-medium text-white/90">{styleLemoActif.nom}</span>
                  </span>
                ) : null}
              </div>
            </div>

            {onglet === "chatgpt" ? (
              <>
                <input type="hidden" name="style" value={style} />
                <input type="hidden" name="voix" value={voix} />
                <input type="hidden" name="texte" value={texte} />
                <AvecChatGPT key={f.slug} prompt={prompt} format={f} titre={titre} setTitre={setTitre} reponse={reponse} setReponse={setReponse} fichierVoix={fichierVoix} setFichierVoix={setFichierVoix} voixAuto={voixAuto} style={styleLemoActif} onStyle={() => setChoix("styles")} onRetirerStyle={retirerStyle} />
              </>
            ) : (
              <>
                <ChoixDuree key={f.slug} options={f.durees} valeur={duree} onChange={setDuree} />

                {modele ? (
                  <div className="rounded-2xl border bg-card px-4 py-3">
                    <input type="hidden" name="modele" value={modele.nom} />
                    <input type="hidden" name="structure" value={modele.structure} />
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate font-semibold">{modele.nom}</p>
                      <button type="button" onClick={() => setModele(null)} aria-label="Retirer le modèle"
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ) : null}

                <label className="block rounded-2xl border border-input bg-white p-4 focus-within:border-ring">
                  <textarea name="titre" required aria-label="Titre de la vidéo" value={titre} onChange={(e) => setTitre(e.target.value)} rows={3}
                    placeholder={modele ? modele.titreExemple : "Décrivez votre vidéo"}
                    className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-foreground/30" />
                </label>

                {/* Le style choisi : visible tout de suite, avec son image. La croix l'enlève
                    sans passer par la grille ; elle est hors du bouton, sinon le HTML imbrique
                    deux boutons et le clic ouvrirait la grille au lieu d'annuler. */}
                {stylesProposes.length ? (
                <div className="flex items-center gap-1 rounded-2xl border bg-card pr-2 transition focus-within:ring-3 focus-within:ring-ring/30 hover:bg-muted/50">
                <button type="button" onClick={() => setChoix("styles")}
                  className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left outline-none">
                  {styleLemoActif ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={styleLemoActif.apercu} alt="" width={1280} height={720}
                        className="h-10 w-16 shrink-0 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{styleLemoActif.nom}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted"><Palette className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold">Style</span>
                      </span>
                    </>
                  )}
                  <Pencil className="size-4 shrink-0 text-muted-foreground" />
                </button>
                {styleLemoActif ? (
                  <button type="button" onClick={retirerStyle} aria-label="Retirer le style des images"
                    title="Retirer le style des images"
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                    <X className="size-4" />
                  </button>
                ) : null}
                </div>
                ) : null}

                <input type="hidden" name="style" value={style} />
                <ZoneVoix fichier={fichierVoix} onFichier={setFichierVoix} auto={voixAuto} />

                {/* Comme le réglage de Google Flow : tout le reste derrière une icône. */}
                <button type="button" onClick={() => setReglages((r) => !r)} aria-expanded={reglages}
                  className="flex w-full items-center gap-2 rounded-xl px-1 py-1 text-sm font-medium text-foreground/60 hover:text-foreground">
                  <Settings2 className="size-4" /> Réglages <ChevronDown className={cn("size-4 transition-transform", reglages && "rotate-180")} />
                </button>
                <div className={cn("space-y-4", !reglages && "hidden")}>
                  <div className="grid grid-cols-2 gap-3">
                    <Choix id="voix" label="Voix" options={f.voix} valeur={voix} onChange={setVoix} />
                    <Choix id="texte" label="Texte à l'écran" options={f.textes} valeur={texte} onChange={setTexte} />
                  </div>
                  <div className="grid gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">Format de la vidéo</span>
                    <div role="radiogroup" aria-label="Format de la vidéo" className="grid grid-cols-3 gap-1.5">
                      {ORIENTATIONS.map((o) => (
                        <button key={o.id} type="button" role="radio" aria-checked={orientation === o.id} onClick={() => setOrientation(o.id)}
                          className={cn("flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition", orientation === o.id ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
                          <span aria-hidden className={cn("rounded-[3px] border-2", orientation === o.id ? "border-background" : "border-foreground/60",
                            o.id === "vertical" ? "h-6 w-3.5" : o.id === "horizontal" ? "h-3.5 w-6" : "size-5")} />
                          <span className="text-xs font-semibold">{o.nom}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">Publier sur</span>
                    {reseauxChaine.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {reseauxChaine.map((id) => {
                          const p = plateforme(id), oui = publier.includes(id)
                          return (
                            <button key={id} type="button" aria-pressed={oui} onClick={() => setPublier((l) => (oui ? l.filter((x) => x !== id) : [...l, id]))}
                              className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium", oui ? "border-foreground bg-foreground text-background" : "text-foreground/60 hover:bg-muted")}>
                              <span className="size-2 rounded-full" style={{ background: p.couleur }} /> {p.nom}
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Ajoutez les comptes YouTube, TikTok… de la chaîne dans <Link href="/tableau-de-bord/chaines" className="underline underline-offset-2">Mes chaînes</Link>.</p>
                    )}
                  </div>
                  <textarea name="notes" rows={2} placeholder="Précisions sur la vidéo" aria-label="Précisions sur la vidéo"
                    className="w-full resize-none rounded-xl border bg-white p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
                </div>
              </>
            )}
          </div>

          <div className="p-4 pt-2">
            {etat.erreur ? <p role="alert" className="mb-2 text-sm text-destructive">{etat.erreur}</p> : null}
            {envoi ? <p role="status" className="mb-2 text-sm text-muted-foreground">{envoi}</p> : null}
            {onglet === "chatgpt" && prompt && !pret && !enCours ? (
              <p className="mb-2 text-xs text-muted-foreground">
                Il manque : {[!titre.trim() && "le titre", !reponse.trim() && "la réponse de ChatGPT", !voixAuto && voixRequise(prompt) && !fichierVoix && "la voix off"].filter(Boolean).join(", ")}.
              </p>
            ) : null}
            {onglet === "creer" && !rendusServeur ? (
              <div className="mb-3 rounded-2xl bg-muted/70 p-4 text-sm">
                <p className="font-semibold">Service momentanément indisponible</p>
                <p className="mt-1 text-muted-foreground">Vous pouvez connecter votre MCP pour générer des vidéos avec votre agent IA.</p>
                <Link href="/tableau-de-bord/agents" className="mt-2 inline-flex font-medium underline underline-offset-4">Connecter mon agent IA</Link>
              </div>
            ) : null}
            <button type="submit" name="canal" value={rendusServeur ? "site" : "connecte"} disabled={enCours || !pret}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 disabled:bg-muted disabled:text-muted-foreground">
              {enCours ? <><Loader2 className="size-5 animate-spin" /> Création…</>
                : !rendusServeur && onglet === "chatgpt" ? <>Créer le projet et préparer la demande <Sparkles className="size-5" /></>
                : !rendusServeur ? <>Préparer la demande pour mon agent IA <Sparkles className="size-5" /></>
                : <>Créer la vidéo <Sparkles className="size-5" /> <span className="text-[14px] font-normal opacity-75">{duree || "selon la voix"}{cout ? ` · ${cout} crédit${cout > 1 ? "s" : ""}` : ""}</span></>}
            </button>
            {rendusServeur ? (
              <button type="submit" name="canal" value="connecte" disabled={enCours || !pret}
                className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-foreground/70 hover:bg-muted hover:text-foreground disabled:opacity-45">
                Pour mon agent IA
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {/* -------- Zone d'aperçu -------- */}
      <section aria-label="Vos créations" className="relative flex min-h-[70svh] flex-col overflow-hidden lg:min-h-0">
        <div className="flex items-center gap-2 p-4">
          <button onClick={() => setVue("historique")} className={cn("inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition", vue === "historique" ? "bg-muted text-foreground" : "text-foreground/55 hover:text-foreground")}>
            <FolderClock className="size-4" /> Historique <span className="rounded-md bg-background px-1.5 text-xs tabular-nums">{creations.length}</span>
          </button>
          <button onClick={() => setVue("rendus")} className={cn("inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition", vue === "rendus" ? "bg-muted text-foreground" : "text-foreground/55 hover:text-foreground")}>
            <Loader2 className={cn("size-4", etatRendus.actifs > 0 && "animate-spin")} /> En cours{etatRendus.total ? <span className={cn("rounded-md px-1.5 text-xs tabular-nums", etatRendus.actifs ? "bg-sky-500/15 text-sky-600 dark:text-sky-400" : "bg-background")}>{etatRendus.actifs || etatRendus.total}</span> : null}
          </button>
          <button onClick={() => setVue("aide")} aria-label="Comment ça marche" title="Comment ça marche"
            className={cn("ml-auto grid size-9 place-items-center rounded-xl transition", vue === "aide" ? "bg-muted text-foreground" : "text-foreground/55 hover:text-foreground")}>
            <BookOpen className="size-4" />
          </button>
        </div>

        {demande && vue === "historique" ? (
          <div className="mx-4 mb-2 flex items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-sm text-primary-foreground">
            <Check className="size-4 shrink-0 text-vif" />
            <p className="min-w-0 flex-1">Vidéo créée. Demande copiée, collez-la à votre agent IA : <code className="font-mono text-white/80">{demande}</code></p>
            <button type="button" onClick={() => navigator.clipboard.writeText(demande)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20"><Copy className="size-3.5" /> Copier</button>
            <button type="button" onClick={() => setDemande(null)} aria-label="Fermer" className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
          </div>
        ) : null}

        {/* Toujours monté, même onglet fermé : le flux reste ouvert et la pastille vit. */}
        <div className={cn("min-h-0 flex-1 overflow-y-auto px-4 pb-6", vue === "rendus" ? "" : "hidden")}>
          <RendusDirect onEtat={setEtatRendus} />
        </div>

        {vue === "rendus" ? null : vue === "historique" && !creations.length ? (
          <div className="grid flex-1 place-items-center p-10 text-center">
            <div>
              <p className="text-muted-foreground">Aucune vidéo pour l&apos;instant</p>
            </div>
          </div>
        ) : vue === "historique" ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {creations.map((c) => <CarteCreation key={c.id} c={c} chaine={chaine.nom} compacte onLire={() => setLecture(finies.indexOf(c))} />)}
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-6 pb-6 sm:px-12">
              <h2 className="affiche mt-6 text-[26px] leading-tight sm:text-[32px] lg:mt-14">
                Créez vos vidéos en une phrase<span aria-hidden className="text-vif">_</span>
              </h2>

              <div className="mt-10 grid gap-4 md:h-[300px] md:grid-cols-[1fr_1.2fr_1fr] lg:grid-cols-1 lg:h-auto xl:h-[260px] xl:grid-cols-[1fr_1.2fr_1fr]">
                <button type="button" onClick={() => entree.current?.click()} className="grid aspect-[4/3] min-h-0 place-items-center rounded-2xl border-2 border-dashed text-center hover:bg-muted/60 md:aspect-auto md:h-full">
                  <span>
                    <AudioLines className="mx-auto size-7" />
                    <span className="mt-3 block text-sm font-semibold tracking-wide uppercase">Votre voix off</span>
                  </span>
                </button>
                <div className="grid min-h-0 gap-2 md:h-full" style={{ gridTemplateColumns: `repeat(${Math.min(3, formats.length)}, minmax(0, 1fr))` }}>
                  {formats.slice(0, 3).map((x) => (
                    <button key={x.slug} type="button" onClick={() => choisir(x.slug)}
                      className={cn("relative overflow-hidden rounded-xl bg-muted", x.slug === f.slug && "ring-2 ring-brand ring-offset-2 ring-offset-background")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {x.image ? <img src={x.image} alt={`Format ${x.nom}`} width={200} height={300} loading="lazy" className="size-full object-cover" /> : null}
                      <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">{x.nom}</span>
                    </button>
                  ))}
                </div>
                <div className="aspect-video min-h-0 overflow-hidden rounded-2xl bg-primary p-2 md:aspect-auto md:h-full">
                  {exemple ? (
                    <video key={exemple} src={exemple} autoPlay muted loop playsInline className="size-full rounded-xl object-cover" aria-label={`Exemple du format ${f.nom}`} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    f.image ? <img src={f.image} alt={`Exemple du format ${f.nom}`} width={400} height={300} className="size-full rounded-xl object-cover" /> : null
                  )}
                </div>
              </div>

            </div>

            <Link href="/tableau-de-bord/agents" className="group flex items-center gap-6 border-t bg-muted/50 px-6 py-5 hover:bg-muted sm:px-12">
              <div className="flex -space-x-4">
                {(formats.length > 3 ? formats.slice(3, 6) : formats.slice(0, 3)).map((x, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  x.image ? <img key={x.slug} src={x.image} alt="" width={96} height={72} loading="lazy" className="h-14 w-20 rounded-lg border-2 border-background object-cover shadow" style={{ rotate: `${(i - 1) * 6}deg` }} /> : null
                ))}
              </div>
              <div className="min-w-0">
                <p className="text-lg font-semibold">Vous ne savez pas par où commencer ?</p>
              </div>
              <ArrowRight className="ml-auto size-5 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
