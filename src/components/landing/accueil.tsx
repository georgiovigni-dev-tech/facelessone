"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { ArrowRight, Check, Copy, Plus } from "lucide-react"
import Link from "@/components/landing/lien"
import { VideoVitrine } from "@/components/landing/video-vitrine"
import { LogoMarque, type Marque } from "@/components/landing/marques"
import { cn } from "@/lib/utils"

/* Éléments animés de la page d'accueil (référence hedra.com). */

/* ---------------- Héros : petits pixels qui suivent la souris ---------------- */

const TEINTES = ["#ff6a45", "#ffffff", "#4b8be8", "#2fb3a6"]

/** Des carrés de couleur s'allument sous la souris puis s'éteignent. Rien sur écran tactile. */
export function Pixels() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current, c = el?.getContext("2d"), zone = el?.parentElement
    if (!el || !c || !zone || !matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let grains: { x: number; y: number; r: number; v: number; k: string }[] = [], id = 0
    const boucle = () => {
      c.clearRect(0, 0, el.width, el.height)
      grains = grains.filter((g) => (g.v -= 0.018) > 0)
      for (const g of grains) { c.globalAlpha = Math.min(1, g.v * 1.4); c.fillStyle = g.k; c.fillRect(g.x, g.y, g.r, g.r) }
      id = grains.length ? requestAnimationFrame(boucle) : 0
    }
    const bouge = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      if (el.width !== b.width || el.height !== b.height) { el.width = b.width; el.height = b.height }
      for (let i = 0; i < 2; i++) grains.push({
        x: Math.round((e.clientX - b.left + (Math.random() - 0.5) * 110) / 8) * 8, y: Math.round((e.clientY - b.top + (Math.random() - 0.5) * 110) / 8) * 8,
        r: Math.random() < 0.7 ? 4 : 8, v: 0.4 + Math.random() * 0.6, k: TEINTES[(Math.random() * 4) | 0],
      })
      if (!id) id = requestAnimationFrame(boucle)
    }
    zone.addEventListener("pointermove", bouge)
    return () => { zone.removeEventListener("pointermove", bouge); cancelAnimationFrame(id) }
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
}

/* ---------------- Réalisations : grande carte et quatre onglets ---------------- */

export type Creation = { video: string; titre: string; format: string; infos: string; avec: string; vertical?: boolean }

const DUREE = 7

/** Avance seule toutes les 7 s (la ligne orange se remplit), s'arrête au survol. Sur téléphone : cartes à faire glisser. */
export function Realisations({ items }: { items: Creation[] }) {
  const [n, setN] = useState(0)
  const [pause, setPause] = useState(false)
  const c = items[n]
  const bouton = "inline-flex h-10 w-fit items-center gap-2 rounded-[2px] bg-primary px-4 text-[14px] font-medium tracking-[-0.03em] text-primary-foreground hover:bg-primary/85"
  return (
    <>
      <div className="mt-12 hidden md:block" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
        <div className="relative h-[480px] overflow-hidden rounded-[16px] bg-panneau">
          <div key={c.video} className="absolute inset-0 animate-in fade-in duration-700">
            <div className={cn("absolute inset-y-0", c.vertical ? "right-[13%] aspect-[9/16] [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]" : "right-0 aspect-video [mask-image:linear-gradient(90deg,transparent,#000_42%)]")}>
              <VideoVitrine nom={c.video} alt={`${c.format} réalisé avec Faceless One : ${c.titre}`} />
            </div>
            <div className="absolute inset-y-0 left-0 flex w-[54%] flex-col justify-between bg-gradient-to-r from-panneau via-panneau/80 to-transparent p-10 lg:p-12">
              <div>
                <h3 className="titre max-w-[11ch] text-[clamp(2.3rem,4.45vw,3.56rem)] leading-none">{c.titre}</h3>
                <p className="mt-6 max-w-[380px] text-[18px] leading-[28px] font-light text-foreground/80 lg:text-[20px] lg:leading-[30px]">{c.avec}</p>
              </div>
              <Link href="/tableau-de-bord/modeles" className={bouton}>Voir les modèles <ArrowRight className="size-4" /></Link>
            </div>
          </div>
        </div>
        <div role="tablist" aria-label="Réalisations" className="mt-6 grid grid-cols-4 gap-6">
          {items.map((x, i) => (
            <button key={x.video} type="button" role="tab" aria-selected={i === n} onClick={() => setN(i)} className="group text-left">
              <span className="relative block h-0.5 overflow-hidden bg-foreground/15">
                {i === n ? <span key={n} onAnimationEnd={() => setN((n + 1) % items.length)} className="absolute inset-0 origin-left bg-vif motion-reduce:!animate-none"
                  style={{ animation: `avance ${DUREE}s linear forwards`, animationPlayState: pause ? "paused" : "running" }} /> : null}
              </span>
              <span className={cn("mt-4 block text-[16px] transition-colors", i === n ? "text-foreground" : "text-foreground/65 group-hover:text-foreground")}>{x.format}</span>
              <span className="mt-1 block text-[14px] text-muted-foreground">{x.infos}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="-mx-6 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 [scrollbar-width:none] md:hidden">
        {items.map((x) => (
          <article key={x.video} className="flex h-[470px] w-[291px] shrink-0 snap-center flex-col overflow-hidden rounded-[16px] bg-panneau">
            <div className="relative h-[190px] shrink-0 [mask-image:linear-gradient(#000_60%,transparent)]"><VideoVitrine nom={x.video} alt={`${x.format} réalisé avec Faceless One : ${x.titre}`} /></div>
            <div className="flex flex-1 flex-col px-6 pb-6">
              <h3 className="titre text-[28px] leading-8">{x.titre}</h3>
              <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{x.avec}</p>
              <Link href="/tableau-de-bord/modeles" className={cn(bouton, "mt-auto")}>Voir les modèles <ArrowRight className="size-4" /></Link>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

/* ---------------- Séances avec un agent ---------------- */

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
    { qui: "outil", t: "creer_video(sujet, format: \"short-3d\", duree: 60)", r: "Projet créé dans « Mes créations »" },
    { qui: "outil", t: "creer_video(histoire)", r: "5 crédits réservés (1 min prévue) · suivi en direct ouvert" },
    { qui: "agent", t: "Script écrit (128 mots). Voix off calée, 14 plans montés." },
    { qui: "outil", t: "etat_rendu", r: "ma-video.mp4 · 0:58 · 1080×1920" },
    { qui: "agent", t: "C'est prêt. La vidéo est dans votre bibliothèque, prête à publier." },
  ] },
  { id: "chatgpt", nom: "ChatGPT", marque: "openai", lignes: [
    { qui: "moi", t: "Prépare trois Shorts pour la semaine : une énigme, une histoire en blocs, une motivation." },
    { qui: "outil", t: "creer_video ×3", r: "3 projets créés" },
    { qui: "agent", t: "C'est fait. J'ai créé les trois projets dans votre chaîne, chacun avec son format. Vous pouvez suivre leur avancée en direct dans l'onglet Rendus." },
    { qui: "moi", t: "Lance l'énigme en premier." },
    { qui: "outil", t: "creer_video(histoire)", r: "Rendu lancé · 5 crédits réservés" },
    { qui: "agent", t: "L'énigme est en cours de montage. Je vous préviens dès qu'elle est prête." },
  ] },
  { id: "gemini", nom: "Gemini", marque: "googlegemini", lignes: [
    { qui: "moi", t: "Il me reste combien de crédits ?" },
    { qui: "outil", t: "solde_credits", r: "190 crédits" },
    { qui: "agent", t: "Il vous reste 190 crédits, soit 19 vidéos produites par votre agent." },
  ] },
]

function Lignes({ s }: { s: (typeof SEANCES)[number] }) {
  if (s.terminal) {
    return (
      <div className="font-mono text-[12.5px] leading-6 text-foreground/85 sm:text-[13px]">
        {s.lignes.map((l, i) => l.qui === "moi" ? (
          <p key={i} className="mt-3 bg-foreground/[0.07] px-2 py-1 text-foreground first:mt-0"><span className="text-muted-foreground">&gt;</span> {l.t}</p>
        ) : l.qui === "agent" ? (
          <p key={i} className="mt-3"><span className="text-foreground">●</span> {l.t}</p>
        ) : (
          <div key={i} className="mt-3 break-words">
            <p><span className="text-vif">■</span> <span className="font-semibold text-foreground">faceless-one - {l.t}</span> <span className="text-muted-foreground">(MCP)</span></p>
            <p className="pl-4 text-muted-foreground">⎿&nbsp; {l.r}</p>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="grid gap-4">
      {s.lignes.map((l, i) => l.qui === "moi" ? (
        <p key={i} className="ml-auto max-w-[85%] rounded-[4px] bg-primary px-4 py-2.5 text-[14px] leading-relaxed text-primary-foreground">{l.t}</p>
      ) : l.qui === "outil" ? (
        <p key={i} className="flex w-fit max-w-full items-center gap-2.5 border px-3 py-1.5 text-[12.5px] text-muted-foreground">
          <span className="size-2 shrink-0 bg-vif" /><span className="truncate font-mono">{l.t}</span><span className="hidden truncate sm:inline">{l.r}</span><Check className="size-3.5 shrink-0 text-foreground" />
        </p>
      ) : (
        <div key={i} className="flex max-w-[92%] gap-3">
          {s.marque ? <LogoMarque m={s.marque} couleur="currentColor" className="mt-1 size-4 shrink-0" /> : null}
          <p className="text-[14px] leading-relaxed text-foreground/90">{l.t}</p>
        </div>
      ))}
    </div>
  )
}

export function Seances() {
  const [actif, setActif] = useState(SEANCES[0].id)
  const s = SEANCES.find((x) => x.id === actif) ?? SEANCES[0]
  return (
    <div className="flex min-w-0 flex-col border">
      <div role="tablist" aria-label="Exemples de conversation" className="flex overflow-x-auto border-b [scrollbar-width:none]">
        {SEANCES.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === actif} type="button" onClick={() => setActif(x.id)}
            className={cn("-mb-px flex h-12 shrink-0 items-center gap-2 border-b-2 px-4 text-[14px] font-medium transition-colors sm:px-5", x.id === actif ? "border-vif text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {x.marque ? <LogoMarque m={x.marque} couleur="currentColor" className="size-3.5" /> : null}{x.nom}
          </button>
        ))}
      </div>
      <div className="min-h-[380px] flex-1 bg-panneau p-5 sm:p-7"><Lignes s={s} /></div>
    </div>
  )
}

/* ---------------- Connecter son agent ---------------- */

const rienAEcouter = () => () => {}

/** L'adresse du serveur MCP est lue dans le navigateur : la page d'accueil reste ainsi 100 % statique. */
export function Connexion() {
  const origine = useSyncExternalStore(rienAEcouter, () => window.location.origin, () => "")
  const url = `${origine}/api/mcp`
  const contenus: Record<string, string> = {
    Prompt: `Connecte-toi au serveur MCP de Faceless One (${url}), lis mes formats et crée un Short de 60 secondes sur le sujet que je te donne. Raconte chaque étape avec avancer_rendu.`,
    MCP: `{\n  "mcpServers": {\n    "faceless-one": { "url": "${url}" }\n  }\n}`,
    "Claude Code": `claude mcp add --transport http faceless-one ${url}`,
  }
  const [actif, setActif] = useState("Prompt")
  const [ok, setOk] = useState(false)
  return (
    <div className="flex min-w-0 flex-col border">
      <div className="flex items-center border-b pr-2">
        {Object.keys(contenus).map((k) => (
          <button key={k} type="button" onClick={() => setActif(k)}
            className={cn("-mb-px h-12 border-b-2 px-4 text-[14px] font-medium whitespace-nowrap transition-colors sm:px-5", k === actif ? "border-vif text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{k}</button>
        ))}
        <button type="button" aria-label="Copier" onClick={() => { navigator.clipboard?.writeText(contenus[actif]); setOk(true); setTimeout(() => setOk(false), 1500) }}
          className="ml-auto grid size-9 place-items-center text-muted-foreground hover:text-foreground">{ok ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
      </div>
      <pre className="flex-1 bg-panneau p-5 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap text-foreground/90 sm:p-7">{contenus[actif]}</pre>
      <p className="border-t px-5 py-4 text-[14px] text-muted-foreground sm:px-7">Votre agent s&apos;autorise lui-même, sans clé à copier.</p>
    </div>
  )
}

/* ---------------- Questions ---------------- */

export function Questions({ items }: { items: { q: string; r: string }[] }) {
  return (
    <div className="border-t border-foreground/15">
      {items.map((f) => (
        <details key={f.q} className="group border-b border-foreground/15">
          <summary className="flex min-h-[76px] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] font-medium tracking-[-0.03em] sm:text-[22px] [&::-webkit-details-marker]:hidden">
            {f.q}<Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" strokeWidth={1.5} />
          </summary>
          <p className="max-w-[640px] pb-7 text-[16px] leading-[25px] text-muted-foreground">{f.r}</p>
        </details>
      ))}
    </div>
  )
}
