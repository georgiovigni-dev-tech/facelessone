"use client"

import { useEffect, useRef } from "react"

/**
 * Le widget Cloudflare Turnstile, en bas des formulaires de connexion et d'inscription.
 * `onValide(true)` dès que Cloudflare et notre serveur ont confirmé. Sans clé publique
 * (NEXT_PUBLIC_TURNSTILE_SITE_KEY), rien ne s'affiche et le formulaire reste libre.
 */
type Turnstile = {
  render: (el: HTMLElement, o: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global { interface Window { turnstile?: Turnstile } }

const CLE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
export const verificationAttendue = !!CLE
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

function chargerScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  return new Promise((ok, ko) => {
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`)
    if (!s) { s = document.createElement("script"); s.src = SCRIPT; s.async = true; document.head.appendChild(s) }
    s.addEventListener("load", () => ok(), { once: true })
    s.addEventListener("error", () => ko(new Error("Turnstile")), { once: true })
  })
}

export function VerificationHumaine({ actif, onValide }: { actif: boolean; onValide: (v: boolean) => void }) {
  const boite = useRef<HTMLDivElement>(null)
  const rappel = useRef(onValide)
  useEffect(() => { rappel.current = onValide })

  useEffect(() => {
    if (!CLE || !actif) { rappel.current(true); return }
    let id: string | null = null
    let fini = false
    chargerScript().then(() => {
      if (fini || !boite.current || !window.turnstile) return
      id = window.turnstile.render(boite.current, {
        sitekey: CLE, language: "fr", theme: "light", size: "flexible",
        callback: async (jeton: string) => {
          const r = await fetch("/api/humain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jeton }) }).catch(() => null)
          rappel.current(!!r?.ok)
        },
        "expired-callback": () => rappel.current(false),
        "error-callback": () => rappel.current(false),
      })
    }).catch(() => rappel.current(false))
    return () => { fini = true; if (id && window.turnstile) window.turnstile.remove(id) }
  }, [actif])

  if (!CLE || !actif) return null
  return <div ref={boite} className="min-h-[65px] w-full" />
}
