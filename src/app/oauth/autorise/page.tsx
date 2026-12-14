import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { currentUser } from "@clerk/nextjs/server"
import { clientParId, redirectionAutorisee } from "@/lib/oauth"
import { compteClerk } from "@/lib/session"
import { Retour } from "./retour"

export const metadata = { title: "Agent connecté · Faceless One" }

/** Avatar façon Google quand il n'y a pas de photo : l'initiale sur une couleur tirée du nom. */
const COULEURS = ["#1a73e8", "#d93025", "#188038", "#e37400", "#9334e6", "#c5221f", "#12857a", "#b06000", "#3949ab", "#ad1457"]
function couleurDe(graine: string) {
  let h = 0
  for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COULEURS[h % COULEURS.length]
}

/**
 * Écran de réussite, affiché après « Autoriser » pour TOUT agent compatible MCP (Claude,
 * ChatGPT, Gemini, Cursor, Kimi…), puis retour automatique vers l'agent avec son code.
 * L'adresse de retour est revérifiée contre celles que l'agent a enregistrées : cette page
 * ne peut renvoyer nulle part ailleurs.
 */
async function Contenu({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection()
  const p = await searchParams
  const clientId = typeof p.client_id === "string" ? p.client_id : ""
  const vers = typeof p.vers === "string" ? p.vers : ""
  let base = ""
  try { const u = new URL(vers); base = `${u.origin}${u.pathname}` } catch { redirect("/") }
  const [client, moi] = await Promise.all([clientParId(clientId), currentUser()])
  if (!client || !redirectionAutorisee(client.redirections, base)) redirect("/")
  // Le nom de la personne (Google), sinon son adresse : on a toujours une lettre à afficher.
  const compte = moi ? null : await compteClerk()
  const nom = moi?.firstName || moi?.fullName || moi?.username || moi?.primaryEmailAddress?.emailAddress || compte?.nom || compte?.email || "Faceless One"

  return (
    <main className="grid min-h-svh place-items-center bg-[#fafafa] px-6">
      <div className="grid w-full max-w-md justify-items-center gap-6 text-center">
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-20 place-items-center rounded-full bg-[#242424]">
            <span className="grid size-8 grid-cols-2 gap-[4px]">
              <span className="rounded-full bg-white" /><span className="rounded-full bg-white" /><span className="rounded-[4px] bg-white" /><span className="rounded-full bg-[#f0522a]" />
            </span>
          </span>
          <span aria-hidden className="grid size-6 place-items-center rounded-full bg-[#4b4b4b] text-white">
            <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12 5 5 9-10" /></svg>
          </span>
          {moi?.hasImage ? (
            // Photo du compte (Google) : c'est la personne qui vient d'autoriser l'agent.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={moi.imageUrl} alt="" width={80} height={80} className="size-20 rounded-full border bg-white object-cover" />
          ) : (
            // Sans photo : l'initiale de la personne, comme l'avatar par défaut de Google.
            <span aria-hidden className="grid size-20 place-items-center rounded-full text-[36px] leading-none font-normal text-white"  style={{ background: couleurDe(nom) }}>
              {nom.trim().slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <div className="grid gap-3">
          <h1 className="cal-titre text-[clamp(2rem,6vw,2.75rem)] leading-[1.05] text-[#242424]">Agent connecté</h1>
          <p className="text-[17px] leading-relaxed text-[#676b75]">
            <span className="font-semibold text-[#242424]">{client.nom}</span> peut maintenant créer des vidéos dans votre studio Faceless One.
            Retournez à votre agent pour continuer. Vous pouvez fermer cet onglet.
          </p>
        </div>
        <Retour vers={vers} nom={client.nom} />
      </div>
    </main>
  )
}

export default function PageAutorise({ searchParams }: PageProps<"/oauth/autorise">) {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#fafafa]" />}>
      <Contenu searchParams={searchParams as Promise<Record<string, string | string[] | undefined>>} />
    </Suspense>
  )
}
