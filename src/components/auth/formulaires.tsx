"use client"

import Link from "next/link"
import { Suspense, useEffect, useState } from "react"
import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs"
import { Loader2 } from "lucide-react"
import { VerificationHumaine, verificationAttendue } from "@/components/auth/verification-humaine"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

/**
 * Formulaires de connexion et d'inscription du site, branchés sur Clerk en coulisse.
 * Aucun composant Clerk n'est affiché : mêmes champs et même style qu'avant,
 * avec en plus « Continuer avec Google » et « Continuer avec Facebook ».
 */

type Erreur = { message?: string; errors?: { code?: string; longMessage?: string; message?: string }[] } | null

/** Message lisible d'une erreur Clerk (déjà en français grâce à la localisation). */
function texte(e: Erreur) {
  // Une session est déjà ouverte : on recharge, le serveur sait où envoyer (studio ou « en attente »).
  if (e?.errors?.[0]?.code === "session_exists") { window.location.reload(); return "Connexion en cours…" }
  return e?.errors?.[0]?.longMessage ?? e?.errors?.[0]?.message ?? e?.message ?? "Une erreur est survenue. Réessayez."
}

/** Ouvre la session puis file vers la destination. */
const entrer = (suite: string) => `/entrer?suite=${encodeURIComponent(suite)}`
const naviguer = (dest: string) => ({ decorateUrl }: { decorateUrl: (u: string) => string }) => { window.location.assign(decorateUrl(dest)) }

function LogoGoogle() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.5 5.5 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.92l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.59 1.8l3.43-3.43A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.28 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z" />
    </svg>
  )
}

function LogoFacebook() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path fill="#1877F2" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z" />
    </svg>
  )
}

/** Les deux boutons Google / Facebook, puis le séparateur « ou ». */
function Reseaux({ lancer, occupe }: { lancer: (s: "oauth_google" | "oauth_facebook") => void; occupe: boolean }) {
  // Retour visible dès le clic : le passage par Clerk puis Google prend quelques secondes.
  const [clique, setClique] = useState<"oauth_google" | "oauth_facebook" | null>(null)
  const partir = (s: "oauth_google" | "oauth_facebook") => { setClique(s); lancer(s) }
  const enCours = (s: "oauth_google" | "oauth_facebook") => occupe && clique === s
  return (
    <>
      {/* Côte à côte : « Google » et « Facebook » seuls, « Continuer avec » ne tiendrait pas sur deux colonnes. */}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" disabled={occupe} onClick={() => partir("oauth_google")} aria-label="Continuer avec Google" className="h-10 min-w-0 gap-2.5 rounded-[4px] border-[#d9d9d9] bg-[#e4e4e4] text-[14px] font-medium text-[#212121] shadow-none hover:bg-[#dadada]">
          {enCours("oauth_google") ? <Loader2 className="size-[18px] animate-spin" /> : <LogoGoogle />} Google
        </Button>
        <Button type="button" variant="outline" disabled={occupe} onClick={() => partir("oauth_facebook")} aria-label="Continuer avec Facebook" className="h-10 min-w-0 gap-2.5 rounded-[4px] border-[#d9d9d9] bg-[#e4e4e4] text-[14px] font-medium text-[#212121] shadow-none hover:bg-[#dadada]">
          {enCours("oauth_facebook") ? <Loader2 className="size-[18px] animate-spin" /> : <LogoFacebook />} Facebook
        </Button>
      </div>
      <div className="my-5 flex items-center gap-3 text-[13px] text-[#5f5f5f]">
        <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
      </div>
    </>
  )
}

/**
 * Les fonctions de Clerk mettent l'affichage en attente tant que leur script n'est pas chargé :
 * sur une connexion lente, le formulaire disparaissait puis revenait. Elles vivent donc dans ces
 * deux petits composants invisibles, chacun dans sa propre attente : le formulaire reste affiché
 * dès le départ, et seuls ses boutons attendent que Clerk soit prêt.
 */
type MoteurConnexion = { signIn: ReturnType<typeof useSignIn>["signIn"]; clerk: ReturnType<typeof useClerk> }
type MoteurInscription = { signUp: ReturnType<typeof useSignUp>["signUp"]; clerk: ReturnType<typeof useClerk> }

function ClerkConnexion({ pret }: { pret: (m: MoteurConnexion) => void }) {
  const { signIn } = useSignIn()
  const clerk = useClerk()
  useEffect(() => { pret({ signIn, clerk }) }, [signIn, clerk, pret])
  return null
}

function ClerkInscription({ pret }: { pret: (m: MoteurInscription) => void }) {
  const { signUp } = useSignUp()
  const clerk = useClerk()
  useEffect(() => { pret({ signUp, clerk }) }, [signUp, clerk, pret])
  return null
}

const CHAMP = "h-10 rounded-[4px] border-transparent bg-white px-3.5 text-[14px] shadow-none"
const BOUTON = "h-10 w-full rounded-[4px] bg-[#212121] text-[14px] font-medium text-white hover:bg-[#3a3a3a]"

/** Lance Google/Facebook avec l'API classique ; jamais de bouton bloqué en silence. */
async function redirigerSocial(
  clerk: ReturnType<typeof useClerk>,
  cote: "signIn" | "signUp",
  strategie: "oauth_google" | "oauth_facebook",
  fin: string,
) {
  for (let i = 0; i < 40 && !clerk.client; i++) await new Promise((r) => setTimeout(r, 150))
  const client = clerk.client
  if (!client) throw { errors: [{ longMessage: "Le service de connexion ne répond pas. Rechargez la page." }] }
  // Toujours par la connexion, même depuis « Créer un compte » : côté inscription, Clerk lance sa
  // vérification anti-robots AVANT de partir vers Google, et le bouton tournait jusqu'à 2 minutes.
  // Par la connexion, le départ est immédiat ; si le compte n'existe pas, Clerk le crée au retour,
  // sur /sso-callback (qui porte l'emplacement de la vérification). `cote` reste pour le journal.
  void cote
  await Promise.race([
    client.signIn.authenticateWithRedirect({ strategy: strategie, redirectUrl: "/sso-callback", redirectUrlComplete: fin })
      .then(() => new Promise((r) => setTimeout(r, 10000))), // la page part vers Google : on attend qu'elle parte
    new Promise((r) => setTimeout(r, 15000)),
  ])
  throw { errors: [{ longMessage: "La redirection vers Google ou Facebook n'a pas abouti. Réessayez, ou créez votre compte avec votre e-mail." }] }
}

export function FormulaireConnexion({ suite, verification = false }: { suite: string; verification?: boolean }) {
  const [m, setM] = useState<MoteurConnexion | null>(null)
  const [email, setEmail] = useState("")
  const [motDePasse, setMotDePasse] = useState("")
  const [code, setCode] = useState("")
  const [etape, setEtape] = useState<"identifiants" | "code">("identifiants")
  const [erreur, setErreur] = useState("")
  const [occupe, setOccupe] = useState(false)
  const [humain, setHumain] = useState(!(verificationAttendue && verification))

  async function finir() {
    if (!m) return
    const { signIn } = m
    const { error } = await signIn.finalize({ navigate: naviguer(entrer(suite)) })
    if (error) setErreur(texte(error))
  }

  async function reseau(strategie: "oauth_google" | "oauth_facebook") {
    if (!m) return
    setOccupe(true); setErreur("")
    // Méthode classique de Clerk : elle repart d'une connexion neuve, même si une tentative
    // précédente est restée inachevée dans le navigateur (la nouvelle API restait alors bloquée).
    try {
      await redirigerSocial(m.clerk, "signIn", strategie, entrer(suite))
    } catch (e) { setErreur(texte(e as Erreur)); setOccupe(false) }
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (!m) return
    const { signIn } = m
    setOccupe(true); setErreur("")
    try {
      if (etape === "identifiants") {
        const { error } = await signIn.password({ identifier: email.trim(), password: motDePasse })
        if (error) return setErreur(texte(error))
        if (signIn.status === "complete") return await finir()
        // Nouvel appareil ou double vérification : Clerk envoie un code par e-mail.
        if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
          const r = await signIn.mfa.sendEmailCode()
          if (r.error) return setErreur(texte(r.error))
          return setEtape("code")
        }
        return setErreur("Connexion impossible avec ce compte. Essayez Google ou Facebook.")
      }
      const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() })
      if (error) return setErreur(texte(error))
      if (signIn.status === "complete") await finir()
    } finally {
      setOccupe(false)
    }
  }

  return (
    <div>
      <Suspense fallback={null}><ClerkConnexion pret={setM} /></Suspense>
      <Reseaux lancer={reseau} occupe={occupe || !humain || !m} />
      <form onSubmit={envoyer} className="grid gap-4">
        {etape === "identifiants" ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={CHAMP} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="motDePasse">Mot de passe</Label>
              <Input id="motDePasse" type="password" autoComplete="current-password" required value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} className={CHAMP} />
            </div>
          </>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="code">Code reçu par e-mail</Label>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className={CHAMP} />
            <p className="text-sm text-muted-foreground">Nous venons d&apos;envoyer un code à {email}.</p>
          </div>
        )}
        {erreur ? <p role="alert" className="text-sm text-destructive">{erreur}</p> : null}
        <Button type="submit" disabled={occupe || !humain || !m} className={BOUTON}>{etape === "identifiants" ? "Se connecter" : "Valider le code"}</Button>
        {/* Vérification Cloudflare, en bas du formulaire : les boutons s'ouvrent une fois réussie. */}
        <VerificationHumaine actif={verification} onValide={setHumain} />
      </form>
    </div>
  )
}

export function FormulaireInscription({ verification = false }: { verification?: boolean }) {
  const [m, setM] = useState<MoteurInscription | null>(null)
  const [nom, setNom] = useState("")
  const [email, setEmail] = useState("")
  const [motDePasse, setMotDePasse] = useState("")
  const [code, setCode] = useState("")
  const [etape, setEtape] = useState<"compte" | "code">("compte")
  const [erreur, setErreur] = useState("")
  const [occupe, setOccupe] = useState(false)
  const [humain, setHumain] = useState(!(verificationAttendue && verification))

  // Après l'inscription, la page de connexion affiche « en attente d'approbation ».
  async function finir() {
    if (!m) return
    const { signUp } = m
    const { error } = await signUp.finalize({ navigate: naviguer(entrer("/tableau-de-bord")) })
    if (error) setErreur(texte(error))
  }

  async function reseau(strategie: "oauth_google" | "oauth_facebook") {
    if (!m) return
    setOccupe(true); setErreur("")
    try {
      await redirigerSocial(m.clerk, "signUp", strategie, entrer("/tableau-de-bord"))
    } catch (e) { setErreur(texte(e as Erreur)); setOccupe(false) }
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (!m) return
    const { signUp } = m
    setOccupe(true); setErreur("")
    try {
      if (etape === "compte") {
        if (nom.trim().length < 2) return setErreur("Indiquez votre nom (2 caractères minimum).")
        const [prenom, ...reste] = nom.trim().split(/\s+/)
        const { error } = await signUp.password({ emailAddress: email.trim(), password: motDePasse, firstName: prenom, lastName: reste.join(" ") || undefined })
        if (error) return setErreur(texte(error))
        const r = await signUp.verifications.sendEmailCode()
        if (r.error) return setErreur(texte(r.error))
        return setEtape("code")
      }
      const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() })
      if (error) return setErreur(texte(error))
      if (signUp.status === "complete") await finir()
      else setErreur("Il manque une information pour créer le compte. Réessayez.")
    } finally {
      setOccupe(false)
    }
  }

  return (
    <div>
      <Suspense fallback={null}><ClerkInscription pret={setM} /></Suspense>
      <Reseaux lancer={reseau} occupe={occupe || !humain || !m} />
      <form onSubmit={envoyer} className="grid gap-4">
        {etape === "compte" ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="nom">Nom</Label>
              <Input id="nom" autoComplete="name" required value={nom} onChange={(e) => setNom(e.target.value)} className={CHAMP} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={CHAMP} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="motDePasse">Mot de passe</Label>
              <Input id="motDePasse" type="password" autoComplete="new-password" required minLength={8} value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} className={CHAMP} />
            </div>
          </>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="code">Code reçu par e-mail</Label>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className={CHAMP} />
            <p className="text-sm text-muted-foreground">Nous venons d&apos;envoyer un code à {email} pour vérifier votre adresse.</p>
          </div>
        )}
        {/* Protection anti-robots de Clerk : invisible, sauf si une vérification est nécessaire. */}
        <div id="clerk-captcha" />
        {erreur ? <p role="alert" className="text-sm text-destructive">{erreur}</p> : null}
        <Button type="submit" disabled={occupe || !humain || !m} className={BOUTON}>{etape === "compte" ? "Créer mon compte" : "Valider le code"}</Button>
        <VerificationHumaine actif={verification} onValide={setHumain} />
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          En créant un compte, vous acceptez les{" "}
          <Link href="/conditions-utilisation" className="underline underline-offset-2 hover:text-foreground">conditions d&apos;utilisation</Link> et la{" "}
          <Link href="/confidentialite" className="underline underline-offset-2 hover:text-foreground">politique de confidentialité</Link>.
        </p>
      </form>
    </div>
  )
}

/**
 * Silhouette du formulaire, affichée le temps que le serveur décide (compte connecté ou non) :
 * la zone n'est jamais blanche, même quand la page met du temps à arriver.
 */
export function SilhouetteFormulaire({ champs = 2 }: { champs?: number }) {
  const bloc = "rounded-[4px] bg-[#dcdcdc]"
  return (
    <div aria-hidden className="animate-pulse">
      <div className="grid grid-cols-2 gap-3"><div className={`h-10 ${bloc}`} /><div className={`h-10 ${bloc}`} /></div>
      <div className="my-6 h-px bg-border" />
      <div className="grid gap-4">
        {Array.from({ length: champs }, (_, i) => (
          <div key={i} className="grid gap-2"><div className="h-4 w-24 rounded bg-[#dcdcdc]" /><div className={`h-10 ${bloc}`} /></div>
        ))}
        <div className={`h-10 ${bloc}`} />
      </div>
    </div>
  )
}
