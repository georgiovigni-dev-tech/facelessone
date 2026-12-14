"use client"

import { useActionState, useEffect, useState } from "react"
import { AlertTriangle, Check, Cpu, ExternalLink, Gift, HardDrive, Key, Loader2, RefreshCw, Save, Trash2, Zap } from "lucide-react"
import { cn } from "@/lib/utils"
import { choisirCerveauAction, choisirPaiementsAction, basculerGratuiteAction, basculerVerificationAction, listerModelesAction, poserLegalAction, poserLimitesAction, poserCleAction, retirerCleAction, testerCleAction, type EtatCles } from "../actions"
import type { ModeleDispo } from "@/lib/ia/catalogue"
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator,
  SelectTrigger, SelectValue,
} from "@/components/ui/select"
import type { EtatSecret } from "@/lib/secrets"

type Fournisseur = {
  id: string; nom: string; cle: string; modeleDefaut: string
  modeles: string[]; obtenir: string; forme: string
}

/** Le bandeau vert ou rouge d'une action. */
function Message({ etat }: { etat: EtatCles }) {
  if (!etat.message && !etat.erreur) return null
  return (
    <p role={etat.erreur ? "alert" : "status"}
      className={cn("mt-2 rounded-lg px-3 py-2 text-xs",
        etat.erreur ? "bg-destructive/10 text-destructive" : "bg-emerald-600/10 text-emerald-700")}>
      {etat.erreur ?? etat.message}
    </p>
  )
}

/** Dit si une clé est posée, et d'où elle vient, sans jamais la montrer. */
function Pastille({ e }: { e: EtatSecret | undefined }) {
  if (!e?.pose) {
    return <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">absente</span>
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
      <Check className="size-3" />
      posée · …{e.fin}
      {e.source === "env" ? <span className="opacity-70">(.env)</span> : null}
    </span>
  )
}

/** Le champ de saisie d'une clé : on la pose, on ne la relit jamais. */
function ChampCle({ cle, etat, libelle, aide }: {
  cle: string; etat: EtatSecret | undefined; libelle: string; aide?: string
}) {
  const [enPosant, poser, posEnCours] = useActionState<EtatCles, FormData>(poserCleAction, {})
  const [enRetirant, retirer, retEnCours] = useActionState<EtatCles, FormData>(retirerCleAction, {})

  return (
    <div className="rounded-xl border bg-background p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-[12px] font-medium">{cle}</code>
        <Pastille e={etat} />
        <span className="ml-auto text-xs text-muted-foreground">{libelle}</span>
      </div>
      {aide ? <p className="mt-1 text-xs text-muted-foreground">{aide}</p> : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <form action={poser} className="flex min-w-0 flex-1 items-center gap-2">
          <input type="hidden" name="cle" value={cle} />
          <input
            name="valeur" type="password" autoComplete="off" required
            placeholder={etat?.pose ? "Remplacer par une nouvelle clé…" : "Coller la clé ici…"}
            aria-label={`Valeur de ${cle}`}
            className="h-10 min-w-0 flex-1 rounded-lg border bg-card px-3 font-mono text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <button type="submit" disabled={posEnCours}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-3 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50">
            {posEnCours ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer
          </button>
        </form>
        {etat?.pose && etat.source === "base" ? (
          <form action={retirer}>
            <input type="hidden" name="cle" value={cle} />
            <button type="submit" disabled={retEnCours} title="Retirer cette clé"
              className="inline-flex size-10 items-center justify-center rounded-lg border text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50">
              {retEnCours ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            </button>
          </form>
        ) : null}
      </div>
      <Message etat={enPosant.message || enPosant.erreur ? enPosant : enRetirant} />
    </div>
  )
}

/** Le bouton « Tester » d'un fournisseur : il demande un mot au modèle, pour de vrai. */
function Tester({ id, modele }: { id: string; modele: string }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(testerCleAction, {})
  return (
    <>
      <form action={action}>
        <input type="hidden" name="fournisseur" value={id} />
        <input type="hidden" name="modele" value={modele} />
        <button type="submit" disabled={enCours}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted disabled:opacity-50">
          {enCours ? <Loader2 className="size-3.5 animate-spin" /> : <Zap className="size-3.5" />} Tester
        </button>
      </form>
      <Message etat={etat} />
    </>
  )
}


/** Une ligne de la liste : l'identifiant, puis ce qu'il coûte et ce qu'il tient. */
function LigneModele({ m }: { m: ModeleDispo }) {
  return (
    <SelectItem value={m.id}>
      <span className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="truncate font-mono text-[12.5px]">{m.id}</span>
        {m.contexte ? (
          <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {Math.round(m.contexte / 1000)}k
          </span>
        ) : null}
        {m.gratuit ? (
          <span className="ml-auto shrink-0 rounded bg-emerald-600/12 px-1.5 text-[10.5px] font-semibold text-emerald-700">
            GRATUIT
          </span>
        ) : m.prixSortie !== null ? (
          <span className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {m.prixSortie < 1 ? m.prixSortie.toFixed(2) : m.prixSortie.toFixed(1)} $/M
          </span>
        ) : null}
      </span>
    </SelectItem>
  )
}

/**
 * Le choix du modèle : la vraie liste du fournisseur, demandée au fournisseur.
 *
 * Chez OpenRouter, les modèles **gratuits** sont séparés et mis en tête : c'est ce qu'on
 * cherche en premier, et un modèle payant choisi par erreur se paie. Le champ reste libre
 * à la saisie, pour qu'un modèle tout juste publié soit utilisable sans attendre.
 */
function ChoixModele({ fournisseur, defaut, valeur, onChange, cleePosee }: {
  fournisseur: string; defaut: string; valeur: string
  onChange: (v: string) => void; cleePosee: boolean
}) {
  const aDemander = !!fournisseur && cleePosee
  const [modeles, setModeles] = useState<ModeleDispo[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  // L'état de départ est « en cours » quand il y a quelque chose à demander : ça évite
  // d'écrire dans l'état depuis l'effet, ce que React déconseille.
  const [enCours, setEnCours] = useState(aDemander)

  const recevoir = (r: Awaited<ReturnType<typeof listerModelesAction>>) => {
    if (r.ok) { setModeles(r.modeles); setErreur(null) } else { setModeles(null); setErreur(r.erreur) }
  }

  const charger = (rafraichir = false) => {
    if (!aDemander) return
    setEnCours(true)
    listerModelesAction(fournisseur, rafraichir)
      .then(recevoir).catch((e) => setErreur(String(e))).finally(() => setEnCours(false))
  }

  // Au montage seulement. Le composant est remonté à chaque changement de fournisseur
  // (voir la prop `key` posée par l'appelant), donc la liste est toujours la bonne.
  useEffect(() => {
    if (!aDemander) return
    let vivant = true
    listerModelesAction(fournisseur, false)
      .then((r) => { if (vivant) recevoir(r) })
      .catch((e) => { if (vivant) setErreur(String(e)) })
      .finally(() => { if (vivant) setEnCours(false) })
    return () => { vivant = false }
  }, [fournisseur, aDemander])

  const gratuits = (modeles ?? []).filter((m) => m.gratuit)
  const payants = (modeles ?? []).filter((m) => !m.gratuit)
  const choisi = (modeles ?? []).find((m) => m.id === valeur)



  return (
    <label className="grid min-w-0 gap-1">
      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        Modèle
        {fournisseur && cleePosee ? (
          <button type="button" onClick={() => charger(true)} disabled={enCours}
            title="Redemander la liste au fournisseur"
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11px] hover:bg-muted disabled:opacity-50">
            <RefreshCw className={cn("size-3", enCours && "animate-spin")} /> actualiser
          </button>
        ) : null}
        {modeles ? (
          <span className="text-[11px] opacity-70">
            {modeles.length} modèles{gratuits.length ? ` · ${gratuits.length} gratuits` : ""}
          </span>
        ) : null}
      </span>

      {/* Le nom du modèle part dans le formulaire par ce champ caché : le Select de Base UI
          gère le choix, pas la soumission. */}
      <input type="hidden" name="modele" value={valeur} />

      {modeles?.length ? (
        <Select value={valeur} onValueChange={(v) => onChange(String(v ?? ""))}>
          <SelectTrigger size="default" className="h-10 w-full max-w-[34rem] font-mono text-[13px]">
            <SelectValue>
              {choisi
                ? <span className="flex min-w-0 items-center gap-2">
                    {choisi.gratuit ? <Gift className="size-3.5 shrink-0 text-emerald-600" /> : null}
                    <span className="truncate">{choisi.id}</span>
                  </span>
                : valeur
                  ? <span className="truncate">{valeur}</span>
                  : <span className="text-muted-foreground">Modèle par défaut{defaut ? ` (${defaut})` : ""}</span>}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-80 w-(--anchor-width) min-w-[min(34rem,90vw)]">
            <SelectGroup>
              <SelectItem value="">
                <span className="text-muted-foreground">Modèle par défaut{defaut ? ` (${defaut})` : ""}</span>
              </SelectItem>
            </SelectGroup>

            {gratuits.length ? (
              <SelectGroup>
                <SelectSeparator />
                <SelectLabel className="flex items-center gap-1.5 font-medium text-emerald-700">
                  <Gift className="size-3.5" /> Gratuits ({gratuits.length}) — aucun crédit consommé
                </SelectLabel>
                {gratuits.map((m) => <LigneModele key={m.id} m={m} />)}
              </SelectGroup>
            ) : null}

            {payants.length ? (
              <SelectGroup>
                <SelectSeparator />
                <SelectLabel className="font-medium">Payants ({payants.length})</SelectLabel>
                {payants.map((m) => <LigneModele key={m.id} m={m} />)}
              </SelectGroup>
            ) : null}

            {/* Un modèle saisi à la main et absent de la liste doit rester choisissable. */}
            {valeur && !choisi ? (
              <SelectGroup>
                <SelectSeparator />
                <SelectItem value={valeur}>{valeur} <span className="text-muted-foreground">(saisi à la main)</span></SelectItem>
              </SelectGroup>
            ) : null}
          </SelectContent>
        </Select>
      ) : (
        <input value={valeur} onChange={(e) => onChange(e.target.value)}
          placeholder={defaut || "modèle par défaut"} disabled={!fournisseur}
          aria-label="Nom du modèle"
          className="h-10 w-full max-w-[34rem] rounded-lg border bg-background px-3 font-mono text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50" />
      )}

      {choisi ? (
        <span className={cn("flex items-center gap-1.5 text-[11px]", choisi.gratuit ? "text-emerald-700" : "text-muted-foreground")}>
          {choisi.gratuit ? <><Gift className="size-3" /> Gratuit : ce modèle ne consomme aucun crédit.</>
            : choisi.prixSortie !== null
              ? <>Payant : {choisi.prixEntree?.toFixed(2)} $ par million de jetons entrants, {choisi.prixSortie.toFixed(2)} $ sortants.</>
              : <>Le fournisseur ne donne pas de prix pour ce modèle.</>}
        </span>
      ) : erreur ? (
        <span className="text-[11px] text-amber-600">Liste indisponible ({erreur}). Saisissez le nom du modèle à la main.</span>
      ) : enCours ? (
        <span className="text-[11px] text-muted-foreground">Liste demandée au fournisseur…</span>
      ) : null}
    </label>
  )
}

export function ClesPlateforme({ fournisseurs, clesR2, etats, cerveaux, r2Pret, r2Manque, choix, paiements, gratuite, verification, limites, legal }: {
  fournisseurs: Fournisseur[]
  clesR2: string[]
  etats: Record<string, EtatSecret>
  cerveaux: { prets: { id: string; nom: string; modele: string }[]; aucun: boolean; premier: { id: string; nom: string; modele: string } | null }
  r2Pret: boolean
  r2Manque: string[]
  choix: { fournisseur: string; modele: string }
  paiements: { id: string; nom: string; detail: string; cle: string; allume: boolean }[]
  gratuite: boolean
  verification: boolean
  limites: { appelsMinute: number; videosJour: number }
  legal: { editeur: string | null; pays: string | null; email: string | null; adresse: string | null }
}) {
  const [enChoisissant, choisir, choixEnCours] = useActionState<EtatCles, FormData>(choisirCerveauAction, {})
  const [prefere, setPrefere] = useState(choix.fournisseur)
  const [modele, setModele] = useState(choix.modele)

  const fPrefere = fournisseurs.find((f) => f.id === prefere)
  const pret = !cerveaux.aucun && r2Pret

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6">
      <header>
        <h1 className="text-[clamp(1.6rem,3.5vw,2.2rem)] leading-tight font-semibold tracking-[-0.04em]">
          Clés et modèles
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] text-muted-foreground">
          Les clés posées ici sont chiffrées en base et relues par le worker au travail
          suivant. Elles ne sont jamais réaffichées, et jamais envoyées au navigateur.
        </p>
      </header>

      {/* L'état du worker, en une phrase. C'est la seule chose qui compte sur cette page. */}
      <section className={cn("rounded-2xl border p-4", pret ? "border-emerald-600/30 bg-emerald-600/8" : "border-amber-500/40 bg-amber-500/8")}>
        <div className="flex items-start gap-3">
          {pret ? <Check className="mt-0.5 size-5 shrink-0 text-emerald-700" />
            : <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />}
          <div className="min-w-0">
            <p className="text-[15px] font-semibold">
              {pret ? "Le worker peut produire des vidéos." : "Le worker ne peut pas encore produire."}
            </p>
            <ul className="mt-1 grid gap-0.5 text-sm text-foreground/75">
              <li>
                <span className="font-medium">Cerveau :</span>{" "}
                {cerveaux.aucun
                  ? "aucune clé d'IA posée."
                  : `${cerveaux.premier!.nom} · ${cerveaux.premier!.modele}`
                    + (cerveaux.prets.length > 1 ? ` — ${cerveaux.prets.length - 1} de secours` : "")}
              </li>
              <li>
                <span className="font-medium">Dépôt du mp4 :</span>{" "}
                {r2Pret ? "R2 prêt." : `il manque ${r2Manque.join(", ")}.`}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* -------- Le fournisseur préféré -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Cpu className="size-4 text-brand" /> Qui travaille en premier</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Le worker essaie ce fournisseur d&apos;abord. S&apos;il tombe en panne au milieu
          d&apos;une vidéo, un autre fournisseur ayant une clé prend la suite — sans perdre
          le travail déjà fait.
        </p>
        <form action={choisir} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">Fournisseur</span>
            <select name="fournisseur" value={prefere}
              onChange={(e) => { setPrefere(e.target.value); setModele("") }}
              className="h-10 rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
              <option value="">Le premier qui a une clé</option>
              {fournisseurs.map((f) => (
                <option key={f.id} value={f.id} disabled={!etats[f.cle]?.pose}>
                  {f.nom}{etats[f.cle]?.pose ? "" : " — pas de clé"}
                </option>
              ))}
            </select>
          </label>
          <ChoixModele key={prefere} fournisseur={prefere} defaut={fPrefere?.modeleDefaut ?? ""}
            valeur={modele} onChange={setModele} cleePosee={!!(fPrefere && etats[fPrefere.cle]?.pose)} />
          <button type="submit" disabled={choixEnCours}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {choixEnCours ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Choisir
          </button>
        </form>
        <Message etat={enChoisissant} />
      </section>

      {/* -------- Les clés d'IA -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Key className="size-4 text-brand" /> Clés des fournisseurs d&apos;IA</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Une seule suffit pour démarrer. En poser plusieurs rend le service plus solide :
          si l&apos;un tombe, le suivant travaille.
        </p>
        <div className="mt-3 grid gap-2.5">
          {fournisseurs.map((f) => (
            <div key={f.id} className="grid gap-2">
              <ChampCle cle={f.cle} etat={etats[f.cle]} libelle={f.nom} />
              <div className="flex flex-wrap items-center gap-2 pl-1">
                <a href={f.obtenir} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
                  Obtenir une clé <ExternalLink className="size-3" />
                </a>
                <span className="text-xs text-muted-foreground">
                  modèle par défaut : <code className="font-mono">{f.modeleDefaut}</code>
                </span>
                {etats[f.cle]?.pose ? (
                  <div className="ml-auto"><Tester id={f.id} modele={f.id === prefere ? modele : ""} /></div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* -------- R2 -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><HardDrive className="size-4 text-brand" /> Stockage des vidéos (Cloudflare R2)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Où le mp4 est déposé à la fin du montage. Les deux clés d&apos;accès se créent dans
          Cloudflare → R2 → <span className="font-medium">Manage API tokens</span>.
        </p>
        <div className="mt-3 grid gap-2.5">
          {clesR2.map((c) => (
            <ChampCle key={c} cle={c} etat={etats[c]} libelle={LIBELLES_R2[c] ?? ""} aide={AIDES_R2[c]} />
          ))}
        </div>
      </section>

      {/* -------- Voix off -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><HardDrive className="size-4 text-brand" /> Voix off (ElevenLabs)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Le worker lit le script avec cette voix et ajoute les sous-titres mot par mot. Sans clé, les vidéos sortent sans voix.
          L&apos;identifiant de voix est facultatif (voix « Adam » par défaut).
        </p>
        <div className="mt-3 grid gap-2.5">
          <ChampCle cle="ELEVENLABS_API_KEY" etat={etats.ELEVENLABS_API_KEY} libelle="clé API" />
          <ChampCle cle="ELEVENLABS_VOICE_ID" etat={etats.ELEVENLABS_VOICE_ID} libelle="identifiant de voix (facultatif)" />
        </div>
      </section>

      {/* -------- Agrégateurs de paiement -------- */}
      <ChoixGratuite gratuite={gratuite} />
      <ChoixVerification verification={verification} />
      <ChoixLimites limites={limites} />
      <ChoixLegal legal={legal} />
      <ChoixPaiements paiements={paiements} etats={etats} />

      {/* -------- Moneroo -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><HardDrive className="size-4 text-brand" /> Paiement (Moneroo)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Achat de crédits depuis /tarifs. Dans Moneroo → Développeurs : la clé secrète, puis un webhook
          vers <span className="font-mono text-xs">/api/webhooks/moneroo</span> et son secret de signature.
        </p>
        <div className="mt-3 grid gap-2.5">
          <ChampCle cle="MONEROO_SECRET_KEY" etat={etats.MONEROO_SECRET_KEY} libelle="clé secrète" />
          <ChampCle cle="MONEROO_WEBHOOK_SECRET" etat={etats.MONEROO_WEBHOOK_SECRET} libelle="secret du webhook" />
        </div>
      </section>

      {/* -------- FedaPay -------- */}
      <section className="rounded-2xl border bg-card p-4">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><HardDrive className="size-4 text-brand" /> Paiement (FedaPay)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Paiement en francs CFA. Dans FedaPay → Paramètres → Clés API : la clé secrète (sk_sandbox_… pour tester, sk_live_… en réel).
          Puis un webhook vers <span className="font-mono text-xs">/api/webhooks/fedapay</span> et sa clé de signature.
        </p>
        <div className="mt-3 grid gap-2.5">
          <ChampCle cle="FEDAPAY_SECRET_KEY" etat={etats.FEDAPAY_SECRET_KEY} libelle="clé secrète" />
          <ChampCle cle="FEDAPAY_WEBHOOK_SECRET" etat={etats.FEDAPAY_WEBHOOK_SECRET} libelle="secret du webhook" />
        </div>
      </section>
    </div>
  )
}

const LIBELLES_R2: Record<string, string> = {
  R2_ACCOUNT_ID: "identifiant du compte Cloudflare",
  R2_ACCESS_KEY_ID: "clé d'accès",
  R2_SECRET_ACCESS_KEY: "clé secrète",
  R2_BUCKET: "nom du seau",
  R2_PUBLIC_URL: "adresse publique",
}

const AIDES_R2: Record<string, string> = {
  R2_PUBLIC_URL: "Sans barre oblique à la fin. Ex. : https://pub-xxxxx.r2.dev",
}

/** Plateforme gratuite : allumé, personne n'est bloqué ni ne voit ses crédits ; la dépense reste comptée. */
function ChoixGratuite({ gratuite }: { gratuite: boolean }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(basculerGratuiteAction, {})
  return (
    <section className="rounded-2xl border bg-card p-4">
      <form action={action} className="flex min-w-0 flex-wrap items-center gap-3">
        <input type="hidden" name="gratuite" value={gratuite ? "non" : "oui"} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Plateforme gratuite</span>
          <span className="block text-sm text-muted-foreground">
            Allumé : tout le monde crée sans payer et ne voit pas ses crédits. La dépense de chaque compte reste comptée dans /admin/utilisateurs.
          </span>
        </span>
        <button type="submit" role="switch" aria-checked={gratuite} disabled={enCours} aria-label="Plateforme gratuite"
          className={cn("relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60", gratuite ? "bg-emerald-600" : "bg-muted-foreground/30")}>
          <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", gratuite ? "left-6" : "left-1")} />
        </button>
        {etat.message ? <span className="w-full text-sm text-emerald-700">{etat.message}</span> : null}
        {etat.erreur ? <span className="w-full text-sm text-destructive">{etat.erreur}</span> : null}
      </form>
    </section>
  )
}

/** Vérification Cloudflare (Turnstile) en bas des formulaires de connexion et d'inscription. */
function ChoixVerification({ verification }: { verification: boolean }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(basculerVerificationAction, {})
  return (
    <section className="rounded-2xl border bg-card p-4">
      <form action={action} className="flex min-w-0 flex-wrap items-center gap-3">
        <input type="hidden" name="verification" value={verification ? "non" : "oui"} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">Vérification Cloudflare</span>
          <span className="block text-sm text-muted-foreground">
            Allumé : la case Cloudflare s&apos;affiche en bas de la connexion et de l&apos;inscription, et bloque les boutons tant qu&apos;elle n&apos;a pas réussi. Un nouveau compte n&apos;est créé qu&apos;après la vérification. Peut être lente sur un téléphone en connexion faible.
          </span>
        </span>
        <button type="submit" role="switch" aria-checked={verification} disabled={enCours} aria-label="Vérification Cloudflare"
          className={cn("relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60", verification ? "bg-emerald-600" : "bg-muted-foreground/30")}>
          <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", verification ? "left-6" : "left-1")} />
        </button>
        {etat.message ? <span className="w-full text-sm text-emerald-700">{etat.message}</span> : null}
        {etat.erreur ? <span className="w-full text-sm text-destructive">{etat.erreur}</span> : null}
      </form>
    </section>
  )
}

/** Informations affichées sur les pages légales (mentions, conditions, confidentialité). */
function ChoixLegal({ legal }: { legal: { editeur: string | null; pays: string | null; email: string | null; adresse: string | null } }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(poserLegalAction, {})
  const champ = "h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm"
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="text-[15px] font-semibold">Informations légales</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Affichées sur les pages légales (pied de page). Un champ laissé vide n&apos;apparaît nulle part sur le site public. Droit applicable : Bénin.
      </p>
      <form action={action} className="mt-3 grid grid-cols-1 gap-3">
        <label className="grid min-w-0 gap-1 text-sm">
          Nom de l&apos;éditeur
          <input name="editeur" defaultValue={legal.editeur ?? ""} className={champ} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Pays
          <input name="pays" defaultValue={legal.pays ?? ""} className={champ} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          E-mail de contact (contact, données personnelles, signalements)
          <input name="email" type="email" defaultValue={legal.email ?? ""} placeholder="contact@exemple.com" className={champ} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Adresse (facultative)
          <input name="adresse" defaultValue={legal.adresse ?? ""} placeholder="Ville, pays" className={champ} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={enCours} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">
            {enCours ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer
          </button>
          {etat.message ? <span className="text-sm text-emerald-700">{etat.message}</span> : null}
          {etat.erreur ? <span className="text-sm text-destructive">{etat.erreur}</span> : null}
        </div>
      </form>
    </section>
  )
}

/** Limites anti-abus. Le super admin et les comptes « Illimité » n'y sont jamais soumis. */
function ChoixLimites({ limites }: { limites: { appelsMinute: number; videosJour: number } }) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(poserLimitesAction, {})
  const champ = "h-10 w-full rounded-lg border bg-background px-3 text-sm tabular-nums"
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="text-[15px] font-semibold">Limites anti-abus</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Au-delà, l&apos;action est refusée. Vous et les comptes « Illimité » (dans /admin/utilisateurs) n&apos;êtes jamais limités.
      </p>
      <form action={action} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="grid min-w-0 gap-1 text-sm">
          Appels au serveur MCP par minute
          <input name="appels" type="number" min={1} max={10000} required defaultValue={limites.appelsMinute} className={champ} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Vidéos lancées par jour
          <input name="videos" type="number" min={1} max={1000} required defaultValue={limites.videosJour} className={champ} />
        </label>
        <button type="submit" disabled={enCours} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">
          {enCours ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer
        </button>
        {etat.message ? <span className="text-sm text-emerald-700 sm:col-span-3">{etat.message}</span> : null}
        {etat.erreur ? <span className="text-sm text-destructive sm:col-span-3">{etat.erreur}</span> : null}
      </form>
    </section>
  )
}

/** Interrupteurs des agrégateurs : le client ne voit que ceux allumés ET qui ont une clé. */
function ChoixPaiements({ paiements, etats }: {
  paiements: { id: string; nom: string; detail: string; cle: string; allume: boolean }[]
  etats: Record<string, EtatSecret>
}) {
  const [etat, action, enCours] = useActionState<EtatCles, FormData>(choisirPaiementsAction, {})
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold"><HardDrive className="size-4 text-brand" /> Moyens de paiement proposés</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Cochez les agrégateurs à proposer sur /tarifs. Un seul allumé : le client part directement chez lui. Plusieurs : il choisit.
      </p>
      <form action={action} className="mt-3 grid gap-2.5">
        {paiements.map((p) => (
          <label key={p.id} className="flex min-w-0 items-center gap-3 rounded-xl border bg-background p-3">
            <input type="checkbox" name={`actif_${p.id}`} defaultChecked={p.allume} className="size-4 shrink-0 accent-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{p.nom}</span>
              <span className="block text-xs text-muted-foreground">{p.detail}</span>
            </span>
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", etats[p.cle]?.pose ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
              {etats[p.cle]?.pose ? "clé posée" : "pas de clé"}
            </span>
          </label>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={enCours} className="inline-flex h-10 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">
            {enCours ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer
          </button>
          {etat.message ? <span className="text-sm text-emerald-700">{etat.message}</span> : null}
          {etat.erreur ? <span className="text-sm text-destructive">{etat.erreur}</span> : null}
        </div>
      </form>
    </section>
  )
}
