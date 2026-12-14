import { Suspense } from "react"
import Link from "next/link"
import { headers } from "next/headers"
import { connection } from "next/server"
import { ArrowRight, AudioLines, BarChart3, Check, ChevronDown, Clapperboard, Code2, LayoutGrid, MonitorSmartphone, Radio } from "lucide-react"
import { Pied } from "@/components/landing/cadre"
import { EnteteCal } from "@/components/landing/entete-cal"
import { MessageSuppression } from "@/components/landing/message-suppression"
import { VideoVitrine } from "@/components/landing/video-vitrine"
import { LogoMarque, MARQUES, type Marque } from "@/components/landing/marques"
import { DefileCreations, AccordeonPhrase, DemandeQuiSEcrit, OngletsAgents, OngletsConnexion, SuiviAnime, type CreationCal } from "@/components/landing/accueil-cal"
import { polices } from "@/components/landing/polices"

/* Mise en page de référence : cal.com/fr (police Cal Sans, encre #242424, gris #f3f4f6, grands arrondis). */

const R2 = "https://pub-1769225831764c9a887f2247bef0ce2b.r2.dev/faceless-one"
const LARGEUR = "mx-auto w-full max-w-[1340px] px-[22px] sm:px-6"

/* ---------------- Boutons et titres ---------------- */

const OMBRE = "shadow-[0_0_0_1px_rgba(15,35,75,0.06),0_1px_2px_rgba(15,35,75,0.04)]"

function BoutonNoir({ href, children, grand = false }: { href: string; children: React.ReactNode; grand?: boolean }) {
  return (
    <Link href={href} className={`inline-flex items-center justify-center gap-1.5 bg-[#242424] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition hover:bg-[#3a3a3a] ${grand ? "h-14 rounded-[14px] px-7 text-[18px] sm:h-16 sm:text-[20px]" : "h-9 rounded-[12px] px-3.5 text-[14px]"}`}>
      {children}
    </Link>
  )
}

function BoutonBlanc({ href, children, grand = false }: { href: string; children: React.ReactNode; grand?: boolean }) {
  return (
    <Link href={href} className={`inline-flex items-center justify-center gap-1.5 bg-white font-medium text-[#242424] transition hover:bg-[#f9fafb] ${OMBRE} ${grand ? "h-14 rounded-[14px] px-7 text-[18px] sm:h-16 sm:text-[20px]" : "h-9 rounded-[12px] px-3.5 text-[14px]"}`}>
      {children}
    </Link>
  )
}

function Etiquette({ children }: { children: React.ReactNode }) {
  return <span className={`inline-flex h-7 items-center rounded-[8px] bg-white px-2.5 text-[13px] font-medium text-[#242424] ${OMBRE}`}>{children}</span>
}

/** En-tête de section façon cal.com : étiquette + grand titre à gauche, texte gris et boutons à droite. */
function TeteSection({ etiquette, titre, texte, boutons }: { etiquette?: string; titre: React.ReactNode; texte?: string; boutons?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-end">
      <div>
        {etiquette ? <Etiquette>{etiquette}</Etiquette> : null}
        <h2 className="cal-titre mt-5 max-w-[13ch] text-[34px] sm:text-[clamp(2.3rem,4.2vw,3.5rem)] leading-[1.05] tracking-[-0.01em] text-[#242424]">{titre}</h2>
      </div>
      {texte || boutons ? (
        <div>
          {texte ? <p className="max-w-xl text-[17px] sm:text-[clamp(1.1rem,1.7vw,1.5rem)] leading-snug text-[#858993]">{texte}</p> : null}
          {boutons ? <div className="mt-6 flex flex-wrap gap-2">{boutons}</div> : null}
        </div>
      ) : null}
    </div>
  )
}

/* ---------------- 1. Héros ---------------- */

function Heros() {
  return (
    <section className={`${LARGEUR} pt-16 text-center sm:pt-24`}>
      <Link href="/docs/api/mcp" className="group inline-flex h-10 max-w-full items-center gap-2 rounded-full bg-[#242424] pr-3 pl-1.5 text-[13px] font-semibold whitespace-nowrap sm:h-11 sm:gap-3 sm:pr-4 sm:text-[15px] text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition hover:bg-[#3a3a3a]">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold tracking-wide text-[#242424]">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75 motion-reduce:animate-none" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
          NOUVEAU
        </span>
        <span className="min-w-0 truncate">Serveur MCP pour vos agents IA</span> <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
      </Link>
      <h1 className="cal-titre mx-auto mt-8 max-w-[15ch] text-[clamp(2.6rem,6.2vw,5rem)] leading-[1.08] tracking-[-0.01em] text-[#242424]">
        Des vidéos{" "}
        <span className="relative mx-1 inline-block h-[0.78em] w-[1.39em] translate-y-[0.08em] overflow-hidden rounded-[14px] bg-black align-baseline">
          <VideoVitrine nom="coupe" alt="" />
        </span>{" "}
        sans visage,{" "}
        <span style={{ fontFamily: "var(--font-inter)" }} className={`mx-1 inline-flex h-[0.78em] translate-y-[0.04em] items-center gap-[0.5em] rounded-[14px] bg-white px-[0.5em] align-baseline text-[0.2em] leading-tight font-medium tracking-normal shadow-[0_0_0_1px_rgba(15,35,75,0.1),0_2px_6px_-2px_rgba(15,35,75,0.15)]`}>
          <span className="grid size-[1.6em] place-items-center rounded-full bg-[#242424] text-white"><Check className="size-[0.9em]" /></span>
          <span className="text-left"><span className="block text-[#6a6e78]">Rendu</span><span className="block">9:16 · 58 s</span></span>
        </span>{" "}
        prêtes en quelques minutes
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-[17px] text-[#6a6e78] sm:text-[20px]">Votre agent IA écrit, votre voix raconte, Faceless One monte.</p>
      <div className="mx-auto mt-8 grid max-w-[346px] gap-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
        <BoutonNoir href="/inscription" grand>Commencer gratuitement</BoutonNoir>
        <BoutonBlanc href="#studio" grand>Voir le studio</BoutonBlanc>
      </div>
      <p className="mt-5 text-[14px] text-[#676b75]">Inscription sur invitation. Aucune carte bancaire requise. Pour les agents : lisez <Link href="/docs/api/mcp" className="underline underline-offset-2">la doc MCP</Link>.</p>
      <div className="mt-5 flex justify-center gap-4" aria-label="Agents compatibles">
        {(["claude", "openai", "googlegemini", "n8n"] as Marque[]).map((m) => <LogoMarque key={m} m={m} couleur="#9ca3af" className="size-4" />)}
      </div>

      {/* Grande image : vraie photo + le studio dans une fenêtre. */}
      <div className="relative mt-14 overflow-hidden rounded-[16px] bg-[#f3f4f6]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${R2}/accueil-heros.webp`} alt="Une créatrice travaille sur son ordinateur dans un bureau lumineux" width={1600} height={900} className="h-[420px] w-full object-cover sm:h-[560px] lg:h-[700px]" />
        <div className="absolute inset-x-4 top-10 mx-auto max-w-[940px] overflow-hidden rounded-[10px] bg-white text-left shadow-[0_0_0_0.5px_rgba(0,0,0,0.16),0_1px_2px_rgba(0,0,0,0.06),0_24px_48px_-12px_rgba(0,0,0,0.25)] sm:top-16">
          <div className="flex items-center gap-2 border-b bg-[#f9fafb] px-3 py-2">
            <span className="size-2.5 rounded-full bg-[#e5e7eb]" /><span className="size-2.5 rounded-full bg-[#e5e7eb]" /><span className="size-2.5 rounded-full bg-[#e5e7eb]" />
            <span className="mx-auto rounded-[6px] bg-white px-3 py-0.5 text-[11.5px] text-[#6a6e78] shadow-[0_0_0_1px_rgba(15,35,75,0.06)]">faceless.one/tableau-de-bord/creer</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/api/vitrine/studio.webp?v=2" alt="Le studio Faceless One : panneau de création à gauche, vidéos en cours à droite" width={1440} height={860} className="w-full object-cover" />
        </div>
      </div>

      <p className="mt-12 text-[14px] text-[#676b75]">Publiez là où votre public regarde déjà</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
        {(["youtube", "tiktok", "instagram", "facebook", "x"] as Marque[]).map((m) => (
          <span key={m} className="flex items-center gap-2 text-[17px] font-semibold text-[#6a6e78]"><LogoMarque m={m} couleur="#6a6e78" className="size-5" />{MARQUES[m].nom}</span>
        ))}
      </div>
    </section>
  )
}

/* ---------------- 2. Une semaine → une phrase ---------------- */

const PHRASE = [
  { t: "Toute la production, automatisée", d: "Script, voix off, visuels, sous-titres et montage sont produits selon les codes du format choisi. Aucun logiciel, aucune compétence technique." },
  { t: "Une idée, un format : c'est lancé", d: "Un titre ou une idée suffit. Le format fixe la structure, le rythme et la durée qui retiennent l'attention." },
  { t: "Prête à publier, au bon format", d: "Suivez la production étape par étape, puis récupérez une vidéo finalisée, calibrée pour chaque réseau." },
]

const RENDUS = [
  ["Énigme", "9:16 · 2 min", "Terminé"],
  ["Short 3D", "9:16 · 60 s", "Terminé"],
  ["Documentaire 3D", "16:9 · 10 min", "Montage"],
  ["Motivation", "9:16 · 45 s", "Voix"],
]

function UnePhrase() {
  return (
    <section className={`${LARGEUR} grid grid-cols-1 gap-10 py-[72px] sm:py-28 lg:grid-cols-2 lg:items-center`}>
      <div>
        <h2 className="cal-titre max-w-[14ch] text-[34px] sm:text-[clamp(2.3rem,4.2vw,3.5rem)] leading-[1.05] tracking-[-0.01em] text-[#242424]">D&apos;une phrase à la vidéo publiée.</h2>
        <AccordeonPhrase items={PHRASE} />
        <p className="mt-6 max-w-md text-[14px] text-[#374151]"><span className="font-semibold">Faceless One</span> applique les codes des formats qui performent. Vous choisissez le sujet et l&apos;angle ; script, voix, images et montage sont produits pour vous.</p>
      </div>
      <div className="relative overflow-hidden rounded-[18px] bg-[#f3f4f6]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${R2}/accueil-phrase.webp`} alt="Un créateur regarde son téléphone, détendu" width={800} height={1000} loading="lazy" className="h-[560px] w-full object-cover sm:h-[680px]" />
        <div className="absolute inset-x-4 bottom-4 rounded-[14px] bg-white p-3 shadow-[0_0_0_0.5px_rgba(0,0,0,0.16),0_12px_32px_-8px_rgba(0,0,0,0.25)] sm:inset-x-8 sm:bottom-8">
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <p className="text-[14px] font-semibold text-[#242424]">Rendus</p>
            <p className="text-[12px] text-[#6a6e78]">4 cette semaine</p>
          </div>
          {RENDUS.map(([t, f, e]) => (
            <div key={t} className="flex items-center gap-3 border-t px-2 py-2.5">
              <span className="grid size-8 place-items-center rounded-full bg-[#f3f4f6]"><Clapperboard className="size-4 text-[#242424]" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium text-[#242424]">{t}</p>
                <p className="truncate text-[12px] text-[#6a6e78]">{f}</p>
              </div>
              <span className={`text-[12px] ${e === "Terminé" ? "text-[#242424]" : "text-[#6a6e78]"}`}>{e}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 3. Ton agent, où que tu travailles ---------------- */

function OuQueTuTravailles() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28`}>
      <TeteSection etiquette="Agents IA" titre="Pilotez votre production depuis votre agent IA."
        texte="Claude, Claude Code, ChatGPT ou Gemini : votre agent lit vos formats, écrit le script, lance le rendu et dépose la vidéo dans votre bibliothèque."
        boutons={<><BoutonNoir href="/tableau-de-bord/agents">Brancher mon agent <ArrowRight className="size-3.5" /></BoutonNoir><BoutonBlanc href="/docs/api/mcp">Lire la doc MCP <ArrowRight className="size-3.5" /></BoutonBlanc></>} />
      <OngletsAgents />
    </section>
  )
}

/* ---------------- 4. Un studio pour toutes tes vidéos (grille) ---------------- */

/**
 * La bande des formats : une vidéo, puis une tuile noire, en alternance — jamais deux noires de suite.
 * Les vidéos sont de vrais extraits (vitrine/) ; les formats sans vidéo d'exemple passent en noir,
 * avec un mot fort plutôt qu'une photo hors sujet.
 */
const VIDEOS_BANDE: [video: string, nom: string][] = [
  ["enigme", "Énigme"], ["short", "Short 3D"], ["blocs", "Histoire en blocs"], ["calcul", "Démonstration"],
  ["motivation", "Motivation"], ["wifi", "Short documentaire"], ["coupe", "Vue en coupe"], ["astuces", "Astuce animée"],
  ["documentaire", "Documentaire 3D"], ["echecs", "Short documentaire"], ["maths", "Short documentaire"],
]
const NOIRES_BANDE: [nom: string, gros: string, phrase: string][] = [
  ["Tableau blanc", "Main", "Une main dessine l'idée au tableau"],
  ["Faux SMS", "SMS", "Une conversation qui s'écrit bulle après bulle"],
  ["Studio 99 styles", "99 styles", "Aquarelle, croquis, 3D, gravure… au choix"],
  ["Classement", "Top 10", "Du 10e au 1er, la tension monte"],
  ["Illustration plate", "Argent", "Une leçon d'argent en illustration plate"],
  ["Quiz", "Quiz", "Une question, un compte à rebours, la réponse"],
  ["Dessin animé 3D", "3D", "Des personnages animés qui racontent l'histoire"],
  ["Business en néon", "Néon", "Le business expliqué en lumières néon"],
  ["Tu préfères…", "A ou B", "Deux choix, un pourcentage, un débat"],
  ["Liste animée", "10 idées", "Un texte qui s'anime, ligne après ligne"],
  ["Infographie", "Actu", "L'actualité en chiffres et en cartes"],
  ["Post commenté", "Post", "Un post commenté, réaction après réaction"],
  ["Corps en 3D", "Corps", "La science du corps humain en 3D"],
  ["Histoire Reddit", "Récit", "Une histoire vraie racontée à voix haute"],
  ["Pub produit 3D", "Produit", "Votre produit en 3D, sans voix"],
  ["Pub de marque", "Marque", "Une pub ou un tuto pour votre marque"],
]
type TuileBande = { nom: string; video?: string; gros?: string; phrase?: string }
const BANDE: TuileBande[] = NOIRES_BANDE.flatMap(([nom, gros, phrase], i) => {
  const [video, nomVideo] = VIDEOS_BANDE[i % VIDEOS_BANDE.length]
  return [{ nom: nomVideo, video }, { nom, gros, phrase }]
})

function Carte({ titre, texte, large = false, children }: { titre: string; texte: string; large?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col rounded-[18px] bg-[#f3f4f6] p-2 ${large ? "lg:col-span-2" : ""}`}>
      {/* Le visuel prend toute la carte ; seul le titre reste, en gras. `texte` sert aux lecteurs d'écran. */}
      <div className="relative flex h-[300px] flex-1 items-center justify-center overflow-hidden rounded-[14px]">{children}</div>
      <h3 className="cal-titre px-4 pt-2 pb-3 text-center text-[17px] text-[#242424]">{titre}<span className="sr-only"> : {texte}</span></h3>
    </div>
  )
}

const Fenetre = ({ className = "", children }: { className?: string; children: React.ReactNode }) => (
  <div className={`rounded-[12px] bg-white ${OMBRE} ${className}`}>{children}</div>
)

function Studio() {
  return (
    <section id="studio" className={`${LARGEUR} scroll-mt-24 py-[72px] sm:py-28`}>
      <TeteSection titre="Un studio complet, du script à la publication." />
      <div className="mt-12 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Carte large titre="Des formats éprouvés" texte="Énigmes, Shorts 3D, documentaires, histoires : chaque format applique les codes qui retiennent l'attention.">
          <div className="group/defile relative h-full w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="flex h-full w-max animate-defile items-center gap-3 px-1.5 group-hover/defile:[animation-play-state:paused] motion-reduce:animate-none">
              {[...BANDE, ...BANDE].map((t, i) => (
                <Fenetre key={i} className="w-[112px] shrink-0 overflow-hidden p-1.5 sm:w-[140px]">
                  <div aria-hidden={i >= BANDE.length || undefined} className="relative aspect-[9/16] overflow-hidden rounded-[8px] bg-[#242424]">
                    {t.video
                      ? <VideoVitrine nom={t.video} alt={`Exemple du format ${t.nom}`} />
                      : (
                        <div className="flex size-full flex-col justify-between p-3 text-left">
                          <span className="cal-titre text-[22px] leading-[1.05] text-white">{t.gros}</span>
                          <span className="text-[11px] leading-snug text-white/65">{t.phrase}</span>
                        </div>
                      )}
                  </div>
                  <p className="truncate px-0.5 pt-1.5 text-[11.5px] font-medium tracking-tight text-[#242424]">{t.nom}</p>
                </Fenetre>
              ))}
            </div>
          </div>
        </Carte>
        <Carte titre="Voix off synchronisée" texte="Une voix calée mot par mot, des sous-titres parfaitement synchronisés.">
          <Fenetre className="w-[92%] p-5">
            <div className="flex h-24 items-end justify-between gap-[3px]">
              {[30, 60, 45, 80, 55, 90, 40, 70, 50, 85, 35, 65, 45, 75, 30, 55, 70, 40, 60, 35, 80, 50, 65, 45, 75, 40].map((h, i) => <span key={i} className="w-[6px] rounded-full bg-[#242424]" style={{ height: `${h}%`, opacity: i < 13 ? 1 : 0.25 }} />)}
            </div>
            <p className="mt-5 text-center text-[17px] font-semibold text-[#242424]">Votre voix, calée sur <span className="rounded-[4px] bg-[#242424] px-1 text-white">chaque</span> mot</p>
          </Fenetre>
        </Carte>
        <Carte titre="Production suivie en direct" texte="Chaque étape est visible en temps réel, jusqu'à la livraison.">
          <Fenetre className="w-[92%] px-5 py-4">
            <SuiviAnime etapes={["Script", "Voix", "Storyboard", "Montage", "Rendu"]} />
          </Fenetre>
        </Carte>
        <Carte large titre="Tous les cadrages" texte="Vertical, horizontal ou carré : le bon format pour chaque réseau, en un clic.">
          <div className="flex w-full items-end justify-center gap-2 px-2 sm:w-auto sm:gap-4 sm:px-0">
            {[["9:16", "w-[22%] sm:w-[130px]", "Shorts, TikTok, Reels", "short", "aspect-[9/16]"], ["16:9", "w-[46%] sm:w-[340px]", "YouTube", "coree-large", "aspect-video"], ["1:1", "w-[26%] sm:w-[190px]", "Fil Instagram", "coupe", "aspect-square"]].map(([r, c, l, v, a]) => (
              <div key={r} className={`${c} shrink-0 text-center`}>
                <Fenetre className={`${a} relative w-full overflow-hidden p-1`}>
                  <div className="relative size-full overflow-hidden rounded-[8px] bg-black"><VideoVitrine nom={v} alt={`Vidéo au format ${r}`} /></div>
                  <span className="cal-titre absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] text-white">{r}</span>
                </Fenetre>
                <p className="mt-2 text-[11px] leading-tight text-[#6a6e78] sm:text-[11.5px]">{l}</p>
              </div>
            ))}
          </div>
        </Carte>
        <Carte large titre="Pilotable par vos agents IA" texte="Un serveur MCP standard : votre agent travaille directement dans votre studio.">
          <Fenetre className="w-[94%] overflow-hidden">
            <p className="border-b bg-[#f9fafb] px-4 py-2 font-mono text-[11.5px] text-[#6a6e78]">terminal</p>
            <pre className="p-4 font-mono text-[11.5px] leading-6 sm:p-5 sm:text-[13.5px] sm:leading-7 break-all whitespace-pre-wrap text-[#242424]">{`$ claude mcp add --transport http \\
    faceless-one https://faceless.one/api/mcp
✓ faceless-one connecté · 20 outils`}</pre>
          </Fenetre>
        </Carte>
        <Carte titre="Analyse des performances" texte="Vos statistiques analysées, avec des recommandations concrètes pour la prochaine vidéo.">
          <Fenetre className="w-[92%] p-5">
            <p className="text-[12px] text-[#6a6e78]">Rétention par vidéo</p>
            <div className="mt-3 flex h-44 items-end gap-2">
              {[40, 55, 48, 70, 62, 85].map((h, i) => <span key={i} className="flex-1 rounded-t-[4px] bg-[#242424]" style={{ height: `${h}%`, opacity: 0.35 + i * 0.13 }} />)}
            </div>
          </Fenetre>
        </Carte>
      </div>
    </section>
  )
}

/* ---------------- 5. Intégrations (schéma central) ---------------- */

const GAUCHE: Marque[] = ["youtube", "tiktok", "instagram", "facebook", "x"]
const DROITE: Marque[] = ["claude", "openai", "googlegemini", "kimi", "n8n"]

const INTEGRATIONS: { m: Marque; d: string }[] = [
  { m: "youtube", d: "Shorts et vidéos longues, au bon cadrage pour chaque chaîne." },
  { m: "tiktok", d: "Vidéos verticales en 9:16, prêtes à publier." },
  { m: "instagram", d: "Reels en 9:16 et posts carrés en 1:1." },
  { m: "facebook", d: "Les mêmes vidéos, cochées par réseau à la création." },
  { m: "x", d: "Le format « post commenté » pour les sujets d'actualité." },
  { m: "claude", d: "Claude crée vos vidéos par le serveur MCP de Faceless One." },
  { m: "openai", d: "ChatGPT crée vos vidéos par le serveur MCP de Faceless One." },
  { m: "googlegemini", d: "Gemini crée vos vidéos par le serveur MCP de Faceless One." },
  { m: "n8n", d: "Automatisez vos publications avec vos propres scénarios." },
]

function Schema() {
  // Même pas vertical des deux côtés : la colonne la plus longue fixe la hauteur, l'autre est centrée.
  const PAS = 90, H = 80 + (Math.max(GAUCHE.length, DROITE.length) - 1) * PAS
  const ys = (n: number) => Array.from({ length: n }, (_, i) => (H - (n - 1) * PAS) / 2 + i * PAS)
  const yg = ys(GAUCHE.length), yd = ys(DROITE.length)
  return (
    <div className="relative mx-auto max-w-[1100px]" style={{ height: H }}>
      <svg viewBox={`0 0 1100 ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {yg.map((y, i) => <path key={`g${i}`} d={`M 110 ${y} C 380 ${y}, 380 ${H / 2 - 20 + i * 10}, 550 ${H / 2 - 20 + i * 10}`} fill="none" stroke="#c9cbcf" strokeWidth="1.5" />)}
        {yd.map((y, i) => <path key={`d${i}`} d={`M 550 ${H / 2 - 25 + i * 10} C 720 ${H / 2 - 25 + i * 10}, 720 ${y}, 990 ${y}`} fill="none" stroke="#c9cbcf" strokeWidth="1.5" />)}
      </svg>
      {yg.map((y, i) => <Pastille key={GAUCHE[i]} m={GAUCHE[i]} style={{ left: "3%", top: y - 36 }} />)}
      {yd.map((y, i) => <Pastille key={DROITE[i]} m={DROITE[i]} style={{ right: "3%", top: y - 36 }} />)}
      <div className="absolute top-1/2 left-1/2 grid size-[144px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28px] bg-[#242424] shadow-[0_0_0_1px_rgba(0,0,0,0.1)]">
        <span aria-label="Faceless One" className="grid size-14 grid-cols-2 gap-[6px]">
          <span className="rounded-full bg-white" /><span className="rounded-full bg-white" /><span className="rounded-[6px] bg-white" /><span className="rounded-full bg-white/50" />
        </span>
      </div>
    </div>
  )
}

function Pastille({ m, style }: { m: Marque; style: React.CSSProperties }) {
  return (
    <span style={style} className={`absolute grid size-[72px] place-items-center rounded-[18px] bg-white ${OMBRE}`}>
      <LogoMarque m={m} className="size-9" />
    </span>
  )
}

function Integrations() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28`}>
      <TeteSection etiquette="Intégrations" titre="Connecté à vos réseaux et à vos agents IA."
        texte="Publiez là où votre audience regarde déjà, et pilotez la production depuis l'agent IA de votre choix."
        boutons={<><BoutonNoir href="/inscription">Commencer <ArrowRight className="size-3.5" /></BoutonNoir><BoutonBlanc href="/docs/api/mcp">Voir la doc <ArrowRight className="size-3.5" /></BoutonBlanc></>} />
      <div className="mt-12 rounded-[28px] bg-[#0f234b]/[0.045] p-4 sm:p-10">
        <div className="hidden md:block"><Schema /></div>
        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATIONS.map(({ m, d }) => (
            <div key={m} className="flex gap-3">
              <LogoMarque m={m} className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-[14.5px] font-semibold text-[#242424]">{MARQUES[m].nom}</p>
                <p className="mt-0.5 text-[13.5px] text-[#6a6e78]">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 6. Donne à tes agents un studio vidéo ---------------- */

async function UrlMcp() {
  await connection()
  const h = await headers()
  return <OngletsConnexion url={`${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/api/mcp`} />
}

function PourTesAgents() {
  return (
    <section id="agents" className={`${LARGEUR} grid grid-cols-1 scroll-mt-24 gap-10 py-[72px] sm:py-28 lg:grid-cols-2 lg:items-center`}>
      <div>
        <h2 className="cal-titre max-w-[13ch] text-[34px] sm:text-[clamp(2.3rem,4.2vw,3.5rem)] leading-[1.05] tracking-[-0.01em] text-[#242424]">Donnez à vos agents un studio vidéo.</h2>
        <p className="mt-5 max-w-xl text-[17px] sm:text-[clamp(1.1rem,1.7vw,1.5rem)] leading-snug text-[#858993]">Claude, Claude Code, ChatGPT, Gemini ou votre propre agent : connectez-le au serveur MCP et il produit vos vidéos de bout en bout.</p>
        <Suspense fallback={<div className="mt-8 h-[230px] rounded-[18px] border border-[#dee1e6]" />}><UrlMcp /></Suspense>
        <div className="mt-6 flex flex-wrap gap-2">
          <BoutonNoir href="/docs/api/mcp">Lire la doc MCP <ArrowRight className="size-3.5" /></BoutonNoir>
          <BoutonBlanc href="/tarifs">Voir les tarifs <ArrowRight className="size-3.5" /></BoutonBlanc>
        </div>
      </div>
      <div className="rounded-[28px] bg-[#f3f4f6] p-4 sm:p-8">
        <div className="flex justify-center gap-2">
          {(["claude", "openai", "googlegemini", "n8n"] as Marque[]).map((m) => (
            <span key={m} className={`grid size-10 place-items-center rounded-[12px] bg-white ${OMBRE}`}><LogoMarque m={m} className="size-5" /></span>
          ))}
        </div>
        <div className={`mt-6 rounded-[18px] bg-white p-5 ${OMBRE}`}>
          <p className="flex items-center gap-2 text-[12.5px] text-[#6a6e78]"><LogoMarque m="openai" className="size-3.5" /> ChatGPT · Faceless One connecté</p>
          <p className="mt-4 ml-auto w-fit max-w-[85%] rounded-[18px] bg-[#f3f4f6] px-4 py-2.5 text-[14px] text-[#0d0d0d]">Créez une énigme de 2 minutes au format vertical.</p>
          <div className="mt-4 grid gap-1.5 text-[12.5px] text-[#6a6e78]">
            {["lire_format enigme", "creer_projet", "demarrer_rendu", "avancer_rendu · script, voix, montage"].map((t) => <p key={t} className="flex items-center gap-2"><Check className="size-3.5" /> {t}</p>)}
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-[12px] border p-3">
            <span className="grid size-9 place-items-center rounded-[10px] bg-[#242424] text-white"><Clapperboard className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium text-[#242424]">ma-video.mp4</p>
              <p className="text-[12px] text-[#6a6e78]">Énigme · 9:16 · déposée dans votre bibliothèque</p>
            </div>
            <span className="rounded-[8px] bg-[#f3f4f6] px-2 py-1 text-[12px] text-[#242424]">Terminé</span>
          </div>
        </div>
        <div className={`mt-3 rounded-[18px] bg-white p-4 ${OMBRE}`}>
          <p className="text-[12px] text-[#6a6e78]">À venir</p>
          {[["Lun.", "Short 3D · 9:16"], ["Mer.", "Motivation · 9:16"]].map(([j, t]) => (
            <p key={j} className="mt-2 flex items-center gap-3 text-[13.5px] text-[#242424]"><span className="w-9 text-[12px] text-[#6a6e78]">{j}</span>{t}</p>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------- 7. Créé avec Faceless One ---------------- */

const CREATIONS: CreationCal[] = [
  { video: "coree-large", titre: "Un documentaire raconté en 3D", format: "Documentaire 3D", puces: ["10 min", "8 chapitres", "16:9"], avec: "Documentaire 3D, voix off, sous-titres mot par mot" },
  { video: "enigme", titre: "Une énigme au format vertical", format: "Énigme", puces: ["2 min", "9:16"], avec: "Format Énigme, structure de rétention", vertical: true },
  { video: "venise-large", titre: "Une vue en coupe animée", format: "Vue en coupe", puces: ["16:9", "3D"], avec: "Vue en coupe, caméra animée" },
  { video: "blocs", titre: "Une histoire en blocs", format: "Histoire en blocs", puces: ["60 s", "9:16"], avec: "Histoire en blocs, personnages 3D", vertical: true },
]

function Creations() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28`}>
      <TeteSection titre="Produit avec Faceless One."
        texte="Documentaires, énigmes, vues en coupe, récits : des vidéos réelles, produites de bout en bout par le studio."
        boutons={<BoutonBlanc href="/tableau-de-bord/modeles">Voir les modèles <ArrowRight className="size-3.5" /></BoutonBlanc>} />
      <DefileCreations items={CREATIONS} />
    </section>
  )
}

/* ---------------- 8. Écris-la en une phrase ---------------- */

const DEMANDES = [
  { avant: "Crée un Short de 60 secondes ", cle: "sur mon sujet", apres: ", avec voix off et sous-titres." },
  { avant: "Prépare une énigme ", cle: "au format vertical", apres: ", prête pour TikTok et YouTube Shorts." },
  { avant: "Raconte en 3D ", cle: "une histoire vraie", apres: ", en dix minutes et huit chapitres." },
]

function UnePhraseSuffit() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28`}>
      <TeteSection etiquette="Studio" titre="Décrivez votre vidéo. Nous la produisons."
        texte="Formulez votre idée comme vous la présenteriez à un monteur. Structure, script, voix et montage s'enchaînent automatiquement."
        boutons={<BoutonNoir href="/inscription">Créer ma première vidéo <ArrowRight className="size-3.5" /></BoutonNoir>} />
      <div className="mt-12 grid grid-cols-1 gap-2 rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgba(15,35,75,0.07)] lg:grid-cols-2">
        <div className="p-6 sm:p-10">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-[#242424]"><span className="grid size-5 grid-cols-2 gap-[2px]"><span className="rounded-full bg-[#242424]" /><span className="rounded-full bg-[#242424]" /><span className="rounded-[2px] bg-[#242424]" /><span className="rounded-full bg-[#242424]/40" /></span>Faceless One <span className="rounded-[6px] bg-[#f3f4f6] px-1.5 text-[11px] text-[#6a6e78]">Studio</span></p>
          <div className="mt-10"><DemandeQuiSEcrit phrases={DEMANDES} /></div>
        </div>
        <div className="flex items-center justify-center rounded-[18px] bg-[#f3f4f6] p-8">
          <div className="relative aspect-[9/16] w-full max-w-[280px] overflow-hidden rounded-[14px] bg-black shadow-[0_12px_32px_-8px_rgba(0,0,0,0.3)]">
            <VideoVitrine nom="short" alt="Exemple de Short 3D produit à partir d'une phrase" />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 9. Galerie de modèles ---------------- */

const MODELES_VITRINE = [
  { image: "faux-sms", nom: "Faux SMS", cat: "Réseaux sociaux", d: "Une conversation qui s'affiche message par message, avec un retournement final." },
  { image: "tu-preferes", nom: "Tu préfères", cat: "Quiz et dilemmes", d: "Deux choix, des pourcentages, et une boucle qui pousse à commenter." },
  { image: "histoire-reddit", nom: "Histoire façon Reddit", cat: "Histoires", d: "Un récit lu à voix haute, carte du post en ouverture." },
]

function Modeles() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28`}>
      <TeteSection etiquette="Modèles" titre="Plus de vingt modèles pour démarrer."
        texte="Faux SMS, quiz, classements, histoires, documentaires : des formats éprouvés, prêts à personnaliser en un clic."
        boutons={<><BoutonNoir href="/tableau-de-bord/modeles">Voir les modèles <ArrowRight className="size-3.5" /></BoutonNoir><BoutonBlanc href="/inscription">Commencer <ArrowRight className="size-3.5" /></BoutonBlanc></>} />
      <div className="mt-12 rounded-[28px] bg-[#f3f4f6] p-3 sm:p-8">
        <div className="mx-auto max-w-[1040px] rounded-[28px] bg-white p-5 sm:p-8">
          <p className="cal-titre text-center text-[clamp(1.6rem,2.6vw,2.25rem)] text-[#242424]">Modèles pour votre chaîne</p>
          <div className="mx-auto mt-5 flex max-w-[620px] flex-wrap items-center justify-center gap-2 rounded-[14px] p-1.5 text-[13.5px] text-[#242424] shadow-[0_0_0_1px_rgba(15,35,75,0.08)]">
            <span className="flex items-center gap-1.5 px-2 text-[#6a6e78]"><LayoutGrid className="size-4" /> Vidéo verticale de 60 secondes</span>
            <span className="rounded-[10px] bg-[#f3f4f6] px-2.5 py-1">Réseaux sociaux</span>
            <span className="rounded-[10px] bg-[#f3f4f6] px-2.5 py-1">9:16</span>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {MODELES_VITRINE.map((m) => (
              <Link key={m.image} href="/tableau-de-bord/modeles" className="group">
                <div className="overflow-hidden rounded-[16px] bg-[#f3f4f6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${R2}/formats-${m.image}.webp`} alt={`Photo d'illustration du modèle ${m.nom}`} width={640} height={420} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                </div>
                <p className="cal-titre mt-3 text-[15px] text-[#242424]">{m.nom}</p>
                <p className="text-[13px] text-[#6a6e78]">{m.cat}</p>
                <p className="mt-1 text-[13.5px] text-[#6a6e78]">{m.d}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 10. Questions fréquentes ---------------- */

const FAQ = [
  { q: "Faut-il montrer son visage ou sa voix ?", r: "Non. Faceless One est fait pour les créateurs sans visage. La voix off est générée et calée sur les images, ou vous laissez le format sans voix." },
  { q: "Quels agents IA peut-on brancher ?", r: "Claude Code, ChatGPT, Claude, Kimi, Cursor, Gemini ou tout agent compatible MCP. Il s'autorise lui-même, sans clé à copier." },
  { q: "Faut-il savoir monter des vidéos ?", r: "Non. Chaque format contient ses règles : structure du script, style, voix, durée. Vous donnez un titre, le reste suit." },
  { q: "Combien coûte une vidéo ?", r: "Chaque vidéo consomme des crédits : 10 crédits quand votre agent la produit, 40 quand nos serveurs la montent. Un rendu échoué est remboursé." },
  { q: "Puis-je publier sur plusieurs réseaux ?", r: "Oui. Vous choisissez le format d'image (9:16, 16:9 ou 1:1) et vous cochez YouTube, TikTok, Instagram ou Facebook." },
]

function Faq() {
  return (
    <section id="faq" className={`${LARGEUR} grid grid-cols-1 scroll-mt-24 gap-10 py-[72px] sm:py-28 lg:grid-cols-2`}>
      <div>
        <h2 className="cal-titre text-[34px] sm:text-[clamp(2.3rem,4.2vw,3.5rem)] leading-[1.05] tracking-[-0.01em] text-[#242424]">Questions fréquentes.</h2>
        <p className="mt-5 max-w-md text-[17px] sm:text-[clamp(1.1rem,1.7vw,1.5rem)] leading-snug text-[#858993]">Les réponses courtes sont ici. Pour le reste, écrivez-nous.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <BoutonNoir href="/inscription">Commencer <ArrowRight className="size-3.5" /></BoutonNoir>
          <BoutonBlanc href="/tarifs">Voir les tarifs <ArrowRight className="size-3.5" /></BoutonBlanc>
        </div>
      </div>
      <div className="grid gap-2">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-[22px] bg-[#f3f4f6] px-6 py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
              <h3 className="cal-titre text-[16px] text-[#242424]">{f.q}</h3>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full bg-white ${OMBRE}`}><ChevronDown className="size-4 transition group-open:rotate-180" /></span>
            </summary>
            <p className="mt-3 text-[15px] leading-relaxed text-[#6a6e78]">{f.r}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ---------------- 11. Appel final ---------------- */

function Final() {
  return (
    <section className={`${LARGEUR} py-[72px] sm:py-28 text-center`}>
      <h2 className="cal-titre mx-auto max-w-[12ch] text-[clamp(2.6rem,6.2vw,5rem)] leading-[0.95] tracking-[-0.01em] text-[#242424]">Votre chaîne, sans jamais apparaître.</h2>
      <p className="mx-auto mt-6 max-w-xl text-[18px] text-[#676b75]">Choisissez un format, décrivez votre idée et recevez une vidéo prête à publier. Sans carte bancaire.</p>
      <Link href="/inscription" className="mt-8 inline-flex h-[72px] items-center rounded-[20px] bg-[#242424] px-10 text-[clamp(1.3rem,2.2vw,2rem)] font-bold text-white transition hover:bg-[#3a3a3a]">Commencer gratuitement</Link>
      <p className="mt-4"><Link href="/connexion" className="text-[15px] font-medium text-[#242424] underline-offset-4 hover:underline">ou se connecter</Link></p>
      <div className="mt-10 flex flex-wrap justify-center gap-6 text-[14px] text-[#6a6e78]">
        {[[AudioLines, "Voix off calée"], [MonitorSmartphone, "9:16 · 16:9 · 1:1"], [Code2, "Serveur MCP"], [BarChart3, "Analyse des stats"], [Radio, "Suivi en direct"]].map(([I, t]) => {
          const Icone = I as typeof AudioLines
          return <span key={t as string} className="flex items-center gap-1.5"><Icone className="size-4" />{t as string}</span>
        })}
      </div>
    </section>
  )
}

/* ---------------- Page ---------------- */

export default function Accueil() {
  return (
    <div className={`${polices} cal flex min-h-svh flex-col overflow-x-clip bg-white text-[#242424]`}>
      <MessageSuppression />
      <EnteteCal />
      <main className="flex-1">
        <Heros />
        <UnePhrase />
        <OuQueTuTravailles />
        <Studio />
        <Integrations />
        <PourTesAgents />
        <Creations />
        <UnePhraseSuffit />
        <Modeles />
        <Faq />
        <Final />
      </main>
      <Pied />
    </div>
  )
}
