import Link from "next/link"
import { ArrowRight, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** Barre latérale du studio et de la console (référence hedra.com/app) : 250 px, collée à gauche, sur ordinateur. */
export function Lateral({ children }: { children?: React.ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-[250px] shrink-0 flex-col gap-1 overflow-y-auto border-r bg-sidebar px-2.5 pt-2.5 pb-2 text-sidebar-foreground [scrollbar-width:thin] lg:flex">
      {children}
    </aside>
  )
}

export function LienLateral({ href, label, Icone, actif, pastille }: { href: string; label: string; Icone: LucideIcon; actif: boolean; pastille?: number }) {
  return (
    <Link href={href} aria-current={actif ? "page" : undefined}
      className={cn("flex h-10 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium tracking-normal transition-colors", actif ? "bg-black/[0.06]" : "hover:bg-black/[0.035]")}>
      <Icone className="size-[18px] shrink-0" strokeWidth={1.7} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {pastille ? <span className="rounded-md bg-primary px-1.5 text-[11px] leading-5 font-semibold tabular-nums text-primary-foreground">{pastille}</span> : null}
    </Link>
  )
}

export function TitreLateral({ children }: { children: React.ReactNode }) {
  return <p className="shrink-0 px-2.5 pt-3 pb-1.5 text-[12px] font-medium tracking-normal text-sidebar-foreground/60">{children}</p>
}

/** Le bouton noir en tête de barre. */
export function BoutonLateral({ href, label, Icone }: { href: string; label: string; Icone: LucideIcon }) {
  return (
    <Link href={href} className="flex h-10 shrink-0 items-center gap-2.5 rounded-md bg-primary px-2.5 text-[13px] font-medium tracking-normal text-primary-foreground transition-colors hover:bg-primary/85">
      <Icone className="size-[18px]" strokeWidth={1.7} /> {label}
    </Link>
  )
}

/** La carte colorée du bas de barre. */
export function CarteLaterale({ href, titre, texte }: { href: string; titre: string; texte: string }) {
  return (
    <Link href={href} className="group block shrink-0 rounded-lg bg-[#4a2318] p-3 text-[#f5e9e4]">
      <span className="flex items-center justify-between gap-2 text-[15px] leading-5 font-semibold">{titre} <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" /></span>
      <span className="mt-1.5 block text-[12px] leading-4 tracking-normal text-[#f5e9e4]/75">{texte}</span>
    </Link>
  )
}
