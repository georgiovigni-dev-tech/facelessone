"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Loader2 } from "lucide-react"
import { VideoVitrine } from "@/components/landing/video-vitrine"
import { LogoMarque, type Marque } from "@/components/landing/marques"

/* Mise en page de référence : cal.com/fr. Encre #242424, gris #f3f4f6. */

/** Accordéon « une semaine → une phrase » : l'élément ouvert est blanc et surélevé, les autres gris. */
export function AccordeonPhrase({ items }: { items: { t: string; d: string }[] }) {
  const [ouvert, setOuvert] = useState(0)
  return (
    <div className="mt-8 grid gap-2">
      {items.map((it, i) => (
        <button key={it.t} type="button" onClick={() => setOuvert(i)}
          className={`rounded-[22px] px-6 py-5 text-left transition ${i === ouvert ? "bg-white shadow-[0_0_0_1px_rgba(15,35,75,0.06),0_2px_6px_-2px_rgba(15,35,75,0.08)]" : "bg-[#f3f4f6] hover:bg-[#eceef1]"}`}>
          <span className="cal-titre block text-[17px] text-[#242424]">{it.t}</span>
          {i === ouvert ? <span className="mt-1.5 block text-[15px] leading-relaxed text-[#6a6e78]">{it.d}</span> : null}
        </button>
      ))}
    </div>
  )
}

/** Petit bouton « copier » discret. */
function Copier({ texte }: { texte: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" aria-label="Copier" onClick={() => { navigator.clipboard?.writeText(texte); setOk(true); setTimeout(() => setOk(false), 1500) }}
      className="grid size-8 place-items-center rounded-[10px] text-[#6a6e78] hover:bg-[#f3f4f6]">
      {ok ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  )
}

/* ---------------- « Ton agent IA, où que tu travailles » ---------------- */

// Une ligne de séance : ce que vous écrivez, ce que l'agent répond, ou un appel d'outil MCP et son résultat.
type Ligne = { qui: "moi"; t: string } | { qui: "agent"; t: string } | { qui: "outil"; t: string; r: string }

const SEANCES: { id: string; nom: string; marque?: Marque; terminal?: boolean; lignes: Ligne[] }[] = [
  { id: "claude", nom: "Claude", marque: "claude", lignes: [
    { qui: "moi", t: "Analyse les statistiques de ma dernière vidéo." },
    { qui: "outil", t: "lire_performance", r: "Rétention, vues et abonnés lus" },
    { qui: "agent", t: "La rétention chute à 0:12 : l'accroche arrive trop tard. Pour la prochaine, posez la question dès la première phrase. Le reste tient bien : 71 % des spectateurs vont jusqu'au bout." },
    { qui: "outil", t: "enregistrer_analyse", r: "Analyse enregistrée" },
  ] },
  { id: "claude-code", nom: "Claude Code", marque: "claude", terminal: true, lignes: [
    { qui: "moi", t: "Crée un Short de 60 secondes sur mon sujet, en vertical." },
    { qui: "agent", t: "Je regarde d'abord les formats de votre chaîne." },
    { qui: "outil", t: "lister_formats", r: "short-3d, enigme, documentaire-3d (+5)" },
    { qui: "outil", t: "creer_projet(format: \"short-3d\", cadrage: \"9:16\")", r: "Projet créé dans « Mes créations »" },
    { qui: "outil", t: "demarrer_rendu", r: "5 crédits réservés (1 min prévue) · suivi en direct ouvert" },
    { qui: "agent", t: "Script écrit (128 mots). Voix off calée, 14 plans montés." },
    { qui: "outil", t: "terminer_rendu", r: "ma-video.mp4 · 0:58 · 1080×1920" },
    { qui: "agent", t: "C'est prêt. La vidéo est dans votre bibliothèque, prête à publier." },
  ] },
  { id: "chatgpt", nom: "ChatGPT", marque: "openai", lignes: [
    { qui: "moi", t: "Prépare trois Shorts pour la semaine : une énigme, une histoire en blocs, une motivation." },
    { qui: "outil", t: "creer_projet ×3", r: "3 projets créés" },
    { qui: "agent", t: "C'est fait. J'ai créé les trois projets dans votre chaîne, chacun avec son format. Vous pouvez suivre leur avancée en direct dans l'onglet Rendus." },
    { qui: "moi", t: "Lance l'énigme en premier." },
    { qui: "outil", t: "demarrer_rendu", r: "Rendu lancé · 5 crédits réservés" },
    { qui: "agent", t: "L'énigme est en cours de montage. Je vous préviens dès qu'elle est prête." },
  ] },
  { id: "gemini", nom: "Gemini", marque: "googlegemini", lignes: [
    { qui: "moi", t: "Il me reste combien de crédits ?" },
    { qui: "outil", t: "solde_credits", r: "190 crédits" },
    { qui: "agent", t: "Il vous reste 190 crédits, soit 19 vidéos produites par votre agent." },
  ] },
]

function Seance({ s }: { s: (typeof SEANCES)[number] }) {
  if (s.terminal) {
    return (
      <div className="overflow-x-auto rounded-[14px] bg-[#1d1d1f] p-4 font-mono text-[12.5px] leading-6 text-[#e6e6e6] sm:p-6 sm:text-[13px]">
        <div className="mb-4 w-fit rounded-[8px] border border-[#d97757]/60 px-3 py-1.5 text-[#e6e6e6]"><span className="text-[#d97757]">✻</span> Claude Code <span className="text-[#8b8f98]">· MCP faceless-one connecté</span></div>
        {s.lignes.map((l, i) => l.qui === "moi" ? (
          <p key={i} className="mt-3 rounded-[6px] bg-white/[0.06] px-2 py-1 text-white first:mt-0"><span className="text-[#8b8f98]">&gt;</span> {l.t}</p>
        ) : l.qui === "agent" ? (
          <p key={i} className="mt-3"><span className="text-white">●</span> {l.t}</p>
        ) : (
          <div key={i} className="mt-3">
            <p><span className="text-[#7ee2a8]">●</span> <span className="font-semibold text-white">faceless-one - {l.t}</span> <span className="text-[#8b8f98]">(MCP)</span></p>
            <p className="pl-4 text-[#8b8f98]">⎿&nbsp; {l.r}</p>
          </div>
        ))}
        <p className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[#8b8f98]"><span className="text-white">&gt;</span><span className="inline-block h-4 w-2 animate-pulse bg-[#e6e6e6]" /></p>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      {s.lignes.map((l, i) => l.qui === "moi" ? (
        <p key={i} className="ml-auto max-w-[85%] rounded-[20px] bg-[#f3f4f6] px-4 py-2.5 text-[14px] leading-relaxed text-[#242424]">{l.t}</p>
      ) : l.qui === "outil" ? (
        <p key={i} className="flex w-fit max-w-full items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[12.5px] text-[#6a6e78]">
          <span className="grid size-4 place-items-center rounded-[4px] bg-[#242424] text-[8px] font-bold text-white">F</span>
          <span className="truncate">Faceless One · {l.t}</span><Check className="size-3.5 shrink-0 text-[#16a34a]" /><span className="hidden truncate sm:inline">{l.r}</span>
        </p>
      ) : (
        <div key={i} className="flex max-w-[92%] gap-3">
          {s.marque ? <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border bg-white"><LogoMarque m={s.marque} className="size-4" /></span> : null}
          <p className="text-[14px] leading-relaxed text-[#242424]">{l.t}</p>
        </div>
      ))}
      <div className="mt-2 flex items-center gap-2 rounded-[22px] border px-4 py-2.5 text-[14px] text-[#9ca3af]">
        <span className="flex-1 truncate">Demandez à {s.nom}…</span>
        <span className="grid size-7 place-items-center rounded-full bg-[#242424] text-white">↑</span>
      </div>
    </div>
  )
}

export function OngletsAgents() {
  const [actif, setActif] = useState(SEANCES[0].id)
  const s = SEANCES.find((x) => x.id === actif) ?? SEANCES[0]
  return (
    <div className="mt-10">
      <div role="tablist" className="flex max-w-full gap-1 overflow-x-auto rounded-[12px] bg-[#f3f4f6] p-1 [scrollbar-width:none] sm:inline-flex">
        {SEANCES.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === actif} type="button" onClick={() => setActif(x.id)}
            className={`flex h-9 shrink-0 items-center gap-2 rounded-[10px] px-3 text-[14px] font-medium transition ${x.id === actif ? "bg-white text-[#242424] shadow-[0_0_0_1px_rgba(15,35,75,0.06),0_1px_2px_rgba(15,35,75,0.04)]" : "text-[#6a6e78] hover:text-[#242424]"}`}>
            {x.marque ? <LogoMarque m={x.marque} className="size-3.5" /> : null}{x.nom}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-[#374151]">Le même studio, depuis l&apos;agent que vous utilisez déjà.</p>
      <div className="mt-6 rounded-[22px] bg-[#f3f4f6] p-2 sm:rounded-[28px] sm:p-10">
        <div className="mx-auto max-w-[860px] overflow-hidden rounded-[14px] bg-white shadow-[0_0_0_1px_rgba(15,35,75,0.06),0_2px_6px_-2px_rgba(15,35,75,0.08)]">
          <div className="flex items-center gap-2 border-b px-4 py-3">
            <span className="size-2.5 rounded-full bg-[#e5e7eb]" /><span className="size-2.5 rounded-full bg-[#e5e7eb]" /><span className="size-2.5 rounded-full bg-[#e5e7eb]" />
            <span className="ml-3 text-[12.5px] text-[#6a6e78]">{s.nom} · connecté à Faceless One</span>
          </div>
          <div className="min-h-[300px] p-3 sm:p-8"><Seance s={s} /></div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- « Donne à tes agents un studio vidéo » ---------------- */

const rienAEcouter = () => () => {}

/** L'adresse du serveur MCP, lue dans le navigateur : la page d'accueil reste ainsi 100 % statique. */
export function OngletsConnexion() {
  const origine = useSyncExternalStore(rienAEcouter, () => window.location.origin, () => "")
  const url = `${origine}/api/mcp`
  const contenus: Record<string, string> = {
    Prompt: `Connecte-toi au serveur MCP de Faceless One (${url}), lis mes formats et crée un Short de 60 secondes sur le sujet que je te donne. Raconte chaque étape avec avancer_rendu.`,
    MCP: `{\n  "mcpServers": {\n    "faceless-one": { "url": "${url}" }\n  }\n}`,
    "Claude Code": `claude mcp add --transport http faceless-one ${url}`,
  }
  const [actif, setActif] = useState("Prompt")
  return (
    <div className="mt-8 rounded-[18px] border border-[#dee1e6] bg-white p-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-[14px] text-[#242424]"><span className="font-semibold">Connecter Faceless One</span> <span className="text-[#6a6e78]">Votre agent s&apos;autorise lui-même, sans clé à copier.</span></p>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="flex gap-1">
          {Object.keys(contenus).map((k) => (
            <button key={k} type="button" onClick={() => setActif(k)}
              className={`h-8 rounded-[10px] px-3 text-[13px] font-medium ${k === actif ? "bg-[#f3f4f6] text-[#242424]" : "text-[#6a6e78] hover:text-[#242424]"}`}>{k}</button>
          ))}
        </div>
        <Copier texte={contenus[actif]} />
      </div>
      <pre className="mt-2 overflow-x-auto rounded-[12px] bg-[#f9fafb] p-4 font-mono text-[12.5px] leading-6 whitespace-pre-wrap text-[#242424]">{contenus[actif]}</pre>
    </div>
  )
}

/* ---------------- « Créé avec Faceless One » ---------------- */

export type CreationCal = { video: string; titre: string; format: string; puces: string[]; avec: string; vertical?: boolean }

/**
 * « Produit avec Faceless One » : une seule bannière qui fait défiler les vidéos du studio.
 * Avance seule toutes les 7 s, s'arrête au survol ; flèches et points pour choisir.
 */
export function DefileCreations({ items }: { items: CreationCal[] }) {
  const [n, setN] = useState(0)
  const [pause, setPause] = useState(false)
  const c = items[n]
  useEffect(() => {
    if (pause) return
    const t = setTimeout(() => setN((x) => (x + 1) % items.length), 7000)
    return () => clearTimeout(t)
  }, [n, pause, items.length])
  const aller = (d: number) => setN((x) => (x + d + items.length) % items.length)
  return (
    <div className="mt-10 rounded-[22px] bg-[#f3f4f6] p-2" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white text-[13px] font-semibold shadow-[0_0_0_1px_rgba(15,35,75,0.06)]">{c.format.slice(0, 1)}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] text-[#6a6e78]">{c.format}</span>
          <span className="cal-titre block text-[16px] leading-snug text-[#242424]">{c.titre}</span>
        </span>
        <button type="button" onClick={() => aller(-1)} aria-label="Vidéo précédente" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[#242424] shadow-[0_0_0_1px_rgba(15,35,75,0.06)] hover:bg-[#fafafa]"><ChevronLeft className="size-4" /></button>
        <button type="button" onClick={() => aller(1)} aria-label="Vidéo suivante" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-[#242424] shadow-[0_0_0_1px_rgba(15,35,75,0.06)] hover:bg-[#fafafa]"><ChevronRight className="size-4" /></button>
      </div>
      <div className="px-2 pb-2">
        {/* Hauteur fixe : la bannière ne saute pas d'une vidéo verticale à une horizontale. */}
        <div className="mx-auto mt-2 flex h-[min(360px,calc((100vw-5rem)*0.5625))] justify-center">
          <div key={c.video} className={`relative h-full max-w-full overflow-hidden rounded-[14px] bg-black animate-in fade-in duration-500 ${c.vertical ? "aspect-[9/16]" : "aspect-video"}`}>
            <VideoVitrine nom={c.video} alt={`${c.format} réalisé avec Faceless One : ${c.titre}`} />
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
              {c.puces.map((p) => <span key={p} className="rounded-[8px] bg-white/90 px-2.5 py-1 text-[12.5px] font-medium text-[#242424] backdrop-blur">{p}</span>)}
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 px-2">
          <p className="min-w-0 flex-1 text-[14px] text-[#6a6e78]"><span className="font-semibold text-[#242424]">Créé avec</span> {c.avec}</p>
          <div className="flex items-center gap-1.5">
            {items.map((x, i) => (
              <button key={x.video} type="button" onClick={() => setN(i)} aria-label={`Voir : ${x.titre}`} aria-current={i === n}
                className={`h-1.5 rounded-full transition-all ${i === n ? "w-5 bg-[#242424]" : "w-1.5 bg-[#242424]/25 hover:bg-[#242424]/50"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- « Écris-la en une phrase » : la demande s'écrit toute seule ---------------- */

export function DemandeQuiSEcrit({ phrases }: { phrases: { avant: string; cle: string; apres: string }[] }) {
  const [n, setN] = useState(0)
  const [k, setK] = useState(0)
  const p = phrases[n % phrases.length]
  const total = p.avant.length + p.cle.length + p.apres.length
  useEffect(() => {
    const t = setTimeout(() => {
      if (k < total) setK(k + 1)
      else { setK(0); setN(n + 1) }
    }, k < total ? 38 : 2600)
    return () => clearTimeout(t)
  }, [k, n, total])
  const a = p.avant.slice(0, k)
  const c = p.cle.slice(0, Math.max(0, k - p.avant.length))
  const d = p.apres.slice(0, Math.max(0, k - p.avant.length - p.cle.length))
  return (
    <div>
      <p className="cal-titre min-h-[8.5em] text-[clamp(1.6rem,3vw,2.75rem)] leading-[1.15] text-[#858993]">
        {a}{c ? <span className="rounded-[6px] bg-[#e5e7eb] text-[#242424]">{c}</span> : null}{d}<span className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.1em] animate-pulse bg-[#242424]" />
      </p>
      <span className="mt-6 inline-flex items-center gap-2 rounded-[8px] bg-[#f3f4f6] px-2.5 py-1 text-[12.5px] text-[#6a6e78]">
        {k < total ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}{k < total ? "Votre agent écrit…" : "Vidéo lancée"}
      </span>
    </div>
  )
}

/**
 * Démonstration du suivi en direct : les étapes passent « en cours » puis se cochent
 * l'une après l'autre, et la boucle repart. Mouvement réduit demandé : état figé.
 */
export function SuiviAnime({ etapes }: { etapes: string[] }) {
  const [n, setN] = useState(3)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let i = 3
    const t = setInterval(() => { i = (i + 1) % (etapes.length + 3); setN(Math.min(i, etapes.length)) }, 1100)
    return () => clearInterval(t)
  }, [etapes.length])
  return (
    <>
      {etapes.map((e, i) => {
        const fait = i < n, enCours = i === n
        return (
          <p key={e} className="flex items-center gap-2.5 py-1.5 text-[13px] text-[#242424]">
            <span className={`grid size-5 place-items-center rounded-full transition-colors duration-300 ${fait ? "bg-[#242424] text-white" : "border border-[#d1d5db]"}`}>
              {fait ? <Check className="size-3" /> : enCours ? <Loader2 className="size-3 animate-spin text-[#6a6e78]" /> : null}
            </span>
            <span className={`transition-colors duration-300 ${fait ? "" : "text-[#6a6e78]"}`}>{e}</span>
            {enCours ? <span className="ml-auto text-[11px] text-[#6a6e78]">en cours</span> : null}
            {n === etapes.length && i === etapes.length - 1 ? <span className="ml-auto text-[11px] font-medium text-[#242424]">livrée</span> : null}
          </p>
        )
      })}
    </>
  )
}
