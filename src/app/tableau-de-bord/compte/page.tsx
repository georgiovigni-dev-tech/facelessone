import { Suspense } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { count, eq } from "drizzle-orm"
import { db, comptes, projets, videos } from "@/db"
import { compteConnecte } from "@/lib/session"
import { depenseDe, mouvementsDuCompte, plateformeGratuite, CREDITS_PAR_MINUTE } from "@/lib/credits"
import { MonCompte } from "./mon-compte"

export const metadata = { title: "Mon compte · Faceless One" }

const MESSAGES: Record<string, { texte: string; ok: boolean }> = {
  reussi: { texte: "Paiement reçu : vos crédits sont ajoutés.", ok: true },
  "en-attente": { texte: "Paiement en cours de confirmation. Vos crédits arrivent dès que le service de paiement le valide.", ok: true },
  echoue: { texte: "Le paiement n'a pas abouti. Rien n'a été débité de votre côté par Faceless One.", ok: false },
  indisponible: { texte: "Le paiement est indisponible pour le moment. Réessayez plus tard.", ok: false },
}

async function Contenu({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  await connection()
  const moi = await compteConnecte()
  if (!moi) redirect("/connexion")
  const [[c], [p], [v], depense, mouvements, { paiement }, gratuite] = await Promise.all([
    db.select({ creeLe: comptes.creeLe }).from(comptes).where(eq(comptes.id, moi.id)),
    db.select({ n: count() }).from(projets).where(eq(projets.compteId, moi.id)),
    db.select({ n: count() }).from(videos).where(eq(videos.compteId, moi.id)),
    depenseDe(moi.id),
    mouvementsDuCompte(moi.id, 30),
    searchParams,
    plateformeGratuite(),
  ])
  const msg = paiement ? MESSAGES[paiement] : undefined
  return (
    <>
    {msg ? <p role="status" className={`mx-auto mt-6 max-w-3xl rounded-xl border px-4 py-3 text-sm ${msg.ok ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10"}`}>{msg.texte}</p> : null}
    <MonCompte
      compte={{ nom: moi.nom, email: moi.email, superAdmin: moi.role === "admin", partage: moi.partageApprentissage, cle: moi.cleApiDebut, inscrit: c.creeLe.toISOString() }}
      nbProjets={p.n} nbVideos={v.n}
      credits={!gratuite || moi.role === "admin" ? { solde: moi.credits, illimite: moi.illimite, depense, coutMinute: CREDITS_PAR_MINUTE, mouvements } : null}
    />
    </>
  )
}

export default function PageCompte({ searchParams }: PageProps<"/tableau-de-bord/compte">) {
  return <Suspense fallback={null}><Contenu searchParams={searchParams as Promise<{ paiement?: string }>} /></Suspense>
}
