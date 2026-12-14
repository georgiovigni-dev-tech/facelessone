import { writeFile } from "node:fs/promises"
import path from "node:path"
import { secrets } from "@/lib/secrets"

/**
 * Voix off ElevenLabs + sous-titres mot par mot, sans aucun appel de plus au modèle.
 *
 * 1. Le script du plan part chez ElevenLabs (`with-timestamps`) : on reçoit le mp3 ET l'heure
 *    de chaque caractère.
 * 2. La scène est étirée au temps réel de la voix : on enveloppe `window.rendre(t)` pour lui
 *    passer `t × (durée prévue / durée de la voix)`. La capture ne change pas.
 * 3. Les sous-titres sont dessinés DANS la page (même police, même rendu image par image),
 *    pas brûlés par ffmpeg : rien ne dépend de libass sur le serveur.
 *
 * ElevenLabs uniquement (jamais Kokoro). Clés : ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID (facultatif).
 */
export const CLES_VOIX = ["ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID"] as const
/** Voix multilingue d'ElevenLabs par défaut (« Adam »), remplaçable depuis /admin/cles. */
const VOIX_DEFAUT = "pNInz6obpgDQGcFmaJgB"

export type Mot = { m: string; d: number; f: number }

/** Ce que les réglages du projet demandent. « Aucune voix » / « Aucun texte » font loi. */
export function besoins(reglages: Record<string, string> | undefined) {
  const voix = (reglages?.voix ?? "").trim()
  const texte = (reglages?.texte ?? "").trim()
  return { voix: !/^aucune?\b/i.test(voix), sousTitres: !/^aucun\b/i.test(texte) }
}

export async function voixDisponible() {
  const s = await secrets(...CLES_VOIX)
  return s.ELEVENLABS_API_KEY ? { cle: s.ELEVENLABS_API_KEY, voix: s.ELEVENLABS_VOICE_ID || VOIX_DEFAUT } : null
}

/** Phrase ajoutée à la consigne quand la voix et les sous-titres seront posés par-dessus. */
export const CONSIGNE_VOIX = `\nVoix off et sous-titres : « script » sera LU par une voix off, et des sous-titres
seront ajoutés automatiquement dans le quart bas de l'image. N'écris donc PAS le texte du
script à l'écran et laisse le quart bas sans texte important. « script » = uniquement ce que
dit la voix, en phrases naturelles, sans indications de mise en scène.`

/** Synthèse + horodatage des mots. Rend la durée réelle de la voix. */
export async function synthese(atelier: string, texte: string, acces: { cle: string; voix: string }) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(acces.voix)}/with-timestamps`, {
    method: "POST",
    headers: { "xi-api-key": acces.cle, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ text: texte, model_id: "eleven_multilingual_v2", output_format: "mp3_44100_128" }),
  })
  if (!r.ok) throw new Error(`ElevenLabs refuse la voix : HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
  const j = await r.json() as {
    audio_base64: string
    alignment?: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }
  }
  const fichier = path.join(atelier, "voix.mp3")
  await writeFile(fichier, Buffer.from(j.audio_base64, "base64"))
  const a = j.alignment
  const mots: Mot[] = []
  if (a) {
    let m = "", d = 0
    a.characters.forEach((c, i) => {
      if (/\s/.test(c)) { if (m) mots.push({ m, d, f: a.character_end_times_seconds[i - 1] ?? d }); m = ""; return }
      if (!m) d = a.character_start_times_seconds[i]
      m += c
    })
    if (m) mots.push({ m, d, f: a.character_end_times_seconds.at(-1) ?? d })
  }
  const duree = Math.max(mots.at(-1)?.f ?? 0, a?.character_end_times_seconds.at(-1) ?? 0) + 0.4
  return { fichier: "voix.mp3", duree, mots }
}

/**
 * Enveloppe la scène : temps étiré + sous-titres (groupes de 4 mots, mot dit surligné).
 * S'ajoute à la fin du document, donc après le script de la scène qui définit `rendre`.
 */
export function habillerScene(html: string, o: { facteur: number; mots: Mot[]; sousTitres: boolean; hauteur: number }) {
  const groupes: Mot[][] = []
  for (let i = 0; i < o.mots.length; i += 4) groupes.push(o.mots.slice(i, i + 4))
  const taille = Math.round(o.hauteur * 0.045)
  const bloc = `
<style>#fo-st{position:fixed;left:6%;right:6%;bottom:17%;text-align:center;font:800 ${taille}px/1.25 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#fff;
-webkit-text-stroke:${Math.max(2, Math.round(taille / 14))}px #000;paint-order:stroke fill;text-shadow:0 3px 10px rgba(0,0,0,.55);z-index:2147483647;pointer-events:none}
#fo-st span{padding:0 .12em}#fo-st span.dit{color:#ffd400}</style>
<div id="fo-st"></div>
<script>(()=>{const K=${o.facteur};const G=${JSON.stringify(o.sousTitres ? groupes : [])};const zone=document.getElementById("fo-st");
const base=window.rendre;window.rendre=(t)=>{base(t*K);if(!G.length)return;
const g=G.find(x=>t>=x[0].d-0.05&&t<=x[x.length-1].f+0.25);
zone.innerHTML=g?g.map(w=>'<span class="'+(t>=w.d&&t<=w.f+0.05?"dit":"")+'">'+w.m.replace(/[<&]/g,"")+"</span>").join(" "):"";};
window.rendre(0);})();</script>`
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${bloc}\n</body>`) : html + bloc
}
