import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Pied } from "@/components/landing/cadre"
import { Entete } from "@/components/landing/entete"
import { AppelFinal } from "@/components/landing/appel-final"
import { MessageSuppression } from "@/components/landing/message-suppression"
import { VideoVitrine } from "@/components/landing/video-vitrine"
import { LogoMarque, MARQUES, type Marque } from "@/components/landing/marques"
import { Connexion, Pixels, Questions, Realisations, Seances, type Creation } from "@/components/landing/accueil"
import { BoutonContour, BoutonPlein, LienFleche, TitrePoint } from "@/components/landing/boutons"
import { DessinAnime, Reseau } from "@/components/landing/dessins"
import { ThemePublic } from "@/components/nuit"
import { cn } from "@/lib/utils"

/* Mise en page de référence : hedra.com (relevée le 2026-12-23). Textes, photos, vidéos et dessins sont les nôtres. */

const LARGEUR = "mx-auto w-full max-w-[1440px] px-6 sm:px-12"

/* ---------------- 1. Héros ---------------- */

/** Unsplash, servie directement (règle images) : un plateau de tournage bleu, des silhouettes sans visage. */
const PHOTO_HEROS = "https://images.unsplash.com/photo-1602261320832-b087fc36979a?ixlib=rb-4.1.0&fm=webp&q=80"

/** Thème clair : la photo seule, sans voile ni formes. Le texte reste blanc, posé sur la photo. */
const SOMBRE_SEUL = "[[data-public=clair]_&]:hidden"

/** Nos quatre formes (le logo) percent un voile sombre : la photo reste vive à travers elles. */
const rond = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const VOILE = `M-2000 -2000H3600V2900H-2000Z${rond(632, 262, 152)}${rond(968, 262, 152)}M548 446H716A68 68 0 0 1 784 514V682A68 68 0 0 1 716 750H548A68 68 0 0 1 480 682V514A68 68 0 0 1 548 446Z${rond(968, 598, 152)}`

function Heros() {
  return (
    <section className="dark relative -mt-16 flex min-h-[calc(100svh+8px)] flex-col justify-end overflow-hidden text-foreground sm:-mt-[79px] sm:min-h-[calc(100svh+16px)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${PHOTO_HEROS}&w=1920`} srcSet={[960, 1440, 1920, 2560].map((l) => `${PHOTO_HEROS}&w=${l} ${l}w`).join(", ")} sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        alt="Plateau de tournage baigné de lumière bleue : deux personnes en silhouette, l'une au micro, l'autre aux projecteurs" width={1920} height={1280} fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-[59%_50%]" />
      <div aria-hidden className={cn(SOMBRE_SEUL, "absolute inset-0 bg-[linear-gradient(115deg,#ff6a45,transparent_38%,transparent_62%,#2fb3a6)] mix-blend-soft-light motion-safe:animate-[teinte_9s_ease-in-out_infinite]")} />
      <svg aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={cn(SOMBRE_SEUL, "absolute inset-0 size-full")}>
        <path d={VOILE} fillRule="evenodd" fill="#0b2236" fillOpacity="0.5" />
        <circle cx="968" cy="598" r="152" fill="#ff6a45" fillOpacity="0.34" />
      </svg>
      <div aria-hidden className={cn(SOMBRE_SEUL, "absolute inset-0 bg-[linear-gradient(to_top,var(--background)_4%,color-mix(in_srgb,var(--background)_78%,transparent)_26%,color-mix(in_srgb,var(--background)_10%,transparent)_62%,color-mix(in_srgb,var(--background)_35%,transparent))]")} />
      <Pixels />
      <div className="relative mx-auto grid w-full max-w-[1440px] gap-8 px-6 pt-40 pb-8 sm:px-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:gap-12">
        <h1 className="max-w-[13em] text-[44px] leading-[1.056] text-balance sm:text-[clamp(3rem,5vw,4.5rem)]">Des vidéos sans visage, prêtes en quelques minutes.</h1>
        <div>
          <p className="text-[18px] leading-[26px] font-medium text-foreground/80 sm:text-[21px] sm:leading-[29px]">Donnez votre idée. Faceless One s&apos;occupe du reste : script, voix, images et montage.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <BoutonPlein href="/inscription">Commencer</BoutonPlein>
            <BoutonContour href="#studio">Voir le studio</BoutonContour>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 2. Trois promesses, chacune avec sa scène animée ---------------- */

function Promesse({ titre, texte, lien, dessin, fond = false, children }: {
  titre: string; texte: string; lien: [string, string]; dessin: "bobine" | "calques" | "relief"; fond?: boolean; children?: React.ReactNode
}) {
  return (
    <div className="relative overflow-hidden">
      {fond ? (
        <div className="relative h-[380px] lg:absolute lg:inset-0 lg:h-auto">
          <DessinAnime nom={dessin} />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,var(--background),transparent_30%,transparent_75%,var(--background))] lg:bg-[linear-gradient(90deg,var(--background)_24%,color-mix(in_srgb,var(--background)_50%,transparent)_52%,transparent_75%),linear-gradient(to_top,var(--background),transparent_22%,transparent_78%,var(--background))]" />
        </div>
      ) : null}
      <div className={cn(LARGEUR, "relative grid items-center gap-4 pb-12 lg:grid-cols-2 lg:gap-12 lg:py-6", fond && "lg:min-h-[560px]")}>
        <div className="order-2 lg:order-1">
          <h2 className="max-w-[11.5em] text-[40px] leading-none text-balance lg:text-[57px]">{titre}</h2>
          <p className="mt-6 max-w-[560px] text-[18px] leading-[28px] font-light tracking-[-0.02em] text-muted-foreground lg:text-[20px] lg:leading-[30px]">{texte}</p>
          {children}
          <BoutonPlein href={lien[0]} className="mt-8">{lien[1]}</BoutonPlein>
        </div>
        {fond ? null : <div className="order-1 h-[320px] lg:order-2 lg:h-[460px]"><DessinAnime nom={dessin} /></div>}
      </div>
    </div>
  )
}

const RESEAUX: Marque[] = ["youtube", "tiktok", "instagram", "facebook", "x"]
const AGENTS: Marque[] = ["claude", "openai", "googlegemini", "kimi", "n8n"]

function Promesses() {
  return (
    <section>
      <Promesse titre="D'une phrase à la vidéo publiée." dessin="bobine" lien={["/inscription", "Créer ma première vidéo"]}
        texte="Script, voix off, visuels, sous-titres et montage sont produits selon les codes du format choisi. Aucun logiciel, aucune compétence technique." />
      <Promesse titre="Pilotez votre production depuis votre agent IA." dessin="calques" lien={["/tableau-de-bord/agents", "Brancher mon agent"]}
        texte="Claude, Claude Code, ChatGPT ou Gemini : votre agent lit vos formats, écrit le script, lance le rendu et dépose la vidéo dans votre bibliothèque." />
      <Promesse titre="Connecté à vos réseaux et à vos agents IA." dessin="relief" fond lien={["/docs/api/mcp", "Voir la doc"]}
        texte="Publiez là où votre audience regarde déjà, et pilotez la production depuis l'agent IA de votre choix.">
        <ul className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4" aria-label="Réseaux et agents compatibles">
          {[...RESEAUX, ...AGENTS].map((m) => <li key={m} title={MARQUES[m].nom}><LogoMarque m={m} couleur="currentColor" className="size-5" /></li>)}
        </ul>
      </Promesse>
    </section>
  )
}

/* ---------------- 3. Produit avec Faceless One ---------------- */

const CREATIONS: Creation[] = [
  { video: "coree-large", titre: "Un documentaire raconté en 3D", format: "Documentaire 3D", infos: "10 min · 8 chapitres · 16:9", avec: "Documentaire 3D, voix off, sous-titres mot par mot." },
  { video: "enigme", titre: "Une énigme au format vertical", format: "Énigme", infos: "2 min · 9:16", avec: "Format Énigme, structure de rétention.", vertical: true },
  { video: "venise-large", titre: "Une vue en coupe animée", format: "Vue en coupe", infos: "3D · 16:9", avec: "Vue en coupe, caméra animée." },
  { video: "blocs", titre: "Une histoire en blocs", format: "Histoire en blocs", infos: "60 s · 9:16", avec: "Histoire en blocs, personnages 3D.", vertical: true },
]

/* ---------------- 4. Le studio : grille à filets, un petit carré blanc à chaque croisement ---------------- */

type Case = { titre: string; texte: string; href: string; dessin?: "formats" | "voix" | "etapes" | "cadrages" | "courbe" }

const STUDIO: Case[] = [
  { titre: "Des formats éprouvés", texte: "Énigmes, Shorts 3D, documentaires, histoires : chaque format applique les codes qui retiennent l'attention.", href: "/tableau-de-bord/modeles", dessin: "formats" },
  { titre: "Voix off synchronisée", texte: "Une voix calée mot par mot, des sous-titres parfaitement synchronisés.", href: "/inscription", dessin: "voix" },
  { titre: "Production suivie en direct", texte: "Chaque étape est visible en temps réel, jusqu'à la livraison.", href: "/tableau-de-bord/creations", dessin: "etapes" },
  { titre: "Tous les cadrages", texte: "Vertical, horizontal ou carré : le bon format pour chaque réseau, en un clic.", href: "/tableau-de-bord/creer", dessin: "cadrages" },
  { titre: "Pilotable par vos agents IA", texte: "Un serveur MCP standard : votre agent travaille directement dans votre studio.", href: "/docs/api/mcp" },
  { titre: "Analyse des performances", texte: "Vos statistiques analysées, avec des recommandations concrètes pour la prochaine vidéo.", href: "/tableau-de-bord/performances", dessin: "courbe" },
]

/** Les quatre petits carrés posés sur les coins d'une case. */
function Coins({ encre }: { encre: string }) {
  return <>{["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-right-1 -bottom-1"].map((p) => <span key={p} aria-hidden className={cn("absolute z-10 size-[7px]", p, encre)} />)}</>
}

function Studio() {
  return (
    <section id="studio" className="scroll-mt-20 bg-panneau py-20 lg:py-28">
      <div className={LARGEUR}>
        <TitrePoint className="max-w-[17em]">Un studio complet, du script à la publication</TitrePoint>
        <div className="mt-12 grid grid-cols-1 border-t border-l border-foreground/[0.14] sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
          {STUDIO.map((x) => (
            <Link key={x.titre} href={x.href} className="group relative flex flex-col border-r border-b border-foreground/[0.14] transition-colors hover:bg-foreground/[0.03]">
              <Coins encre="bg-foreground" />
              <div className="flex h-[280px] items-center justify-center lg:h-[320px]">{x.dessin ? <DessinAnime nom={x.dessin} /> : <Reseau marques={["claude", "openai", "googlegemini", "kimi", "n8n", "elevenlabs"]} className="h-[230px]" />}</div>
              <div className="px-6 pb-8 lg:px-7">
                <h3 className="flex items-center gap-3 text-[22px] leading-7 font-semibold tracking-[-0.02em]">{x.titre}<ArrowRight className="size-4 shrink-0 text-foreground/60 transition group-hover:translate-x-1 group-hover:text-foreground" /></h3>
                <p className="mt-2 text-[16px] leading-6 text-muted-foreground">{x.texte}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <Bande />
    </section>
  )
}

/**
 * La bande des formats : une vidéo, puis une tuile sans vidéo, en alternance — jamais deux de suite.
 * Les vidéos sont de vrais extraits (vitrine/) ; les formats sans exemple montrent un mot fort
 * plutôt qu'une photo hors sujet.
 */
const VIDEOS_BANDE: [video: string, nom: string][] = [
  ["enigme", "Énigme"], ["short", "Short 3D"], ["blocs", "Histoire en blocs"], ["calcul", "Démonstration"],
  ["motivation", "Motivation"], ["wifi", "Short documentaire"], ["coupe", "Vue en coupe"], ["astuces", "Astuce animée"],
  ["documentaire", "Documentaire 3D"], ["echecs", "Short documentaire"], ["maths", "Short documentaire"],
]
const NOIRES_BANDE: [nom: string, gros: string, phrase: string][] = [
  ["Tableau blanc", "Main", "Une main dessine l'idée au tableau"],
  ["Faux SMS", "SMS", "Une conversation qui s'écrit bulle après bulle"],
  ["Studio 99 styles", "Styles", "Aquarelle, croquis, 3D, gravure… au choix"],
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

function Bande() {
  return (
    <div className="group/defile mt-16 overflow-hidden lg:mt-20" aria-label="Quelques formats du studio">
      <div className="flex w-max animate-defile gap-3 px-1.5 group-hover/defile:[animation-play-state:paused] motion-reduce:animate-none">
        {[...BANDE, ...BANDE].map((t, i) => (
          <figure key={i} aria-hidden={i >= BANDE.length || undefined} className="w-[150px] shrink-0 sm:w-[176px]">
            <div className="relative aspect-[9/16] overflow-hidden rounded-[8px] bg-background">
              {t.video ? <VideoVitrine nom={t.video} alt={`Exemple du format ${t.nom}`} /> : (
                <div className="flex size-full flex-col justify-between border border-foreground/[0.14] p-4">
                  <span className="titre text-[25px] leading-none">{t.gros}</span>
                  <span className="text-[13px] leading-[19px] text-muted-foreground">{t.phrase}</span>
                </div>
              )}
            </div>
            <figcaption className="truncate pt-2.5 text-[13px] text-muted-foreground">{t.nom}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

/* ---------------- 5. Modèles : grandes lignes ---------------- */

const MODELES = [
  { nom: "Faux SMS", d: "Une conversation qui s'affiche message par message, avec un retournement final." },
  { nom: "Tu préfères", d: "Deux choix, des pourcentages, et une boucle qui pousse à commenter." },
  { nom: "Histoire façon Reddit", d: "Un récit lu à voix haute, carte du post en ouverture." },
  { nom: "Tous les modèles", d: "Quiz, classements, histoires, documentaires : prêts à personnaliser en un clic." },
]

function Modeles() {
  return (
    <section className={cn(LARGEUR, "py-20 lg:py-28")}>
      <TitrePoint>Modèles</TitrePoint>
      <div className="mt-10 border-t border-foreground/[0.14] lg:mt-14">
        {MODELES.map((m) => (
          <Link key={m.nom} href="/tableau-de-bord/modeles" className="group flex items-stretch border-b border-foreground/[0.14] transition-colors hover:bg-panneau">
            <span className="grid min-w-0 flex-1 gap-1 py-6 pr-4 transition-[padding] sm:px-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-center lg:py-8">
              <span className="text-[22px] leading-7 font-semibold tracking-[-0.02em]">{m.nom}</span>
              <span className="text-[16px] leading-6 text-muted-foreground">{m.d}</span>
            </span>
            <span className="grid w-14 shrink-0 place-items-center border-l border-foreground/[0.14] sm:w-[88px]"><ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={1.6} /></span>
          </Link>
        ))}
      </div>
    </section>
  )
}

/* ---------------- 6. Agents : deux cartes et le studio, puis la démonstration ---------------- */

const CARTES_AGENTS: { titre: string; texte: string; href: string; lien: string; dessin?: "echange" | "studio" }[] = [
  { titre: "Claude et ChatGPT", texte: "Une phrase dans la conversation, et la production démarre.", href: "/tableau-de-bord/agents", lien: "Brancher mon agent", dessin: "echange" },
  { titre: "Votre propre agent", texte: "Tout client compatible MCP se connecte, n8n compris, et automatise vos vidéos.", href: "/docs/api/mcp", lien: "Lire la doc MCP" },
  { titre: "Sans agent, dans le studio", texte: "Écrivez votre idée sur le site : l'histoire, la voix et le montage se font tout seuls.", href: "/tableau-de-bord/creer", lien: "Ouvrir le studio", dessin: "studio" },
]

function Agents() {
  return (
    <section id="agents" className={cn(LARGEUR, "scroll-mt-20 pb-20 lg:pb-32")}>
      <TitrePoint className="max-w-[15em]">Donnez à vos agents un studio vidéo</TitrePoint>
      <div className="mt-10 grid grid-cols-1 gap-8 lg:mt-14 lg:grid-cols-3 lg:gap-6">
        {CARTES_AGENTS.map((x) => (
          <article key={x.titre} className="flex gap-5 lg:block lg:border lg:border-foreground/30">
            <div className="flex size-[96px] shrink-0 items-center justify-center bg-panneau lg:h-[240px] lg:w-full lg:border-b lg:border-foreground/30">
              {x.dessin ? <DessinAnime nom={x.dessin} /> : <Reseau marques={["n8n", "kimi", "claude", "openai", "googlegemini", "x", "youtube", "tiktok"]} className="h-[88px] lg:h-[208px]" />}
            </div>
            <div className="min-w-0 lg:p-6">
              <h3 className="text-[22px] leading-7 font-semibold tracking-[-0.02em]">{x.titre}</h3>
              <p className="mt-2 mb-5 text-[15px] leading-[22px] text-muted-foreground">{x.texte}</p>
              <LienFleche href={x.href}>{x.lien}</LienFleche>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[7fr_5fr]"><Seances /><Connexion /></div>
    </section>
  )
}

/* ---------------- 7. Partie claire : la méthode et les questions ---------------- */

const METHODE = [
  { dessin: "pierre", titre: "Donnez votre idée", texte: "Un titre ou une phrase suffit. Le format fixe la structure, le rythme et la durée qui retiennent l'attention.", href: "/inscription", lien: "Commencer" },
  { dessin: "nappes", titre: "Le script et la voix s'enchaînent", texte: "Le texte est écrit selon les codes du format, puis lu par la voix choisie et calé mot par mot.", href: "/tableau-de-bord/creer", lien: "Ouvrir le studio" },
  { dessin: "assemblage", titre: "Les images se montent", texte: "Personnages, décors, sous-titres et mouvements suivent la voix. Vous regardez chaque étape avancer.", href: "/tableau-de-bord/modeles", lien: "Voir les modèles" },
  { dessin: "touche", titre: "La vidéo est prête", texte: "Vous récupérez une vidéo finalisée, au bon cadrage pour YouTube, TikTok, Instagram ou Facebook.", href: "#creations", lien: "Voir les réalisations" },
] as const

const FAQ = [
  { q: "Faut-il montrer son visage ou sa voix ?", r: "Non. Faceless One est fait pour les créateurs sans visage. La voix off est générée et calée sur les images, ou vous laissez le format sans voix." },
  { q: "Quels agents IA peut-on brancher ?", r: "Claude Code, ChatGPT, Claude, Kimi, Cursor, Gemini ou tout agent compatible MCP. Il s'autorise lui-même, sans clé à copier." },
  { q: "Faut-il savoir monter des vidéos ?", r: "Non. Chaque format contient ses règles : structure du script, style, voix, durée. Vous donnez un titre, le reste suit." },
  { q: "Combien coûte une vidéo ?", r: "Une vidéo produite par votre agent est facturée à la minute : 5 crédits la minute de vidéo, ajustés à la durée réelle. Un rendu échoué est remboursé." },
  { q: "Puis-je publier sur plusieurs réseaux ?", r: "Oui. Vous choisissez le format d'image (9:16, 16:9 ou 1:1) et vous cochez YouTube, TikTok, Instagram ou Facebook." },
]

function Clair() {
  return (
    <div className="bg-[#f2f1ed] text-[#0a0a0a]">
      <section id="methode" className="scroll-mt-20">
        <div className="papier"><div className={cn(LARGEUR, "py-20 lg:py-[120px]")}><h2 className="max-w-[11em] text-[40px] leading-[1.09] lg:text-[78px]">Décrivez votre vidéo. Nous la produisons.</h2></div></div>
        <div className={cn(LARGEUR, "pt-14 pb-20 lg:pt-20 lg:pb-28")}>
          <div className="grid grid-cols-1 border-t border-l border-black/15 md:grid-cols-2">
            {METHODE.map((x) => (
              <Link key={x.titre} href={x.href} className="group relative flex flex-col border-r border-b border-black/15 transition-colors hover:bg-[#e8e5de]">
                <Coins encre="bg-[#0a0a0a]" />
                <div className="h-[260px] lg:h-[380px]"><DessinAnime nom={x.dessin} /></div>
                <div className="flex flex-1 flex-col px-6 pb-8 lg:px-10 lg:pb-10">
                  <h3 className="text-[28px] leading-[1.12] font-medium tracking-[-0.035em] lg:text-[32px]">{x.titre}</h3>
                  <p className="mt-3 mb-6 max-w-[440px] text-[15px] leading-[22px] text-[#525252]">{x.texte}</p>
                  <span className="mt-auto flex items-center gap-3 text-[14px] font-medium tracking-[-0.03em]">{x.lien}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section id="faq" className={cn(LARGEUR, "grid scroll-mt-20 grid-cols-1 gap-10 pb-24 lg:grid-cols-[5fr_7fr] lg:pb-32")}>
        <h2 className="text-[32px] leading-[1.09] sm:text-[43px]">Questions fréquentes<span className="text-vif">.</span></h2>
        <Questions items={FAQ} />
      </section>
    </div>
  )
}

/* ---------------- Page ---------------- */

export default function Accueil() {
  return (
    <div className="theme-public flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
      <ThemePublic />
      <MessageSuppression />
      <Entete />
      <main className="flex-1">
        <Heros />
        <Promesses />
        <section id="creations" className={cn(LARGEUR, "scroll-mt-20 py-20 lg:py-28")}>
          <TitrePoint>Produit avec Faceless One</TitrePoint>
          <Realisations items={CREATIONS} />
        </section>
        <Studio />
        <Modeles />
        <Agents />
        <Clair />
        <AppelFinal titre="Votre chaîne, sans jamais apparaître." />
      </main>
      <Pied />
    </div>
  )
}
