import { Suspense } from "react"
import { connection } from "next/server"
import { MenuLegalLateral, MenuLegalMobile } from "./menu-legal"
import { Entete, Pied } from "@/components/landing/cadre"
import { infosLegales, MISE_A_JOUR, PAGES_LEGALES } from "@/lib/legal"

/** Cadre commun des pages légales : même en-tête et pied que la vitrine, texte lisible. */
export function PageLegale({ titre, chemin, children }: { titre: string; chemin: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <Entete />
      {/* Même mise en page que la documentation : colonne fixe sur ordinateur, panneau sur téléphone. */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 px-6 pt-10 pb-24 sm:px-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:pt-24 lg:pb-32">
        <MenuLegalLateral pages={PAGES_LEGALES} chemin={chemin} />
        <article className="w-full max-w-[720px] min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">Informations légales</p>
            <MenuLegalMobile pages={PAGES_LEGALES} chemin={chemin} />
          </div>
          <h1 className="mt-3 text-[40px] leading-[1.056] text-balance sm:text-[64px]">{titre}</h1>
          <p className="mt-5 text-[14px] text-muted-foreground">Dernière mise à jour : {MISE_A_JOUR}</p>
          <div className="mt-12 space-y-4 text-[16px] leading-relaxed text-muted-foreground [&_h2]:mt-14 [&_h2]:border-t [&_h2]:pt-8 [&_h2]:text-[26px] [&_h2]:leading-8 [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1">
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
