"use client"

import { useRef, useState } from "react"
import { Check, Loader2, Upload } from "lucide-react"

/** Limite des requêtes sur Vercel (4,5 Mo) : environ 4 minutes de voix en MP3. */
const POIDS_MAX = 4.4 * 1024 * 1024

type Etat = { e: "attente" } | { e: "envoi"; nom: string } | { e: "fini"; duree: number | null } | { e: "erreur"; message: string }

export function EnvoiVoix({ action }: { action: string }) {
  const champ = useRef<HTMLInputElement>(null)
  const [etat, setEtat] = useState<Etat>({ e: "attente" })

  async function envoyer(f: File) {
    if (f.size > POIDS_MAX) return setEtat({ e: "erreur", message: "Fichier trop lourd (4,4 Mo au plus, environ 4 minutes de voix)." })
    setEtat({ e: "envoi", nom: f.name })
    try {
      const r = await fetch(`${action}&nom=${encodeURIComponent(f.name)}`, { method: "POST", body: f })
      const j = await r.json().catch(() => ({})) as { erreur?: string; duree_s?: number | null }
      if (!r.ok) return setEtat({ e: "erreur", message: j.erreur ?? "Envoi impossible. Réessayez." })
      setEtat({ e: "fini", duree: j.duree_s ?? null })
    } catch {
      setEtat({ e: "erreur", message: "Connexion perdue pendant l'envoi. Réessayez." })
    }
  }

  if (etat.e === "fini") return (
    <div className="mt-8 rounded-[12px] border bg-white p-5">
      <p className="flex items-center gap-2 text-[15px] font-medium text-[#242424]"><Check className="size-5" /> Voix reçue{etat.duree ? ` (${Math.round(etat.duree)} s)` : ""}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-[#676b75]">Retournez dans la discussion avec votre agent et dites-lui « C&apos;est envoyé ».</p>
    </div>
  )

  return (
    <div className="mt-8">
      <input ref={champ} type="file" accept="audio/*,.mp3,.m4a,.wav" className="hidden"
        onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ""; if (f) void envoyer(f) }} />
      <button type="button" disabled={etat.e === "envoi"} onClick={() => champ.current?.click()}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-[#242424] px-5 text-[15px] font-medium text-white hover:bg-[#3a3a3a] disabled:opacity-60">
        {etat.e === "envoi" ? <><Loader2 className="size-5 animate-spin" /> Envoi en cours…</> : <><Upload className="size-5" /> Choisir le MP3</>}
      </button>
      {etat.e === "erreur" && <p className="mt-3 text-[14px] text-[#b42318]">{etat.message}</p>}
    </div>
  )
}
