import { ImageResponse } from "next/og"

/**
 * Le logo en PNG (180 px), dessiné par le code à partir du même tracé que icon.svg.
 * Sert aux téléphones, à /favicon.ico et à l'icône du serveur MCP : les agents
 * (claude.ai, ChatGPT…) n'affichent pas toujours le SVG.
 */
export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <svg width="180" height="180" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="16" fill="#151515" />
        <circle cx="23" cy="23" r="8" fill="#fff" />
        <circle cx="41" cy="23" r="8" fill="#fff" />
        <rect x="15" y="33" width="16" height="16" rx="4" fill="#fff" />
        <circle cx="41" cy="41" r="8" fill="#f0522a" />
      </svg>
    ),
    size,
  )
}
