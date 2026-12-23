import { Suspense } from "react"
import Link from "next/link"
import { LogoIcone } from "@/components/logo"
import { connection } from "next/server"
import { Clapperboard } from "lucide-react"
import { BoutonLateral, Lateral } from "@/components/espace/lateral"
import { Atelier } from "@/components/nuit"
import { exigerSuperAdmin } from "@/lib/admin"
import { NavAdmin, NavAdminMobile, TitreAdmin } from "./nav"

export const metadata = { title: "Console super admin · Faceless One" }

async function Avatar() {
  await connection()
  const c = await exigerSuperAdmin()
  return (
    <span title={`${c.nom} · super administrateur`} className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
      {c.nom.slice(0, 1).toUpperCase()}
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
    <div className="atelier flex min-h-svh bg-background text-foreground">
      <Atelier />
      <Lateral>
        <Link href="/admin" className="mb-1 flex h-10 shrink-0 items-center gap-2 pl-1 text-[15px] font-semibold">
          <LogoIcone className="size-8" /> Console
          <span className="rounded-md border border-[#9ac99c] bg-[#d8fcd9] px-1 text-[10px] leading-4 font-semibold text-[#1d5c22]">Admin</span>
        </Link>
        <BoutonLateral href="/tableau-de-bord" label="Ouvrir le studio" Icone={Clapperboard} />
        <NavAdmin />
      </Lateral>

      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background px-4 sm:px-6">
          <TitreAdmin />
          <Suspense fallback={<span className="size-9 rounded-full bg-muted" />}><Avatar /></Suspense>
        </header>
        <Suspense fallback={<div className="grid h-96 place-items-center text-sm text-muted-foreground">Chargement de la console…</div>}>
          <Garde>{children}</Garde>
        </Suspense>
      </div>
      <NavAdminMobile />
    </div>
  )
}
