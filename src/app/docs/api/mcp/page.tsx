import { Suspense } from "react"
import Link from "next/link"
import { headers } from "next/headers"
import { connection } from "next/server"
import { ArrowRight } from "lucide-react"
import { Entete, Pied } from "@/components/landing/cadre"
import { PORTEES_LIBELLES } from "@/lib/oauth"
import { COUTS, CREDITS_PAR_MINUTE } from "@/lib/credits"
import { ETAPES } from "@/lib/rendus"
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
    { nom: "lire_format", portee: "lecture", role: "Les règles complètes d'un format, ses étapes et ses options. À lire avant toute production.", params: [["format", "slug du format"], ["chaine", "slug de la chaîne (facultatif)"]] },
  ] },
  { titre: "Styles d'images", outils: [
    { nom: "lister_styles", portee: "lecture", role: "Les styles utilisables : ceux propres à un format et ceux de la bibliothèque, avec les formats qui les acceptent.", params: [["format", "slug du format (facultatif)"], ["famille", "famille de styles (facultatif)"], ["recherche", "mot à chercher (facultatif)"]] },
    { nom: "lire_style", portee: "lecture", role: "Comment appliquer un style : usage, pièges, fiche complète du style, formats compatibles et méthode de vérification.", params: [["style", "slug, nom ou « Nom (slug) »"], ["format", "format prévu (facultatif)"]] },
  ] },
  { titre: "Projets", outils: [
    { nom: "lister_projets", portee: "lecture", role: "Les projets avec leur statut et leurs étapes faites.", params: [["chaine", "facultatif"], ["statut", "en-cours, monte ou publie (facultatif)"]] },
    { nom: "lire_projet", portee: "lecture", role: "Un projet complet : réglages, notes, étapes, format, voix reçue ou non.", params: [["dossier", "identifiant du projet"]] },
    { nom: "lire_voix", portee: "lecture", role: "Ce que dit la voix off, et quand (phrases et mots avec leurs temps). L'agent découpe le montage dessus.", params: [["dossier", "identifiant du projet"], ["mots", "true pour chaque mot (facultatif)"]] },
    { nom: "creer_projet", portee: "ecriture", role: "Crée un projet dans une chaîne et un format. Avec un style seul, le bon format est choisi.", params: [["chaine", "slug de la chaîne"], ["format", "slug du format (facultatif avec un style)"], ["style", "style des images (facultatif)"], ["titre", "titre de la vidéo"], ["dossier", "identifiant court (facultatif)"], ["notes", "facultatif"], ["reglages", "durée, style, voix, texte à l'écran… (facultatif)"]] },
    { nom: "cocher_etapes", portee: "ecriture", role: "Marque des étapes d'un projet comme faites ou non.", params: [["dossier", "identifiant du projet"], ["etapes", "{ id_etape: true | false }"]] },
  ] },
  { titre: "Production en direct", outils: [
    { nom: "demarrer_rendu", portee: "rendu", role: "À appeler avant de produire. Crée la carte que l'utilisateur suit en direct et prélève les crédits.", params: [["demande", "la demande en une phrase"], ["dossier", "projet lié (facultatif)"], ["format", "slug du format (facultatif)"]] },
    { nom: "avancer_rendu", portee: "rendu", role: "Raconte chaque étape finie. L'utilisateur ne voit que ce que l'agent écrit ici.", params: [["rendu_id", "renvoyé par demarrer_rendu"], ["etape", ETAPES.join(", ")], ["journal", "phrases en français (facultatif)"], ["apercus", "adresses d'images (facultatif)"]] },
    { nom: "envoyer_scene", portee: "rendu", role: "Envoie la page de la vidéo écrite par l'agent : nos serveurs la rendent en MP4, avec la voix du projet.", params: [["rendu_id", "renvoyé par demarrer_rendu"], ["html", "la page qui expose window.rendre(t)"], ["duree_s", "durée en secondes (3 min au plus)"], ["largeur / hauteur", "en pixels (1080x1920 par défaut)"], ["fichiers", "images jointes (facultatif)"], ["voix_url", "MP3 public, sinon la voix du projet (facultatif)"]] },
    { nom: "etat_rendu", portee: "lecture", role: "Où en est la fabrication sur nos serveurs, et le lien du MP4 quand il est prêt (valable 24 h).", params: [["rendu_id", "identifiant du rendu"]] },
    { nom: "video_recue", portee: "rendu", role: "L'agent confirme que la vidéo est enregistrée sur votre ordinateur : Faceless One l'efface aussitôt.", params: [["rendu_id", "identifiant du rendu"]] },
    { nom: "terminer_rendu", portee: "rendu", role: "Clôt le rendu, réussi ou échoué. Un échec est remboursé.", params: [["rendu_id", "identifiant du rendu"], ["statut", "reussi ou echoue"], ["fichier", "vidéo livrée (facultatif)"], ["erreur", "ce qui a bloqué (si échec)"]] },
    { nom: "lister_rendus", portee: "lecture", role: "Les rendus récents, pour reprendre un travail interrompu." },
  ] },
  { titre: "Bibliothèque", outils: [
    { nom: "lister_videos", portee: "lecture", role: "Les vidéos rendues : fichier, titre, durée, format d'image, statut." },
    { nom: "enregistrer_video", portee: "ecriture", role: "Ajoute ou met à jour une vidéo finale dans la bibliothèque.", params: [["fichier", "nom du fichier, ex. coree-du-nord.mp4"], ["dossier", "projet lié (facultatif)"], ["titre", "facultatif"], ["duree_s", "durée en secondes (facultatif)"], ["largeur / hauteur", "en pixels (facultatif)"], ["url", "adresse publique du fichier (facultatif)"]] },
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
    <div className="mt-4 overflow-hidden rounded-[12px] border bg-[#f9fafb]">
      {titre ? <p className="border-b bg-muted/60 px-4 py-2 font-mono text-xs text-muted-foreground">{titre}</p> : null}
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6">{children}</pre>
    </div>
  )
}

function Section({ id, titre, children }: { id: string; titre: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t pt-10 pb-12 first:border-t-0 first:pt-0">
      <h2 className="text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight font-bold tracking-[-0.045em]">{titre}</h2>
      <div className="mt-4 text-[15.5px] leading-relaxed text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </section>
  )
}

const ETIQUETTE: Record<Outil["portee"], string> = { lecture: "Lecture", ecriture: "Écriture", rendu: "Rendu" }

async function Corps() {
  await connection()
  const h = await headers()
  const url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/api/mcp`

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
        <p className="mt-3"><strong>URL personnelle, en secours.</strong> Pour les outils qui ne savent pas s&apos;authentifier (curl, scripts), utilisez votre URL personnelle <code className="font-mono text-foreground">/api/mcp/&lt;votre-jeton&gt;</code>. Vous la trouvez dans <Link href="/tableau-de-bord/agents" className="text-brand underline-offset-4 hover:underline">Agents IA</Link>, où vous pouvez aussi la renouveler. Gardez-la secrète : elle donne accès à votre compte.</p>
        <p className="mt-3">Les inscriptions sont sur invitation : il faut un compte approuvé pour autoriser un agent.</p>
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
            <div key={p} className="rounded-[18px] bg-muted p-5">
              <p className="font-mono text-xs text-brand">{p}</p>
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
                    <span className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{ETIQUETTE[o.portee]}</span>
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
            "lister_chaines puis lister_formats pour choisir la chaîne et le format.",
            "lire_format : l'agent applique uniquement les règles de ce format.",
            "lister_styles puis lire_style : le style décide de l'allure des images, le format du reste.",
            "creer_projet, puis demarrer_rendu (les crédits sont prélevés ici).",
            "À chaque étape finie : cocher_etapes et avancer_rendu. Vous suivez tout en direct dans le studio.",
            "La voix off : l'agent vous donne le prompt pour votre générateur de voix, vous importez le MP3 dans le projet.",
            "lire_voix : l'agent lit ce qui est dit et quand, puis découpe le montage dessus.",
            "envoyer_scene : l'agent envoie la page de la vidéo, nos serveurs la rendent en MP4 avec votre voix.",
            "etat_rendu jusqu'à la fin, puis l'agent vous remet la vidéo : dans le dossier ouvert sur votre ordinateur (il vous demande lequel s'il le faut), ou par un lien valable 24 h. Faceless One ne la garde pas : Mes créations n'en garde que la fiche.",
          ].map((t, i) => (
            <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b py-3">
              <span className="font-mono text-sm text-brand">0{i + 1}</span><span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5"><strong>Qui peut aller jusqu&apos;à la vidéo finale ?</strong> Tous les agents, même un agent de discussion (claude.ai, ChatGPT) : l&apos;agent écrit la vidéo, nos serveurs la fabriquent. Rien à installer sur votre ordinateur. Vous importez seulement la voix off dans votre projet.</p>
        <p className="mt-3">Il suffit d&apos;écrire à votre agent une phrase comme : <strong>« Fais un Short sur pourquoi l&apos;Islande n&apos;a presque aucun moustique »</strong>.</p>
      </Section>

      <Section id="credits" titre="Crédits et limites">
        <p>Une vidéo produite par votre agent est facturée <strong>{CREDITS_PAR_MINUTE} crédits par minute</strong> de vidéo (1 crédit par tranche de 12 secondes). <code className="font-mono text-foreground">demarrer_rendu</code> prend une avance selon la durée prévue, puis l&apos;avance est ajustée à la durée réelle de la vidéo livrée. Une vidéo montée par nos serveurs depuis le studio coûte {COUTS.worker} crédits. Un rendu échoué est remboursé.</p>
        <p className="mt-3">Les outils de lecture sont gratuits. Les crédits se rechargent depuis les <Link href="/tarifs" className="text-brand underline-offset-4 hover:underline">tarifs</Link>.</p>
      </Section>

      <Section id="erreurs" titre="Erreurs">
        <div className="mt-2 border-t">
          {[
            ["401", "Pas encore autorisé : l'agent doit ouvrir la page d'autorisation."],
            ["Outil absent", "La permission n'a pas été accordée : l'outil n'apparaît pas pour cet agent. Autorisez-le de nouveau en cochant la bonne permission."],
            ["Crédits insuffisants", "demarrer_rendu refuse : rechargez votre compte avant de relancer."],
            ["Rendu annulé", "avancer_rendu le signale : l'agent doit s'arrêter tout de suite."],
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
    <div className="flex min-h-svh flex-col bg-background">
      <Entete />
      <main className="mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 px-4 pt-8 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:pt-14">
        <SommaireLateral sommaire={SOMMAIRE} />
        <article className="w-full max-w-[720px] min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Documentation · API</p>
            <SommaireMobile sommaire={SOMMAIRE} />
          </div>
          <h1 className="mt-2 text-[clamp(2.4rem,4.6vw,3.6rem)] leading-none font-bold tracking-[-0.055em]">Serveur MCP</h1>
          <p className="mt-4 text-[17px] text-muted-foreground">Pilotez Faceless One depuis votre agent IA, en une phrase.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/tableau-de-bord/agents" className="inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-[#242424] px-5 text-[15px] font-medium text-white hover:bg-[#3a3a3a]">Brancher mon agent <ArrowRight className="size-4" /></Link>
            <a href="#outils" className="inline-flex h-11 items-center rounded-[12px] border px-5 text-[15px] font-medium hover:bg-muted">Voir les outils</a>
          </div>
          <div className="mt-14">
            <Suspense fallback={null}><Corps /></Suspense>
          </div>
        </article>
      </main>
      <Pied />
    </div>
  )
}
