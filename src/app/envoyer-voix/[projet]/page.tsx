import { Suspense } from "react"
import { eq } from "drizzle-orm"
import { Mic } from "lucide-react"
import { db, projets } from "@/db"
import { CadreAuth, PHOTOS_AUTH } from "@/components/auth/cadre-auth"
import { depotVoixValide } from "@/lib/voix"
import { EnvoiVoix } from "./envoi-voix"

export const metadata = { title: "Envoyer la voix · Faceless One", robots: { index: false } }

/**
 * Page d'envoi en un bouton : l'agent de l'utilisateur lui donne ce lien (outil deposer_voix),
 * il choisit son MP3 et revient dans la discussion. Pas de connexion : le lien signé suffit
 * (propre au projet, valable une heure).
 */
async function Contenu({ params, searchParams }: { params: Promise<{ projet: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ projet }, q] = await Promise.all([params, searchParams])
  const valide = depotVoixValide(projet, q.exp ?? null, q.sig ?? null)
  const [p] = valide ? await db.select({ titre: projets.titre }).from(projets).where(eq(projets.id, projet)) : []
  return (
    <>
      <span className="grid size-12 place-items-center rounded-lg bg-white"><Mic className="size-6 text-[#212121]" /></span>
      {p ? (
        <>
          <h1 className="mt-6 text-[24px] leading-8 text-balance">Envoyer la voix</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5f5f5f]">Pour la vidéo « {p.titre} ».</p>
          <EnvoiVoix action={`/api/voix-agent/${projet}?exp=${encodeURIComponent(q.exp ?? "")}&sig=${encodeURIComponent(q.sig ?? "")}`} />
        </>
      ) : (
        <>
          <h1 className="mt-6 text-[24px] leading-8 text-balance">Lien expiré</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5f5f5f]">Ce lien n&apos;est plus valable. Demandez-en un nouveau à votre agent IA.</p>
        </>
      )}
    </>
  )
}

export default function PageEnvoyerVoix(props: { params: Promise<{ projet: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <CadreAuth photo={PHOTOS_AUTH.connexion}>
      <Suspense fallback={<div className="h-60" />}>
        <Contenu {...props} />
      </Suspense>
    </CadreAuth>
  )
}
