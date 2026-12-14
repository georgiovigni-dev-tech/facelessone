import { NextResponse } from "next/server"
import { COOKIE_HUMAIN, DUREE_HUMAIN_S, jetonValide, valeurCookie } from "@/lib/humain"

/** Valide le jeton Turnstile auprès de Cloudflare et pose le cookie « humain vérifié ». */
export async function POST(req: Request) {
  const { jeton } = await req.json().catch(() => ({})) as { jeton?: unknown }
  if (typeof jeton !== "string" || jeton.length < 10 || jeton.length > 4096) return NextResponse.json({ ok: false }, { status: 400 })
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null
  if (!(await jetonValide(jeton, ip))) return NextResponse.json({ ok: false }, { status: 403 })
  const r = NextResponse.json({ ok: true })
  r.cookies.set(COOKIE_HUMAIN, valeurCookie(), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DUREE_HUMAIN_S,
  })
  return r
}
