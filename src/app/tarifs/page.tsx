import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"
import { Entete, Pied } from "@/components/landing/cadre"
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
        <section className="px-4 pt-16 text-center sm:pt-24">
          <span className="inline-flex rounded-full border bg-card px-3.5 py-1.5 text-sm text-foreground/75">Le studio des créateurs sans visage</span>
          <h1 className="mx-auto mt-6 max-w-[16ch] text-[clamp(2.8rem,6.2vw,5.8rem)] leading-[0.98] font-bold tracking-[-0.06em] text-balance">
            Une offre pour chaque <span className="text-brand">créateur</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[clamp(1.05rem,1.3vw,1.2rem)] leading-relaxed text-muted-foreground">
            Commencez gratuitement, puis passez à l&apos;offre qui suit votre rythme de publication. Sans engagement, vous changez quand vous voulez.
          </p>
          <Offres offres={offres} comparatif={comparatifDe(offres)} />
        </section>

        <section id="faq-tarifs" className="mx-auto mt-32 grid max-w-[1320px] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-[clamp(2.2rem,4vw,3.4rem)] leading-none font-bold tracking-[-0.055em]">Questions sur les tarifs</h2>
          <div className="grid gap-3">
            {faqTarifs(offres).map((f) => (
              <details key={f.q} className="group rounded-[22px] bg-muted/70 px-7 py-6 open:bg-muted">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold tracking-[-0.02em]">
                  {f.q}<Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" />
                </summary>
                <p className="mt-4 text-[15.5px] leading-relaxed text-muted-foreground">{f.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-28 px-4 sm:px-6">
          <div className="mx-auto max-w-[1320px] rounded-[36px] bg-brand px-8 py-20 text-center text-white">
            <h2 className="mx-auto max-w-[18ch] text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.98] font-bold tracking-[-0.06em]">Votre première vidéo est gratuite.</h2>
            <p className="mx-auto mt-5 max-w-xl text-[17px] text-white/85">Créez votre compte, choisissez un format, et regardez-la se monter. Vous passez à une offre payante seulement si vous en avez besoin.</p>
            <Link href="/inscription" className="mt-9 inline-flex h-12 items-center gap-1.5 rounded-xl bg-white px-6 text-[16px] font-semibold text-foreground hover:bg-white/90">
              Commencer gratuitement <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <Pied />
    </div>
  )
}
