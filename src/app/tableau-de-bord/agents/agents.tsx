"use client"

import { useActionState, useState } from "react"
import { ArrowRight, Bot, Check, Copy, Laptop, Link2, Loader2, MessageSquare, MousePointer2, Plug, RefreshCw, Server, ShieldAlert, ShieldCheck, Sparkles, Terminal, TerminalSquare, Unplug } from "lucide-react"
import { cn } from "@/lib/utils"
import { renouvelerUrlMcp, retirerAgent, type EtatAgent, type EtatUrlMcp } from "../actions"

type Agent = {
  id: string; nom: string; icone: React.ComponentType<{ className?: string }>
  etapes: string[]
  /** `pub` = l'adresse publique (l'agent demande l'autorisation). `perso` = l'URL de secours. */
  code: (pub: string, perso: string) => string
}

/** Bloc de configuration pour les agents qui lisent un fichier mcp.json. */
const json = (url: string) => JSON.stringify({ mcpServers: { "faceless-one": { url } } }, null, 2)

/**
 * L'adresse est la même pour tout le monde : elle ne contient aucun secret. Collée dans un
 * agent, elle renvoie un 401 qui lui dit où demander l'autorisation ; l'agent ouvre alors
 * cette page d'autorisation dans le navigateur, et revient avec un jeton qui lui est propre.
 * Seul `curl` utilise l'URL personnelle, parce qu'il ne sait pas faire ce va-et-vient.
 */
const AGENTS: Agent[] = [
  { id: "claude-code", nom: "Claude Code", icone: TerminalSquare,
    etapes: [
      "Copiez la commande ci-contre et collez-la dans votre terminal.",
      "Lancez Claude Code : il ouvre la page d'autorisation. Choisissez ce que vous lui laissez faire, puis validez.",
      "Dites-lui « prépare mon poste » une première fois, puis décrivez votre vidéo.",
    ],
    code: (pub) => `claude mcp add --transport http faceless-one ${pub}` },
  { id: "claude", nom: "Claude", icone: Sparkles,
    etapes: [
      "Ouvrez claude.ai → Paramètres → Connecteurs → Ajouter un connecteur personnalisé.",
      "Collez l'adresse ci-contre. Il n'y a ni clé ni mot de passe à remplir.",
      "Claude ouvre la page d'autorisation. Vous validez, et c'est branché.",
    ],
    code: (pub) => `Nom : Faceless One\nURL : ${pub}` },
  { id: "chatgpt", nom: "ChatGPT", icone: MessageSquare,
    etapes: [
      "Ouvrez ChatGPT → Paramètres → Applis et connecteurs → Mode développeur.",
      "Créez un connecteur et collez l'adresse ci-contre.",
      "ChatGPT exige une adresse publique en https : depuis localhost, ça ne marchera pas.",
    ],
    code: (pub) => `Nom : Faceless One\nURL : ${pub}` },
  { id: "kimi", nom: "Kimi", icone: Bot,
    etapes: ["Ajoutez ce bloc au fichier des serveurs MCP de Kimi (~/.kimi/mcp.json).", "Relancez Kimi : il vous demandera l'autorisation au premier appel."],
    code: (pub) => json(pub) },
  { id: "cursor", nom: "Cursor", icone: MousePointer2,
    etapes: ["Collez ce bloc dans ~/.cursor/mcp.json.", "Activez « faceless-one » dans les réglages MCP de Cursor, puis autorisez."],
    code: (pub) => json(pub) },
  { id: "cli", nom: "CLI", icone: Terminal,
    etapes: [
      "curl ne sait pas s'authentifier tout seul : c'est le seul cas où l'on passe par l'URL personnelle.",
      "Elle est plus bas sur cette page, dans « Pour les outils qui ne savent pas s'authentifier ».",
    ],
    code: (_pub, perso) => `curl -X POST ${perso} \\\n  -H "Content-Type: application/json" \\\n  -H "Accept: application/json, text/event-stream" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'` },
  { id: "autre", nom: "Autre", icone: Bot,
    etapes: ["Tout agent compatible MCP (Gemini, Mistral, Windsurf, n8n…) se branche avec ces deux lignes.", "S'il gère OAuth, il demandera l'autorisation ; sinon, prends l'URL personnelle plus bas."],
    code: (pub) => `Transport : Streamable HTTP\nURL       : ${pub}` },
]

/**
 * Les outils, rangés comme on s'en sert et non par ordre alphabétique. Le libellé dit ce
 * que ça fait pour l'utilisateur ; le nom technique reste visible pour qui lit les journaux.
 */
const FAMILLES: { titre: string; aide: string; outils: [string, string][] }[] = [
  {
    titre: "Se repérer",
    aide: "L'agent commence toujours par là : il ne devine ni vos chaînes ni vos règles.",
    outils: [
      ["lister_chaines", "Vos chaînes YouTube et les formats de chacune"],
      ["lister_formats", "Les formats de vidéo disponibles"],
      ["lire_format", "Les règles complètes d'un format : durée, voix, montage, étapes"],
      ["lire_prompts_chatgpt", "Les prompts ChatGPT d'un format, comme l'onglet « Avec ChatGPT »"],
    ],
  },
  {
    titre: "Travailler sur un projet",
    aide: "Un projet, c'est une vidéo en préparation : son titre, ses réglages, ses étapes.",
    outils: [
      ["creer_projet", "Ouvrir un nouveau projet dans une chaîne et un format"],
      ["lister_projets", "Retrouver les projets en cours, montés ou publiés"],
      ["lire_projet", "Rouvrir un projet : ses réglages, ses notes, où il en est"],
      ["lire_voix", "Lire ce que dit votre voix off, et quand, pour caler le montage"],
      ["cocher_etapes", "Marquer une étape comme faite"],
    ],
  },
  {
    titre: "Produire la vidéo",
    aide: "C'est là que vous voyez la carte bouger en direct dans Créer. Chaque minute de vidéo coûte 5 crédits.",
    outils: [
      ["demarrer_rendu", "Annoncer qu'il commence. C'est ce qui fait apparaître la carte"],
      ["avancer_rendu", "Dire où il en est, étape par étape"],
      ["envoyer_scene", "Envoyer la vidéo qu'il a écrite : nos serveurs fabriquent le mp4"],
      ["etat_rendu", "Suivre la fabrication jusqu'au mp4 prêt"],
    ["video_recue", "Dire que la vidéo est enregistrée chez vous, pour qu'elle soit effacée chez nous"],
      ["lister_rendus", "Reprendre un travail interrompu"],
      ["solde_credits", "Combien de crédits il vous reste"],
    ],
  },
  {
    titre: "Ranger et analyser",
    aide: "Après coup : la vidéo finie, puis ce qu'elle a donné une fois publiée.",
    outils: [
      ["lister_videos", "Retrouver les vidéos déjà rendues"],
      ["lister_performances", "Les captures de statistiques que vous avez envoyées"],
      ["lire_performance", "Regarder ces captures et vos questions"],
      ["enregistrer_analyse", "Écrire son analyse, qui s'affiche dans Performances"],
    ],
  },
]

/** Une vraie séance, telle qu'elle se passe. Ce que tu écris, ce que l'agent appelle. */
const SEANCE: { toi: string; agent: string; outils: string[] }[] = [
  {
    toi: "« Montre-moi mes chaînes. »",
    agent: "Il lit votre atelier et vous répond avec vos chaînes et leurs formats.",
    outils: ["lister_chaines"],
  },
  {
    toi: "« Fais-moi un Short pour Docs Et Faits sur les villes sans voitures. »",
    agent: "Il lit les règles du format avant d'écrire la moindre ligne, puis ouvre le projet.",
    outils: ["lire_format", "creer_projet"],
  },
  {
    toi: "(vous ne dites rien, vous regardez)",
    agent: "Il annonce le rendu, puis raconte chaque étape. La carte bouge dans Créer → Rendus.",
    outils: ["demarrer_rendu", "avancer_rendu"],
  },
  {
    toi: "(la vidéo est prête)",
    agent: "Il envoie la vidéo qu'il a écrite. Nos serveurs fabriquent le mp4 et le lui remettent : il l'enregistre dans votre dossier ou vous donne un lien valable 24 h. Faceless One ne garde pas la vidéo.",
    outils: ["envoyer_scene", "etat_rendu", "video_recue"],
  },
]

type Autorise = { ids: string[]; nom: string; siteUri: string | null; portees: string[]; le: string }

const NOM_PORTEE: Record<string, string> = {
  lecture: "Voir votre atelier",
  ecriture: "Travailler sur vos projets",
  rendu: "Produire des vidéos",
}

/** Un agent qui a reçu ton autorisation, et le bouton pour la lui retirer. */
function Agent({ a }: { a: Autorise }) {
  const [etat, retirer, enCours] = useActionState<EtatAgent, FormData>(retirerAgent, {})
  return (
    <li className="flex flex-wrap items-start gap-4 rounded-2xl border p-4">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{a.nom}</p>
        {a.siteUri ? <p className="truncate text-xs text-muted-foreground">{a.siteUri}</p> : null}
        <p className="mt-1 text-sm text-muted-foreground">
          {a.portees.map((p) => NOM_PORTEE[p] ?? p).join(" · ")}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Autorisé le {new Date(a.le).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
        </p>
        {etat.message ? <p role="status" className="mt-2 text-sm text-brand">{etat.message}</p> : null}
        {etat.erreur ? <p role="alert" className="mt-2 text-sm text-destructive">{etat.erreur}</p> : null}
      </div>
      <form action={retirer}>
        {a.ids.map((id) => <input key={id} type="hidden" name="client_oauth_id" value={id} />)}
        <button type="submit" disabled={enCours}
          className="inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-sm font-medium hover:bg-muted disabled:opacity-60">
          {enCours ? <Loader2 className="size-4 animate-spin" /> : <Unplug className="size-4" />} Retirer l&apos;accès
        </button>
      </form>
    </li>
  )
}

function Code({ code }: { code: string }) {
  const [copie, setCopie] = useState(false)
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-2xl bg-primary p-5 pr-14 font-mono text-[13px] leading-6 whitespace-pre-wrap break-all text-white/85">{code}</pre>
      <button type="button" aria-label="Copier" onClick={() => { navigator.clipboard.writeText(code); setCopie(true); setTimeout(() => setCopie(false), 1500) }}
        className="absolute top-3 right-3 grid size-9 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white">
        {copie ? <Check className="size-4" /> : <Copy className="size-4" />}
      </button>
    </div>
  )
}

// Fond « code » discret, généré une fois (déterministe).
const MOTIF = Array.from({ length: 900 }, (_, i) => ((i * 7919) % 13 < 6 ? "0" : (i * 104729) % 7 < 3 ? "1" : (i % 5 ? "/" : " "))).join(" ")

export function Agents({ urlPublique, urlMcp, autorises = [] }: {
  urlPublique: string; urlMcp: string; autorises?: Autorise[]
}) {
  const [id, setId] = useState("claude-code")
  const a = AGENTS.find((x) => x.id === id)!
  const [etat, renouveler, enCours] = useActionState<EtatUrlMcp, FormData>(renouvelerUrlMcp, {})
  const [copie, setCopie] = useState(false)

  // Après renouvellement, la page est revalidée : urlMcp porte déjà le nouveau jeton.
  const url = urlMcp

  const copier = () => {
    navigator.clipboard.writeText(urlPublique)
    setCopie(true)
    setTimeout(() => setCopie(false), 2000)
  }

  return (
    <div className="mx-auto max-w-[1680px] p-4">
      <div className="overflow-hidden rounded-3xl border bg-background">
        <nav aria-label="Agents" className="flex justify-center gap-1 overflow-x-auto border-b px-4">
          {AGENTS.map(({ id: k, nom, icone: I }) => (
            <button key={k} onClick={() => setId(k)} aria-current={k === id ? "page" : undefined}
              className={cn("inline-flex items-center gap-2 border-b-2 px-4 py-4 text-[15px] font-medium whitespace-nowrap transition", k === id ? "border-foreground text-foreground" : "border-transparent text-foreground/50 hover:text-foreground")}>
              <I className={cn("size-4", k === id && "text-brand")} /> {nom}
            </button>
          ))}
        </nav>

        <section className="relative isolate overflow-hidden px-6 py-20 text-center sm:py-28">
          <p aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden font-mono text-[13px] leading-7 tracking-[0.4em] break-all text-foreground/[0.06] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]">{MOTIF}</p>
          {/* Titre fixe : il ne change plus d'un onglet à l'autre, donc il ne saute plus. */}
          <h1 className="mx-auto max-w-4xl text-[clamp(2.4rem,5.6vw,5.2rem)] leading-[0.98] font-semibold tracking-[-0.06em] text-balance">
            Créez vos <span className="text-brand">vidéos sans visage</span> avec l&apos;IA
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-[17px] text-muted-foreground">
            Une seule adresse à coller dans votre agent. Il vous demandera lui-même l&apos;autorisation.
            Rien à installer, aucune clé, aucun mot de passe.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={copier}
              className="inline-flex h-14 items-center gap-2.5 rounded-2xl bg-brand px-6 text-[17px] font-semibold text-white shadow-[0_4px_0_0_oklch(0.5_0.2_33)] active:translate-y-0.5">
              {copie ? <Check className="size-5" /> : <Link2 className="size-5" />}
              {copie ? "Adresse copiée" : "Copier l'adresse MCP"}
            </button>
            <a href="#connexion" className="inline-flex h-14 items-center rounded-2xl bg-primary px-6 text-[17px] font-semibold text-primary-foreground">Comment la brancher ?</a>
          </div>
          <div className="mx-auto mt-8 max-w-2xl"><Code code={urlPublique} /></div>
        </section>

        <section id="connexion" className="grid scroll-mt-20 gap-8 border-t px-6 py-12 sm:px-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="text-3xl font-semibold tracking-[-0.045em]">Brancher {a.nom}</h2>
            <ol className="mt-6 grid gap-4">
              {a.etapes.map((e, i) => (
                <li key={i} className="flex gap-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted font-mono text-sm font-semibold">{i + 1}</span>
                  <span className="pt-1 text-[15px] leading-relaxed text-foreground/80">{e}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 rounded-2xl bg-muted/70 p-5">
              <p className="text-sm font-semibold">Une fois branché, vous lui parlez normalement</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Il n&apos;y a pas de commande à apprendre. Vous écrivez ce que vous voulez, en français.
                L&apos;agent choisit les outils tout seul.
              </p>
              <div className="mt-4 grid gap-2">
                {["« Montre-moi mes chaînes. »",
                  "« Fais-moi un Short pour Docs Et Faits sur les villes sans voitures. »",
                  "« Où en est le rendu ? »",
                  "« Analyse les statistiques que je viens d'envoyer. »"].map((p) => (
                  <p key={p} className="rounded-xl bg-background px-3.5 py-2.5 text-[15px]">{p}</p>
                ))}
              </div>
            </div>
          </div>
          <div className="grid content-start gap-4">
            <div>
              <p className="mb-2 text-sm font-medium">Configuration · {a.nom}</p>
              <Code code={a.code(urlPublique, url)} />
            </div>

            <div className="rounded-2xl border p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Plug className="size-4 text-brand" /> Agents autorisés
                {autorises.length ? <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums">{autorises.length}</span> : null}
              </p>
              {autorises.length ? (
                <ul className="mt-4 grid gap-3">
                  {autorises.map((a) => <Agent key={a.ids[0]} a={a} />)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Aucun agent ne s&apos;est encore autorisé. Dès que vous en branchez un avec
                  l&apos;adresse ci-dessus, il apparaît ici et vous pouvez le débrancher d&apos;un clic.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* La vieille URL à jeton : encore utile, mais clairement reléguée. */}
        <section className="border-t px-6 py-12 sm:px-12">
          <h2 className="text-3xl font-semibold tracking-[-0.045em]">
            Pour les outils qui ne savent pas s&apos;authentifier
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px]">curl</code>,
            un script maison, un vieil agent : tout ce qui ne sait pas ouvrir une page
            d&apos;autorisation. Ceux-là utilisent une adresse personnelle qui contient un jeton.
            <strong className="font-medium text-foreground"> Si votre agent gère l&apos;autorisation,
            ne vous servez pas de celle-ci</strong> — l&apos;autre est plus sûre et se retire d&apos;un clic.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <Code code={url} />
              <p className="mt-3 inline-flex items-start gap-2 text-sm text-muted-foreground">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
                Celle-ci vaut votre mot de passe : elle ouvre votre compte en entier, sans rien vous
                demander et sans apparaître dans « Agents autorisés ». Ne la partage jamais.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed p-5">
              <p className="text-sm font-semibold">Partagée par erreur ?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Renouvelle-la : l&apos;ancienne cesse aussitôt de fonctionner. Il faudra la recoller
                dans chaque outil déjà branché dessus.
              </p>
              <form action={renouveler} className="mt-4">
                <button type="submit" disabled={enCours}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60">
                  {enCours ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                  Renouveler mon adresse
                </button>
              </form>
              {etat.jeton ? <p role="status" className="mt-3 text-sm text-brand">Nouvelle adresse en place, ci-contre.</p> : null}
              {etat.erreur ? <p role="alert" className="mt-3 text-sm text-destructive">{etat.erreur}</p> : null}
            </div>
          </div>
        </section>

        {/* Ce qui manquait : ce qui se passe réellement une fois l'URL collée. */}
        <section className="border-t px-6 py-12 sm:px-12">
          <h2 className="text-3xl font-semibold tracking-[-0.045em]">À quoi ressemble une séance</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
            Une vraie production, du début à la fin. À gauche ce que vous écrivez, à droite ce que
            l&apos;agent fait de son côté.
          </p>
          <ol className="mt-8 grid gap-3">
            {SEANCE.map((e, i) => (
              <li key={i} className="grid gap-4 rounded-2xl border p-5 md:grid-cols-[1fr_auto_1.3fr] md:items-center">
                <p className="text-[15px] font-medium">{e.toi}</p>
                <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground md:block" aria-hidden />
                <div>
                  <p className="text-[15px] text-foreground/80">{e.agent}</p>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {e.outils.map((o) => (
                      <code key={o} className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">{o}</code>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border p-5">
              <p className="flex items-center gap-2 text-sm font-semibold"><Server className="size-4 text-brand" /> Ce que Faceless One fait</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Il garde vos chaînes, vos formats et leurs règles, vos projets et vos
                statistiques. Il fabrique le mp4 à partir de ce que l&apos;agent a écrit, le remet à
                l&apos;agent sans le garder, montre l&apos;avancement en direct et compte les crédits.
              </p>
            </div>
            <div className="rounded-2xl border p-5">
              <p className="flex items-center gap-2 text-sm font-semibold"><Laptop className="size-4 text-brand" /> Ce que votre agent fait</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Le travail de création : il écrit le script, découpe, met en scène et écrit le code de
                la vidéo. Rien à installer sur votre ordinateur, vous importez seulement la voix.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t px-6 py-12 sm:px-12">
          <h2 className="text-3xl font-semibold tracking-[-0.045em]">Les {FAMILLES.reduce((n, g) => n + g.outils.length, 0)} outils</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
            Vous n&apos;avez jamais à les appeler vous-même. Ils sont là pour que vous sachiez ce que votre
            agent peut toucher — et ce qu&apos;il ne peut pas.
          </p>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {FAMILLES.map((f) => (
              <div key={f.titre} className="rounded-2xl border p-5">
                <p className="font-semibold">{f.titre}</p>
                <p className="mt-1 text-sm text-muted-foreground">{f.aide}</p>
                <dl className="mt-4 grid gap-2.5">
                  {f.outils.map(([nom, aide]) => (
                    <div key={nom} className="grid gap-1 sm:grid-cols-[13rem_1fr] sm:gap-3">
                      <dt><code className="rounded-md bg-muted px-2 py-1 font-mono text-xs">{nom}</code></dt>
                      <dd className="text-sm text-foreground/80">{aide}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
