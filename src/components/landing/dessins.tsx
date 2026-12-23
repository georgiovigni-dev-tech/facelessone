"use client"

import { E, Toile, type Dessin } from "./toile"
import { LogoMarque, type Marque } from "./marques"

/* Dessins au trait et points, propres à Faceless One : bobine, calques, relief, voix, cubes qui s'assemblent, touche lecture. */

const VIF = "#ff6a45"
const TEINTES = [VIF, "#2fb3a6", "#e8b04a", "#4b8be8"]
const TAU = Math.PI * 2
type C = CanvasRenderingContext2D
type P3 = [number, number, number]

const tourner = ([x, y, z]: P3, a: number, b: number): P3 => {
  const X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a)
  return [X, y * Math.cos(b) - Z * Math.sin(b), y * Math.sin(b) + Z * Math.cos(b)]
}
const point = (c: C, x: number, y: number, r: number, coul: string, a = 1) => { c.globalAlpha = a; c.fillStyle = coul; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1 }
const carre = (c: C, x: number, y: number, r: number, coul: string, a = 1) => { c.globalAlpha = a; c.fillStyle = coul; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1 }
const trait = (c: C, pts: number[][], coul: string, a = 1, w = 1, tirets: number[] = []) => {
  c.globalAlpha = a; c.strokeStyle = coul; c.lineWidth = w; c.setLineDash(tirets); c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); c.globalAlpha = 1
}
const cadre = (c: C, x: number, y: number, l: number, h: number, coul: string, a = 1, tirets: number[] = []) => trait(c, [[x, y], [x + l, y], [x + l, y + h], [x, y + h], [x, y - 0.5]], coul, a, 1.2, tirets)
const lisse = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** Triangle « lecture », à plat. */
const lire = (c: C, x: number, y: number, r: number, coul: string, a = 1) => trait(c, [[x - r * 0.6, y - r], [x + r * 1.05, y], [x - r * 0.6, y + r], [x - r * 0.6, y - r - 0.5]], coul, a, 1.2)

/** Projection isométrique : x vers la droite, y vers la gauche, z vers le haut. */
const iso = (x: number, y: number, z: number, u: number): [number, number] => [(x - y) * 0.866 * u, (x + y) * 0.5 * u - z * u]

/** La bobine : un anneau de points qui s'enroule sur lui-même, comme un film qui avance. */
const dBobine: Dessin = (c, l, h, t) => {
  const R = Math.min(l, h) * 0.29, nu = 54, nv = 15, m = 0.46, cx = l / 2, cy = h / 2
  const P = (i: number, j: number): P3 => {
    const u = (i / nu) * TAU + t * 0.12, v = (j / nv) * TAU + t * 0.34 + (i / nu) * TAU, r = 1 + m * Math.cos(v)
    return tourner([Math.cos(u) * r, m * Math.sin(v), Math.sin(u) * r], 0, 0.92 + Math.sin(t * 0.25) * 0.12)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const p = P(i, j), q = P(i + 1, j), z = Math.min(1, Math.max(0, (p[2] / 1.46 + 1) / 2)), x = cx + p[0] * R, y = cy + p[1] * R, g = i * 7 + j * 31
    if (p[2] > 0.1) trait(c, [[x, y], [cx + q[0] * R, cy + q[1] * R]], E.encre, 0.2 * z, 0.7)
    if (g % 13 === 0) carre(c, x, y, 1.3 + 1.7 * z, TEINTES[(g / 13) % 4 | 0], 0.25 + 0.75 * z)
    else point(c, x, y, 0.45 + 0.85 * z, E.encre, 0.1 + 0.8 * z)
  }
}

/** Trois calques flottent l'un sur l'autre (images, voix, texte) : l'agent les remplit, puis ils se rapprochent. */
const dCalques: Dessin = (c, l, h, t) => {
  const N = 8, u = Math.min(l / 16, h / 17.5), cx = l / 2, cy = h * 0.7, e = 3.1 + Math.sin(t * 0.7) * 0.6
  const P = (x: number, y: number, z: number) => { const [a, b] = iso(x - N / 2, y - N / 2, z, u); return [cx + a, cy + b] }
  for (const [x, y] of [[0, N], [N, N], [N, 0], [0, 0]]) trait(c, [P(x, y, 0), P(x, y, e * 2)], E.encre, 0.3, 1, [2, 5])
  for (let n = 0; n < 3; n++) {
    const z = n * e, bord = [P(0, 0, z), P(N, 0, z), P(N, N, z), P(0, N, z)]
    c.globalAlpha = 0.9; c.fillStyle = E.fond; c.beginPath(); bord.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); c.globalAlpha = 1
    trait(c, [...bord, bord[0]], E.encre, 0.85, 1.1); trait(c, [P(0, N, z - 0.28), P(N, N, z - 0.28), P(N, 0, z - 0.28)], E.encre, 0.35)
    if (n === 0) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const x = 0.7 + i * 2.35, y = 0.7 + j * 2.35, vif = (Math.floor(t * 0.9) % 9) === i * 3 + j
      trait(c, [P(x, y, z), P(x + 1.9, y, z), P(x + 1.9, y + 1.9, z), P(x, y + 1.9, z), P(x, y, z)], vif ? VIF : E.encre, vif ? 1 : 0.4)
    }
    if (n === 1) for (let i = 0; i < 23; i++) {
      const v = 0.4 + 2.6 * Math.abs(Math.sin(i * 1.3 + t * 1.5) * Math.cos(i * 0.47)), x = 0.7 + i * 0.3
      trait(c, [P(x, N / 2 - v, z), P(x, N / 2 + v, z)], E.encre, 0.85, 1.6)
    }
    if (n === 2) for (let i = 0; i < 5; i++) {
      const L = [6.4, 5.2, 6, 4.4, 3][i], k = lisse(((t * 0.55) % 4) * 1.6 - i * 0.7), y = 1.4 + i * 1.3
      trait(c, [P(0.8, y, z), P(0.8 + L, y, z)], E.encre, 0.16, 2); if (k > 0) { trait(c, [P(0.8, y, z), P(0.8 + L * k, y, z)], E.encre, 0.95, 2); if (k < 1) { const [a, b] = P(0.8 + L * k, y, z); carre(c, a, b, 2.8, VIF) } }
    }
  }
  for (let i = 0; i < 10; i++) { const k = (t * 0.13 + i / 10) % 1, [x, y] = [[-0.9, 2], [3, 8.9], [8.9, 6], [6, -0.9], [8.9, 1.5]][i % 5], [a, b] = P(x, y, k * e * 2.6 - 0.6); carre(c, a, b, 2.2, TEINTES[i % 4], Math.sin(k * Math.PI)) }
}

/** Un relief de points qui ondule, vu en perspective ; des arcs relient ses sommets, comme le studio relie les réseaux. */
const dRelief: Dessin = (c, l, h, t) => {
  const nx = 30, nz = 22, f = Math.max(l * 0.95, h * 1.3), cx = l * 0.6, horizon = h * 0.24
  const alt = (x: number, z: number) => Math.sin(x * 0.42 + t * 0.35) * 0.7 + Math.sin(z * 0.5 - t * 0.28 + x * 0.14) * 0.75 + Math.sin((x + z) * 0.21) * 0.5
  const P = (x: number, y: number, z: number): [number, number, number] => { const d = z + 7; return [cx + (x * f) / d / 1.5, horizon + ((3.9 - y) * f) / d / 1.5, 1 - z / nz] }
  for (let z = nz - 1; z >= 0; z--) {
    const rang = Array.from({ length: nx * 2 + 1 }, (_, i) => { const x = (i - nx) * 0.62; return P(x, alt(x, z), z) }), a = rang[0][2]
    trait(c, rang, E.encre, 0.05 + 0.13 * a, 0.8)
    rang.forEach(([x, y], i) => {
      if (x < -5 || x > l + 5 || y > h + 5) return
      const g = i * 17 + z * 29
      if (g % 41 === 0) carre(c, x, y, 1.4 + 1.8 * a, TEINTES[(g / 41) % 4 | 0], 0.45 + 0.55 * a); else point(c, x, y, 0.5 + 0.95 * a, E.encre, 0.16 + 0.6 * a)
    })
  }
  const noeuds = [[-5, 9], [0.5, 5], [6.5, 8], [3, 14], [-1.5, 17], [9, 15]].map(([x, z]) => [x, alt(x, z), z])
  const liens = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [0, 4]]
  liens.forEach(([a, b], n) => {
    const A = noeuds[a], B = noeuds[b], arc = (k: number) => P(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k + Math.sin(k * Math.PI) * 1.9, A[2] + (B[2] - A[2]) * k)
    trait(c, Array.from({ length: 31 }, (_, i) => arc(i / 30)), E.encre, 0.5, 1.1)
    const [x, y] = arc((t * 0.28 + n * 0.37) % 1); carre(c, x, y, 3, VIF)
  })
  for (const [x, y, z] of noeuds) { const [a, b] = P(x, y, z); point(c, a, b, 5.5, E.fond); point(c, a, b, 3.4, E.encre); c.strokeStyle = E.encre; c.globalAlpha = 0.45; c.lineWidth = 1; c.beginPath(); c.arc(a, b, 9, 0, TAU); c.stroke(); c.globalAlpha = 1 }
}

/** Formats : des cadres verticaux passent l'un derrière l'autre, celui de devant est « prêt ». */
const dFormats: Dessin = (c, l, h, t) => {
  const H = h * 0.5, L = H * 9 / 16, cy = h / 2, k = (t * 0.32) % 1, d = lisse(k * 1.6)
  for (let i = 4; i >= 0; i--) {
    const p = i - d, x = l / 2 - L / 2 + p * L * 0.52 - L * 0.7, s = 1 - Math.max(0, p) * 0.09, a = p < 0 ? 1 + p : 1 - p * 0.2
    if (a <= 0) continue
    c.fillStyle = E.panneau; c.globalAlpha = Math.min(1, a * 1.5); c.fillRect(x, cy - (H * s) / 2, L * s, H * s); c.globalAlpha = 1
    cadre(c, x, cy - (H * s) / 2, L * s, H * s, E.encre, a, p > 0.5 ? [3, 3] : [])
    if (p < 0.6) { lire(c, x + (L * s) / 2, cy, L * 0.15, E.encre, a); point(c, x + L * s - 9, cy - (H * s) / 2 + 9, 2.8, VIF, a) }
  }
}

/** Voix : une onde, et la tête de lecture orange qui avance. */
const dVoix: Dessin = (c, l, h, t) => {
  const n = 34, L = Math.min(l * 0.74, 250), x0 = (l - L) / 2, k = (t * 0.14) % 1, cy = h / 2
  for (let i = 0; i < n; i++) {
    const v = 0.18 + 0.82 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.61 + 1) * 0.75 + Math.sin(i * 0.37) * 0.35), lu = i / n < k
    const H = h * 0.36 * v * (lu ? 1 + 0.08 * Math.sin(t * 7 + i) : 1), x = x0 + (i / (n - 1)) * L
    trait(c, [[x, cy - H / 2], [x, cy + H / 2]], E.encre, lu ? 1 : 0.32, 2)
  }
  const x = x0 + k * L
  trait(c, [[x, cy - h * 0.24], [x, cy + h * 0.24]], VIF, 1, 1.4); point(c, x, cy - h * 0.24, 3.2, VIF)
}

/** Production : cinq étapes reliées, le point orange passe de l'une à l'autre. */
const dEtapes: Dessin = (c, l, h, t) => {
  const noms = ["Script", "Voix", "Plans", "Montage", "Rendu"], L = Math.min(l * 0.76, 256), x0 = (l - L) / 2, cy = h / 2, k = Math.min(4, ((t * 0.62) % 5.6))
  trait(c, [[x0, cy], [x0 + L, cy]], E.encre, 0.45, 1, [3, 4])
  trait(c, [[x0, cy], [x0 + (k / 4) * L, cy]], E.encre, 1, 1.2)
  c.font = "500 11px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "center"
  noms.forEach((m, i) => {
    const x = x0 + (i / 4) * L, fait = k >= i - 0.02
    point(c, x, cy, 12, E.panneau); c.strokeStyle = E.encre; c.lineWidth = 1.2; c.globalAlpha = fait ? 1 : 0.5; c.beginPath(); c.arc(x, cy, 11, 0, TAU); c.stroke()
    if (fait) point(c, x, cy, 5, E.encre)
    c.globalAlpha = fait ? 0.9 : 0.45; c.fillStyle = E.encre; c.fillText(m, x, cy + (i % 2 ? -24 : 34)); c.globalAlpha = 1
  })
  carre(c, x0 + (k / 4) * L, cy, 3.6, VIF)
}

/** Cadrages : un même cadre passe de 9:16 à 16:9 puis à 1:1. */
const dCadrages: Dessin = (c, l, h, t) => {
  const M = Math.min(h * 0.5, l * 0.5), F: [number, number, string][] = [[M * 9 / 16, M, "9:16"], [M, M * 9 / 16, "16:9"], [M * 0.76, M * 0.76, "1:1"]]
  const p = (t * 0.42) % 3, i = Math.floor(p), k = lisse((p - i - 0.55) / 0.45), A = F[i], B = F[(i + 1) % 3]
  F.forEach(([a, b]) => cadre(c, (l - a) / 2, (h - b) / 2, a, b, E.encre, 0.28, [3, 4]))
  const a = A[0] + (B[0] - A[0]) * k, b = A[1] + (B[1] - A[1]) * k, x = (l - a) / 2, y = (h - b) / 2
  cadre(c, x, y, a, b, E.encre); for (const [u, v] of [[x, y], [x + a, y], [x, y + b], [x + a, y + b]]) carre(c, u, v, 3, E.encre)
  point(c, x + a - 10, y + 10, 2.8, VIF)
  c.font = "500 12px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "center"; c.fillStyle = E.encre; c.globalAlpha = 1 - Math.sin(k * Math.PI); c.fillText(k < 0.5 ? A[2] : B[2], l / 2, h / 2 + 4); c.globalAlpha = 1
}

/** Performances : colonnes de points, et la courbe que suit le point orange. */
const dCourbe: Dessin = (c, l, h, t) => {
  const n = 15, L = Math.min(l * 0.72, 244), x0 = (l - L) / 2, bas = h * 0.72, H = h * 0.42, k = Math.min(1, ((t * 0.24) % 1.35))
  const f = (u: number) => 0.16 + 0.74 * lisse(u) + 0.09 * Math.sin(u * 11)
  for (let i = 0; i < n; i++) { const u = i / (n - 1), m = Math.round(f(u) * 11); for (let j = 0; j < 11; j++) point(c, x0 + u * L, bas - (j / 11) * H, 1.35, E.encre, j < m && u <= k ? 0.9 : 0.17) }
  const pts = Array.from({ length: 60 }, (_, i) => i / 59).filter((u) => u <= k).map((u) => [x0 + u * L, bas - f(u) * H])
  if (pts.length > 1) trait(c, pts, E.encre, 1, 1.4)
  point(c, x0 + k * L, bas - f(k) * H, 4.2, VIF)
}

/* Partie claire : les mêmes traits, à l'encre noire. */
const NOIR = "#0a0a0a"

/** Efface le fond sous une forme pleine : ce qui est derrière ne se voit plus, quelle que soit la couleur de la carte. */
const effacer = (c: C, pts: number[][]) => { c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.restore() }

/** L'idée : une pierre taillée qui tourne, une seule pointe s'allume. */
const OR = (1 + Math.sqrt(5)) / 2
const SOMMETS: P3[] = ([[-1, OR, 0], [1, OR, 0], [-1, -OR, 0], [1, -OR, 0], [0, -1, OR], [0, 1, OR], [0, -1, -OR], [0, 1, -OR], [OR, 0, -1], [OR, 0, 1], [-OR, 0, -1], [-OR, 0, 1]] as P3[]).map(([x, y, z]) => [x / 1.902, y / 1.902, z / 1.902])
const ARETES = SOMMETS.flatMap((a, i) => SOMMETS.flatMap((b, j) => (j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.1 ? [[i, j]] : [])))
const dPierre: Dessin = (c, l, h, t) => {
  const R = Math.min(l, h) * 0.34, X = (p: P3, k = 1) => [l / 2 + p[0] * R * k, h / 2 + p[1] * R * k]
  const V = SOMMETS.map((p) => tourner(p, t * 0.32, 0.35 + Math.sin(t * 0.3) * 0.15)), W = SOMMETS.map((p) => tourner(p, -t * 0.5, 0.6))
  for (const [i, j] of ARETES) { const z = V[i][2] + V[j][2]; trait(c, [X(V[i]), X(V[j])], NOIR, z > 0 ? 1 : 0.28, z > 0 ? 1.2 : 1, z > 0 ? [] : [2, 4]) }
  for (const [i, j] of ARETES) trait(c, [X(W[i], 0.36), X(W[j], 0.36)], NOIR, 0.55, 0.9)
  V.forEach((p, i) => { const [x, y] = X(p); if (i === 5) { point(c, x, y, 9 + 3 * Math.sin(t * 2.4), VIF, 0.22); point(c, x, y, 5, VIF) } else point(c, x, y, p[2] > 0 ? 3.2 : 1.8, NOIR, p[2] > 0 ? 1 : 0.4) })
}

/** Le script et la voix : des lignes de texte qui se soulèvent quand la voix passe dessus. */
const dNappes: Dessin = (c, l, h, t) => {
  const n = 15, L = Math.min(l * 0.72, h * 1.05), x0 = (l - L) / 2, pas = (h * 0.56) / n, y0 = h * 0.25, lue = (t * 1.1) % (n + 2)
  for (let j = 0; j < n; j++) {
    const base = y0 + j * pas, pts = Array.from({ length: 91 }, (_, i) => {
      const u = i / 90, d = (u - 0.5 - 0.13 * Math.sin(j * 1.9)) * 5.2, cloche = Math.exp(-d * d), v = Math.abs(Math.sin(u * 23 + j * 2.1 + t * 1.3) * 0.6 + Math.sin(u * 41 - j + t * 0.9) * 0.4)
      return [x0 + u * L, base - cloche * (0.22 + v) * pas * 3.1]
    })
    effacer(c, [...pts, [x0 + L, base + pas], [x0, base + pas]])
    const vif = Math.floor(lue) === j; trait(c, pts, vif ? VIF : NOIR, 1, vif ? 2 : 1.15)
  }
}

/** Le montage : des petits cubes se rejoignent pour n'en former qu'un. */
const dAssemblage: Dessin = (c, l, h, t) => {
  const u = Math.min(l, h) * 0.084, e = 1 + 0.95 * lisse(0.5 + Math.sin(t * 0.75) * 0.95), cx = l / 2, cy = h / 2
  for (let n = 0; n < 27; n++) {
    const x = n % 3, y = Math.floor(n / 3) % 3, z = Math.floor(n / 9), O = [x - 1, y - 1, z - 1].map((v) => v * e - 0.5)
    const Q = (a: number, b: number, d: number) => { const [p, q] = iso(O[0] + a, O[1] + b, O[2] + d, u); return [cx + p, cy + q] }
    const tour = [Q(0, 0, 1), Q(1, 0, 1), Q(1, 0, 0), Q(1, 1, 0), Q(0, 1, 0), Q(0, 1, 1)], vif = n === 26
    if (vif) { c.fillStyle = VIF; c.beginPath(); tour.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.fill() } else effacer(c, tour)
    trait(c, [...tour, tour[0]], NOIR, 1, 1.1)
    for (const p of [Q(1, 0, 1), Q(0, 1, 1), Q(1, 1, 0)]) trait(c, [Q(1, 1, 1), p], NOIR, 1, 1.1)
  }
}

/** La vidéo prête : une touche « lecture » épaisse, faite de tranches, qui pivote. */
const dTouche: Dessin = (c, l, h, t) => {
  const R = Math.min(l, h) * 0.36, a = Math.sin(t * 0.6) * 0.75, coins = [[-0.62, -0.86], [0.98, 0], [-0.62, 0.86]], contour: number[][] = []
  for (let i = 0; i < 3; i++) {
    const p = coins[i], av = coins[(i + 2) % 3], ap = coins[(i + 1) % 3], r = 0.24
    for (let k = 0; k <= 8; k++) { const s1 = k / 8, A = [p[0] + (av[0] - p[0]) * r, p[1] + (av[1] - p[1]) * r], B = [p[0] + (ap[0] - p[0]) * r, p[1] + (ap[1] - p[1]) * r], q = 1 - s1; contour.push([q * q * A[0] + 2 * q * s1 * p[0] + s1 * s1 * B[0], q * q * A[1] + 2 * q * s1 * p[1] + s1 * s1 * B[1]]) }
  }
  contour.push(contour[0])
  for (let n = 0; n < 12; n++) {
    const z = -0.36 + (n / 11) * 0.72, pts = contour.map(([x, y]) => { const p = tourner([x, y, z], a, 0.3), g = 1 / (1 - p[2] * 0.16); return [l / 2 + p[0] * R * g, h / 2 + p[1] * R * g] })
    if (n === 11) effacer(c, pts)
    trait(c, pts, n === 11 ? VIF : NOIR, n === 11 ? 1 : 0.35 + n * 0.055, n === 11 ? 2.4 : 1)
  }
}

/* Petits dessins des cartes « agents ». */
/** Deux dalles : la demande part de l'une, la vidéo revient de l'autre. */
const dEchange: Dessin = (c, l, h, t) => {
  const u = Math.min(l / 9.2, h / 6.4), k = (t * 0.42) % 2
  const dalle = (ox: number, oy: number) => {
    const Q = (x: number, y: number, z = 0) => { const [a, b] = iso(x - 1, y - 1, z, u * 1.05); return [l / 2 + ox * u + a, h / 2 + oy * u + b] }
    trait(c, [Q(0, 0), Q(2, 0), Q(2, 2), Q(0, 2), Q(0, 0)], E.encre, 1, 1.2); trait(c, [Q(0, 2), Q(0, 2, -0.42), Q(2, 2, -0.42), Q(2, 0, -0.42), Q(2, 0)], E.encre, 0.55); trait(c, [Q(2, 2), Q(2, 2, -0.42)], E.encre, 0.55)
    return Q
  }
  const A = dalle(-2.15, 0.95), B = dalle(2.15, -0.35)
  for (let i = 0; i < 3; i++) trait(c, [A(0.35, 0.5 + i * 0.5), A([1.6, 1.25, 0.8][i], 0.5 + i * 0.5)], E.encre, 0.9, 1.6)
  trait(c, [B(0.55, 0.5), B(1.6, 1), B(0.55, 1.5), B(0.55, 0.45)], VIF, 1, 1.6)
  const arc = (s: number, v: number) => { const [x0, y0] = A(1, 1), [x1, y1] = B(1, 1); return [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s - Math.sin(s * Math.PI) * u * v] }
  const fil = (v: number) => Array.from({ length: 25 }, (_, i) => arc(0.17 + (i / 24) * 0.66, v))
  trait(c, fil(2.5), E.encre, 0.75, 1, [3, 4]); trait(c, fil(-1.7), VIF, 0.85, 1, [3, 4])
  const [x, y] = k < 1 ? arc(0.17 + k * 0.66, 2.5) : arc(0.83 - (k - 1) * 0.66, -1.7); carre(c, x, y, Math.max(2, u * 0.13), k < 1 ? E.encre : VIF)
}

/** La fenêtre du studio, à plat : l'idée s'écrit à gauche, puis la vidéo verticale se lève à droite pendant que la barre avance. */
const dStudio: Dessin = (c, l, h, t) => {
  const L = 4.6, H = 3.2, u = Math.min(l / 8.2, h / 5.9), k = (t * 0.16) % 1
  const Q = (x: number, y: number, z = 0): [number, number] => { const [a, b] = iso(x - L / 2, y - H / 2, z, u); return [l / 2 + a, h / 2 + b + u * 0.35] }
  const boite = (x: number, y: number, w: number, p: number, z: number, coul: string, a = 1, e = 1.2) => trait(c, [Q(x, y, z), Q(x + w, y, z), Q(x + w, y + p, z), Q(x, y + p, z), Q(x, y - 0.01, z)], coul, a, e)
  const plein = (x: number, y: number, w: number, p: number, z: number, coul: string, a = 1) => { c.globalAlpha = a; c.fillStyle = coul; c.beginPath(); [Q(x, y, z), Q(x + w, y, z), Q(x + w, y + p, z), Q(x, y + p, z)].forEach(([X, Y], i) => (i ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.closePath(); c.fill(); c.globalAlpha = 1 }
  // La fenêtre et son épaisseur
  boite(0, 0, L, H, 0, E.encre)
  trait(c, [Q(0, H), Q(0, H, -0.36), Q(L, H, -0.36), Q(L, 0, -0.36), Q(L, 0)], E.encre, 0.55); trait(c, [Q(L, H), Q(L, H, -0.36)], E.encre, 0.55)
  trait(c, [Q(0, 0.42), Q(L, 0.42)], E.encre, 0.5)
  for (let i = 0; i < 3; i++) point(c, ...Q(0.24 + i * 0.24, 0.21), Math.max(1, u * 0.055), i ? E.encre : VIF)
  // L'idée qui s'écrit, puis le bouton
  boite(0.32, 0.74, 2, 1.28, 0, E.encre, 0.6, 1)
  const ecrit = lisse(k / 0.3) * 2.6
  ;[1.55, 1.05].forEach((w, i) => { const p = Math.min(w, Math.max(0, ecrit - i * 1.55)); if (p > 0) trait(c, [Q(0.52, 1.06 + i * 0.38), Q(0.52 + p, 1.06 + i * 0.38)], E.encre, 0.95, 1.7) })
  const clic = k > 0.3 && k < 0.38
  plein(0.32, 2.26, 1.05, 0.42, 0, VIF, clic ? 0.65 : 1)
  // La vidéo se lève hors de la fenêtre
  const pret = lisse((k - 0.36) / 0.4), fin = 1 - lisse((k - 0.95) / 0.05), z = 1.15 * pret * fin
  boite(2.82, 0.74, 1.35, 1.94, 0, E.encre, 0.45, 1)
  if (z > 0.02) {
    for (const [x, y] of [[2.82, 0.74], [4.17, 0.74], [4.17, 2.68], [2.82, 2.68]]) trait(c, [Q(x, y), Q(x, y, z)], E.encre, 0.5, 1, [2, 3])
    plein(2.82, 0.74, 1.35, 1.94, z, E.panneau, 0.92)
  }
  boite(2.82, 0.74, 1.35, 1.94, z, E.encre, 1, 1.4)
  trait(c, [Q(3.2, 1.2, z), Q(3.88, 1.6, z), Q(3.2, 2, z), Q(3.2, 1.17, z)], VIF, 1, 1.7)
  trait(c, [Q(3.02, 2.4, z), Q(3.97, 2.4, z)], E.encre, 0.35, 1.6)
  if (pret * fin > 0) trait(c, [Q(3.02, 2.4, z), Q(3.02 + 0.95 * pret, 2.4, z)], VIF, fin, 2)
}

/** Une prise se branche dans le studio ; une fois branchée, les demandes courent le long du câble. */
const dPrise: Dessin = (c, l, h, t) => {
  const u = Math.min(l / 8.6, h / 5.6), k = (t * 0.17) % 1
  const Q = (x: number, y: number, z = 0): [number, number] => { const [a, b] = iso(x, y, z, u); return [l / 2 + a, h / 2 + b + u * 0.25] }
  const face = (pts: number[][], coul: string) => { c.fillStyle = coul; c.beginPath(); pts.forEach(([X, Y], i) => (i ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.closePath(); c.fill(); trait(c, [...pts, pts[0]], E.encre, 1, 1.2) }
  const bloc = (x0: number, x1: number, y: number, z0: number, z1: number, coul = E.panneau) => {
    face([Q(x0, -y, z1), Q(x1, -y, z1), Q(x1, y, z1), Q(x0, y, z1)], coul)
    face([Q(x0, y, z1), Q(x1, y, z1), Q(x1, y, z0), Q(x0, y, z0)], coul)
    face([Q(x1, -y, z1), Q(x1, y, z1), Q(x1, y, z0), Q(x1, -y, z0)], coul)
  }
  const branche = lisse((k - 0.08) / 0.2) * (1 - lisse((k - 0.9) / 0.09)), e = 1.15 * (1 - branche), uni = branche > 0.98
  const a1 = -0.35 - e, a0 = a1 - 1.25, b0 = -0.35, b1 = 1.75
  const cable = (s: number): [number, number] => Q(a0 - (1 - s) * 2.6, Math.sin((1 - s) * 4.2) * 0.75 * (1 - s), 0.45)
  trait(c, Array.from({ length: 40 }, (_, i) => cable(i / 39)), E.encre, 0.9, 1.6)
  if (uni) for (let i = 0; i < 3; i++) { const [x, y] = cable((t * 0.55 + i / 3) % 1); carre(c, x, y, Math.max(2, u * 0.085), TEINTES[i]) }
  bloc(a0, a1, 0.55, 0.12, 0.78)
  // Les deux broches passent derrière le studio, puis le studio les cache en se fermant dessus.
  for (const y of [-0.27, 0.27]) for (const dz of [0.4, 0.5]) trait(c, [Q(a1, y, dz), Q(a1 + 0.62, y, dz)], VIF, 1, 1.6)
  bloc(b0, b1, 1.05, -0.2, 1.1)
  // Le logo sur le dessus : le quatrième carré s'allume quand c'est branché.
  for (let i = 0; i < 4; i++) {
    const x = 0.28 + (i % 2) * 0.5, y = -0.42 + (i >> 1) * 0.5, p = [Q(x, y, 1.1), Q(x + 0.36, y, 1.1), Q(x + 0.36, y + 0.36, 1.1), Q(x, y + 0.36, 1.1)]
    c.globalAlpha = i === 3 ? 0.3 + 0.7 * branche : 1; c.fillStyle = i === 3 ? VIF : E.encre; c.beginPath(); p.forEach(([X, Y], j) => (j ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.closePath(); c.fill(); c.globalAlpha = 1
  }
  // Voyants de la façade
  for (let i = 0; i < 3; i++) trait(c, [Q(b0 + 0.3 + i * 0.28, 1.05, 0.2), Q(b0 + 0.3 + i * 0.28, 1.05, 0.2 + (uni ? 0.2 + 0.4 * Math.abs(Math.sin(t * 3 + i * 1.1)) : 0.12))], uni ? VIF : E.encre, uni ? 1 : 0.5, 2)
}

const DESSINS = {
  bobine: dBobine, calques: dCalques, relief: dRelief, formats: dFormats, voix: dVoix, etapes: dEtapes, cadrages: dCadrages, courbe: dCourbe,
  pierre: dPierre, nappes: dNappes, assemblage: dAssemblage, touche: dTouche, echange: dEchange, studio: dStudio, prise: dPrise,
} as const

export function DessinAnime({ nom, className }: { nom: keyof typeof DESSINS; className?: string }) {
  return <Toile dessin={DESSINS[nom]} className={className ?? "size-full"} />
}

/** Notre logo au centre, relié par des fils à angle droit aux agents et aux réseaux, avec leurs vrais logos. */
export function Reseau({ marques, className }: { marques: Marque[]; className?: string }) {
  const parCote = Math.ceil(marques.length / 2), ecart = parCote > 3 ? 50 : 62
  const pos = marques.map((_, i) => { const g = i < parCote; return { x: g ? 26 : 234, y: 104 + ((i % parCote) - (parCote - 1) / 2) * ecart, m: g ? 82 : 178, b: g ? 104 : 156 } })
  return (
    <svg viewBox="0 0 260 208" className={className} fill="none" stroke="currentColor" aria-hidden>
      {pos.map((p, i) => <path key={`f${i}`} d={`M ${p.x} ${p.y} H ${p.m} V 104 H ${p.b}`} opacity={0.5} />)}
      {pos.map((p, i) => (
        <rect key={`p${i}`} x="-2.5" y="-2.5" width="5" height="5" fill={TEINTES[i % 4]} stroke="none" className="motion-reduce:hidden">
          <animateMotion dur="3s" begin={`${i * 0.45}s`} repeatCount="indefinite" path={`M ${p.x} ${p.y} H ${p.m} V 104 H ${p.b}`} />
        </rect>
      ))}
      <rect x="102" y="76" width="56" height="56" rx="14" className="fill-background" strokeWidth="1.3" />
      <g stroke="none" fill="currentColor"><circle cx="121.5" cy="95.5" r="7" /><circle cx="138.5" cy="95.5" r="7" /><rect x="114.5" y="105.5" width="14" height="14" rx="3.5" /><circle cx="138.5" cy="112.5" r="7" fill={VIF} /></g>
      {pos.map((p, i) => (
        <g key={marques[i]}>
          <rect x={p.x - 17} y={p.y - 17} width="34" height="34" rx="8" className="fill-background" strokeWidth="1.2" />
          <svg x={p.x - 8} y={p.y - 8} width="16" height="16" stroke="none"><LogoMarque m={marques[i]} couleur="currentColor" className="size-4" /></svg>
        </g>
      ))}
    </svg>
  )
}
