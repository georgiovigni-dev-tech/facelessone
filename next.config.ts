import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Fichiers lus sur le disque par les routes : à embarquer dans le déploiement.
  outputFileTracingIncludes: {
    "/**": ["./formats/**/*"],
    // Rendu des vidéos sur le serveur (docs/architecture-rendu.md §13) : Chromium et ffmpeg
    // sont des binaires, invisibles pour le traçage automatique. Chemins pnpm compris.
    "/api/rendu-serveur/**": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./node_modules/.pnpm/@sparticuz+chromium@*/node_modules/@sparticuz/chromium/bin/**",
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/ffmpeg-static@*/node_modules/ffmpeg-static/ffmpeg",
      // Lu au démarrage par playwright-core : absent, tout le rendu rapide échoue.
      "./node_modules/playwright-core/browsers.json",
      "./node_modules/.pnpm/playwright-core@*/node_modules/playwright-core/browsers.json",
    ],
    "/api/projets/**": [
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/ffmpeg-static@*/node_modules/ffmpeg-static/ffmpeg",
    ],
  },
  // Paquets qui lisent leurs propres fichiers sur le disque : à laisser hors du bundle.
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core", "playwright", "ffmpeg-static"],
  partialPrefetching: true,
  experimental: {
    // Le proxy (Clerk) garde en mémoire le corps des requêtes, 10 Mo par défaut : au-delà, le
    // fichier arrivait coupé (vidéos de Références tronquées à 10 Mo). 500 Mo couvre les vidéos.
    proxyClientMaxBodySize: "500mb",
  },
  // Les services qui cherchent l'icône d'un site (dont l'écran des connecteurs de Claude)
  // demandent /favicon.ico : on leur sert le logo en PNG.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/apple-icon" }]
  },
  // Pages publiques fixes : le navigateur les garde une heure sans rien demander à Vercel. Ensuite il
  // montre encore sa copie tout de suite, et va chercher la nouvelle version derrière (un jour au plus).
  async headers() {
    const garder = [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }]
    return ["/", "/docs/:chemin*", "/tarifs", "/mentions-legales", "/conditions-utilisation", "/conditions-vente", "/confidentialite", "/cookies", "/icon.svg", "/apple-icon"]
      .map((source) => ({ source, headers: garder }))
  },
  // Médias publics servis directement par R2 : la redirection se fait au bord
  // du réseau Vercel, sans lancer de fonction.
  async redirects() {
    const r2 = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "")
    if (!r2) return []
    return [
      { source: "/api/vitrine/:nom", destination: `${r2}/vitrine/:nom`, permanent: true },
      { source: "/api/medias/formats/:nom", destination: `${r2}/formats/:nom`, permanent: true },
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
