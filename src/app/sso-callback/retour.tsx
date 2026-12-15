"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AuthenticateWithRedirectCallback } from "@clerk/nextjs"

/** Au-delà, la connexion n'aboutira plus : on le dit au lieu de laisser une page figée. */
const DELAI_MS = 20_000

export function Retour() {
  const [bloque, setBloque] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setBloque(true), DELAI_MS)
    return () => clearTimeout(t)
  }, [])
  return (
    <main className="grid min-h-svh place-items-center px-6 text-center text-sm text-muted-foreground">
      <div className="max-w-sm">
        {bloque ? (
          <>
            <p className="text-base font-medium text-foreground">La connexion avec Google ou Facebook n&apos;a pas abouti.</p>
            <p className="mt-2">Réessayez, ou créez votre compte avec votre e-mail.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/inscription" className="inline-flex h-10 items-center rounded-[12px] bg-[#242424] px-4 text-sm font-medium text-white hover:bg-[#3a3a3a]">Créer un compte</Link>
              <Link href="/connexion" className="inline-flex h-10 items-center rounded-[12px] border px-4 text-sm font-medium text-foreground hover:bg-muted">Se connecter</Link>
            </div>
          </>
        ) : <p>Connexion en cours…</p>}
        {/* Clerk crée le compte au retour de Google : sa vérification anti-robots a besoin de cet emplacement,
            sans lui la page restait figée sur « Connexion en cours… ». */}
        <div id="clerk-captcha" className="mt-4 flex justify-center" />
      </div>
      <AuthenticateWithRedirectCallback signInFallbackRedirectUrl="/entrer" signUpFallbackRedirectUrl="/entrer" continueSignUpUrl="/inscription" />
    </main>
  )
}
