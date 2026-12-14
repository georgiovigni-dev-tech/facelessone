import { Suspense } from "react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { ArrowRight, Crown, HelpCircle, MessageCircle, MessagesSquare, ScrollText, Split } from "lucide-react"
import { compteConnecte } from "@/lib/session"
import { chainesDuCompte, formatsDe } from "@/lib/studio"
import { CATEGORIES, MODELES, styleDuModele, type Categorie } from "@/lib/modeles"
import { cn } from "@/lib/utils"

export const metadata = { title: "Modèles · Faceless One" }

/** Les nouveautés, en tuiles de lancement rapide (en plus des cartes détaillées dessous). */
const NOUVEAUTES = [
  { slug: "faux-sms", Icone: MessagesSquare, teinte: "bg-emerald-500/15 text-emerald-600" },
  { slug: "post-commente", Icone: MessageCircle, teinte: "bg-sky-500/15 text-sky-600" },
  { slug: "histoire-reddit", Icone: ScrollText, teinte: "bg-orange-500/15 text-orange-600" },
  { slug: "tu-preferes", Icone: Split, teinte: "bg-violet-500/15 text-violet-600" },
  { slug: "quiz-chrono", Icone: HelpCircle, teinte: "bg-teal-500/15 text-teal-600" },
  { slug: "classement-top10", Icone: Crown, teinte: "bg-amber-500/15 text-amber-600" },
]

async function Contenu({ searchParams }: { searchParams: Promise<{ categorie?: string }> }) {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const [{ chaines }, { categorie }] = await Promise.all([chainesDuCompte(compte), searchParams])
  // Les images des formats : une seule lecture (en cache) par chaîne utilisée par les modèles.
  const utiles = chaines.filter((c) => MODELES.some((m) => m.chaine === c.slug))
  const parChaine = Object.fromEntries(await Promise.all(utiles.map(async (c) => [c.slug, await formatsDe(c.id)] as const)))
  const active = CATEGORIES.includes(categorie as Categorie) ? (categorie as Categorie) : null
  const liste = MODELES.filter((m) => !active || m.categorie === active)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-[-0.04em]">Modèles</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Des vidéos prêtes à lancer. Choisissez un modèle, changez le titre, et votre agent IA écrit, monte et rend la vidéo.
      </p>

      {!active ? (
        <section aria-label="Nouveautés" className="mt-6">
          <h2 className="text-sm font-medium text-muted-foreground">Nouveautés · lancement en un clic</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NOUVEAUTES.map(({ slug, Icone, teinte }) => {
              const m = MODELES.find((x) => x.slug === slug)
              if (!m) return null
              return (
                <li key={slug}>
                  <Link href={`/tableau-de-bord/modeles/utiliser/${slug}`}
                    className="group flex items-center gap-4 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl", teinte)}><Icone className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-semibold tracking-[-0.02em]">{m.nom}
                        <span className="rounded-md bg-brand/10 px-1.5 py-0.5 text-[11px] font-semibold text-brand">Nouveau</span></span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">{m.description}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-foreground/30 transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <nav aria-label="Catégories" className="mt-8 flex flex-wrap gap-2">
        {[null, ...CATEGORIES].map((c) => (
          <Link key={c ?? "tous"} href={c ? `/tableau-de-bord/modeles?categorie=${encodeURIComponent(c)}` : "/tableau-de-bord/modeles"}
            aria-current={active === c ? "page" : undefined}
            className={cn("rounded-full border px-4 py-1.5 text-sm transition", active === c ? "border-foreground bg-foreground text-background" : "text-foreground/70 hover:text-foreground")}>
            {c ?? "Tous"}
          </Link>
        ))}
      </nav>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {liste.map((m) => {
          const f = parChaine[m.chaine]?.find((x) => x.slug === m.format)
          const st = styleDuModele(m)
          const image = st?.apercu ?? f?.image ?? null
          const dispo = !!f
          return (
            <li key={m.slug} className="flex flex-col overflow-hidden rounded-2xl border bg-card">
              <div className="relative aspect-video bg-muted">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt={`Aperçu du modèle ${m.nom}`} width={1280} height={720} loading="lazy" className="size-full object-cover" />
                ) : null}
                <span className="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white backdrop-blur">{m.categorie}</span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-semibold tracking-[-0.02em]">{m.nom}</p>
                <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
                <p className="mt-3 text-xs text-foreground/60">
                  {f?.nom ?? m.format}{st ? ` · ${st.nom}` : ""}{m.duree ? ` · ${m.duree}` : ""}
                </p>
                <p className="mt-2 line-clamp-2 text-sm italic text-foreground/80">« {m.titreExemple} »</p>
                <div className="mt-auto pt-4">
                  {dispo ? (
                    <Link href={`/tableau-de-bord/modeles/utiliser/${m.slug}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
                      Utiliser ce modèle <ArrowRight className="size-4" />
                    </Link>
                  ) : (
                    <p className="text-xs text-muted-foreground">Format absent de vos chaînes.</p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function PageModeles({ searchParams }: PageProps<"/tableau-de-bord/modeles">) {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-muted-foreground">Chargement des modèles…</div>}>
      <Contenu searchParams={searchParams as Promise<{ categorie?: string }>} />
    </Suspense>
  )
}
