import "server-only"
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto"
import { and, desc, eq, isNull, lt, or } from "drizzle-orm"
import { db, comptes, clientsOauth, codesOauth, jetonsOauth, accordsOauth, PORTEES, type Portee } from "@/db"

/**
 * OAuth 2.1 pour le serveur MCP : « coller l'URL déclenche l'authentification ».
 *
 * L'agent ne connaît qu'une adresse publique. Quand il appelle /api/mcp sans jeton, il
 * reçoit un 401 qui lui dit où aller. Il s'enregistre tout seul, ouvre le navigateur de la
 * personne, qui se connecte et coche ce qu'elle accorde. L'agent repart avec un jeton.
 *
 * Choix de sécurité, tous délibérés :
 * - Client public, aucun secret : c'est PKCE (S256) qui empêche un tiers d'échanger le code.
 * - Le code vaut une minute, une seule fois, et reste lié au client, à l'adresse de retour
 *   et au défi PKCE.
 * - Les adresses de retour sont vérifiées à l'identique. Sans ça, un agent malveillant
 *   pourrait détourner le code vers son propre serveur.
 * - Jetons stockés en empreinte SHA-256 : une fuite de la base ne donne aucun accès.
 * - Le jeton de rafraîchissement tourne à chaque usage ; l'ancien est révoqué.
 */

export { PORTEES }
export type { Portee }

/** Ce que chaque portée autorise, en clair, pour l'écran d'autorisation. */
export const PORTEES_LIBELLES: Record<Portee, { titre: string; detail: string }> = {
  lecture: {
    titre: "Voir votre atelier",
    detail: "Vos chaînes, vos formats et leurs règles, vos projets, vos vidéos et votre solde de crédits.",
  },
  ecriture: {
    titre: "Travailler sur vos projets",
    detail: "Créer des projets, cocher des étapes, enregistrer une vidéo terminée.",
  },
  rendu: {
    titre: "Produire des vidéos",
    detail: "Lancer une production et la raconter en direct. Chaque vidéo consomme des crédits.",
  },
}

// Cinq minutes : l'écran de réussite attend 2 s avant de rendre la main, et une connexion
// lente peut mettre longtemps à charger la page de l'agent. Une minute expirait trop tôt.
// Le code reste à usage unique et lié au défi PKCE (la norme tolère jusqu'à 10 minutes).
const DUREE_CODE_MS = 5 * 60_000
const DUREE_ACCES_S = 3600 // une heure
const DUREE_RAFRAICHISSEMENT_MS = 30 * 86_400_000 // trente jours

const empreinteDe = (v: string) => createHash("sha256").update(v).digest("hex")
const secret = (octets = 32) => randomBytes(octets).toString("base64url")

const egal = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Les portées valides d'une demande, dans l'ordre officiel. Vide si rien de reconnu. */
export function porteesValides(demande: string | null | undefined): Portee[] {
  const demandees = (demande ?? "").split(/[\s,]+/).filter(Boolean)
  if (!demandees.length) return [...PORTEES]
  return PORTEES.filter((p) => demandees.includes(p))
}

// --- Adresses de retour ----------------------------------------------------------------

/**
 * Une adresse de retour acceptable : https, ou la machine de l'utilisateur (http://localhost),
 * ou un schéma propre à l'application (cursor://…). Tout le reste est refusé.
 */
export function redirectionAcceptable(brut: string) {
  let u: URL
  try { u = new URL(brut) } catch { return false }
  if (u.hash) return false // un fragment servirait à masquer la vraie destination
  if (u.protocol === "https:") return true
  if (u.protocol === "http:") return u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]"
  // Schéma applicatif (cursor://, vscode://…) : accepté, mais jamais javascript: ni data:
  return /^[a-z][a-z0-9+.-]*:$/.test(u.protocol) && !["javascript:", "data:", "file:", "vbscript:"].includes(u.protocol)
}

const boucleLocale = (u: URL) =>
  u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]")

/**
 * Compare l'adresse demandée aux adresses enregistrées, à l'identique — sauf le port d'une
 * adresse locale, que les agents choisissent au hasard à chaque lancement (RFC 8252).
 */
export function redirectionAutorisee(enregistrees: string[], demandee: string) {
  if (enregistrees.includes(demandee)) return true
  let d: URL
  try { d = new URL(demandee) } catch { return false }
  if (!boucleLocale(d)) return false
  return enregistrees.some((e) => {
    try {
      const u = new URL(e)
      return boucleLocale(u) && u.hostname === d.hostname && u.pathname === d.pathname
    } catch { return false }
  })
}

// --- Enregistrement dynamique (RFC 7591) ------------------------------------------------

export type DemandeEnregistrement = {
  nom?: string
  redirections: string[]
  siteUri?: string
  logoUri?: string
}

export async function enregistrerClient(d: DemandeEnregistrement) {
  const redirections = d.redirections.filter(redirectionAcceptable)
  if (!redirections.length) return null

  const clientId = `agent_${randomUUID().replaceAll("-", "")}`
  const [c] = await db.insert(clientsOauth).values({
    clientId,
    nom: (d.nom ?? "").trim().slice(0, 120) || "Agent IA",
    redirections,
    siteUri: d.siteUri ?? null,
    logoUri: d.logoUri ?? null,
  }).returning()
  return c
}

export async function clientParId(clientId: string | null | undefined) {
  if (!clientId) return null
  const [c] = await db.select().from(clientsOauth).where(eq(clientsOauth.clientId, clientId))
  return c ?? null
}

// --- Code d'autorisation ----------------------------------------------------------------

export async function creerCode(d: {
  clientOauthId: string
  compteId: string
  redirection: string
  defi: string
  portees: Portee[]
  ressource?: string | null
}) {
  const code = `fo_ac_${secret(32)}`
  await db.insert(codesOauth).values({
    empreinte: empreinteDe(code),
    clientOauthId: d.clientOauthId,
    compteId: d.compteId,
    redirection: d.redirection,
    defi: d.defi,
    portees: d.portees,
    ressource: d.ressource ?? null,
    expireLe: new Date(Date.now() + DUREE_CODE_MS),
  })
  return code
}

export type EchecOauth = { erreur: string; description: string }

/**
 * Échange le code contre un compte, une fois les quatre vérifications passées :
 * le code existe et n'a pas servi, il appartient à ce client, l'adresse de retour est la
 * même qu'à l'aller, et le « code_verifier » correspond au défi PKCE.
 */
export async function consommerCode(d: {
  code: string
  clientOauthId: string
  redirection: string
  verifieur: string
}): Promise<{ compteId: string; portees: Portee[]; ressource: string | null } | EchecOauth> {
  const refus: EchecOauth = { erreur: "invalid_grant", description: "Code d'autorisation invalide ou expiré." }

  const [c] = await db.select().from(codesOauth).where(eq(codesOauth.empreinte, empreinteDe(d.code)))
  if (!c) return refus

  // Marqué comme utilisé tout de suite : un code rejoué ne passe pas une seconde fois.
  const [pris] = await db.update(codesOauth)
    .set({ utiliseLe: new Date() })
    .where(and(eq(codesOauth.id, c.id), isNull(codesOauth.utiliseLe)))
    .returning({ id: codesOauth.id })
  if (!pris) return refus

  if (c.expireLe.getTime() < Date.now()) return refus
  if (c.clientOauthId !== d.clientOauthId) return refus
  if (c.redirection !== d.redirection) return refus

  const calcule = createHash("sha256").update(d.verifieur).digest("base64url")
  if (!egal(calcule, c.defi)) {
    return { erreur: "invalid_grant", description: "Le code_verifier ne correspond pas au code_challenge." }
  }

  return { compteId: c.compteId, portees: c.portees as Portee[], ressource: c.ressource }
}

// --- Jetons ------------------------------------------------------------------------------

export async function creerJetons(d: {
  clientOauthId: string
  compteId: string
  portees: Portee[]
  ressource?: string | null
}) {
  const acces = `fo_at_${secret(32)}`
  const rafraichissement = `fo_rt_${secret(32)}`
  const expire = new Date(Date.now() + DUREE_ACCES_S * 1000)

  await db.insert(jetonsOauth).values([
    {
      empreinte: empreinteDe(acces), genre: "acces",
      clientOauthId: d.clientOauthId, compteId: d.compteId,
      portees: d.portees, ressource: d.ressource ?? null, expireLe: expire,
    },
    {
      empreinte: empreinteDe(rafraichissement), genre: "rafraichissement",
      clientOauthId: d.clientOauthId, compteId: d.compteId,
      portees: d.portees, ressource: d.ressource ?? null,
      expireLe: new Date(Date.now() + DUREE_RAFRAICHISSEMENT_MS),
    },
  ])

  return {
    access_token: acces,
    refresh_token: rafraichissement,
    token_type: "Bearer" as const,
    expires_in: DUREE_ACCES_S,
    scope: d.portees.join(" "),
  }
}

/** Rafraîchit un jeton : l'ancien est révoqué dans le même mouvement (rotation). */
export async function rafraichirJeton(d: { jeton: string; clientOauthId: string }) {
  const refus: EchecOauth = { erreur: "invalid_grant", description: "Jeton de rafraîchissement invalide." }

  const [j] = await db.select().from(jetonsOauth).where(eq(jetonsOauth.empreinte, empreinteDe(d.jeton)))
  if (!j || j.genre !== "rafraichissement") return refus
  if (j.clientOauthId !== d.clientOauthId) return refus
  if (j.revoqueLe) return refus
  if (j.expireLe && j.expireLe.getTime() < Date.now()) return refus

  // L'accord a pu être retiré depuis le compte : le rafraîchissement doit alors échouer.
  const [a] = await db.select({ retireLe: accordsOauth.retireLe }).from(accordsOauth)
    .where(and(eq(accordsOauth.compteId, j.compteId), eq(accordsOauth.clientOauthId, j.clientOauthId)))
  if (!a || a.retireLe) return { erreur: "invalid_grant", description: "L'accès a été retiré par l'utilisateur." }

  const [tourne] = await db.update(jetonsOauth)
    .set({ revoqueLe: new Date() })
    .where(and(eq(jetonsOauth.id, j.id), isNull(jetonsOauth.revoqueLe)))
    .returning({ id: jetonsOauth.id })
  if (!tourne) return refus

  return creerJetons({
    clientOauthId: j.clientOauthId, compteId: j.compteId,
    portees: j.portees as Portee[], ressource: j.ressource,
  })
}

export type AccesMcp = {
  compte: { id: string; nom: string; email: string; role: string; illimite: boolean }
  portees: Portee[]
  clientOauthId: string
}

/**
 * Valide un jeton d'accès porté par « Authorization: Bearer … ».
 * Renvoie le compte et ce que l'agent a le droit de faire.
 */
export async function accesParJetonOauth(entete: string | null | undefined): Promise<AccesMcp | null> {
  const brut = entete?.match(/^Bearer\s+(fo_at_[\w-]+)$/i)?.[1]
  if (!brut) return null

  const [j] = await db.select().from(jetonsOauth).where(eq(jetonsOauth.empreinte, empreinteDe(brut)))
  if (!j || j.genre !== "acces" || j.revoqueLe) return null
  if (j.expireLe && j.expireLe.getTime() < Date.now()) return null

  const [a] = await db.select({ retireLe: accordsOauth.retireLe }).from(accordsOauth)
    .where(and(eq(accordsOauth.compteId, j.compteId), eq(accordsOauth.clientOauthId, j.clientOauthId)))
  if (!a || a.retireLe) return null

  const [c] = await db.select({
    id: comptes.id, nom: comptes.nom, email: comptes.email, role: comptes.role, illimite: comptes.illimite, statut: comptes.statut,
  }).from(comptes).where(eq(comptes.id, j.compteId))
  if (!c || c.statut !== "actif") return null

  // Trace discrète du dernier usage, utile pour la page « Agents autorisés ».
  await db.update(jetonsOauth).set({ dernierUsageLe: new Date() }).where(eq(jetonsOauth.id, j.id))

  return {
    compte: { id: c.id, nom: c.nom, email: c.email, role: c.role, illimite: c.illimite },
    portees: j.portees as Portee[],
    clientOauthId: j.clientOauthId,
  }
}

// --- Accords : ce que la personne a autorisé, et comment elle le retire ------------------

export async function accordExistant(compteId: string, clientOauthId: string) {
  const [a] = await db.select().from(accordsOauth)
    .where(and(eq(accordsOauth.compteId, compteId), eq(accordsOauth.clientOauthId, clientOauthId)))
  return a && !a.retireLe ? a : null
}

export async function enregistrerAccord(compteId: string, clientOauthId: string, portees: Portee[]) {
  await db.insert(accordsOauth)
    .values({ compteId, clientOauthId, portees, accordeLe: new Date(), retireLe: null })
    .onConflictDoUpdate({
      target: [accordsOauth.compteId, accordsOauth.clientOauthId],
      set: { portees, accordeLe: new Date(), retireLe: null },
    })
}

/** Retire l'accès d'un agent : accord fermé et tous ses jetons révoqués. */
export async function retirerAccord(compteId: string, clientOauthId: string) {
  const maintenant = new Date()
  await db.update(accordsOauth).set({ retireLe: maintenant })
    .where(and(eq(accordsOauth.compteId, compteId), eq(accordsOauth.clientOauthId, clientOauthId)))
  await db.update(jetonsOauth).set({ revoqueLe: maintenant })
    .where(and(eq(jetonsOauth.compteId, compteId), eq(jetonsOauth.clientOauthId, clientOauthId), isNull(jetonsOauth.revoqueLe)))
}

/** Les agents autorisés par un compte, pour la page « Agents IA ». */
export async function accordsDuCompte(compteId: string) {
  return db.select({
    clientOauthId: clientsOauth.id,
    nom: clientsOauth.nom,
    siteUri: clientsOauth.siteUri,
    portees: accordsOauth.portees,
    accordeLe: accordsOauth.accordeLe,
  }).from(accordsOauth)
    .innerJoin(clientsOauth, eq(accordsOauth.clientOauthId, clientsOauth.id))
    .where(and(eq(accordsOauth.compteId, compteId), isNull(accordsOauth.retireLe)))
    .orderBy(desc(accordsOauth.accordeLe))
}

/** Ménage : codes périmés et jetons révoqués ou expirés depuis longtemps. */
export async function nettoyerOauth() {
  const vieux = new Date(Date.now() - 7 * 86_400_000)
  await db.delete(codesOauth).where(lt(codesOauth.expireLe, vieux))
  await db.delete(jetonsOauth).where(or(lt(jetonsOauth.expireLe, vieux), lt(jetonsOauth.revoqueLe, vieux)))
}

// --- Adresses publiques ------------------------------------------------------------------

/** L'origine réelle du site, derrière le proxy de l'hébergeur. */
export function origineDe(req: Request) {
  const h = req.headers
  const hote = h.get("x-forwarded-host") ?? h.get("host") ?? new URL(req.url).host
  const schema = h.get("x-forwarded-proto") ?? (hote.startsWith("localhost") || hote.startsWith("127.0.0.1") ? "http" : "https")
  return `${schema}://${hote}`
}

/** Les métadonnées lues par l'agent : les deux documents de découverte. */
export function metadonnees(origine: string) {
  const ressource = `${origine}/api/mcp`
  return {
    /** RFC 9728 : « quelle est cette ressource, et qui délivre les jetons ? » */
    ressourceProtegee: {
      resource: ressource,
      authorization_servers: [origine],
      scopes_supported: [...PORTEES],
      bearer_methods_supported: ["header"],
      resource_name: "Faceless One",
      resource_documentation: `${origine}/tableau-de-bord/agents`,
    },
    /** RFC 8414 : où autoriser, où échanger, comment s'enregistrer. */
    serveurAutorisation: {
      issuer: origine,
      authorization_endpoint: `${origine}/oauth/authorize`,
      token_endpoint: `${origine}/oauth/token`,
      registration_endpoint: `${origine}/oauth/register`,
      revocation_endpoint: `${origine}/oauth/revoke`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      // Client public : aucun secret à présenter, PKCE suffit.
      token_endpoint_auth_methods_supported: ["none"],
      revocation_endpoint_auth_methods_supported: ["none"],
      scopes_supported: [...PORTEES],
      service_documentation: `${origine}/tableau-de-bord/agents`,
    },
  }
}

/** En-têtes des documents publics : lisibles par tout agent, y compris depuis un navigateur. */
export const ENTETES_PUBLIQUES = {
  "Content-Type": "application/json",
  "Cache-Control": "public, max-age=3600",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Protocol-Version",
}
