"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

/**
 * L'écran montré quand le rendu d'une page échoue : base injoignable, appel réseau
 * raté, bug inattendu. On ne dit JAMAIS ce qui a cassé — ni base, ni hébergeur, ni
 * pile d'appels. La cause réelle est dans les logs du serveur. Le visiteur n'a qu'une
 * chose à faire : réessayer.
 *
 * « Réessayer » recharge vraiment la page : `reset()` seul rejouait le rendu côté navigateur
 * sans redemander les données au serveur, et l'erreur restait affichée.
 */
export default function Erreur({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    // Le navigateur ne reçoit qu'un identifiant anonyme (`digest`) : c'est lui qui permet
    // de retrouver la vraie erreur dans les logs du serveur, sans rien exposer ici.
    console.error("Erreur serveur", error.digest ?? "")
  }, [error])

  return (
    <main className="flex min-h-svh flex-1 flex-col items-center justify-center px-6 text-center">
      <h1 className="text-[2rem] leading-[1.12] font-semibold tracking-[-0.04em]">
        Quelque chose n&apos;a pas fonctionné
      </h1>
      <div className="mt-8 flex items-center gap-3">
        <Button size="lg" onClick={() => window.location.reload()}>Réessayer</Button>
        <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/" />}>Retour à l&apos;accueil</Button>
      </div>
    </main>
  )
}
