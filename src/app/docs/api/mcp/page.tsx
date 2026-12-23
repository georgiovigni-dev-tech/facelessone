import Link from "@/components/landing/lien"
import { ArrowRight } from "lucide-react"
import { Entete, Pied } from "@/components/landing/cadre"
import { ThemePublic } from "@/components/nuit"
import { PORTEES_LIBELLES } from "@/lib/oauth"
import { COUTS, CREDITS_PAR_MINUTE } from "@/lib/credits"
import { SommaireLateral, SommaireMobile } from "./sommaire"

export const metadata = {
  title: "Serveur MCP · Documentation · Faceless One",
  description: "Branchez Claude, ChatGPT, Cursor, Kimi ou tout agent MCP sur votre studio Faceless One : adresse, authentification, outils et exemples.",
}

/* ---------------- Contenu ---------------- */

const SOMMAIRE = [
  ["introduction", "Introduction"],
  ["adresse", "Adresse du serveur"],
  ["authentification", "Authentification"],
  ["clients", "Brancher votre agent"],
  ["portees", "Permissions"],
  ["outils", "Outils"],
  ["deroule", "Déroulé d'une vidéo"],
  ["credits", "Crédits et limites"],
  ["erreurs", "Erreurs"],
] as const

type Outil = { nom: string; role: string; params?: [string, string][] ; portee: "lecture" | "ecriture" | "rendu" }

const GROUPES: { titre: string; outils: Outil[] }[] = [
  { titre: "Démarrage", outils: [
    { nom: "signaler_probleme", portee: "lecture", role: "Signale un problème à l'équipe Faceless One. L'agent l'appelle dès qu'une erreur bloque la production.", params: [["probleme", "ce qui ne marche pas"], ["details", "message d'erreur exact (facultatif)"]] },
    { nom: "solde_credits", portee: "lecture", role: "Crédits restants sur le compte et coût d'une vidéo." },
  ] },
  { titre: "Chaînes et formats", outils: [
    { nom: "lister_chaines", portee: "lecture", role: "Les chaînes du compte : slug, nom, accroche, formats disponibles." },
    { nom: "lister_formats", portee: "lecture", role: "Les formats de vidéo, éventuellement pour une seule chaîne.", params: [["chaine", "slug de la chaîne (facultatif)"]] },
    { nom: "lire_prompts_chatgpt", portee: "lecture", role: "Les prompts ChatGPT du format, étape par étape, comme l'onglet « Avec ChatGPT ».", params: [["format", "slug du format"]] },
  ] },
  { titre: "Styles d'images", outils: [
    { nom: "lister_styles", portee: "lecture", role: "Les styles utilisables : ceux propres à un format et ceux de la bibliothèque, avec les formats qui les acceptent.", params: [["format", "slug du format (facultatif)"], ["famille", "famille de styles (facultatif)"], ["recherche", "mot à chercher (facultatif)"]] },
  ] },
  { titre: "Projets", outils: [
    { nom: "lister_projets", portee: "lecture", role: "Les projets avec leur statut et leurs étapes faites.", params: [["chaine", "facultatif"], ["statut", "en-cours, monte ou publie (facultatif)"]] },
    { nom: "deposer_voix", portee: "ecriture", role: "Range dans le projet une voix que vous avez enregistrée vous-même. Le montage se cale dessus.", params: [["dossier", "identifiant du projet"]] },
    { nom: "lire_projet", portee: "lecture", role: "Un projet complet : réglages, notes, étapes, format, voix reçue ou non.", params: [["dossier", "identifiant du projet"]] },
  ] },
  { titre: "Fabriquer une vidéo", outils: [
    { nom: "creer_video", portee: "rendu", role: "Fabrique une vidéo complète en deux appels. Le premier donne le sujet et rend un guide court ; le second envoie l'histoire. Nos serveurs font la voix, les images, la musique et le montage.", params: [["sujet", "1er appel : le sujet de la vidéo"], ["format", "slug du format (facultatif avec un style)"], ["style", "facultatif : sinon il change d'une vidéo à l'autre"], ["duree", "en secondes (facultatif)"], ["voix", "facultatif"], ["cadre", "vertical, horizontal ou carré (facultatif)"], ["precisions", "ce que vous avez demandé en plus (facultatif)"], ["dossier", "2e appel : rendu par le premier"], ["histoire", "2e appel : personnages, moments, musique"]] },
    { nom: "etat_rendu", portee: "lecture", role: "Où en est la fabrication sur nos serveurs, et le lien du MP4 quand il est prêt (valable 24 h).", params: [["rendu_id", "identifiant du rendu"]] },
    { nom: "video_recue", portee: "rendu", role: "L'agent confirme que la vidéo est enregistrée sur votre ordinateur : Faceless One l'efface aussitôt.", params: [["rendu_id", "identifiant du rendu"]] },
    { nom: "lister_rendus", portee: "lecture", role: "Les rendus récents, pour reprendre un travail interrompu." },
  ] },
  { titre: "Bibliothèque", outils: [
    { nom: "lister_videos", portee: "lecture", role: "Les vidéos rendues : fichier, titre, durée, format d'image, statut." },
  ] },
  { titre: "Performances", outils: [
    { nom: "lister_performances", portee: "lecture", role: "Les envois de captures de statistiques d'une chaîne.", params: [["chaine", "facultatif"]] },
    { nom: "lire_performance", portee: "lecture", role: "Un envoi : réseau, vidéo liée, questions, et les captures d'écran en images.", params: [["id", "identifiant de l'envoi"]] },
    { nom: "enregistrer_analyse", portee: "ecriture", role: "Enregistre l'analyse (constats, causes, actions). Elle s'affiche dans le studio.", params: [["id", "identifiant de l'envoi"], ["analyse", "texte en markdown"]] },
  ] },
]

const NB_OUTILS = GROUPES.reduce((n, g) => n + g.outils.length, 0)

const json = (url: string) => JSON.stringify({ mcpServers: { "faceless-one": { url } } }, null, 2)

const CLIENTS = (url: string): { nom: string; etapes: string; code: string }[] => [
  { nom: "Claude Code", etapes: "Collez cette commande dans votre terminal, puis lancez Claude Code : il ouvre la page d'autorisation.", code: `claude mcp add --transport http faceless-one ${url}` },
  { nom: "Claude (claude.ai et Claude Desktop)", etapes: "Paramètres → Connecteurs → Ajouter un connecteur personnalisé, puis collez l'adresse. Aucune clé à remplir.", code: `Nom : Faceless One\nURL : ${url}` },
  { nom: "ChatGPT", etapes: "Paramètres → Applis et connecteurs → Mode développeur → Créer. ChatGPT exige une adresse publique en https.", code: `Nom : Faceless One\nURL : ${url}` },
  { nom: "Cursor", etapes: "Ajoutez ce bloc dans ~/.cursor/mcp.json, puis activez « faceless-one » dans les réglages MCP.", code: json(url) },
  { nom: "Kimi", etapes: "Ajoutez ce bloc dans ~/.kimi/mcp.json, puis relancez Kimi.", code: json(url) },
  { nom: "Autre agent MCP (Gemini, Mistral, Windsurf, n8n…)", etapes: "Tout client compatible Streamable HTTP se branche avec ces deux lignes.", code: `Transport : Streamable HTTP\nURL       : ${url}` },
]

const EXEMPLE_CURL = (url: string) => `curl -X POST ${url.replace(/\/api\/mcp$/, "/api/mcp/<votre-jeton>")} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call",
       "params":{"name":"lister_formats","arguments":{}}}'`

/* ---------------- Morceaux ---------------- */

function Code({ children, titre }: { children: string; titre?: string }) {
  return (
    <div className="mt-4 overflow-hidden rounded-[8px] bg-muted">
      {titre ? <p className="border-b px-4 py-2 font-mono text-xs text-muted-foreground">{titre}</p> : null}
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6">{children}</pre>
    </div>
  )
}

function Section({ id, titre, children }: { id: string; titre: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t pt-10 pb-12 first:border-t-0 first:pt-0">
      <h2 className="text-[28px] leading-[1.12] sm:text-[36px]">{titre}</h2>
      <div className="mt-4 text-[15.5px] leading-relaxed text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </section>
  )
}

const ETIQUETTE: Record<Outil["portee"], string> = { lecture: "Lecture", ecriture: "Écriture", rendu: "Rendu" }

/** L'adresse est écrite à la construction du site : la page reste fixe et ne lance aucun calcul à chaque visite. */
const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3100"

function Corps() {
  const url = `${SITE}/api/mcp`

  return (
    <>
      <Section id="introduction" titre="Introduction">
        <p>Le serveur MCP de Faceless One branche votre agent IA directement sur votre studio. Votre agent lit vos chaînes et vos formats, crée les projets, raconte la production en direct et vous remet les vidéos finies. Faceless One ne garde pas vos vidéos.</p>
        <p className="mt-3">Il suit le standard <strong>Model Context Protocol</strong> (transport Streamable HTTP). Il marche avec Claude, Claude Code, ChatGPT, Cursor, Kimi et tout client compatible. Il propose <strong>{NB_OUTILS} outils</strong>.</p>
      </Section>

      <Section id="adresse" titre="Adresse du serveur">
        <p>La même adresse pour tout le monde. Elle ne contient aucun secret.</p>
        <Code titre="URL">{url}</Code>
      </Section>

      <Section id="authentification" titre="Authentification">
        <p><strong>OAuth 2.1, automatique.</strong> Au premier appel, le serveur répond 401 et indique où s&apos;autoriser. Votre agent ouvre la page d&apos;autorisation dans le navigateur. Vous vous connectez, vous choisissez ce que vous lui laissez faire, et il revient avec un jeton qui lui est propre. Aucune clé à copier.</p>
        <p className="mt-3"><strong>URL personnelle, en secours.</strong> Pour les outils qui ne savent pas s&apos;authentifier (curl, scripts), utilisez votre URL personnelle <code className="font-mono text-foreground">/api/mcp/&lt;votre-jeton&gt;</code>. Vous la trouvez dans <Link href="/tableau-de-bord/agents" className="text-foreground underline underline-offset-4">Agents IA</Link>, où vous pouvez aussi la renouveler. Gardez-la secrète : elle donne accès à votre compte.</p>
      </Section>

      <Section id="clients" titre="Brancher votre agent">
        {CLIENTS(url).map((c) => (
          <div key={c.nom} className="mt-8 first:mt-2">
            <h3 className="text-lg font-semibold tracking-[-0.02em] text-foreground">{c.nom}</h3>
            <p className="mt-1">{c.etapes}</p>
            <Code>{c.code}</Code>
          </div>
        ))}
        <div className="mt-8">
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-foreground">curl</h3>
          <p className="mt-1">Avec l&apos;URL personnelle.</p>
          <Code>{EXEMPLE_CURL(url)}</Code>
        </div>
      </Section>

      <Section id="portees" titre="Permissions">
        <p>À l&apos;autorisation, vous choisissez ce que l&apos;agent peut faire. Chaque outil demande une de ces trois permissions.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          {(Object.keys(PORTEES_LIBELLES) as (keyof typeof PORTEES_LIBELLES)[]).map((p) => (
            <div key={p} className="rounded-[8px] bg-muted p-6">
              <p className="font-mono text-xs text-muted-foreground">{p}</p>
              <p className="mt-2 font-semibold text-foreground">{PORTEES_LIBELLES[p].titre}</p>
              <p className="mt-1 text-[14.5px]">{PORTEES_LIBELLES[p].detail}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="outils" titre="Outils">
        {GROUPES.map((g) => (
          <div key={g.titre} className="mt-8 first:mt-2">
            <h3 className="text-lg font-semibold tracking-[-0.02em] text-foreground">{g.titre}</h3>
            <div className="mt-3 border-t">
              {g.outils.map((o) => (
                <div key={o.nom} className="border-b py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="font-mono text-[14px] font-semibold text-foreground">{o.nom}</code>
                    <span className="rounded-[2px] bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{ETIQUETTE[o.portee]}</span>
                  </div>
                  <p className="mt-1.5">{o.role}</p>
                  {o.params ? (
                    <dl className="mt-2 grid gap-x-4 gap-y-1 text-[14px] sm:grid-cols-[10rem_1fr]">
                      {o.params.map(([k, v]) => (
                        <div key={k} className="contents">
                          <dt className="font-mono text-foreground/80">{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="deroule" titre="Déroulé d'une vidéo">
        <ol className="mt-2 border-t">
          {[
            "Vous donnez votre idée à l'agent. Il peut appeler lister_formats et lister_styles pour vous proposer un choix.",
            "creer_video, premier appel : l'agent donne le sujet. Le projet est créé et l'agent reçoit un guide court pour écrire l'histoire.",
            "creer_video, deuxième appel : l'agent envoie l'histoire. Les crédits sont prélevés ici.",
            "Nos serveurs créent la voix, mettent l'histoire en scène, ajoutent la musique et les bruitages, puis fabriquent le MP4. Vous suivez tout en direct dans le studio.",
            "Vous préférez votre propre voix ? Donnez-la à l'agent : deposer_voix la range dans le projet, et le montage se cale dessus.",
            "etat_rendu jusqu'à la fin, puis l'agent vous remet la vidéo : dans le dossier ouvert sur votre ordinateur, ou par un lien valable 24 h. Faceless One ne la garde pas : Mes créations n'en garde que la fiche.",
          ].map((t, i) => (
            <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b py-3">
              <span className="font-mono text-sm text-foreground">0{i + 1}</span><span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5"><strong>Qui peut aller jusqu&apos;à la vidéo finale ?</strong> Tous les agents, même un agent de discussion (claude.ai, ChatGPT) : l&apos;agent écrit seulement l&apos;histoire, nos serveurs font tout le reste. Rien à installer sur votre ordinateur. La qualité des images est la même quel que soit l&apos;agent.</p>
        <p className="mt-3">Il suffit d&apos;écrire à votre agent une phrase comme : <strong>« Fais un Short sur pourquoi l&apos;Islande n&apos;a presque aucun moustique »</strong>.</p>
      </Section>

      <Section id="credits" titre="Crédits et limites">
        <p>Une vidéo produite par votre agent est facturée <strong>{CREDITS_PAR_MINUTE} crédits par minute</strong> de vidéo (1 crédit par tranche de 12 secondes). <code className="font-mono text-foreground">creer_video</code> prend une avance selon la durée prévue, puis l&apos;avance est ajustée à la durée réelle de la vidéo livrée. Une vidéo montée par nos serveurs depuis le studio coûte {COUTS.worker} crédits. Un rendu échoué est remboursé.</p>
        <p className="mt-3">Les outils de lecture sont gratuits. Les crédits se rechargent depuis les <Link href="/tarifs" className="text-foreground underline underline-offset-4">tarifs</Link>.</p>
      </Section>

      <Section id="erreurs" titre="Erreurs">
        <div className="mt-2 border-t">
          {[
            ["401", "Pas encore autorisé : l'agent doit ouvrir la page d'autorisation."],
            ["Outil absent", "La permission n'a pas été accordée : l'outil n'apparaît pas pour cet agent. Autorisez-le de nouveau en cochant la bonne permission."],
            ["Crédits insuffisants", "creer_video refuse : rechargez votre compte avant de relancer."],
            ["Rendu annulé", "etat_rendu le signale : l'agent doit s'arrêter tout de suite."],
          ].map(([c, d]) => (
            <div key={c} className="grid gap-1 border-b py-3 sm:grid-cols-[12rem_1fr]">
              <span className="font-mono text-[14px] text-foreground">{c}</span><span>{d}</span>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

export default function DocMcp() {
  return (
    <div className="theme-public flex min-h-svh flex-col bg-background text-foreground">
      <ThemePublic />
      <Entete />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 px-6 pt-10 pb-24 sm:px-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:pt-24 lg:pb-32">
        <SommaireLateral sommaire={SOMMAIRE} />
        <article className="w-full max-w-[720px] min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Documentation · API</p>
            <SommaireMobile sommaire={SOMMAIRE} />
          </div>
          <h1 className="mt-3 text-[44px] leading-[1.056] sm:text-[64px]">Serveur MCP</h1>
          <p className="mt-4 text-[17px] text-muted-foreground">Pilotez Faceless One depuis votre agent IA, en une phrase.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/tableau-de-bord/agents" className="inline-flex h-10 items-center gap-2 rounded-[2px] bg-primary px-4 text-[14px] font-medium text-primary-foreground hover:bg-primary/85">Brancher mon agent <ArrowRight className="size-4" /></Link>
            <a href="#outils" className="inline-flex h-10 items-center rounded-[2px] border border-foreground/35 px-4 text-[14px] font-medium hover:bg-muted">Voir les outils</a>
          </div>
          <div className="mt-14">
            <Corps />
          </div>
        </article>
      </main>
      <Pied />
    </div>
  )
}
