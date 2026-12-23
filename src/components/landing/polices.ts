import { Geist, Mona_Sans } from "next/font/google"

/**
 * Polices du site (référence hedra.com). Le texte est en Geist, comme chez eux.
 * Leur police de titre (PP Valve) est payante : Mona Sans en largeur 125 % est la plus proche des libres.
 */
const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist" })
const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-mona" })

export const polices = `${geist.variable} ${mona.variable}`
