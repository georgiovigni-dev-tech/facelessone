import Link from "next/link"
import { LogoIcone } from "@/components/logo"

/** Photos Unsplash (servies directement par Unsplash, cf. règle images) : des silhouettes, jamais un visage. */
export const PHOTOS_AUTH = {
  connexion: {
    src: "https://images.unsplash.com/photo-1584937942269-fd6ceba60353?ixlib=rb-4.1.0",
    alt: "Silhouette d'un homme debout devant une immense projection de peinture bleue",
    position: "50% 50%",
  },
  inscription: {
    src: "https://images.unsplash.com/photo-1492337034744-218795d77f43?ixlib=rb-4.1.0",
    alt: "Silhouette d'une femme devant un cadre de néons orange",
    position: "50% 50%",
  },
} as const

type Photo = (typeof PHOTOS_AUTH)[keyof typeof PHOTOS_AUTH]
const url = (src: string, l: number) => `${src}&w=${l}&fm=webp&q=80`

/** Connexion et inscription (référence hedra.com) : colonne étroite centrée à gauche, grande photo arrondie à droite. */
export function CadreAuth({ photo, titre, children }: { photo: Photo; /** Absent : la page écrit son propre titre. */ titre?: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh bg-[#ebebeb] text-[#212121] lg:grid-cols-2">
      <section className="flex flex-col px-6 py-10">
        <div className="mx-auto flex w-full max-w-[384px] flex-1 flex-col justify-center">
          <Link href="/" aria-label="Retour à l'accueil" className={titre ? "mx-auto" : "w-fit"}><LogoIcone className="size-12" /></Link>
          {titre ? <h1 className="mt-6 mb-8 text-center text-[24px] leading-8 text-balance">{titre}</h1> : <div className="h-6" />}
          {children}
        </div>
      </section>
      <section className="hidden p-2 lg:block">
        <div className="sticky top-2 h-[calc(100svh-16px)] overflow-hidden rounded-[24px] bg-[#141414]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            loading="lazy" src={url(photo.src, 1400)}
            srcSet={[900, 1400, 2000].map((l) => `${url(photo.src, l)} ${l}w`).join(", ")} sizes="50vw"
            alt={photo.alt} width={1400} height={1400} className="size-full object-cover" style={{ objectPosition: photo.position }}
          />
        </div>
      </section>
    </main>
  )
}
