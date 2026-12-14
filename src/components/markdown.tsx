/** Affichage lisible d'un fichier de règles markdown (titres, listes, gras, code), sans dépendance. */
export function Markdown({ texte }: { texte: string }) {
  const enLigne = (l: string) =>
    l.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((m, i) =>
      m.startsWith("**") ? <strong key={i} className="font-semibold text-foreground">{m.slice(2, -2)}</strong>
        : m.startsWith("`") ? <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{m.slice(1, -1)}</code>
          : m,
    )
  return (
    <div className="grid gap-2 text-[15px] leading-relaxed text-foreground/80">
      {texte.split("\n").map((l, i) => {
        if (/^#{1,2}\s/.test(l)) return <h3 key={i} className="mt-5 text-xl font-semibold tracking-[-0.03em] text-foreground">{l.replace(/^#+\s/, "")}</h3>
        if (/^#{3,}\s/.test(l)) return <h4 key={i} className="mt-3 font-semibold text-foreground">{l.replace(/^#+\s/, "")}</h4>
        if (/^\s*[-*]\s/.test(l)) return <p key={i} className="flex gap-2 pl-1"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" /><span>{enLigne(l.replace(/^\s*[-*]\s/, ""))}</span></p>
        if (/^\s*\d+[.)]\s/.test(l)) return <p key={i} className="pl-1">{enLigne(l.trim())}</p>
        if (!l.trim() || /^---+$/.test(l.trim())) return null
        return <p key={i}>{enLigne(l)}</p>
      })}
    </div>
  )
}
