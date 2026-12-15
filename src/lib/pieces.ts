import "server-only"
import { and, desc, eq, sql } from "drizzle-orm"
import { db, pieces } from "@/db"
import { deposerSurR2, reglagesR2 } from "@/lib/r2"
import { verifierContenu } from "@/lib/moderation"

/**
 * La bibliothèque de pièces, partagée entre TOUS les comptes et tous les formats.
 *
 * Règle donnée à l'agent : 1) nos kits et les pièces déjà rangées ; 2) s'il manque vraiment
 * quelque chose, il écrit SEULEMENT cette pièce (pas toute la page) et la range ici ;
 * 3) la vidéo suivante, chez n'importe qui, la trouve et la réutilise. Rien ne s'écrit deux fois.
 */

/** Nos propres kits (sur R2 sous kit/), listés avec les pièces des agents. */
export const KITS_FACELESS = [
  {
    slug: "kit-bloc", nom: "Kit 3D « jouet en blocs »", type: "module", formats: ["histoire-blocs"], chemin: "faceless/kit/bloc.js",
    description: "Personnages en blocs à visage expressif, rue, maisons, arbres, lampadaires, panneaux, ciel, lumière, caméra par plans. "
      + "import * as K from '<url>'. API : initRendu({W,H}) ; ciel(R) ; lumiereJour(R) ; rue(R,{graine,nuit}) ; montagnes(R) ; "
      + "maison({w,h,color}) ; arbre(s) ; lampadaire(allume) ; panneau({w,h,lignes:[{t,taille,couleur}]}) ; bloc(w,h,d,couleur) ; "
      + "perso({peau,cheveux,coiffure,haut,bas,chapeau,cravate,lunettes,motif,taille}) ; expression(p,nom,parle) ; anime(p,type,t) ; "
      + "cameraPlan(R,{de,a,vise,fov,flou},k) ; at(obj,x,y,z,ry) ; lerp, ease, easeOut, pop, clamp. Expressions : neutre, sourire, joie, rire, "
      + "triste, pleure, peur, surprise, colere, retient, dort, serieux, fier.",
  },
  {
    slug: "kit-baton", nom: "Personnage-bâton 3D", type: "module", formats: ["motivation"], chemin: "faceless/kit/baton.js",
    description: "Personnage-bâton noir brillant vu de profil. API : baton() ; pose(b, p) ; melange(a, b, k) ; cles(liste, t) ; POSES.",
  },
  {
    slug: "kit-avatar", nom: "Avatars détourés 2D", type: "module", formats: ["demonstration"], chemin: "faceless/kit/avatar.js",
    description: "Personnage en image détourée qui change de pose. API : chargeAvatar(nom) ; avatarHTML(av,{x,sol,taille,pose,k,ombre}) ; poseA(liste,t).",
  },
] as const

export const TYPES_PIECE = ["decor", "objet", "personnage", "effet", "module"] as const

const INTERDIT_DANS_PIECE = /\b(import|require)\s*[(\s'"{*]|\bfetch\s*\(|XMLHttpRequest|WebSocket|\beval\s*\(|document\.cookie|localStorage|navigator\.sendBeacon/

/** Ce que l'agent voit d'une pièce : de quoi l'utiliser, pas plus. */
export async function chercherPieces(f: { format?: string; style?: string; type?: string; recherche?: string }, baseKit: string | null) {
  const mots = (f.recherche ?? "").toLowerCase().split(/[^a-z0-9àâäéèêëîïôöùûüç-]+/).filter((m) => m.length > 2).slice(0, 6)
  const lignes = await db.select().from(pieces).where(and(
    eq(pieces.statut, "active"),
    f.type ? eq(pieces.type, f.type) : undefined,
    f.format ? sql`(jsonb_array_length(${pieces.formats}) = 0 or ${pieces.formats} ? ${f.format})` : undefined,
    f.style ? sql`(jsonb_array_length(${pieces.styles}) = 0 or ${pieces.styles} ? ${f.style})` : undefined,
    mots.length ? sql`(${sql.join(mots.map((m) => sql`(lower(${pieces.nom}) like ${"%" + m + "%"} or lower(${pieces.description}) like ${"%" + m + "%"} or ${pieces.slug} like ${"%" + m + "%"})`), sql` or `)})` : undefined,
  )).orderBy(desc(pieces.utilisations), desc(pieces.creeLe)).limit(25)
  const kits = baseKit && (!f.type || f.type === "module")
    ? KITS_FACELESS.filter((k) => !f.format || (k.formats as readonly string[]).includes(f.format)).map((k) => ({
        slug: k.slug, nom: k.nom, type: k.type, description: k.description, import: `${baseKit}/${k.chemin}`, source: "faceless-one",
      }))
    : []
  return [
    ...kits,
    ...lignes.map((p) => ({ slug: p.slug, nom: p.nom, type: p.type, description: p.description, import: p.url, formats: p.formats, styles: p.styles, utilisations: p.utilisations })),
  ]
}

/** Pièces actives par slug (pour un plan de montage). */
export async function piecesParSlug(slugs: string[]) {
  if (!slugs.length) return new Map<string, { type: string; url: string }>()
  const lignes = await db.select({ slug: pieces.slug, type: pieces.type, url: pieces.url }).from(pieces)
    .where(and(eq(pieces.statut, "active"), sql`${pieces.slug} in (${sql.join(slugs.map((s) => sql`${s}`), sql`, `)})`))
  return new Map(lignes.map((l) => [l.slug, { type: l.type, url: l.url }]))
}

export async function compterUtilisations(slugs: string[]) {
  if (!slugs.length) return
  await db.update(pieces).set({ utilisations: sql`${pieces.utilisations} + 1` })
    .where(sql`${pieces.slug} in (${sql.join(slugs.map((s) => sql`${s}`), sql`, `)})`)
}

/** Range une pièce écrite par un agent. Rend un message d'erreur clair, ou la pièce. */
export async function ajouterPiece(auteurId: string, a: {
  slug: string; nom: string; type: (typeof TYPES_PIECE)[number]; description: string; code: string; formats?: string[]; styles?: string[]
}): Promise<{ ok: false; erreur: string; contenu?: ReturnType<typeof verifierContenu> } | { ok: true; slug: string; url: string }> {
  if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(a.slug)) return { ok: false, erreur: "slug : 3 à 60 caractères, minuscules, chiffres et tirets." }
  if (KITS_FACELESS.some((k) => k.slug === a.slug)) return { ok: false, erreur: "Ce slug est celui d'un kit Faceless One : choisis-en un autre." }
  if (Buffer.byteLength(a.code) > 40_000) return { ok: false, erreur: "Pièce trop longue (40 ko au plus) : une pièce est UN décor, objet ou effet, pas une vidéo entière." }
  if (!/export\s+default\s+(async\s+)?function/.test(a.code)) return { ok: false, erreur: "La pièce doit être un module « export default function (outils, o) { … return objet } »." }
  if (INTERDIT_DANS_PIECE.test(a.code)) return { ok: false, erreur: "Une pièce n'importe rien et n'appelle pas le réseau : tout ce dont elle a besoin lui est passé dans « outils » (ex. { K, THREE })." }
  try {
    // Vérifie seulement la syntaxe : rien n'est exécuté sur le serveur.
    new Function(a.code.replace(/export\s+default\s+/, "return "))
  } catch (e) {
    return { ok: false, erreur: `Erreur de syntaxe : ${(e as Error).message}` }
  }
  const contenu = verifierContenu(a.nom, a.description, a.code)
  if (!contenu.ok) return { ok: false, erreur: "contenu", contenu }

  const [deja] = await db.select({ id: pieces.id }).from(pieces).where(eq(pieces.slug, a.slug))
  if (deja) return { ok: false, erreur: `La pièce « ${a.slug} » existe déjà : utilise-la (chercher_pieces), ou range ta variante sous un autre slug.` }
  const r2 = await reglagesR2()
  if (!r2.ok) return { ok: false, erreur: `Stockage non configuré (${r2.manque.join(", ")}).` }
  const url = await deposerSurR2(r2.r2, `kit/pieces/${a.slug}.js`, Buffer.from(a.code), "text/javascript; charset=utf-8")
  const [p] = await db.insert(pieces).values({
    slug: a.slug, nom: a.nom, type: a.type, description: a.description, url,
    formats: a.formats ?? [], styles: a.styles ?? [], auteurId,
  }).onConflictDoNothing().returning({ slug: pieces.slug })
  if (!p) return { ok: false, erreur: `La pièce « ${a.slug} » vient d'être rangée par quelqu'un d'autre : utilise-la.` }
  return { ok: true, slug: p.slug, url }
}
