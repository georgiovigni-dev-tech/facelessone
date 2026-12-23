import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { compteConnecte, peutRendreSurServeur } from "@/lib/session"
import { assemblerCreations, chainesDuCompte, formatsDe, projetsDeChaine } from "@/lib/studio"
import { lirePrompts } from "@/lib/atelier"
import { FAMILLES_LEMO, STYLES_LEMO } from "@/lib/styles-lemo"
import { modeleDe, versStudio } from "@/lib/modeles"
import { creditsPourDuree, dureeEnSecondes, DUREE_PAR_DEFAUT_S, plateformeGratuite } from "@/lib/credits"
import { Studio } from "./studio"
import { formatPourStyle } from "./style-seul"
import { NOMS_DES_VOIX, voixDuSiteActive } from "@/lib/voix-ia"

async function Contenu({ searchParams }: { searchParams: Promise<{ format?: string; modele?: string; style?: string; idee?: string }> }) {
  await connection()
  const compte = await compteConnecte()
  if (!compte) redirect("/connexion")
  const { active } = await chainesDuCompte(compte)
  if (!active) return <p className="p-10 text-muted-foreground">Aucune chaîne sur ce compte.</p>
  // Formats, projets et paramètres d'URL : rien ne dépend de rien, tout part ensemble.
  const [formatsLus, projetsBruts, { format: formatDemande, modele: slugModele, style: slugStyle, idee }] = await Promise.all([
    formatsDe(active.id),
    projetsDeChaine(compte.id, active.id),
    searchParams,
  ])
  // Le site crée la voix : on propose celles qui existent vraiment, la préférée en premier (sauf format sans voix).
  const formats = voixDuSiteActive() ? formatsLus.map((f) => (f.voix.some((v) => /^aucune/i.test(v)) ? f : { ...f, voix: NOMS_DES_VOIX })) : formatsLus
  // Partir d'un style seul : on prend le format « 99 styles » (ou un autre qui l'accepte).
  const styleSeul = STYLES_LEMO.find((x) => x.slug === slugStyle)
  const format = formatDemande ?? (styleSeul ? formatPourStyle(formats, styleSeul.slug)?.slug : undefined)
  const creations = assemblerCreations(compte, projetsBruts, formats)
  const prompts = lirePrompts()
  // Un modèle ne vaut que pour SON format : ailleurs il serait trompeur.
  const m = modeleDe(slugModele)
  const modele = m && m.format === format && formats.some((x) => x.slug === m.format) ? versStudio(m) : null
  // Le prix suit la durée choisie, comme pour un agent (src/lib/production.ts → ouvrirRendu).
  const gratuit = compte.role !== "admin" && await plateformeGratuite()
  const couts = gratuit ? {} : Object.fromEntries([...new Set(["", ...formats.flatMap((f) => f.durees), ...(modele?.duree ? [modele.duree] : [])])].map((d) => [d, creditsPourDuree(dureeEnSecondes(d) ?? DUREE_PAR_DEFAUT_S)]))
  return (
    <Studio
      key={`${active.slug}-${modele?.slug ?? ""}-${slugStyle ?? ""}`}
      chaine={{ slug: active.slug, nom: active.nom, exemple: active.exemple, couleurs: active.couleurs, reseaux: active.reseaux }}
      formats={formats}
      creations={creations}
      prompts={Object.fromEntries(formats.filter((f) => prompts[f.slug]).map((f) => [f.slug, prompts[f.slug]]))}
      formatInitial={format}
      styleInitial={styleSeul && format && formatPourStyle(formats, styleSeul.slug, format) ? styleSeul.slug : undefined}
      modele={modele}
      ideeInitiale={typeof idee === "string" ? idee.slice(0, 500) : undefined}
      couts={couts}
      voixAuto={voixDuSiteActive()}
      rendusServeur={peutRendreSurServeur(compte)}
      stylesLemo={STYLES_LEMO}
      famillesLemo={FAMILLES_LEMO}
    />
  )
}

export default function PageCreer({ searchParams }: PageProps<"/tableau-de-bord/creer">) {
  return (
    <Suspense fallback={<div className="grid h-[60svh] place-items-center text-sm text-muted-foreground">Ouverture du studio…</div>}>
      <Contenu searchParams={searchParams as Promise<{ format?: string; modele?: string; style?: string; idee?: string }>} />
    </Suspense>
  )
}
