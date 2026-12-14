import Link from "next/link"
import { Contact, Editeur, PageLegale } from "@/components/legal/page-legale"

export const metadata = { title: "Mentions légales · Faceless One" }

export default function MentionsLegales() {
  return (
    <PageLegale titre="Mentions légales" chemin="/mentions-legales">
      <h2>Éditeur du site</h2>
      <p>Le site et le service Faceless One sont édités par :</p>
      <Editeur />

      <h2>Hébergement</h2>
      <p>
        Le site est hébergé par un prestataire d&apos;hébergement en nuage. Les données sont stockées chez des
        prestataires techniques situés principalement dans l&apos;Union européenne. Le détail des catégories de
        prestataires figure dans la <Link href="/confidentialite" className="text-foreground underline underline-offset-4">politique de confidentialité</Link>.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        Le site, sa marque, son logo, ses textes, ses formats de vidéo, ses fiches de style, ses modèles, son
        interface et son code sont la propriété exclusive de l&apos;éditeur. Toute reproduction, extraction,
        adaptation ou réutilisation, totale ou partielle, sans autorisation écrite est interdite.
      </p>
      <p>
        Les vidéos que vous créez vous appartiennent, dans les conditions prévues par les{" "}
        <Link href="/conditions-utilisation" className="text-foreground underline underline-offset-4">conditions d&apos;utilisation</Link>.
      </p>

      <h2>Signaler un contenu ou un problème</h2>
      <p>Pour signaler un contenu illicite ou un problème, contactez-nous <Contact />.</p>

      <h2>Droit applicable</h2>
      <p>Les présentes mentions sont régies par le droit de la République du Bénin.</p>
    </PageLegale>
  )
}
