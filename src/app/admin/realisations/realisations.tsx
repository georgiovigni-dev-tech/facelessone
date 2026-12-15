"use client"

import { useMemo, useState } from "react"
import { Play, Search } from "lucide-react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LecteurVideo, type VideoLecture } from "@/app/tableau-de-bord/lecteur-video"

type Ligne = {
  id: string; titre: string; statut: string; creeLe: string; compte: string; email: string; format: string | null; couleur: string | null
  chaine: string | null; vertical: boolean; video: string | null; reglages: Record<string, string>
}

const STATUTS: Record<string, string> = { "en-cours": "En cours", monte: "Montée", publie: "Publiée" }

/** Un filtre en liste déroulante (shadcn) : une seule ligne, quel que soit le nombre de choix. */
function Filtre({ valeurs, actif, choisir, tout }: { valeurs: string[]; actif: string | null; choisir: (v: string | null) => void; tout: string }) {
  return (
    <Select value={actif ?? ""} onValueChange={(v) => choisir(v ? String(v) : null)}>
      <SelectTrigger aria-label={tout} className="h-10 w-full sm:w-64">
        <SelectValue>{actif ?? tout}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-80">
        <SelectGroup>
          <SelectItem value="">{tout}</SelectItem>
          {valeurs.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function Realisations({ lignes, recherche }: { lignes: Ligne[]; recherche: string }) {
  const [q, setQ] = useState(recherche)
  const [compte, setCompte] = useState<string | null>(null)
  const [format, setFormat] = useState<string | null>(null)
  const [lecture, setLecture] = useState<number | null>(null)
  const comptes = [...new Set(lignes.map((l) => l.compte))]
  const formats = [...new Set(lignes.map((l) => l.format).filter(Boolean) as string[])]
  const liste = useMemo(() => lignes.filter((l) =>
    (!compte || l.compte === compte) && (!format || l.format === format) &&
    (!q || `${l.titre} ${l.compte} ${l.format}`.toLowerCase().includes(q.toLowerCase()))), [lignes, compte, format, q])
  const videos: VideoLecture[] = liste.filter((l) => l.video).map((l) => ({
    url: l.video!, titre: l.titre, format: l.format, couleur: l.couleur, vertical: l.vertical, infos: [l.compte, l.chaine ?? "", l.reglages.style ?? ""].filter(Boolean),
  }))

  return (
    <main className="p-6 sm:p-10">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[clamp(1.8rem,3vw,2.6rem)] leading-none font-semibold tracking-[-0.05em]">Réalisations <span className="text-muted-foreground">· {liste.length}</span></h1>
          <label className="relative w-full max-w-sm">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un titre, un compte, une catégorie…" aria-label="Chercher"
              className="h-11 w-full rounded-xl border bg-card pr-3 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40" />
          </label>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {comptes.length > 1 ? <Filtre valeurs={comptes} actif={compte} choisir={setCompte} tout="Tous les comptes" /> : null}
          <Filtre valeurs={formats} actif={format} choisir={setFormat} tout="Toutes les catégories" />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {liste.map((l) => {
            const i = videos.findIndex((v) => v.url === l.video)
            return (
              <article key={l.id} className="overflow-hidden rounded-2xl border bg-card">
                <button type="button" disabled={!l.video} onClick={() => setLecture(i)} className="group relative block aspect-video w-full bg-[#111] disabled:cursor-default">
                  {l.video ? <video src={`${l.video}#t=3`} muted playsInline preload="metadata" className="size-full object-cover" aria-label={l.titre} /> : <span className="grid size-full place-items-center text-sm text-white/50">Pas encore de vidéo</span>}
                  {l.video ? <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-white/90 shadow"><Play className="size-4 fill-current" /></span> : null}
                </button>
                <div className="p-4">
                  <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{l.titre}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{l.compte} · {l.format ?? "Sans format"}</p>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="rounded-md bg-muted px-2 py-0.5">{STATUTS[l.statut] ?? l.statut}</span>
                    <span className="text-muted-foreground">{new Date(l.creeLe).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
      {lecture !== null ? <LecteurVideo liste={videos} index={lecture} onChange={setLecture} onFermer={() => setLecture(null)} /> : null}
    </main>
  )
}
