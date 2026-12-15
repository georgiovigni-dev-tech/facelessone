"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Check, Copy, FileAudio, Film, ImagePlus, Loader2, Mic, Send, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Lot } from "@/lib/atelier"

const phrase = (l: { nom: string; dossier: string }) => `Analyse le lot « ${l.nom} » (dossier ${l.dossier}).`
/** Phrase prête à copier après un import de voix : l'agent sait quoi faire sans explication. */
const phraseAudio = (l: { nom: string; dossier: string }, fichier: string, remplace: boolean) =>
  `${remplace ? "J'ai remplacé" : "J'ai importé"} la voix du lot « ${l.nom} » : ${l.dossier}/${fichier}. Reprends le montage avec ce son.`
const media = (l: Lot, nom: string) => `/api/medias/refs/${l.dossier.split("/").map(encodeURIComponent).join("/")}/${encodeURIComponent(nom)}`

function CarteLot({ lot: l, copie, audioEnvoi, audioFait, onCopier, onImporterAudio }: { lot: Lot; copie: string | null; audioEnvoi: string | null; audioFait: { lotId: string; texte: string } | null; onCopier: (t: string) => void; onImporterAudio: (lotId: string, fichier: File, remplacer: boolean) => void }) {
  const audioRef = useRef<HTMLInputElement>(null)
  const [aRemplacer, setARemplacer] = useState<File | null>(null)
  const images = l.fichiers.filter((f) => f.type === "image").slice(0, 4)
  const audios = l.fichiers.filter((f) => f.type === "audio")
  // Un lot ne garde qu'une voix : si un audio est déjà là, on demande confirmation avant d'écraser.
  const choisir = (f: File) => (audios.length ? setARemplacer(f) : onImporterAudio(l.id, f, false))
  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      <div className="grid h-36 grid-cols-4 gap-0.5 bg-muted">
        {images.length ? images.map((f) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f.nom} src={media(l, f.nom)} alt={`Référence ${f.nom}`} width={160} height={144} loading="lazy" className="size-full object-cover" />
        )) : <span className="col-span-4 grid place-items-center text-muted-foreground"><Film className="size-7" /></span>}
      </div>
      <div className="p-4">
        <p className="font-semibold tracking-[-0.02em]">{l.nom}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{l.fichiers.length} fichier{l.fichiers.length > 1 ? "s" : ""} · {new Date(l.cree).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</p>
        {l.demande ? <p className="mt-2 line-clamp-2 text-sm text-foreground/75">{l.demande}</p> : null}
        {audios.length > 0 && (
          <div className="mt-2 flex flex-col gap-1">
            {audios.map((a) => (
              <div key={a.nom} className="flex items-center gap-2 rounded-lg bg-muted/60 px-2 py-1.5">
                <FileAudio className="size-3.5 shrink-0 text-brand" />
                <span className="truncate text-xs font-medium">{a.nom}</span>
                <span className="ml-auto text-[10px] text-muted-foreground">{(a.taille / 1024 / 1024).toFixed(1)} Mo</span>
              </div>
            ))}
          </div>
        )}
        {audioFait?.lotId === l.id ? (
          <div role="status" className="mt-2 rounded-xl bg-primary p-3 text-primary-foreground">
            <p className="flex items-center gap-2 text-xs font-medium"><Check className="size-3.5 text-brand" /> Voix enregistrée. Phrase copiée, collez-la à votre agent :</p>
            <code className="mt-1.5 block font-mono text-[11px] leading-relaxed text-white/85">{audioFait.texte}</code>
            <button onClick={() => onCopier(audioFait.texte)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 text-xs font-medium hover:bg-white/25">
              {copie === audioFait.texte ? <><Check className="size-3.5" /> Copiée</> : <><Copy className="size-3.5" /> Copier à nouveau</>}
            </button>
          </div>
        ) : null}
        {aRemplacer ? (
          <div role="alertdialog" aria-label="Remplacer l'audio du lot" className="mt-2 rounded-xl border border-brand/40 bg-brand/5 p-3">
            <p className="flex items-center gap-2 text-xs font-semibold"><AlertTriangle className="size-3.5 shrink-0 text-brand" /> Remplacer l&apos;audio de ce lot ?</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <span className="line-through">{audios.map((a) => a.nom).join(", ")}</span>
              <br />↓<br />
              <span className="font-medium text-foreground">{aRemplacer.name}</span>
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">L&apos;ancien fichier sera <strong>définitivement supprimé</strong> de votre disque.</p>
            <div className="mt-2.5 flex gap-2">
              <button onClick={() => { onImporterAudio(l.id, aRemplacer, true); setARemplacer(null) }}
                className="rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-white">Remplacer</button>
              <button onClick={() => setARemplacer(null)} className="rounded-lg px-2.5 py-1 text-xs font-medium hover:bg-muted">Annuler</button>
            </div>
          </div>
        ) : null}
        <div className="mt-3 flex items-center gap-2">
          <button onClick={() => onCopier(phrase(l))} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium hover:bg-muted">
            {copie === phrase(l) ? <><Check className="size-3.5" /> Copiée</> : <><Copy className="size-3.5" /> Phrase pour l&apos;agent</>}
          </button>
          <button onClick={() => audioRef.current?.click()} disabled={audioEnvoi === l.id}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-2 py-1 text-xs font-medium text-brand hover:bg-brand/20 disabled:opacity-50">
            {audioEnvoi === l.id ? <><Loader2 className="size-3.5 animate-spin" /> Envoi…</> : <><Mic className="size-3.5" /> {audios.length ? "Remplacer l'audio" : "Importer audio"}</>}
          </button>
          <input ref={audioRef} type="file" hidden accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) choisir(f); e.target.value = "" }} />
        </div>
      </div>
    </article>
  )
}

// Photos et vidéos seulement (type MIME, ou extension si le navigateur n'en donne pas).
const estPhotoOuVideo = (f: File) =>
  f.type ? /^(image|video)\//.test(f.type) : /\.(png|jpe?g|webp|gif|avif|mp4|mov|webm|mkv|m4v)$/i.test(f.name)

export function References({ chaine, lots }: { chaine: string; lots: Lot[] }) {
  const router = useRouter()
  const entree = useRef<HTMLInputElement>(null)
  const [fichiers, setFichiers] = useState<File[]>([])
  const [nom, setNom] = useState("")
  const [demande, setDemande] = useState("")
  const [survol, setSurvol] = useState(false)
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)
  // Bilan du dernier envoi : la phrase pour l'agent, et combien de fichiers étaient déjà là.
  const [fini, setFini] = useState<{ phrase: string | null; ajoutes: number; doublons: number; nettoyes: number; reportes: number } | null>(null)
  const [copie, setCopie] = useState<string | null>(null)

  const [refuses, setRefuses] = useState<string[]>([])
  const ajouter = (liste: FileList | null) => {
    if (!liste) return
    setFini(null)
    const tous = Array.from(liste)
    const ok = tous.filter(estPhotoOuVideo)
    setRefuses(tous.filter((f) => !estPhotoOuVideo(f)).map((f) => f.name))
    setFichiers((av) => [...av, ...ok.filter((n) => !av.some((a) => a.name === n.name && a.size === n.size))])
  }

  async function envoyer() {
    if (!fichiers.length) return
    setEnvoi({ fait: 0, total: fichiers.length })
    const lot = await (await fetch("/api/references", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom: nom || "Analyse", demande }) })).json()
    let ajoutes = 0, doublons = 0
    for (const [i, f] of fichiers.entries()) {
      const r = await fetch(`/api/references?lot=${encodeURIComponent(lot.id)}&nom=${encodeURIComponent(f.name)}`, { method: "PUT", body: f })
      const res = await r.json().catch(() => ({}))
      if (res.doublon) doublons++
      else if (!res.erreur) ajoutes++
      setEnvoi({ fait: i + 1, total: fichiers.length })
    }
    // Tout était déjà dans le projet : le lot est vide, on le retire et on ne lance pas l'agent.
    if (!ajoutes) await fetch(`/api/references?lot=${encodeURIComponent(lot.id)}`, { method: "DELETE" }).catch(() => {})
    const p = ajoutes ? phrase(lot) : null
    if (p) navigator.clipboard.writeText(p).catch(() => {})
    setFini({ phrase: p, ajoutes, doublons, nettoyes: Number(lot.doublonsSupprimes ?? 0), reportes: Number(lot.doublonsReportes ?? 0) })
    setFichiers([]); setNom(""); setDemande(""); setEnvoi(null)
    router.refresh()
  }

  const copier = (t: string) => { navigator.clipboard.writeText(t); setCopie(t); setTimeout(() => setCopie(null), 1500) }
  const [audioEnvoi, setAudioEnvoi] = useState<string | null>(null)
  const [audioFait, setAudioFait] = useState<{ lotId: string; texte: string } | null>(null)

  async function importerAudio(lotId: string, fichier: File, remplacer: boolean) {
    setAudioEnvoi(lotId)
    setAudioFait(null)
    const r = await fetch(`/api/references?lot=${encodeURIComponent(lotId)}&nom=${encodeURIComponent(fichier.name)}&audio=1${remplacer ? "&remplacer=1" : ""}`, { method: "PUT", body: fichier })
    const res = await r.json().catch(() => ({}))
    setAudioEnvoi(null)
    const lot = lots.find((x) => x.id === lotId)
    if (lot && !res.erreur) {
      // Doublon : le fichier n'est pas regardé, inutile de relancer l'agent.
      const texte = res.doublon ? `La voix du lot « ${lot.nom} » était déjà celle-là, rien n'a changé.` : phraseAudio(lot, res.fichier ?? fichier.name, remplacer)
      navigator.clipboard.writeText(texte).catch(() => {})
      setAudioFait({ lotId, texte })
    }
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-[1680px] p-4">
      <div className="rounded-3xl border bg-background p-6 sm:p-10">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">{chaine}</p>
        <h1 className="mt-2 text-[clamp(2.2rem,4vw,3.6rem)] leading-[1] font-semibold tracking-[-0.055em]">Envoyez des <span className="text-brand">références</span></h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Captures, vidéos d&apos;autres chaînes : déposez-les d&apos;un coup, dites à votre agent quoi en tirer. Un fichier déjà envoyé n&apos;est jamais gardé deux fois.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div
            role="button" tabIndex={0}
            onClick={() => entree.current?.click()} onKeyDown={(e) => e.key === "Enter" && entree.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
            onDrop={(e) => { e.preventDefault(); setSurvol(false); ajouter(e.dataTransfer.files) }}
            className={cn("min-h-80 cursor-pointer rounded-2xl border-2 border-dashed p-5 transition", survol ? "border-brand bg-brand/5" : "hover:bg-muted/50")}
          >
            {fichiers.length ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
                {fichiers.map((f) => (
                  <div key={f.name + f.size} className="group relative aspect-square overflow-hidden rounded-xl bg-muted" onClick={(e) => e.stopPropagation()}>
                    {f.type.startsWith("image") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={URL.createObjectURL(f)} alt={f.name} width={160} height={160} className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center">{f.type.startsWith("video") ? <Film className="size-7" /> : <FileAudio className="size-7" />}</span>
                    )}
                    <span className="absolute inset-x-1 bottom-1 truncate rounded bg-black/60 px-1 text-[10px] text-white">{f.name}</span>
                    <button onClick={() => setFichiers((a) => a.filter((x) => x !== f))} aria-label={`Retirer ${f.name}`} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100"><X className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid h-full min-h-72 place-items-center text-center">
                <div>
                  <ImagePlus className="mx-auto size-8" />
                  <p className="mt-3 text-sm font-semibold tracking-wide uppercase">Déposez vos fichiers</p>
                  <p className="text-sm text-muted-foreground">Photos ou vidéos · plusieurs à la fois</p>
                </div>
              </div>
            )}
            <input ref={entree} type="file" multiple hidden accept="image/*,video/*" onChange={(e) => { ajouter(e.target.files); e.target.value = "" }} />
          </div>
          {refuses.length ? (
            <p role="alert" className="text-sm text-destructive lg:col-span-2">
              Refusé : {refuses.join(", ")}. Seules les photos et les vidéos sont acceptées.
            </p>
          ) : null}

          <div className="flex flex-col gap-4">
            <label className="grid gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Nom du lot</span>
              <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. : Chaîne Hors Cadre" className="h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
            </label>
            <label className="grid flex-1 gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Que doit en tirer votre agent ?</span>
              <textarea value={demande} onChange={(e) => setDemande(e.target.value)} rows={6} placeholder="Ex. : Analyse ces vidéos : style 3D, accroche, rythme, et dis-moi comment faire pareil."
                className="min-h-36 flex-1 resize-none rounded-xl border bg-card p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
            </label>
            <button onClick={envoyer} disabled={!fichiers.length || !!envoi}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand text-[16px] font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5 disabled:opacity-45">
              {envoi ? <><Loader2 className="size-5 animate-spin" /> Envoi {envoi.fait}/{envoi.total}…</> : <><Send className="size-5" /> Envoyer {fichiers.length || ""} fichier{fichiers.length > 1 ? "s" : ""}</>}
            </button>
            {fini ? (
              <div role="status" className="rounded-2xl bg-primary p-4 text-sm text-primary-foreground">
                {fini.phrase ? (
                  <>
                    <p className="flex items-center gap-2 font-medium"><Check className="size-4 text-brand" /> Lot envoyé. Phrase copiée pour votre agent :</p>
                    <code className="mt-2 block font-mono text-xs text-white/80">{fini.phrase}</code>
                  </>
                ) : (
                  <p className="flex items-center gap-2 font-medium"><Check className="size-4 text-brand" /> Rien de nouveau : ces fichiers étaient déjà dans le projet. Le lot vide a été retiré.</p>
                )}
                {fini.doublons > 0 && fini.phrase ? (
                  <p className="mt-2 text-xs text-white/70">{fini.doublons} fichier{fini.doublons > 1 ? "s" : ""} déjà dans le projet : pas ajouté{fini.doublons > 1 ? "s" : ""} une deuxième fois · {fini.ajoutes} gardé{fini.ajoutes > 1 ? "s" : ""}.</p>
                ) : null}
                {fini.reportes > 0 ? (
                  <p className="mt-1 text-xs text-white/70">{fini.reportes} doublon{fini.reportes > 1 ? "s" : ""} laissé{fini.reportes > 1 ? "s" : ""} : un travail est en cours sur ces fichiers. Ils partiront au prochain lot.</p>
                ) : null}
                {fini.nettoyes > 0 ? (
                  <p className="mt-1 text-xs text-white/70">Ménage : {fini.nettoyes} doublon{fini.nettoyes > 1 ? "s" : ""} qui traînai{fini.nettoyes > 1 ? "ent" : "t"} dans le projet {fini.nettoyes > 1 ? "ont" : "a"} été supprimé{fini.nettoyes > 1 ? "s" : ""}.</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <h2 className="mt-14 text-2xl font-semibold tracking-[-0.04em]">Lots déjà envoyés <span className="text-muted-foreground">· {lots.length}</span></h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lots.map((l) => (
            <CarteLot key={l.id} lot={l} copie={copie} audioEnvoi={audioEnvoi} audioFait={audioFait} onCopier={copier} onImporterAudio={importerAudio} />
          ))}
        </div>
      </div>
    </div>
  )
}
