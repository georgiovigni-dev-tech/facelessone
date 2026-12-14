import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Fichiers lus sur le disque par les routes : à embarquer dans le déploiement.
  outputFileTracingIncludes: {
    "/**": ["./formats/**/*"],
  },
  partialPrefetching: true,
  // Les services qui cherchent l'icône d'un site (dont l'écran des connecteurs de Claude)
  // demandent /favicon.ico : on leur sert le logo en PNG.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/apple-icon" }]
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
