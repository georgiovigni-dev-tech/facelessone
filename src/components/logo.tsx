import Link from "next/link"
import { cn } from "@/lib/utils"

/** Marque Faceless One : quatre pastilles (un visage absent) + nom. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 text-[22px] font-semibold tracking-[-0.04em]", className)}>
      <span aria-hidden className="grid size-6 grid-cols-2 gap-[3px]">
        <span className="rounded-full bg-foreground" />
        <span className="rounded-full bg-foreground" />
        <span className="rounded-[3px] bg-foreground" />
        <span className="rounded-full bg-foreground/40" />
      </span>
      Faceless One
    </Link>
  )
}
