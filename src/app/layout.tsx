import type { Metadata } from "next"
import { Geist_Mono } from "next/font/google"
import { ClerkProvider } from "@clerk/nextjs"
import { frFR } from "@clerk/localizations"
import { polices } from "@/components/landing/polices"
import { SCRIPT_THEME } from "@/lib/theme-public"
import "./globals.css"

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Faceless One · L'atelier des créateurs sans visage",
  description: "Une seule console pour vos chaînes, vos formats et vos vidéos sans visage. Branchez votre agent IA (Claude Code, ChatGPT, Kimi, Cursor…) : il écrit, monte et rend vos Shorts et documentaires.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${polices} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_THEME }} /></head>
      <body className="min-h-full flex flex-col font-sans">
        {/* Clerk dans <body> : requis avec cacheComponents (Next 16). */}
        <ClerkProvider localization={frFR} signInUrl="/connexion" signUpUrl="/inscription">{children}</ClerkProvider>
      </body>
    </html>
  )
}
