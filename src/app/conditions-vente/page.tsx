import Link from "@/components/landing/lien"
import { Contact, PageLegale } from "@/components/legal/page-legale"

export const metadata = { title: "Conditions de vente · Faceless One" }

const lien = "text-foreground underline underline-offset-4"

export default function ConditionsVente() {
  return (
    <PageLegale titre="Conditions de vente" chemin="/conditions-vente">
      <p>
        Les présentes conditions s&apos;appliquent à tout achat de crédits sur Faceless One. Elles complètent les{" "}
        <Link href="/conditions-utilisation" className={lien}>conditions d&apos;utilisation</Link>.
      </p>

      <h2>1. Les crédits</h2>
      <p>
        L&apos;usage du Service est compté en crédits. Le coût d&apos;une vidéo dépend de sa durée et de la façon
        dont elle est produite ; les tarifs en vigueur sont affichés sur la page{" "}
        <Link href="/tarifs" className={lien}>Tarifs</Link> et dans votre espace. Les crédits n&apos;ont aucune
        valeur monétaire, ne sont ni échangeables ni transférables, et ne peuvent pas être convertis en argent.
      </p>

      <h2>2. Offres et prix</h2>
      <p>
        Les offres, leurs prix et le nombre de crédits inclus sont indiqués sur la page Tarifs au moment de
        l&apos;achat. Les prix sont affichés dans la devise proposée par le moyen de paiement choisi, toutes
        taxes applicables comprises lorsqu&apos;elles sont dues. Nous pouvons modifier nos offres et nos prix ;
        le prix applicable est celui affiché au moment de la commande.
      </p>

      <h2>3. Paiement</h2>
      <p>
        Le paiement est unique : il n&apos;y a pas de prélèvement automatique ni d&apos;abonnement reconduit sans
        votre action. Il est traité par des prestataires de paiement agréés (carte bancaire, mobile money selon
        les pays). Faceless One n&apos;a jamais accès à vos données bancaires complètes. Les crédits sont ajoutés
        à votre compte dès la confirmation du paiement par le prestataire.
      </p>

      <h2>4. Durée de validité</h2>
      <p>
        Les crédits inclus dans une offre sont valables pour la période indiquée sur la page Tarifs. Les crédits
        non utilisés à la fin de cette période ne sont pas reportés, sauf mention contraire.
      </p>

      <h2>5. Remboursement des rendus</h2>
      <p>
        Une vidéo dont la production échoue ou qui est annulée avant la fin est remboursée en crédits,
        automatiquement. Lorsqu&apos;une vidéo est facturée à la durée, une avance peut être prise au lancement
        puis ajustée à la durée réelle.
      </p>

      <h2>6. Droit de rétractation</h2>
      <p>
        Les crédits sont un contenu numérique fourni immédiatement après le paiement. En validant votre achat,
        vous demandez cette fourniture immédiate et reconnaissez perdre votre droit de rétractation dès que des
        crédits ont été utilisés. Si aucun crédit de l&apos;achat n&apos;a été utilisé, vous pouvez demander son
        remboursement dans les 14 jours suivant l&apos;achat.
      </p>

      <h2>7. Accès gratuit</h2>
      <p>
        Faceless One peut ouvrir tout ou partie du Service gratuitement, pour une durée limitée. Pendant cette
        période, aucun achat n&apos;est nécessaire ; l&apos;usage peut rester compté et soumis à des limites.
        La fin de l&apos;accès gratuit n&apos;ouvre droit à aucune indemnité.
      </p>

      <h2>8. Suspension</h2>
      <p>
        Un compte suspendu pour non-respect des conditions d&apos;utilisation perd l&apos;accès à ses crédits,
        sans remboursement.
      </p>

      <h2>9. Réclamations et litiges</h2>
      <p>
        <Contact avant="Pour toute réclamation sur un achat, écrivez-nous" apres=", en indiquant la date et la référence du paiement. " />
        Ces conditions sont régies par le droit de la République du Bénin.
      </p>
    </PageLegale>
  )
}
