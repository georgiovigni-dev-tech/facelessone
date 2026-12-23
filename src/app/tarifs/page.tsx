import { Entete, Pied } from "@/components/landing/cadre"
import { AppelFinal } from "@/components/landing/appel-final"
import { Questions } from "@/components/landing/accueil"
import { comparatifDe, faqTarifs } from "@/lib/tarifs"
import { offresPubliques } from "@/lib/offres-cache"
import { Offres } from "./offres"

export const metadata = {
  title: "Tarifs · Faceless One",
  description: "Les offres Faceless One : Gratuit, Créateur, Pro et Entreprise. Des vidéos sans visage pilotées par votre agent IA.",
}

export default async function PageTarifs() {
  const offres = await offresPubliques()
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-background">
      <Entete />

      <main className="flex-1">
        <section className="mx-auto w-full max-w-[1440px] px-6 pt-14 sm:px-12 sm:pt-24">
          <h1 className="max-w-[13em] text-[44px] leading-[1.056] text-balance sm:text-[64px]">Une offre pour chaque créateur</h1>
          <p className="mt-6 max-w-[640px] text-[18px] leading-[28px] tracking-[-0.02em] text-muted-foreground sm:text-[20px] sm:leading-[30px]">
            Commencez gratuitement, puis passez à l&apos;offre qui suit votre rythme de publication. Sans engagement, vous changez quand vous voulez.
          </p>
          <Offres offres={offres} comparatif={comparatifDe(offres)} />
        </section>

        <section id="faq-tarifs" className="mx-auto mt-24 grid w-full max-w-[1440px] grid-cols-1 gap-10 px-6 pb-24 sm:px-12 lg:mt-32 lg:grid-cols-[5fr_7fr] lg:pb-32">
          <h2 className="text-[32px] leading-[1.09] sm:text-[43px]">Questions sur les tarifs<span className="text-vif">.</span></h2>
          <Questions items={faqTarifs(offres)} />
        </section>

        <AppelFinal titre="Votre première vidéo est gratuite." />
      </main>

      <Pied />
    </div>
  )
}
