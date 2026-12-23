import Link from "@/components/landing/lien"
import { Contact, PageLegale } from "@/components/legal/page-legale"

export const metadata = { title: "Conditions d'utilisation · Faceless One" }

const lien = "text-foreground underline underline-offset-4"

export default function ConditionsUtilisation() {
  return (
    <PageLegale titre="Conditions d'utilisation" chemin="/conditions-utilisation">
      <p>
        Les présentes conditions régissent l&apos;utilisation du service Faceless One : le site, le studio, le
        serveur MCP et tous les services associés (le « Service »). En créant un compte ou en utilisant le
        Service, vous les acceptez.
      </p>

      <h2>1. Le Service</h2>
      <p>
        Faceless One aide à créer des vidéos sans visage : formats prêts à l&apos;emploi, studio en ligne et
        connexion à votre propre agent d&apos;intelligence artificielle par le protocole MCP. Lorsque vous
        utilisez votre agent, la vidéo est fabriquée sur votre propre ordinateur, sous votre responsabilité.
      </p>

      <h2>2. Compte</h2>
      <ul>
        <li>Vous devez avoir au moins 18 ans, ou l&apos;âge de la majorité dans votre pays.</li>
        <li>Les inscriptions peuvent être soumises à validation. Nous pouvons refuser ou retirer un accès.</li>
        <li>Vous êtes responsable de votre compte, de votre adresse MCP personnelle et de tout ce qui est fait avec. Ne les partagez pas.</li>
        <li>Les informations que vous donnez doivent être exactes.</li>
      </ul>

      <h2>3. Usage acceptable</h2>
      <p>Il est interdit d&apos;utiliser le Service pour créer, demander ou diffuser :</p>
      <ul>
        <li>du contenu sexuel, pornographique ou de la nudité explicite ;</li>
        <li>tout contenu sexualisé impliquant des mineurs ;</li>
        <li>des deepfakes, ou des images intimes ou humiliantes d&apos;une personne réelle sans son accord ;</li>
        <li>des contenus terroristes, ou expliquant la fabrication d&apos;armes, d&apos;explosifs ou de drogues ;</li>
        <li>des contenus haineux ou appelant à la violence contre une personne ou un groupe ;</li>
        <li>des contenus incitant au suicide, à l&apos;automutilation ou aux troubles alimentaires ;</li>
        <li>des contenus violents à l&apos;extrême, du harcèlement, de la diffamation, des arnaques ;</li>
        <li>des contenus qui violent les droits d&apos;autrui (droit d&apos;auteur, marques, image, vie privée) ;</li>
        <li>tout contenu illégal au Bénin ou dans le pays où il est diffusé.</li>
      </ul>
      <p>Il est également interdit :</p>
      <ul>
        <li>de contourner les limites d&apos;usage, de surcharger le Service ou d&apos;y accéder par des moyens automatisés non prévus ;</li>
        <li>de chercher à obtenir, copier ou reproduire le savoir-faire de Faceless One (formats, fiches de style, consignes, code, fonctionnement interne) ;</li>
        <li>de revendre ou de mettre le Service à disposition de tiers sans accord écrit.</li>
      </ul>
      <p>
        Nous pouvons refuser une demande, suspendre ou supprimer un compte qui ne respecte pas ces règles, sans
        préavis et sans remboursement des crédits concernés.
      </p>

      <h2>4. Vos contenus</h2>
      <p>
        Vous gardez la propriété des textes, voix, images et vidéos que vous apportez ou créez. Vous nous
        accordez le droit de les traiter et de les stocker dans la seule mesure nécessaire pour fournir le
        Service. Si vous l&apos;acceptez dans votre compte, vos créations peuvent aussi servir à améliorer les
        modèles de Faceless One ; vous pouvez retirer cet accord à tout moment.
      </p>
      <p>
        Vous garantissez disposer des droits nécessaires sur ce que vous utilisez, et vous êtes seul
        responsable des vidéos que vous publiez, y compris sur les plateformes tierces (YouTube, TikTok,
        Instagram…), dont vous devez respecter les règles.
      </p>

      <h2>5. Propriété de Faceless One</h2>
      <p>
        Le Service, ses formats, fiches de style, modèles, consignes, interfaces et son code restent la
        propriété exclusive de l&apos;éditeur. Vous recevez un droit d&apos;usage personnel, non exclusif et non
        transférable, pour la durée de votre compte.
      </p>

      <h2>6. Intelligence artificielle</h2>
      <p>
        Les contenus produits avec l&apos;aide de l&apos;intelligence artificielle peuvent contenir des erreurs.
        Vérifiez les faits, les chiffres et les droits avant de publier. Lorsque vous utilisez votre propre
        agent, ses conditions et son fonctionnement relèvent de son fournisseur.
      </p>

      <h2>7. Crédits et paiement</h2>
      <p>
        L&apos;usage est compté en crédits. Les achats sont régis par les{" "}
        <Link href="/conditions-vente" className={lien}>conditions de vente</Link>.
      </p>

      <h2>8. Disponibilité et responsabilité</h2>
      <p>
        Nous faisons de notre mieux pour que le Service fonctionne, sans garantir qu&apos;il soit disponible sans
        interruption ni erreur. Dans les limites permises par la loi, notre responsabilité est limitée au
        montant que vous avez payé au cours des douze derniers mois, et nous ne répondons pas des dommages
        indirects (perte de revenus, d&apos;audience ou de données).
      </p>

      <h2>9. Résiliation</h2>
      <p>
        Vous pouvez supprimer votre compte à tout moment depuis votre espace. Vos données sont alors effacées
        comme indiqué dans la <Link href="/confidentialite" className={lien}>politique de confidentialité</Link>.
      </p>

      <h2>10. Modifications</h2>
      <p>
        Nous pouvons modifier ces conditions. La version en vigueur est celle publiée sur cette page ; en cas
        de changement important, nous vous en informerons.
      </p>

      <h2>11. Droit applicable et litiges</h2>
      <p>
        Ces conditions sont régies par le droit de la République du Bénin. En cas de litige, nous chercherons
        d&apos;abord une solution amiable ; à défaut, les tribunaux compétents de Cotonou seront saisis, sous
        réserve des règles impératives protégeant les consommateurs.
      </p>

      <h2>Contact</h2>
      <Contact bloc avant="Pour toute question, écrivez-nous" apres="." />
    </PageLegale>
  )
}
