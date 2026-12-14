import { Contact, PageLegale } from "@/components/legal/page-legale"

export const metadata = { title: "Politique de cookies · Faceless One" }

export default function Cookies() {
  return (
    <PageLegale titre="Politique de cookies" chemin="/cookies">
      <p>
        Un cookie est un petit fichier enregistré par votre navigateur. Faceless One n&apos;utilise que les
        cookies et le stockage local strictement nécessaires au fonctionnement du Service.
      </p>

      <h2>1. Cookies utilisés</h2>
      <ul>
        <li><strong>Connexion et sécurité :</strong> ils gardent votre session ouverte, protègent votre compte et permettent la connexion par Google ou Facebook.</li>
        <li><strong>Préférences :</strong> le stockage local de votre navigateur peut retenir de petits choix d&apos;affichage (onglet ouvert, brouillon en cours).</li>
      </ul>

      <h2>2. Pas de publicité ni de pistage</h2>
      <p>
        Nous n&apos;utilisons aucun cookie publicitaire et aucun traceur de réseaux sociaux. Les cookies
        nécessaires ne demandent pas votre consentement, car le Service ne peut pas fonctionner sans eux.
      </p>

      <h2>3. Les gérer</h2>
      <p>
        Vous pouvez supprimer ou bloquer les cookies dans les réglages de votre navigateur. Si vous bloquez les
        cookies de connexion, vous ne pourrez plus vous connecter à votre compte.
      </p>

      <h2>4. Contact</h2>
      <Contact bloc avant="Pour toute question, écrivez-nous" apres="." />
    </PageLegale>
  )
}
