import { Suspense } from "react"
import { connection } from "next/server"
import { exigerSuperAdmin } from "@/lib/admin"
import { etatDesSecrets } from "@/lib/secrets"
import { etatDesCerveaux } from "@/lib/ia/cerveau"
import {
  CLES_PLATEFORME, CLES_R2, CLE_FOURNISSEUR_DEFAUT, FOURNISSEURS,
} from "@/lib/ia/fournisseurs"
import { reglagesR2 } from "@/lib/r2"
import { AGREGATEURS, agregateursAllumes } from "@/lib/paiement"
import { plateformeGratuite } from "@/lib/credits"
import { lireLimites } from "@/lib/limites"
import { infosLegales } from "@/lib/legal"
import { verificationActive } from "@/lib/humain"
import { ClesPlateforme } from "./cles"

export const metadata = { title: "Clés et modèles · Console" }

async function Contenu() {
  await connection()
  await exigerSuperAdmin()

  // Trois lectures, en parallèle : la base est à ~195 ms, on ne les met pas en file.
  const [etats, cerveaux, r2, allumes, gratuite, limites, legal, verification] = await Promise.all([
    etatDesSecrets(CLES_PLATEFORME),
    etatDesCerveaux(),
    reglagesR2(),
    agregateursAllumes(),
    plateformeGratuite(),
    lireLimites(),
    infosLegales(),
    verificationActive(),
  ])

  return (
    <ClesPlateforme
      fournisseurs={FOURNISSEURS.map((f) => ({
        id: f.id, nom: f.nom, cle: f.cle, modeleDefaut: f.modeleDefaut,
        modeles: f.modeles, obtenir: f.obtenir, forme: f.forme,
      }))}
      clesR2={CLES_R2}
      etats={etats}
      cerveaux={cerveaux}
      r2Pret={r2.ok}
      r2Manque={r2.ok ? [] : r2.manque}
      gratuite={gratuite}
      verification={verification}
      limites={limites}
      legal={legal}
      paiements={AGREGATEURS.map((a) => ({ id: a.id, nom: a.nom, detail: a.detail, cle: a.cle, allume: allumes.includes(a.id) }))}
      choix={{
        fournisseur: etats[CLE_FOURNISSEUR_DEFAUT]?.pose ? cerveaux.premier?.id ?? "" : "",
        modele: cerveaux.premier?.modele ?? "",
      }}
    />
  )
}

/**
 * Le contenu dépend de la session et de la base : il ne peut pas être prérendu. Le Suspense
 * est ce qui l'autorise — sans lui, Next refuse la navigation vers cette page et les actions
 * serveur arrivent vides dans le formulaire. Même motif que /admin/activite.
 */
export default function PageCles() {
  return (
    <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement…</div>}>
      <Contenu />
    </Suspense>
  )
}
