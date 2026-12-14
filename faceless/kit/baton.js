// Personnage-bâton 3D (format « Motivation ») : membres noirs brillants, tête blanche, vu de profil (regarde vers +x).
// Pose = angles en radians (positif = vers l'avant). Les pieds restent posés au sol automatiquement.
import * as THREE from 'three';

const NOIR = new THREE.MeshStandardMaterial({ color: '#141416', roughness: .28, metalness: .15, envMapIntensity: .9 });
const BLANC = new THREE.MeshStandardMaterial({ color: '#e9e9e6', roughness: .3, metalness: 0, envMapIntensity: .8 });
const U = .55, A = .5, R = .085; // longueur cuisse/tibia, bras, rayon des membres
function os(len, r = R) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), NOIR); m.position.y = -len / 2; m.castShadow = true; return m; }

export function baton() {
  const root = new THREE.Group(), bassin = new THREE.Group(); root.add(bassin);
  const torse = new THREE.Group(); bassin.add(torse);
  const t = os(.9, .11); t.position.y = .45; torse.add(t);
  const cou = os(.12, .06); cou.position.y = 1.0; torse.add(cou);
  const tete = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 24), BLANC); tete.position.y = 1.32; tete.castShadow = true; torse.add(tete);
  // contour noir autour de la tête (sinon elle disparaît sur fond clair)
  const contour = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 24), new THREE.MeshBasicMaterial({ color: '#111', side: THREE.BackSide }));
  contour.scale.setScalar(1.13); tete.add(contour);
  const membre = (parent, y, z, l1, l2) => { const g1 = new THREE.Group(); g1.position.set(0, y, z); parent.add(g1); g1.add(os(l1));
    const g2 = new THREE.Group(); g2.position.y = -l1; g1.add(g2); g2.add(os(l2)); return [g1, g2]; };
  const [epG, coG] = membre(torse, .9, -.14, A, A), [epD, coD] = membre(torse, .9, .14, A, A);
  const [haG, geG] = membre(bassin, 0, -.1, U, U), [haD, geD] = membre(bassin, 0, .1, U, U);
  for (const g of [coG, coD]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), NOIR); m.position.y = -A; m.castShadow = true; g.add(m); }
  for (const g of [geG, geD]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .18, 4, 12), NOIR); p.rotation.z = Math.PI / 2; p.position.set(.08, -U, 0); p.castShadow = true; g.add(p); }
  const main = new THREE.Group(); main.position.y = -A; coD.add(main);
  return { root, bassin, torse, tete, epG, coG, epD, coD, haG, geG, haD, geD, main, sol: 0 };
}

// pose : { pench, epG, coG, epD, coD, haG, geG, haD, geD, assis (hauteur du siège), tete }
export function pose(b, p) {
  const g = k => p[k] || 0;
  b.torse.rotation.z = -g('pench'); b.tete.rotation.z = g('tete');
  b.epG.rotation.z = g('epG'); b.coG.rotation.z = g('coG'); b.epD.rotation.z = g('epD'); b.coD.rotation.z = g('coD');
  b.haG.rotation.z = g('haG'); b.geG.rotation.z = -g('geG'); b.haD.rotation.z = g('haD'); b.geD.rotation.z = -g('geD');
  const h = (a, k) => U * Math.cos(a) + U * Math.cos(a - k);
  b.bassin.position.y = p.assis != null ? p.assis : Math.max(h(g('haG'), g('geG')), h(g('haD'), g('geD'))) + .07;
}
export function melange(a, b, k) { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[key] ?? 0, y = b[key] ?? 0; o[key] = x + (y - x) * k; } if (a.assis == null && b.assis == null) delete o.assis; return o; }
// enchaîne des poses clés [[instant, pose], ...] à l'instant t (lissé)
export function cles(liste, t) {
  if (t <= liste[0][0]) return liste[0][1];
  for (let i = 0; i < liste.length - 1; i++) { const [t0, p0] = liste[i], [t1, p1] = liste[i + 1];
    if (t < t1) { let k = (t - t0) / (t1 - t0); k = k * k * (3 - 2 * k); return melange(p0, p1, k); } }
  return liste[liste.length - 1][1];
}
export const POSES = {
  debout:   { pench: .02, epG: .1, epD: -.05, coG: .15, coD: .15, haG: .02, haD: -.02, geG: .04, geD: .04 },
  ramasse:  { pench: .55, epG: .55, epD: .65, coG: .3, coD: .25, haG: 1.25, haD: 1.0, geG: 1.9, geD: 1.6 },
  porte:    { pench: .05, epG: .7, epD: .75, coG: 1.5, coD: 1.45, haG: .1, haD: -.05, geG: .15, geD: .1 },
  pose:     { pench: .3, epG: 1.25, epD: 1.35, coG: .35, coD: .3, haG: .35, haD: -.1, geG: .3, geD: .1 },
  assis:    { pench: -.05, epG: .35, epD: .45, coG: 1.1, coD: 1.0, haG: 1.55, haD: 1.5, geG: 1.5, geD: 1.45, assis: .72 },
  telephone:{ pench: .12, epG: .35, epD: .55, coG: 1.1, coD: 2.35, haG: 1.55, haD: 1.5, geG: 1.5, geD: 1.45, assis: .72, tete: -.35 },
  victoire: { pench: -.05, epG: 2.5, epD: -2.5, coG: .35, coD: -.35, haG: .05, haD: -.05, geG: .05, geD: .05 },
};
