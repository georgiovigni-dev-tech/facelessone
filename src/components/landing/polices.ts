import { Cal_Sans, Inter } from "next/font/google"

/* Polices de la page d'accueil (référence cal.com) : Cal Sans pour les titres et boutons, Inter pour le texte. */
const calSans = Cal_Sans({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-cal" })
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" })

export const polices = `${calSans.variable} ${inter.variable}`
