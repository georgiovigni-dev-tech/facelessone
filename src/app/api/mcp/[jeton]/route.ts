import { compteParJetonMcp } from "@/lib/acces-mcp"
import { PORTEES } from "@/lib/oauth"
import { refusMcp, repondreMcp } from "@/lib/mcp/repondre"

/**
 * Point d'entrée MCP par URL : /api/mcp/m_<jeton>
 *
 * C'est la façon normale de se brancher. L'utilisateur copie l'URL entière depuis la page
 * « Agents IA » de son tableau de bord et la colle dans son agent (Claude Code, claude.ai,
 * Cursor, Kimi…). Rien d'autre à régler : pas d'en-tête, pas de clé à part.
 *
 * Le jeton vaut authentification : il n'existe que pour un compte, il n'est montré qu'à
 * l'intérieur d'une session ouverte, et un compte qui n'est pas encore approuvé est refusé.
 */
async function traiter(req: Request, ctx: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await ctx.params
  const compte = await compteParJetonMcp(jeton)
  if (!compte) {
    return refusMcp(
      "Cette adresse MCP ne correspond à aucun compte actif. Reprenez l'URL dans votre tableau de bord Faceless One, page « Agents IA ». Si votre inscription est encore en attente d'approbation, l'accès n'est pas ouvert.",
    )
  }
  // L'URL personnelle vaut tous les droits : c'est l'utilisateur lui-même qui l'a copiée.
  return repondreMcp(req, compte, [...PORTEES])
}

export const POST = traiter
export const GET = traiter
export const DELETE = traiter
