import { Check } from "lucide-react"
import { Logo } from "@/components/logo"
import { cn } from "@/lib/utils"

/** Photos Unsplash (servies directement par Unsplash, cf. règle images), claires et avec une personne. */
export const PHOTOS_AUTH = {
  connexion: {
    src: "https://images.unsplash.com/photo-1544717302-de2939b7ef71?ixid=M3wxMTM3MjM1fDB8MXxhbGx8fHx8fHx8fHwxNzk2MTQwNTAzfA&ixlib=rb-4.1.0",
    alt: "Femme concentrée qui tape sur son ordinateur portable à un bureau blanc, dans une pièce lumineuse",
    position: "60% 50%",
    miroir: true,
    texte: "droite",
  },
  inscription: {
    src: "https://images.unsplash.com/photo-1612831197630-ba9be548f9a9?ixid=M3wxMTM3MjM1fDB8MXxhbGx8fHx8fHx8fHwxNzk2MTQwNTA2fA&ixlib=rb-4.1.0",
    alt: "Jeune femme souriante assise en tailleur avec son ordinateur portable, dans une chambre claire",
    position: "8% 50%",
    miroir: false,
    texte: "gauche",
  },
} as const

type Photo = (typeof PHOTOS_AUTH)[keyof typeof PHOTOS_AUTH]
const url = (src: string, l: number) => `${src}&w=${l}&fm=webp&q=80`

const POINTS = ["Plus de 100 formats et styles prêts à tourner", "Script, voix et montage 3D", "Piloté par vos agents IA : Claude Code, ChatGPT, Kimi…"]

/** Mise en page des pages d'authentification, façon Razorpay : grande photo à gauche, formulaire à droite. */
export function CadreAuth({ photo, children }: { photo: Photo; children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh bg-white lg:grid-cols-[1fr_520px] xl:grid-cols-[1fr_560px]">
      {/* Cloudflare d'abord : le script part dès la réception du HTML, sans attendre le reste de
          la page. Sur téléphone lent, la vérification aboutissait trop tard (formulaires bloqués). */}
      {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? (
        <>
          <link rel="preconnect" href="https://challenges.cloudflare.com" />
          <script async src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" />
        </>
      ) : null}
      <section className="@container relative hidden overflow-hidden bg-[#f3f3f1] lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          loading="lazy"
          src={url(photo.src, 1800)}
          srcSet={`${url(photo.src, 1200)} 1200w, ${url(photo.src, 1800)} 1800w, ${url(photo.src, 2600)} 2600w`}
          sizes="(min-width: 1280px) calc(100vw - 560px), calc(100vw - 520px)"
          alt={photo.alt}
          width={1800}
          height={1200}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: photo.position, transform: photo.miroir ? "scaleX(-1)" : undefined }}
        />
        {/* voile blanc léger, seulement du côté du texte, pour qu'il reste net sans effacer la personne */}
        <div
          aria-hidden
          className={cn(
            "absolute inset-0",
            photo.texte === "droite"
              ? "bg-[radial-gradient(ellipse_65%_55%_at_75%_22%,rgba(255,255,255,0.88),rgba(255,255,255,0.4)_55%,transparent_80%)]"
              : "bg-[radial-gradient(ellipse_65%_55%_at_25%_22%,rgba(255,255,255,0.88),rgba(255,255,255,0.4)_55%,transparent_80%)]",
          )}
        />
        <div className="relative flex h-full flex-col p-12 xl:p-14">
          {/* Le logo reste en haut à gauche sur les deux pages : il ne saute pas d'un côté
              à l'autre quand on passe de la connexion à l'inscription. */}
          <div className="flex"><Logo className="text-[#1d1d1b]" /></div>
          <div className={cn("mt-[6cqh] w-[min(27rem,46cqw)]", photo.texte === "droite" && "ml-auto")}>
            <h2 className="text-[clamp(1.6rem,4.1cqw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.045em] text-[#1d1d1b]">
              Créez des vidéos qui cartonnent,{" "}
              <span className="text-brand">sans jamais montrer votre visage.</span>
            </h2>
            <ul className="mt-6 grid gap-2 text-[clamp(13px,1.5cqw,15px)] font-medium text-[#33332f]">
              {POINTS.map((p) => (
                <li key={p} className="flex items-center gap-2"><Check className="size-4 text-brand" strokeWidth={2.5} />{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="relative flex flex-col px-6 py-8 sm:px-12 lg:shadow-[-24px_0_60px_-30px_rgba(0,0,0,0.18)] xl:px-16">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">{children}</div>
      </section>
    </main>
  )
}
