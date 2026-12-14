import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { Clapperboard, ShieldCheck } from "lucide-react"
import { exigerSuperAdmin } from "@/lib/admin"
import { NavAdmin, NavAdminMobile, TitreAdmin } from "./nav"

export const metadata = { title: "Console super admin · Faceless One" }

async function Avatar() {
  await connection()
  const c = await exigerSuperAdmin()
  return (
    <span title={`${c.nom} · super administrateur`} className="relative grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground ring-2 ring-brand ring-offset-2 ring-offset-background">
      {c.nom.slice(0, 1).toUpperCase()}
      <span aria-hidden className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-brand ring-2 ring-background"><ShieldCheck className="size-3 text-white" /></span>
    </span>
  )
}

async function Garde({ children }: { children: React.ReactNode }) {
  await connection()
  await exigerSuperAdmin()
  return <>{children}</>
}

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div className="grid min-h-svh grid-cols-1 overflow-x-clip bg-[#f4f4f2] lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-6 p-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-2 px-1 text-[22px] font-semibold tracking-[-0.04em]">
          <span aria-hidden className="grid size-6 grid-cols-2 gap-[3px]">
            <span className="rounded-full bg-foreground" /><span className="rounded-full bg-foreground" />
            <span className="rounded-[3px] bg-foreground" /><span className="rounded-full bg-brand" />
          </span>
          Faceless One
          <span className="rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-normal text-muted-foreground">Admin</span>
        </Link>
        <div className="flex items-center gap-3 rounded-2xl border bg-background p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary"><ShieldCheck className="size-5 text-brand" /></span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">Console super admin</p>
            <p className="truncate text-xs text-muted-foreground">Toute la plateforme</p>
          </div>
        </div>
        <NavAdmin />
      </aside>

      <div className="flex min-w-0 flex-col px-2 pt-2 pb-20 lg:py-3 lg:pr-3 lg:pl-0">
        <header className="flex h-16 items-center gap-3 px-3">
          <TitreAdmin />
          <Link href="/tableau-de-bord" className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-muted px-4 text-sm font-medium hover:bg-muted/70 sm:inline-flex">
            <Clapperboard className="size-4" /> Ouvrir le studio
          </Link>
          <Suspense fallback={<span className="size-10 rounded-full bg-muted" />}><Avatar /></Suspense>
        </header>
        <div className="min-h-0 min-w-0 flex-1 rounded-3xl border bg-background">
          <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement de la console…</div>}>
            <Garde>{children}</Garde>
          </Suspense>
        </div>
      </div>
      <NavAdminMobile />
    </div>
  )
}
