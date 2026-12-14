"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Check, LayoutGrid, type LucideIcon } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export type Lien = { href: string; label: string; Icone: LucideIcon }

/**
 * Barre d'onglets fixée en bas de l'écran, sur téléphone et tablette (modèle : Chariow).
 * Quatre raccourcis + « Menu », qui ouvre toutes les pages par le bas. Cachée sur ordinateur.
 * Le parent doit laisser `pb-20` sous son contenu pour qu'elle ne le recouvre pas.
 */
export function BarreBas({ principaux, tous, racine, cacherDes = "lg" }: {
  principaux: Lien[]; tous: Lien[]; racine: string; cacherDes?: "lg" | "xl"
}) {
  const chemin = usePathname()
  const [ouvert, setOuvert] = useState(false)
  const actif = (href: string) => (href === racine ? chemin === href : chemin.startsWith(href))
  const dansMenu = !principaux.some((l) => actif(l.href))

  return (
    <>
      <nav aria-label="Navigation"
        className={cn("fixed inset-x-0 bottom-0 z-50 border-t border-black/[0.06] bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl",
          cacherDes === "xl" ? "xl:hidden" : "lg:hidden")}>
        <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
          {principaux.map(({ href, label, Icone }) => (
            <li key={href} className="min-w-0">
              <Link href={href} aria-current={actif(href) ? "page" : undefined}
                className={cn("flex h-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
                  actif(href) ? "text-foreground" : "text-foreground/50")}>
                <Icone className={cn("size-[22px]", actif(href) && "text-brand")} strokeWidth={actif(href) ? 2.2 : 1.8} />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          ))}
          <li className="min-w-0">
            <button type="button" onClick={() => setOuvert(true)}
              className={cn("flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium", dansMenu ? "text-foreground" : "text-foreground/50")}>
              <LayoutGrid className={cn("size-[22px]", dansMenu && "text-brand")} strokeWidth={dansMenu ? 2.2 : 1.8} />
              <span>Menu</span>
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={ouvert} onOpenChange={setOuvert}>
        <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <SheetTitle className="px-5 pt-5 text-[17px]">Toutes les pages</SheetTitle>
          <ul className="grid grid-cols-1 gap-1 px-3 py-3">
            {tous.map(({ href, label, Icone }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOuvert(false)} aria-current={actif(href) ? "page" : undefined}
                  className={cn("flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium", actif(href) ? "bg-muted" : "hover:bg-muted/60")}>
                  <Icone className={cn("size-5 shrink-0", actif(href) ? "text-brand" : "text-foreground/60")} strokeWidth={1.8} />
                  <span className="flex-1 truncate">{label}</span>
                  {actif(href) ? <Check className="size-4" /> : null}
                </Link>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  )
}
