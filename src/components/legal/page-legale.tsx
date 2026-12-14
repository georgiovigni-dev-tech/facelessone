import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { Entete, Pied } from "@/components/landing/cadre"
import { infosLegales, MISE_A_JOUR, PAGES_LEGALES } from "@/lib/legal"

/** Cadre commun des pages légales : même en-tête et pied que la vitrine, texte lisible. */
export function PageLegale({ titre, chemin, children }: { titre: string; chemin: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Entete />
      <main className="mx-auto grid w-full max-w-[1100px] flex-1 grid-cols-1 gap-10 px-4 pt-10 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14 lg:pt-16">
        <nav aria-label="Pages légales" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Informations légales</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 lg:flex-col">
            {PAGES_LEGALES.map(([h, l]) => (
              <li key={h}>
                <Link href={h} aria-current={h === chemin ? "page" : undefined}
                  className={h === chemin ? "text-[14.5px] font-medium text-foreground" : "text-[14.5px] text-muted-foreground hover:text-foreground"}>
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="min-w-0 max-w-[720px]">
          <h1 className="cal-titre text-[34px] leading-tight sm:text-[44px]">{titre}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Dernière mise à jour : {MISE_A_JOUR}</p>
          <div className="mt-8 space-y-4 text-[15.5px] leading-relaxed text-muted-foreground [&_h2]:mt-10 [&_h2]:text-[22px] [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1">
            {children}
          </div>
        </article>
      </main>
      <Pied />
    </div>
  )
}

async function ContactLu({ avant, apres, bloc }: { avant: string; apres: string; bloc?: boolean }) {
  await connection()
  const i = await infosLegales()
  if (!i.email) return null // rien de saisi : on n'invente pas de moyen de contact
  const phrase = <>{avant} à <a href={`mailto:${i.email}`} className="text-foreground underline underline-offset-4">{i.email}</a>{apres}</>
  return bloc ? <p>{phrase}</p> : phrase
}

/**
 * Une phrase de contact, affichée seulement si l'e-mail est réglé dans /admin/cles.
 * `bloc` : la phrase forme un paragraphe entier.
 */
export function Contact(props: { avant: string; apres: string; bloc?: boolean }) {
  return <Suspense fallback={null}><ContactLu {...props} /></Suspense>
}

async function EditeurLu() {
  await connection()
  const i = await infosLegales()
  const lignes = [
    i.editeur ? <li key="e"><strong>Éditeur :</strong> {i.editeur}</li> : null,
    i.pays ? <li key="p"><strong>Pays :</strong> {i.pays}</li> : null,
    i.adresse ? <li key="a"><strong>Adresse :</strong> {i.adresse}</li> : null,
    i.email ? <li key="c"><strong>Contact :</strong> <a href={`mailto:${i.email}`} className="text-foreground underline underline-offset-4">{i.email}</a></li> : null,
  ].filter(Boolean)
  if (lignes.length === 0) return null
  return (
    <>
      <h2>Éditeur du site</h2>
      <p>Le site et le service Faceless One sont édités par :</p>
      <ul>{lignes}</ul>
    </>
  )
}

/** Le bloc d'identité de l'éditeur (mentions légales) : absent tant que rien n'est saisi. */
export function Editeur() {
  return <Suspense fallback={null}><EditeurLu /></Suspense>
}
