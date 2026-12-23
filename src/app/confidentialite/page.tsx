import Link from "@/components/landing/lien"
import { Contact, PageLegale } from "@/components/legal/page-legale"

export const metadata = { title: "Politique de confidentialité · Faceless One" }

const lien = "text-foreground underline underline-offset-4"

export default function Confidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité" chemin="/confidentialite">
      <p>
        Cette politique explique quelles données personnelles Faceless One traite, pourquoi, et quels sont vos
        droits. Elle s&apos;applique conformément à la loi n° 2017-20 portant Code du numérique en République du
        Bénin et, lorsqu&apos;il s&apos;applique, au Règlement général sur la protection des données (RGPD).
      </p>

      <h2>1. Responsable du traitement</h2>
      <p>
        Le responsable du traitement est l&apos;éditeur de Faceless One (voir les{" "}
        <Link href="/mentions-legales" className={lien}>mentions légales</Link>).
        <Contact avant=" Vous pouvez le joindre par e-mail" apres="." />
      </p>

      <h2>2. Données traitées</h2>
      <ul>
        <li><strong>Compte :</strong> nom, adresse e-mail, photo de profil et identifiant fournis lors de l&apos;inscription, y compris par une connexion Google ou Facebook.</li>
        <li><strong>Usage :</strong> projets, réglages, vidéos enregistrées, crédits et historique des actions dans le studio ou par votre agent IA.</li>
        <li><strong>Contenus :</strong> textes, voix, images, références et captures de statistiques que vous envoyez.</li>
        <li><strong>Paiement :</strong> montant, offre, date et référence du paiement. Les données bancaires sont traitées uniquement par le prestataire de paiement.</li>
        <li><strong>Technique :</strong> adresse IP, type d&apos;appareil et de navigateur, journaux de connexion et de sécurité.</li>
      </ul>

      <h2>3. Finalités et bases légales</h2>
      <ul>
        <li>Fournir le Service, gérer votre compte et vos crédits : exécution du contrat.</li>
        <li>Traiter les paiements et tenir la comptabilité : exécution du contrat et obligations légales.</li>
        <li>Assurer la sécurité, prévenir les abus et faire respecter nos conditions : intérêt légitime.</li>
        <li>Améliorer les modèles de Faceless One avec vos créations : votre consentement, que vous pouvez retirer à tout moment dans votre compte.</li>
        <li>Vous informer sur le Service (changements importants, sécurité) : intérêt légitime.</li>
      </ul>

      <h2>4. Destinataires</h2>
      <p>
        Vos données ne sont jamais vendues. Elles sont accessibles à l&apos;éditeur et, pour ce qui est
        nécessaire au Service, à des prestataires techniques qui agissent sur nos instructions :
      </p>
      <ul>
        <li>hébergement du site et base de données ;</li>
        <li>stockage des fichiers ;</li>
        <li>authentification et connexion par réseaux sociaux ;</li>
        <li>paiement ;</li>
        <li>services d&apos;intelligence artificielle (texte, voix), uniquement pour les fonctions qui les utilisent.</li>
      </ul>
      <p>La liste des prestataires est communiquée sur simple demande.</p>

      <h2>5. Transferts hors du Bénin</h2>
      <p>
        Certains prestataires sont situés hors du Bénin, principalement dans l&apos;Union européenne et aux
        États-Unis. Ces transferts sont encadrés par des garanties appropriées (clauses contractuelles,
        engagements de sécurité des prestataires).
      </p>

      <h2>6. Durée de conservation</h2>
      <ul>
        <li>Compte et contenus : tant que le compte est actif, puis suppression à la fermeture du compte.</li>
        <li>Données de paiement : la durée imposée par les obligations comptables et fiscales.</li>
        <li>Journaux de sécurité : jusqu&apos;à 12 mois.</li>
      </ul>

      <h2>7. Sécurité</h2>
      <p>
        Nous protégeons vos données par des mesures techniques et organisationnelles adaptées : connexions
        chiffrées, secrets chiffrés, accès restreints. Aucune mesure n&apos;étant infaillible, signalez-nous sans
        attendre tout usage suspect de votre compte.
      </p>

      <h2>8. Vos droits</h2>
      <p>
        Vous pouvez accéder à vos données, les rectifier, les effacer, en limiter le traitement, vous y opposer,
        les recevoir dans un format lisible et retirer votre consentement à tout moment. Vous pouvez supprimer
        votre compte vous-même depuis votre espace. <Contact avant=" Pour exercer vos droits, écrivez-nous" apres="." />
      </p>
      <p>
        Vous pouvez aussi saisir l&apos;Autorité de Protection des Données à caractère Personnel (APDP) du Bénin,
        ou l&apos;autorité de protection des données de votre pays.
      </p>

      <h2>9. Mineurs</h2>
      <p>Le Service n&apos;est pas destiné aux personnes de moins de 18 ans. Nous ne collectons pas sciemment leurs données.</p>

      <h2>10. Cookies</h2>
      <p>
        L&apos;usage des cookies est décrit dans la <Link href="/cookies" className={lien}>politique de cookies</Link>.
      </p>

      <h2>11. Modifications</h2>
      <p>Cette politique peut évoluer. La version en vigueur est celle publiée sur cette page.</p>
    </PageLegale>
  )
}
