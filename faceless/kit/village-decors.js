// village-decors.js : les décors et les objets du format « Histoire en blocs ».
// Repère : le sujet est en (0,0,0), pieds à y = 0, il regarde la caméra (+z). Le fond part vers -z.
// Chaque décor rend { s: scène, ... } :
//   ciel: false → intérieur (pas de ciel) · chaud → lumière et vignette chaudes
//   vues: { cadre: {de, a, vise, fov} } → cadrages propres au décor
//   autres / foule: places des seconds rôles et des habitants · public: la foule fait face à la scène
import { THREE, V, B, M, AMB, UNI, vert, clamp, alea, toile, tex, ombre, maison, crepi, bardage, bitume, opus, planches, briques, pierre, terre, papierPeint, store, piece, tirelire, arbre, fenetre, guirlande, herbe, buisson, lampadaire, pancarte } from './village.js';
import { solRoute } from './village-univers.js';

export const LOIN = 1;   // calque des éléments lointains, dessinés flous
const cyl = (a, b, h, m, x = 0, y = 0, z = 0, n = 28) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const bille = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; return o; };

function monde({ soleil = [-20, 32, 24], cible = [0, 2, -3], portee = 22, chaud = false } = {}) {
  const s = new THREE.Scene(), c = V(...cible);
  const [hc, hs, hi, dc, di] = (!chaud && UNI.lum?.[AMB.nom]) || (chaud ? ['#fff1da', '#dcb08a', AMB.nuit ? 1.4 : 1.75, '#ffeccb', 2.3] : AMB.nuit ? ['#6f8be0', '#27315c', 1.15, '#a9c0ff', 1.15] : AMB.soir ? ['#c9b0ee', '#e8a884', 1.45, '#ffb273', 2.7] : AMB.neige ? ['#cfe0ff', '#dfe8f8', 1.7, '#fff1d8', 2.4] : ['#b9d0ff', '#e0b48a', 1.75, '#fff1d8', 3.1]);
  const h = new THREE.HemisphereLight(hc, hs, hi), d = new THREE.DirectionalLight(dc, di), r = new THREE.DirectionalLight(chaud ? '#ffd7a0' : '#8fb4ff', .35);
  d.position.set(...soleil).add(c); d.target.position.copy(c); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 3; d.shadow.normalBias = .04;
  Object.assign(d.shadow.camera, { left: -portee, right: portee, top: portee, bottom: -portee, near: 1, far: 140 }); r.position.set(20, 8, 14);
  const l = [h, d, r]; if (AMB.nuit && !chaud) { const p = new THREE.PointLight('#ffc48a', 95, 34, 1.6); p.position.set(-3.5, 9, 7); l.push(p); }
  for (const x of l) x.layers.enableAll(); s.add(...l, d.target); return s;
}
const met = (s, o, x = 0, y = 0, z = 0, ry = 0, loin) => { o.position.set(x, y, z); o.rotation.y = ry; if (loin) o.traverse(k => k.layers.set(LOIN)); s.add(o); return o; };
const sol = (l, p, m, y = 0, z = 0, loin) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(l, p), m); o.rotation.x = -Math.PI / 2; o.position.set(0, y, z); o.receiveShadow = true; o.userData.sans = 1; if (loin) o.layers.set(LOIN); return o; };
/** Le sol au loin : pavé en ville, herbe, sable ou neige ailleurs. */
const horsVille = () => (UNI.ville && UNI.bordure ? M(UNI.bordure, { roughness: .95 }) : pre());
const dalle = rep => (UNI.pave || opus)(rep);
const pre = () => M(vert('#5fb83c'));
const collines = (s, z, n = 9) => {
  if (UNI.fond) return UNI.fond(s, z + 34);
  for (let i = 0; i < 7; i++) { const c = bille(24, M(AMB.neige ? '#dfe9f6' : ['#86bfa0', '#94c9a6'][i % 2])); c.scale.set(2.2, .62, .6); met(s, c, (i - 3) * 44, -3, z - 46, 0, 1); }
  for (let i = 0; i < n; i++) { const c = bille(24, M(vert(['#58ab46', '#6cbd55', '#4b9a4a'][i % 3]))); c.scale.set(1.7, .34, .6); met(s, c, (i - (n - 1) / 2) * 30, -2, z - (i % 2) * 14, 0, 1); }
};
const TOITS = ['#ff6a1c', '#1577ea', '#e8442e', '#e0267a', '#ff7f27', '#3f4f6e'], MURS = ['#fdf3dc', '#eef4ff', '#ffe3e0', '#fff0c8', '#f3ecff', '#fdf3dc'], VOL = ['#1f8a4a', '#2a62c9', '#c8352e'];
export const chez = (i, l = 9, o = {}) => { if (UNI.chez) return UNI.chez(Math.abs(Math.round(i)), l); const k = i % 6, m = maison(l, 6.2, 8, { c: o.mur || MURS[k], toit: o.toit || TOITS[k] }); m.add(B(1.8, 3.6, .3, M(['#ff6a1c', '#1f8a4a', '#c8352e'][i % 3]), 0, 1.9, 4.05)); for (const x of [-2.8, 2.8]) { const w = fenetre(1.4, 1.8, VOL[i % 3], 1); w.position.set(x, 3.5, 4.05); m.add(w); } return ombre(m); };
function petiteMairie() {
  const g = new THREE.Group(), c = crepi('#fbe9c2', 3, 2, 1), b = M('#fff6df'); g.add(B(20, 9, 5, c, 0, 4.5, 0));
  const p = new THREE.Shape(); p.moveTo(-6, 0); p.lineTo(0, 3.4); p.lineTo(6, 0); const f = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 1.2, bevelEnabled: false }), M('#fbe9c2')); f.position.set(0, 9, 1.9); g.add(f, B(21, .5, 6, b, 0, 9, 0), B(20.6, .4, 5.5, b, 0, 4.7, 0));
  for (const x of [-7.6, -4.4, 4.4, 7.6]) for (const y of [2.6, 6.8]) { const w = fenetre(1.2, 2, '#1f8a4a'); w.position.set(x, y, 2.55); g.add(w); }
  g.add(B(2.6, 3.6, .4, M('#6a3a20'), 0, 1.8, 2.6)); for (const x of [-2.4, 2.4]) g.add(B(.7, 4.6, .7, b, x, 2.3, 3.2));
  const h = cyl(1, 1, .3, M('#fff'), 0, 10.4, 3.2); h.rotation.x = Math.PI / 2; const t = new THREE.Mesh(new THREE.TorusGeometry(1, .16, 10, 36), M('#d9a62e')); t.position.copy(h.position); g.add(h, t, B(.12, .7, .1, M('#111'), 0, 10.7, 3.4), B(.5, .12, .1, M('#111'), .25, 10.4, 3.4)); return ombre(g);
}
function eglise() { const g = new THREE.Group(); g.add(B(4, 13, 4, crepi('#f3e3c4', 6), 0, 6.5, 0)); const f = new THREE.Mesh(new THREE.ConeGeometry(3.2, 10, 4), M('#5b6f94')); f.rotation.y = Math.PI / 4; f.position.y = 18; g.add(f, B(1.4, 2.4, .3, M('#33415e'), 0, 10.4, 2), B(5, 6, 9, crepi('#f3e3c4', 6), 0, 3, -5)); return ombre(g); }
const rangees = (s, z0, n = 4, x = 15.6) => { const e = UNI.pas || 11; if (UNI.pas) { n = Math.ceil(n * 11 / e) + 1; z0 += 5; x += UNI.recul || 0; } for (let i = 0; i < n; i++) for (const c of [-1, 1]) met(s, chez(i * 2 + (c > 0), UNI.pas ? 9 : undefined), c * x, 0, z0 - i * e, -c * Math.PI / 2, 1); };
const village = (s, z) => { if (UNI.fond) return UNI.fond(s, z); met(s, eglise(), -17, 0, z - 12, 0, 1); const m = petiteMairie(); m.scale.setScalar(1.25); met(s, m, 0, 0, z, 0, 1); for (const x of [-22, 22, -34, 34]) met(s, chez(Math.abs(x) % 5, 10), x, 0, z - 4, 0, 1); for (let i = 0; i < 8; i++) met(s, arbre(1.5, i + 2), -38 + i * 11, 0, z + 5 - (i % 2) * 3, 0, 1); collines(s, z - 48); };
function banc() { const g = new THREE.Group(), b = planches('#b5692f', 1, 1, 3), n = M('#1a1c26'); g.add(B(4.4, .22, 1.3, b, 0, 1.5, 0), B(4.4, 1.2, .2, b, 0, 2.5, -.6)); for (const x of [-1.8, 1.8]) g.add(B(.2, 1.5, 1.2, n, x, .75, 0), B(.2, 1.6, .2, n, x, 2.2, -.7)); return ombre(g); }
function fleurs(s, n, l, z0, p, g = 8) { const r = alea(g), pet = new THREE.SphereGeometry(.15, 10, 7); for (let i = 0; i < n; i++) { const g = new THREE.Group(), c = M(['#ff4d5e', '#ffd34d', '#fff', '#8f6bff'][i % 4]); g.add(B(.06, 1.1, .06, M('#2f8a2e'), 0, .55, 0, .02)); for (let k = 0; k < 5; k++) { const o = new THREE.Mesh(pet, c); o.scale.set(1, 1, .45); o.position.set(Math.cos(k * 1.257) * .17, 1.15 + Math.sin(k * 1.257) * .17, 0); g.add(o); } g.add(bille(.11, M('#f2a21e'), 0, 1.15, .06)); met(s, ombre(g), (r() - .5) * l, 0, z0 - r() * p, (r() - .5) * .8); } }
function cloture(s, x0, x1, z) { const bl = M('#fff', { roughness: .6 }); for (let x = x0; x <= x1; x += .95) { s.add(B(.34, 2, .18, bl, x, 1, z)); const p = new THREE.Mesh(new THREE.ConeGeometry(.24, .34, 4), bl); p.rotation.y = Math.PI / 4; p.position.set(x, 2.15, z); p.castShadow = true; s.add(p); } const m = (x0 + x1) / 2, l = x1 - x0; s.add(B(l, .22, .1, bl, m, 1.45, z - .1), B(l, .22, .1, bl, m, .65, z - .1)); }
/** Enseigne : la taille du texte s'adapte à sa longueur. */
export const enseigne = (l, h, t, o = {}) => { const s = Math.min(1024 * h / l * .72, 1450 / Math.max(3, t.length)); return pancarte(l, h, [[t, Math.round(s), o.encre || '#ffd34d']], { fond: o.fond || '#1f49c8', bord: o.bord || o.fond || '#1f49c8' }); };
const cadran = (R = 1.5) => { const g = new THREE.Group(), n = M('#111'), h = cyl(R, R, .3, M('#fff'), 0, 0, 0, 48), t = new THREE.Mesh(new THREE.TorusGeometry(R, R * .13, 14, 48), M('#e5ab24', { roughness: .35, metalness: .35 })); h.rotation.x = Math.PI / 2; g.add(h, t); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, k = B(R * .07, R * .2, .06, n, Math.sin(a) * R * .79, Math.cos(a) * R * .79, .18, .01); k.rotation.z = -a; g.add(k); } const a = new THREE.Group(), b = new THREE.Group(); a.add(B(R * .1, R * .53, .06, n, 0, R * .23, 0, .02)); b.add(B(R * .07, R * .74, .06, n, 0, R * .33, 0, .02)); a.position.z = .2; b.position.z = .25; a.rotation.z = -.9; b.rotation.z = 1.2; g.add(a, b); g.userData.aiguilles = [a, b]; return g; };

/** La grande façade de la mairie, vue de près. */
function facade(s, z, o) {
  const F = UNI.facade || {}, mur = crepi(F.mur || '#ffeec9', 12, 2, 2), b = crepi(F.pierre || '#fff6e2', 13), or = M('#e5ab24', { roughness: .35, metalness: .35 }), g = new THREE.Group();
  g.add(B(26, 13.4, 3, mur, 0, 6.7, 0)); const p = new THREE.Shape(); p.moveTo(-10.4, 0); p.lineTo(0, 6.2); p.lineTo(10.4, 0); const f = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 2.4, bevelEnabled: false }), M(F.mur || '#ffeec9')); f.position.set(0, 13.4, -.6); g.add(f, B(22, .6, 4.2, b, 0, 13.4, .4));
  for (const k of [-1, 1]) { const r = B(12.6, .5, 3.6, b, k * 5.35, 16.75, .5); r.rotation.z = -k * .538; g.add(r); }
  const h = cadran(1.5); h.position.set(0, 15.9, 1.95); g.add(h); s.userData.aiguilles = h.userData.aiguilles;
  g.add(B(4.2, 6, .3, AMB.nuit ? M('#ffd98a', { emissive: '#ffb23e', emissiveIntensity: .9 }) : M('#5aa9ea'), 0, 9.4, 1.5), B(.16, 6, .4, M('#fff'), 0, 9.4, 1.55), B(4.8, .4, .6, b, 0, 12.5, 1.7));
  for (const x of [-6.6, 6.6, -11, 11]) for (const y of [9.4, 3.4]) { const w = fenetre(2, 3.4, F.volets || '#1f8a4a', y > 5); w.position.set(x, y, 1.5); g.add(w); }
  g.add(B(10.6, .7, 2.6, b, 0, 6.1, 2.6), B(10.4, .2, .24, or, 0, 8, 3.8)); for (let i = 0; i < 18; i++) g.add(B(.13, 1.5, .13, or, -5 + i * .588, 7.2, 3.8, .05)); g.add(B(4.2, 5, .4, planches('#6a3a20', 1, 1), 0, 2.6, 1.6));
  met(s, ombre(g), 0, o.y || 0, z);
}
const etal = o => /pain|boulang|patiss|pâtiss/i.test(o.enseigne || '') ? 'pain' : /fruit|légume|legume|march|épic|epic|prim/i.test(o.enseigne || '') ? 'fruits' : 'boites';
export function baguettePain() { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CapsuleGeometry(.2, 2.3, 8, 16), M('#d98a35', { roughness: .7 })), c = M('#f1bd6c'); g.add(b); for (let i = 0; i < 5; i++) { const e = B(.26, .07, .12, c, 0, -.9 + i * .45, .16, .03); e.rotation.z = .6; g.add(e); } return ombre(g); }
/** Ce qu'on voit par la fenêtre du salon : le même temps et le même coin de pays que dehors. */
const vueDehors = () => {
  const nuit = AMB.nuit, gris = UNI.meteo === 'pluie', neige = AMB.neige, chaud = UNI.chaud;
  return tex(toile(512, 420, (x, L, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); (nuit ? ['#0c1a4a', '#3a549c'] : AMB.soir ? ['#8a5aa8', '#ffb27a'] : gris ? ['#77859c', '#b9c4d4'] : ['#2f8ff0', '#c4e6ff']).forEach((k, i) => g.addColorStop(i, k)); x.fillStyle = g; x.fillRect(0, 0, L, H);
    x.fillStyle = nuit ? 'rgba(150,170,220,.35)' : gris ? '#97a3b6' : '#fff'; for (const [X, Y, R] of [[90, 90, 34], [130, 76, 44], [176, 94, 32], [360, 130, 28], [398, 116, 38], [438, 134, 26]]) { x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); }
    const sol1 = neige ? '#e8f0fa' : chaud ? '#d99a55' : UNI.vert || '#4fae3a', sol2 = neige ? '#ffffff' : chaud ? '#c8743a' : nuit || gris ? sol1 : '#3f9a2e';
    x.fillStyle = sol1; x.beginPath(); x.ellipse(130, H, 330, 170, 0, 0, 7); x.fill(); x.fillStyle = sol2; x.beginPath(); x.ellipse(430, H + 10, 300, 130, 0, 0, 7); x.fill();
    const m = UNI.teintesVue || (chaud ? ['#f7e2ba', '#e8715a', '#ffc93a'] : gris ? ['#c84f8a', '#d9c04a', '#4f8fc8'] : ['#ffd34d', '#4fc0b0', '#f2795a']);
    m.forEach((k, i) => { const X = 60 + i * 150, Y = 250 + (i % 2) * 24, h = UNI.ville && !chaud && !neige ? 150 : 86; x.fillStyle = k; x.fillRect(X, Y + 86 - h, 104, h); x.fillStyle = neige ? '#fff' : '#a8402c'; x.beginPath(); x.moveTo(X - 12, Y + 88 - h); x.lineTo(X + 52, Y + 36 - h); x.lineTo(X + 116, Y + 88 - h); x.fill(); x.fillStyle = nuit ? '#ffd98a' : '#dff2ff'; for (let y = Y + 100 - h; y < Y + 70; y += 40) for (const d of [16, 62]) x.fillRect(X + d, y, 26, 26); });
  }), 1, 1);
};
const interieurBase = (o, mur, plancher = '#c9742e') => { if (UNI.mur) mur = UNI.mur(); const s = monde({ soleil: [-7, 17, 13], cible: [0, 2, 0], portee: 13, chaud: true }); s.add(sol(28, 24, UNI.plancher ? UNI.plancher() : planches(plancher, 3, 3), 0, 3), ...(UNI.soubassement ? [B(28, 3, .5, M(UNI.soubassement), 0, 1.5, -6.9)] : []), B(28, 13.6, .4, mur, 0, 6.8, -7), B(28, .8, .6, M('#8a4a22'), 0, .4, -6.7), B(28, .3, .5, M('#8a4a22'), 0, 12.9, -6.7)); for (const k of [-1, 1]) s.add(B(.4, 13.6, 24, mur, k * 9.6, 6.8, 3)); return s; };
const lampe = (s, x, y, z) => { const am = bille(.42, M('#fff6c8', { emissive: '#ffd76a', emissiveIntensity: 1 }), x, y, z); am.castShadow = false; s.add(cyl(.03, .03, 5, M('#222'), x, y + 2.8, z, 8), am); };
const cadreMur = (s, x, y, l, h, c, z = -6.7) => s.add(B(l + .4, h + .4, .2, M('#8a4a22'), x, y, z), B(l, h, .3, M(c), x, y, z + .05));

const LARGE_FOULE = [[-4.3, -4.8], [4.4, -5.2], [.3, -7.4], [-7.7, -6.6], [7.9, -7], [-3.7, -10.4], [4.1, -10.8], [-8.2, -12.6], [8.5, -13], [.4, -14], [-4, -16.4], [4.6, -16.8]];

export const DECORS = {
  /** La route du village, maisons des deux côtés. */
  rue() {
    const s = monde({ cible: [0, 0, -6], portee: 24, soleil: [-22, 34, 26] }); if (UNI.fond) s.add(sol(400, 160, horsVille(), -.1, -90, 1)); const rte = UNI.route ? solRoute() : UNI.pave ? UNI.pave(8) : bitume(); if (UNI.pave && !UNI.route) rte.map.repeat.set(1.6, 12.3); s.add(sol(13, 100, rte, 0, -8)); const tr = crepi(UNI.trottoir || vert('#d9d2c6'), 9, 3, 40);
    for (const k of [-1, 1]) { s.add(B(5, .35, 100, tr, k * 9, .1, -8)); const h = sol(120, 160, pre(), -.05, 0, 1); h.position.x = k * 70; s.add(h); }
    if (UNI.ligne !== null && !(UNI.pave && !UNI.route)) for (let z = 10; z > -50; z -= 5) s.add(sol(.42, 2.4, M(UNI.ligne || '#fff'), .02, z)); UNI.rue?.(s);
    rangees(s, -9); village(s, -62); for (const [x, z] of [[-13, -56], [13, -56], [-9, -57], [9.5, -57]]) met(s, buisson(1.5, x + 40), x, 0, z, 0, 1);
    for (const k of [-1, 1]) for (const z of [-7, -20, -33]) met(s, lampadaire(), k * 7.2, .2, z, 0, z < -10);
    for (const [z, y] of [[-14, 11.4], [-25, 12], [-36, 12.6]]) met(s, guirlande([-9.5, y, 0], [9.5, y + .3, 0], 15, 1.6), 0, 0, z, 0, 1);
    return { s, foule: LARGE_FOULE.map(([x, z]) => [clamp(x, -8, 8), z]) };
  },

  /** La place pavée, avec sa fontaine ; mairie et maisons au fond. */
  place(o) {
    const s = monde(); s.add(sol(90, 62, dalle(11), 0, 4)); UNI.place?.(s); s.add(sol(260, 90, UNI.ville ? horsVille() : pre(), -.05, -66, 1));
    for (let i = 0; i < 6; i++) { if (i === 2 || i === 3) continue; met(s, chez(i + 1, 10), -35 + i * 14, 0, -31, 0, 1); } village(s, -44);
    const f = new THREE.Group(), p = M('#d5cdbf', { roughness: .9 }), e = M('#5fc0f2', { roughness: .1, emissive: '#1f7fc0', emissiveIntensity: .25 }); f.add(cyl(3.4, 3.7, 1.3, p, 0, .65), cyl(3, 3, .1, e, 0, 1.3), cyl(.5, .7, 3.4, p, 0, 1.9), cyl(1.6, .6, .5, p, 0, 3.6), cyl(1.4, 1.4, .1, e, 0, 3.86), bille(.42, p, 0, 4.3)); met(s, ombre(f), -9.5, 0, -11);
    for (const [x, z] of [[-6.4, -5], [6.6, -5]]) met(s, lampadaire(), x * 1.6, 0, z); met(s, arbre(1.5, 3), 12.5, 0, -10); met(s, banc(), 9.6, 0, -5.4, -.5); met(s, arbre(1.3, 6), -16, 0, -8);
    for (const [z, y] of [[-17, 12], [-24, 12.6]]) met(s, guirlande([-15, y, 0], [15, y + .3, 0], 21, 1.8), 0, 0, z, 0, 1);
    if (o.enseigne) { const g = new THREE.Group(); g.add(enseigne(8.6, 1.7, o.enseigne)); for (const k of [-1, 1]) g.add(B(.32, 9.6, .32, M('#8a4a22'), k * 4.4, -4.2, -.1)); met(s, ombre(g), 0, 9.2, -16.5); }
    return { s, foule: LARGE_FOULE };
  },

  /** Devant la grande façade de la mairie. */
  mairie(o) {
    const s = monde({ soleil: [-16, 27, 25], cible: [0, 6, -4], portee: 21 }); s.add(sol(90, 60, dalle(11), 0, 6)); facade(s, -10, {});
    met(s, enseigne(8.4, 1.7, o.enseigne || 'MAIRIE', { fond: UNI.facade?.panneau, encre: UNI.facade?.panneau && '#fff6d8' }), 0, 9.9, -5.9); met(s, guirlande([-13, 0, 0], [13, 0, 0], 19, 1.4), 0, 14.4, -5);
    for (const k of [-1, 1]) { met(s, chez(k > 0 ? 1 : 4), k * 24, 0, -12, 0, 1); met(s, arbre(1.5, k + 3), k * 15.6, 0, -8); met(s, buisson(1.1, k + 9), k * 9, 0, -7.4); met(s, lampadaire(), k * 6.6, 0, -4.5); } s.add(sol(220, 60, UNI.ville ? horsVille() : pre(), -.05, -50, 1)); collines(s, -80);
    return { s, foule: [[-4.4, -3.6], [4.5, -3.8], [-7.8, -2.6], [8, -2.8], [-11, -4], [11.2, -4.2]], vues: { decor: { de: [-3, 9, 38], a: [0, 8, 30], vise: [0, 8, -8], fov: 44 } } };
  },

  /** Une boutique et son comptoir : le premier « autre » est derrière le comptoir. */
  boutique(o) {
    const s = monde({ soleil: [-18, 30, 24], cible: [0, 3, -2], portee: 17 }), g = new THREE.Group(), type = etal(o), bois = planches('#8a3b1e', 1, 1, 5), rayures = o.rayures || UNI.raye || (type === 'fruits' ? '#1f8a4a' : '#e3202c'), t0 = o.enseigne || 'BOUTIQUE';
    s.add(sol(80, 46, dalle(9), 0, 4), sol(220, 80, UNI.ville ? horsVille() : pre(), -.05, -56, 1));
    g.add(B(17, 10.6, 4, crepi(o.couleur || UNI.boutique || '#ffd9cf', 15, 2, 1.4), 0, 5.3, -6)); const t = B(18.4, .5, 6.6, M(AMB.neige ? '#eef3fa' : UNI.toits?.[0] || (UNI.ville ? '#4a5470' : '#e8442e')), 0, 11.9, -5.4, .1); t.rotation.x = .5; g.add(t); if (!UNI.ville) g.add(B(1.4, 3, 1.4, M('#c4492f'), 5, 13.4, -7));
    g.add(B(8, 1.7, .5, bois, 0, 9, -3.9)); const en = enseigne(7.2, 1.3, t0, { fond: UNI.facade?.panneau || '#7a2f1c', encre: '#ffe9b0' }); en.position.set(0, 9, -3.55); g.add(en);
    if (o.rideau) { const m = M('#a9b0ba', { roughness: .5 }); g.add(B(8.4, 5, .3, m, -2.4, 3.4, -3.8)); for (let i = 0; i < 12; i++) g.add(B(8.4, .08, .12, M('#7d8590'), -2.4, 1.2 + i * .4, -3.62, .02)); }
    else {
      const a = new THREE.Mesh(new THREE.BoxGeometry(12.4, .14, 3.4), store(rayures, 13)); a.position.set(-.6, 7.55, -2.5); a.rotation.x = .38; g.add(a, B(7.4, 3.5, .3, M('#ffe7a8', { emissive: '#ffb347', emissiveIntensity: .35 }), -2.6, 3.2, -3.9), B(7.8, .3, .6, bois, -2.6, 1.4, -3.8));
      g.add(B(8.4, 2.3, 1.9, planches('#b5692f', 1, 1, 4), -.4, 1.15, -.5), B(8.8, .24, 2.2, planches('#e0a05a', 1, 1, 3), -.4, 2.4, -.5));
      const r = alea(6), P = type === 'pain' ? ['#d98a35', '#f1bd6c'] : type === 'fruits' ? ['#e3202c', '#ff8a1c', '#5fb83c', '#ffd21f'] : ['#2f86e8', '#ffb21e', '#e0267a', '#1fa046'];
      if (type === 'pain') for (let i = 0; i < 7; i++) { const b = baguettePain(); b.position.set(-5.4 + i * .9, 3, -3.5); b.rotation.z = .16; g.add(b); }
      else for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) g.add(type === 'fruits' ? bille(.34, M(P[(i + j) % 4]), -5.6 + i * .95, 1.9 + j * 1.5, -3.5) : B(.62, .5 + r() * .7, .5, M(P[(i + j) % 4]), -5.6 + i * .95, 2 + j * 1.5, -3.5));
      if (type !== 'pain') g.add(B(7.2, .14, .7, bois, -2.6, 2.95, -3.5));
      for (let i = 0; i < 8; i++) { const c = i % 4, x = (i < 4 ? -4.1 : 2.1) + (c % 2) * .85, y = 2.82 + (c > 1 ? .55 : 0), m = M(P[i % P.length], { roughness: .6 }); g.add(type === 'boites' ? B(.7, .6, .7, m, x, y, -.5) : bille(type === 'pain' ? .48 : .36, m, x + (c > 1 ? .3 : 0), y, -.5, 1.1, type === 'pain' ? .7 : 1, 1)); }
    }
    g.add(B(2.6, 4.9, .4, bois, 4.9, 2.5, -3.85), B(1.7, 2.2, .5, M('#9fd6f5'), 4.9, 3.4, -3.8)); for (const x of [-9.4, 9]) { const b = buisson(1.2, x + 20); b.position.set(x, 0, -3.4); g.add(b); }
    met(s, ombre(g), 0, 0, -2.6); met(s, chez(1), 17, 0, -17, -.4, 1); met(s, chez(3), -18, 0, -18, .4, 1); met(s, arbre(1.4, 5), 12.6, 0, -9); collines(s, -80, 7);
    return { s, autres: [[.4, -4.9, 0], [-3.6, .4], [3.8, .3], [-5.4, -1]], foule: [[-6.4, -.8], [6.4, -1], [-8.6, -2.6], [8.8, -2.8]], vues: { decor: { de: [-4, 9, 27], a: [-1, 7.5, 22], vise: [0, 5.6, -5], fov: 44 }, duo: { de: [-5.4, 6, 14.5], a: [-4, 5.8, 13], vise: [.3, 4.3, -2.4], fov: 42 } }, comptoir: true };
  },

  /** Le parc : pelouse, allée, mare, balançoire. */
  parc() {
    const s = monde({ soleil: [-20, 30, 22], cible: [0, 0, -4], portee: 20 }); s.add(sol(140, 70, M(vert('#4ba52f')), -.02, -2), sol(260, 90, pre(), -.06, -70, 1)); const al = sol(5.6, 60, terre(), .02, 0); s.add(al);
    for (const k of [-1, 1]) { const h = herbe(18, 26, 9000, .85, 5 + k); h.position.set(k * 12.4, 0, -6); s.add(h); } met(s, banc(), -6, 0, -4, .5); fleurs(s, 22, 26, -2, 14);
    const eau = cyl(5, 5, .1, M(AMB.neige ? '#cfe8fa' : '#4fb4f0', { roughness: .08, emissive: '#1f7fc0', emissiveIntensity: .2 }), 0, .06, 0, 40), mare = new THREE.Group(); mare.add(eau); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; mare.add(bille(.5 + (i % 3) * .12, M('#b9b3a8'), Math.cos(a) * 5, .1, Math.sin(a) * 5, 1.2, .7, 1)); } for (let i = 0; i < 3; i++) { const c = new THREE.Group(), j = M('#ffd21f'); c.add(bille(.5, j, 0, .4, 0, 1.3, .8, 1), bille(.32, j, .5, .95, 0), B(.3, .1, .2, M('#ff8a1c'), .86, .92, 0)); c.position.set(-1.6 + i * 1.5, .1, (i % 2) * 1.4 - .4); mare.add(c); } met(s, ombre(mare), 10.5, 0, -12);
    const po = new THREE.Group(), r = M('#e3202c'); for (const x of [-3, 3]) for (const z of [-1, 1]) { const b = B(.3, 6.6, .3, r, x, 3.2, z); b.rotation.x = -z * .28; po.add(b); } po.add(B(6.6, .3, .3, r, 0, 6.4, 0)); for (const x of [-1.4, 1.4]) { po.add(B(1.3, .14, .7, M('#ffd21f'), x, 1.8, 0)); for (const d of [-.55, .55]) po.add(B(.05, 4.6, .05, M('#555'), x + d, 4.1, 0, .01)); } met(s, ombre(po), -10.5, 0, -12, .3);
    for (const [x, z, k] of [[-16, -9, 1.5], [15, -20, 1.6], [-8, -22, 1.5], [6, -24, 1.4], [19, -8, 1.3]]) met(s, arbre(k, Math.abs(x)), x, 0, z); for (let i = 0; i < 7; i++) met(s, arbre(1.7, i + 11), -45 + i * 15, 0, -44, 0, 1); for (const x of [-26, 0, 25]) met(s, chez(Math.abs(x) % 4, 10), x, 0, -52, 0, 1); collines(s, -96);
    return { s, foule: LARGE_FOULE };
  },

  /** La maison d'un personnage, vue du jardin. */
  maison(o) {
    const s = monde({ soleil: [-20, 30, 22], cible: [0, 0, -4], portee: 19 }), c = o.couleur || '#e0267a'; s.add(sol(140, 70, M(vert('#4ba52f')), -.02, -4), sol(260, 80, pre(), -.06, -78, 1)); const al = sol(18, 8, dalle(2.8), .03, 2.2); if (UNI.ville) s.add(sol(70, 40, dalle(9), .01, -4)); s.add(al, sol(3.4, 12, dalle(1.4), .025, -6));
    if (!UNI.ville) for (const k of [-1, 1]) { const hb = herbe(11, 9.5, 6500, .9, 5 + k); hb.position.set(k * 7.6, 0, -6.6); s.add(hb); }
    let m; if (UNI.chez) { m = UNI.chez(2, 9); m.scale.setScalar(1.35); } else {
      m = maison(13, 7, 8, { c: '#ffe3ee', mur: bardage('#fff1f5'), toit: c, ht: 5.2 }); m.add(B(2.6, 4.6, .3, M('#ff6a1c'), 0, 2.6, 4.05), bille(.14, M('#ffd21f'), .9, 2.5, 4.3), B(3.2, .4, .7, M(c), 0, 5.2, 4.3)); for (const x of [-4.2, 4.2]) { const w = fenetre(1.9, 2.2, c, 1); w.position.set(x, 4, 4.05); m.add(w); }
    }
    met(s, ombre(m), 0, 0, -17); met(s, chez(1, 11), 21, 0, -30, -.35, 1); met(s, chez(4, 11), -22, 0, -32, .35, 1); collines(s, -84);
    met(s, arbre(1.5, 4), 11.5, 0, -12); met(s, arbre(1.2, 7), -11.5, 0, -12); if (!UNI.ville) { fleurs(s, 24, 17, -2.6, 7.6); cloture(s, -10.4, -2.4, -2.2); cloture(s, 2.4, 10.4, -2.2); }
    const bl = new THREE.Group(); bl.add(B(.2, 2.6, .2, M('#8a4a22'), 0, 1.3, 0), B(1, .8, 1.4, M('#1f49c8'), 0, 2.9, 0, .12), B(.1, .5, .3, M('#e3202c'), .55, 3.3, .3)); met(s, ombre(bl), 5.6, 0, -1.4); if (o.enseigne) { const p = enseigne(4, 1.7, o.enseigne, { fond: '#fffdf5', encre: '#dc2430', bord: '#dc2430' }); p.add(B(.24, 3, .24, M('#8a4a22'), 0, -2, -.12)); met(s, ombre(p), -5.6, 3.6, -1.2, .12); }
    return { s, foule: [[-4.6, -.6], [4.7, -.8], [-7.6, .2], [7.8, 0]] };
  },

  /** L'estrade devant la mairie ; la foule est en bas, tournée vers la scène. */
  estrade(o) {
    const s = monde({ soleil: [-16, 27, 25], cible: [0, 6, -1], portee: 20 }), Y = -1.1; s.add(sol(90, 70, dalle(11), Y, 6)); facade(s, -6.6, { y: Y });
    for (const k of [-1, 1]) { met(s, chez(k > 0 ? 1 : 4), k * 24, Y, -11, 0, 1); met(s, arbre(1.5, k + 3), k * 16, Y, -6); s.add(B(.35, 10.6, .35, M('#8a4a22'), k * 4.35, 4.2, -1.9)); } s.add(sol(220, 60, pre(), Y - .05, -50, 1)); collines(s, -80);
    met(s, enseigne(8.4, 1.7, o.enseigne || 'GRANDE ASSEMBLÉE', { fond: UNI.facade?.panneau, encre: UNI.facade?.panneau && '#fff6d8' }), 0, 8.8, -1.7); met(s, guirlande([-12, 0, 0], [12, 0, 0], 19, 1.4), 0, 13.5, -1.2); s.add(B(14, 1.1, 6.4, planches('#c9742e', 2, 2), 0, Y / 2, 0)); met(s, guirlande([-6.8, 0, 0], [6.8, 0, 0], 17, .5), 0, -.1, 3.3);
    const P = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) P.push([(i - 2) * 3.4 + (j % 2 ? 1.1 : -.5), 7.2 + j * 3.6]);
    return { s, foule: P, public: true, solFoule: Y, vues: { decor: { de: [-3, 13, 33], a: [0, 11.5, 28], vise: [0, 3.6, 0], fov: 44 }, large: { de: [-2, 9.5, 25], a: [0, 8.8, 21.5], vise: [0, 3.6, 0], fov: 42 }, groupe: { de: [0, 5.6, 17], a: [0, 5.4, 15.4], vise: [0, 4.4, 0], fov: 42 } } };
  },

  /** Le salon ou la cuisine. */
  interieur(o) {
    const c = o.couleur || UNI.volets || '#2f8f52', s = interieurBase(o, papierPeint('#fff3d0', o.couleur || '#86cfa0', 9)); const w = fenetre(4.5, 3.8, UNI.rideaux ? null : c, 1); const mi = UNI.miroir ? -1 : 1; w.position.set(3.4 * mi, 7.4, -6.7); s.add(ombre(w)); { const q = new THREE.MeshBasicMaterial({ map: vueDehors() }); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.75), q), uv = v.geometry.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + (i > 0 ? 1 : 0)) / 2, (uv.getY(k) + (j > 0 ? 1 : 0)) / 2); v.position.set(3.4 * mi + i * 1.13, 7.4 + j * .95, -6.48); s.add(v); } } cadreMur(s, -5.9 * mi, 7.6, 2.8, 2.2, UNI.miroir ? '#ffd34d' : '#7cc4f2'); cadreMur(s, -2.6 * mi, 8.2, 1.7, 2.2, UNI.miroir ? '#9fd8b0' : '#ffb3c8'); if (UNI.rideaux) for (const k of [-1, 1]) s.add(B(1.3, 5.6, .5, M(UNI.rideaux, { roughness: .95 }), 3.4 * mi + k * 3, 6.9, -6.3, .2));
    const t = new THREE.Group(), b = planches('#b0602a', 1, 1, 4); t.add(B(5, .3, 2.6, b, 0, 2.7, 0)); for (const x of [-2.1, 2.1]) for (const z of [-.9, .9]) t.add(B(.3, 2.6, .3, M('#8a4a22'), x, 1.3, z)); t.add(cyl(.62, .42, .5, M('#fff'), -1, 3.1, 0), cyl(.55, .55, .06, M('#e8632a'), -1, 3.36, 0), cyl(.3, .26, .7, M('#2f86e8'), .7, 3.2, .3)); met(s, ombre(t), -5.2 * mi, 0, -3.6);
    const ca = new THREE.Group(), r = M(UNI.canape || '#e0267a', { roughness: .95 }); ca.add(B(5.6, 1.2, 2.4, r, 0, .9, 0, .2), B(5.6, 2.4, .8, r, 0, 2, -1, .25), B(.8, 1.9, 2.4, r, -2.8, 1.2, 0, .25), B(.8, 1.9, 2.4, r, 2.8, 1.2, 0, .25), B(1.3, 1.1, .4, M('#ffd21f'), -1.6, 2, -.4, .16)); met(s, ombre(ca), 5.2 * mi, 0, -4.6);
    const [t1, t2] = UNI.tapis || ['#2f6fe8', '#f5ead0'], ta = cyl(4.6, 4.6, .06, M(t1), 0, .03, .4, 48), tb = cyl(3.9, 3.9, .07, M(t2), 0, .035, .4, 48), tc = cyl(3.3, 3.3, .08, M(t1), 0, .04, .4, 48); s.add(ta, tb, tc); lampe(s, 0, 10.6, -1); if (o.enseigne) met(s, enseigne(5, 1.4, o.enseigne, { fond: '#fffdf5', encre: '#dc2430', bord: '#dc2430' }), 1.2, 11.2, -6.6);
    s.userData.salon = 1; return { s, ciel: false, chaud: true, foule: [[-4.2, -1.4], [4.3, -1.6], [-7, .6], [7.1, .4]], vues: { decor: { de: [-1.4, 9.5, 21], a: [0, 8.6, 18], vise: [0, 4.4, -3], fov: 46 }, large: { de: [-.6, 7, 17.5], a: [.4, 6.6, 15.5], vise: [0, 4.6, -2], fov: 46 } } };
  },

  /** Le bureau d'un patron, d'un maire, d'un directeur : le sujet est derrière son bureau. */
  bureau(o) {
    const s = interieurBase(o, papierPeint('#fff3d0', o.couleur || '#8fb8e8', 9)), g = new THREE.Group(); cadreMur(s, -6.2, 7.6, 2.6, 3.2, '#7cc4f2'); cadreMur(s, 6.2, 7.8, 2.6, 2.4, '#ffd34d');
    if (o.enseigne) met(s, enseigne(6, 1.8, o.enseigne, { fond: '#fffdf5', encre: '#17110f', bord: '#dc2430' }), 0, 10.4, -6.6);
    g.add(B(9.4, .4, 3.6, planches('#b0602a', 1, 1, 4), 0, 2.7, 2.7), B(9, 2.6, .3, planches('#9a4f22', 1, 1, 4), 0, 1.3, 4.1)); for (const x of [-4.2, 4.2]) g.add(B(.5, 2.6, 3, M('#8a4a22'), x, 1.3, 2.7)); g.add(B(3.6, 4.4, .5, M('#7a1f2a', { roughness: .6 }), 0, 4.4, -1.4, .2), B(1.1, .24, .8, M('#fff'), -2.6, 3.02, 2.8), B(1, .24, .8, M('#ffe9b0'), -2.5, 3.24, 2.8)); const te = new THREE.Group(); te.add(B(1.2, .4, .9, M('#c8352e'), 0, .2, 0, .1), B(1.5, .3, .35, M('#a3231c'), 0, .55, 0, .12)); te.position.set(2.9, 2.9, 2.7); g.add(te);
    const cf = B(3.4, 3.8, 2.6, M('#4a5874', { roughness: .4, metalness: .3 }), 7.2, 1.9, -4.6, .12), rd = new THREE.Mesh(new THREE.TorusGeometry(.6, .13, 10, 28), M('#f2c23a', { roughness: .3 })); rd.position.set(7.2, 2.1, -3.2); g.add(cf, rd); g.scale.y = .8; met(s, ombre(g)); lampe(s, 0, 11, .6);
    return { s, ciel: false, chaud: true, autres: [[-3.6, -.6], [3.7, -.8], [-5.6, 1.4], [5.8, 1.4]], foule: [[-6, -2.4], [6, -2.6], [-3.6, -3.6], [3.7, -3.8]], objet: [1.2, 2.32, 2.7], vues: { contre_plongee: { de: [3.2, 3.6, 10], a: [2.4, 3.7, 8.8], vise: [0, 4.3, 0], fov: 42 }, objet: { de: [2.6, 5.4, 10], a: [2, 5, 8.6], vise: [.8, 3.2, 1.4], fov: 40 }, decor: { de: [-1.4, 8.8, 19], a: [0, 8, 16.5], vise: [0, 4.6, -2], fov: 46 }, large: { de: [-.6, 6.6, 16.5], a: [.4, 6.2, 14.6], vise: [0, 4.6, -1], fov: 46 } } };
  },

  /** Une salle de classe. « enseigne » s'écrit au tableau. */
  classe(o) {
    const s = interieurBase(o, crepi(o.couleur || '#ffe9b8', 8, 3, 2), '#d08a45'); s.add(B(11.4, 5, .3, M('#8a4a22'), 0, 7.4, -6.7)); const l = String(o.enseigne || '2 + 2 = 4').split('\n').slice(0, 3), ta = toile(1024, 440, (x, a, b) => { x.fillStyle = '#1f6b46'; x.fillRect(0, 0, a, b); x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) x.fillRect(i * 120, 60 + (i % 3) * 90, 160, 40); x.fillStyle = '#fdfdf5'; x.textAlign = 'center'; x.textBaseline = 'middle'; l.forEach((t, i) => { x.font = `800 ${Math.min(150, 1500 / Math.max(4, t.length), 330 / l.length)}px Poppins`; x.fillText(t, a / 2, b * (i + .6) / (l.length + .2)); }); });
    const bd = M('#1f6b46'); s.add(B(10.8, 4.4, .3, [bd, bd, bd, bd, M('#fff', { map: tex(ta) }), bd], 0, 7.4, -6.6, .02), B(10.6, .14, .5, M('#8a4a22'), 0, 5, -6.4)); const w = fenetre(2.6, 3.4, '#2a62c9', 1); w.position.set(7.9, 7.4, -6.7); s.add(ombre(w)); const h = cadran(.8); h.position.set(-7.6, 9.6, -6.6); s.add(h);
    const b = planches('#c98242', 1, 1, 3), n = M('#33415e'); for (const [x, z] of [[-5.4, 1], [5.4, 1], [-5.4, -2.8], [5.4, -2.8]]) { const g = new THREE.Group(); g.add(B(3.2, .24, 1.7, b, 0, 2.5, 0)); for (const k of [-1.3, 1.3]) for (const q of [-.6, .6]) g.add(B(.16, 2.4, .16, n, k, 1.2, q)); g.add(B(1, .16, .7, M(['#e3202c', '#2f86e8'][(x > 0) * 1]), .4, 2.7, .1), B(.9, .05, .65, M('#fff'), -.7, 2.65, .2)); met(s, ombre(g), x, 0, z); } lampe(s, 0, 11.6, -1);
    return { s, ciel: false, chaud: true, foule: [[-5.4, -.4], [5.4, -.4], [-5.4, -4.4], [5.4, -4.4]], vues: { decor: { de: [-1.4, 9.5, 21], a: [0, 8.6, 18], vise: [0, 4.8, -3], fov: 46 }, large: { de: [-.6, 7, 17.5], a: [.4, 6.6, 15.5], vise: [0, 4.8, -2], fov: 46 } } };
  },

  /** L'entrée du village : muraille, porte ouverte, village derrière. */
  entree(o) {
    const s = monde({ soleil: [-24, 34, 26], cible: [0, 4, -3], portee: 32 }), Z = -8, g = new THREE.Group(), p = pierre(3, 1.4), q = pierre(1, 2.2), tp = p; s.add(sol(200, 54, M(vert('#c9a24e')), -.04, Z + 26), sol(8.5, 54, terre(), .02, Z + 26));
    for (const c of [-1, 1]) { g.add(B(26, 9, 2.6, p, c * 20, 4.5, 0)); for (let i = 0; i < 9; i++) g.add(B(1.5, 1.4, 2.6, q, c * (8.6 + i * 2.9), 9.6, 0)); g.add(B(4.6, 13.5, 4.6, q, c * 6, 6.75, .3)); for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) g.add(B(1.3, 1.3, 1.3, q, c * 6 + a, 14, .3 + b)); const k = new THREE.Mesh(new THREE.ConeGeometry(2.7, 4.4, 4), M('#ff5a1c')); k.rotation.y = Math.PI / 4; k.position.set(c * 6, 16.4, .3); g.add(k); const v = B(.35, 8, 3.4, planches('#8a4a22', 1, 1), c * 3.6, 4, 3.2); v.rotation.y = c * .35; g.add(v); }
    g.add(B(7.6, 4.2, 3.2, tp, 0, 10.8, 0)); met(s, ombre(g), 0, 0, Z); met(s, enseigne(6.6, 1.5, o.enseigne || 'BIENVENUE', { fond: '#0f7a3c', encre: '#fff', bord: '#e9fff0' }), 0, 10.4, Z + 1.8);
    for (const c of [-1, 1]) { const h = herbe(42, 40, 9500, 1.1, 10 + c, .115, .62); h.position.set(c * 26, 0, Z + 21); s.add(h); }
    s.add(sol(9, 62, bitume(), .01, Z - 32, 1), sol(260, 130, pre(), -.02, Z - 66, 1)); for (let z = -4; z > -56; z -= 5) s.add(sol(.42, 2.4, M('#fff'), .04, Z + z, 1)); for (const c of [-1, 1]) for (const z of [-6, -18]) met(s, lampadaire(), c * 5.4, 0, Z + z, 0, 1);
    met(s, guirlande([-6, 0, 0], [6, 0, 0], 11, 1), 0, 9.2, Z - 12, 0, 1); rangees(s, Z - 16); for (let i = 0; i < 8; i++) met(s, chez(i + 2), -42 + i * 12, 0, Z - 58 - (i % 2) * 8, 0, 1); const m = petiteMairie(); m.scale.setScalar(1.5); met(s, m, 4, 4, Z - 78, 0, 1); met(s, eglise(), -15, 3, Z - 74, 0, 1); collines(s, Z - 124, 11); for (let i = 0; i < 10; i++) met(s, arbre(1.3, i), -44 + i * 9.7, 0, Z - 48, 0, 1);
    return { s, foule: [[-4.6, -3], [4.7, -3.2], [-8, -1.6], [8.2, -1.8]], vues: { decor: { de: [-1.5, 23, 46], a: [0, 20.5, 37], vise: [.4, 10.5, Z], fov: 48 } } };
  },
};

// ---------- objets : posés au sol à côté du sujet, ou tenus à deux mains (action « porte ») ----------
// Origine : le bas de l'objet. « centre » : hauteur du milieu, pour bien le tenir.
const or = () => M('#ffcb2e', { roughness: .3, emissive: '#c98200', emissiveIntensity: .3 });
const lignes = (t, h = 260, c = '#17110f') => { const l = String(t || '').split('\n').slice(0, 3), n = Math.max(4, ...l.map(x => x.length)); return l.map((x, i) => [x, Math.min(h, 1450 / n), i ? '#dc2430' : c]); };
const G = (...m) => { const g = new THREE.Group(); g.add(...m); return ombre(g); };
export const OBJETS = {
  panneau: o => { const p = pancarte(4.4, 3.1, lignes(o.texte || '!', 250), { bord: o.couleur || '#dc2430' }); p.position.y = 4.6; return G(p, B(.32, 4, .32, M('#8a4a22'), 0, 1.7, -.2)); },
  trophee: () => { const m = or(), c = cyl(1, .42, 1.4, m, 0, 2.4), a = [-1, 1].map(k => { const t = new THREE.Mesh(new THREE.TorusGeometry(.45, .11, 10, 24), m); t.position.set(k * 1.05, 2.5, 0); return t; }); return G(B(1.5, .6, 1.5, M('#33343d'), 0, .3, 0), cyl(.2, .35, 1.1, m, 0, 1.15), c, ...a, bille(.4, m, 0, 3.1, 0, 2.2, .3, 2.2)); },
  pieces: () => { const g = new THREE.Group(), r = alea(12); for (let i = 0; i < 7; i++) { const n = 5 + Math.floor(r() * 9); for (let k = 0; k < n; k++) { const p = piece(.5, .16); p.position.set((i % 4 - 1.5) * 1.1 + (r() - .5) * .08, .1 + k * .17, (i > 3 ? -1 : 0) + (r() - .5) * .08); g.add(p); } } return ombre(g); },
  lingots: () => { const m = or(); return G(...[[0, 0], [1.25, 0], [-1.25, 0], [.62, 1], [-.62, 1], [0, 2]].map(([x, y]) => B(1.15, .55, 2, m, x, .28 + y * .57, 0, .1))); },
  lettre: o => { const e = B(2.2, 1.5, .1, M('#fffdf5'), 0, .75, 0), a = [-1, 1].map(k => { const b = B(1.3, .05, .04, M('#c9c2b2'), k * .55, 1.05, .07, .01); b.rotation.z = k * .55; return b; }); return G(e, ...a, bille(.22, M(o.couleur || '#dc2430'), 0, .72, .08, 1, 1, .4)); },
  sacoche: o => { const c = M(o.couleur || '#8a4a22'); return G(B(2.4, 1.7, .9, c, 0, .85, 0, .2), B(2.5, .8, 1, M('#6a3218'), 0, 1.4, 0, .16), B(.4, .4, .12, or(), 0, 1.05, .52), B(.9, .18, .2, M('#6a3218'), 0, 2, 0, .08)); },
  valise: o => { const c = M(o.couleur || '#e3202c'); return G(B(2.6, 1.9, .9, c, 0, .95, 0, .14), B(.18, 1.94, .94, M('#fff4dc'), -.7, .95, 0), B(.18, 1.94, .94, M('#fff4dc'), .7, .95, 0), B(1, .16, .2, M('#6a3218'), 0, 2.1, 0, .07)); },
  pupitre: o => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(.62, .14, 12, 32), M('#f2b632', { roughness: .4 })), d = cyl(.56, .56, .1, M('#1f49c8'), 0, 1.6, .95); d.rotation.x = Math.PI / 2; t.position.set(0, 1.6, .98); g.add(B(3, 3.1, 1.8, briques('#a34f22', 1, 1.1), 0, 1.55, 0), B(3.4, .25, 2.2, M('#6a2a14'), 0, 3.15, 0), t, d, bille(.22, M('#16171c'), .9, 4.35, .3), B(.08, 1.1, .08, M('#16171c'), .9, 3.75, .2)); if (o.texte) { const e = enseigne(2.5, .7, o.texte); e.position.set(0, 2.6, .95); g.add(e); } return ombre(g); },
  horloge: o => { const h = cadran(1.5); h.position.y = 6; const g = G(cyl(.16, .24, 4.6, M('#1a1c26'), 0, 2.3), cyl(.6, .75, .3, M('#1a1c26'), 0, .15), h); if (o.texte) { const e = enseigne(2.6, .8, o.texte, { fond: '#fffdf5', encre: '#dc2430', bord: '#dc2430' }); e.position.set(0, 3.9, .3); g.add(e); } g.userData.aiguilles = h.userData.aiguilles; return g; },
  cadeau: o => { const r = M('#ffd21f'); return G(B(2, 1.7, 2, M(o.couleur || '#e3202c'), 0, .85, 0, .08), B(2.16, .4, 2.16, M(o.couleur || '#e3202c'), 0, 1.8, 0, .08), B(.36, 2.04, 2.2, r, 0, 1.03, 0), B(2.2, 2.04, .36, r, 0, 1.03, 0), bille(.36, r, -.36, 2.3, 0, 1.2, .8, .7), bille(.36, r, .36, 2.3, 0, 1.2, .8, .7)); },
  gateau: o => G(B(2.4, 1.8, 2.4, M('#fff'), 0, .9, 0), cyl(1.1, 1.1, .8, M(o.couleur || '#f4d9b8'), 0, 2.2), cyl(1.16, 1.16, .24, M('#ff7fb0'), 0, 2.66), cyl(.7, .7, .6, M(o.couleur || '#f4d9b8'), 0, 3), cyl(.76, .76, .2, M('#ff7fb0'), 0, 3.36), ...[0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.257, x = Math.cos(a) * .48, z = Math.sin(a) * .48; return [cyl(.05, .05, .5, M('#2f86e8'), x, 3.7, z, 8), bille(.09, M('#ffd21f', { emissive: '#ff9a1c', emissiveIntensity: 1 }), x, 4.02, z, 1, 1.5, 1)]; })),
  baguette: () => { const b = baguettePain(); b.position.y = 1.6; const g = new THREE.Group(); g.add(b); return g; },
  tirelire: () => { const t = tirelire(); t.position.y = .65; const g = new THREE.Group(); g.add(t); return g; },
  ardoise: o => { const b = M('#a8683a'), p = pancarte(3, 2.4, lignes(o.texte || '?', 330), { bord: o.couleur || '#a8683a' }); p.position.y = 1.2; return G(p, ...[-1, 1].map(k => B(.16, 2.6, .24, b, k * 1.5, 1.2, 0)), B(3.1, .16, .24, b, 0, 0, 0), B(3.1, .16, .24, b, 0, 2.4, 0)); },
  telephone: o => G(B(1.2, 2.2, .2, M('#16171c', { roughness: .3 }), 0, 1.1, 0, .12), B(1, 1.8, .06, M(o.couleur || '#4fb4f2', { emissive: o.couleur || '#2f86e8', emissiveIntensity: .5 }), 0, 1.14, .1, .04)),
  billets: () => { const v = M('#4fae6a'), g = new THREE.Group(), r = alea(7); for (let i = 0; i < 12; i++) { const b = B(2, .2, 1, v, (i % 3 - 1) * 2.15, .1 + Math.floor(i / 3) * .22, 0, .03); b.rotation.y = (r() - .5) * .12; g.add(b); const c = B(.4, .22, 1.02, M('#fff4dc'), b.position.x, b.position.y, 0, .02); c.rotation.y = b.rotation.y; g.add(c); } return ombre(g); },
  ballon: () => { const g = new THREE.Group(), n = M('#17171c'); g.add(bille(.8, M('#fff'), 0, .8, 0)); for (const [x, y, z] of [[0, 0, 1], [.85, .2, .45], [-.85, .2, .45], [0, .88, .45], [.5, -.75, .4], [-.5, -.75, .4]]) { const p = cyl(.26, .26, .06, n, x * .77, .8 + y * .77, z * .77, 5); p.lookAt(x * 9, .8 + y * 9, z * 9); p.rotateX(Math.PI / 2); g.add(p); } return ombre(g); },
  peluche: o => { const c = M(o.couleur || '#d9d2c4', { roughness: 1 }), n = M('#17110f'); return G(bille(.62, c, 0, .7, 0, 1, 1.05, .85), bille(.55, c, 0, 1.7, .05), bille(.2, c, -.24, 2.6, 0, .8, 2.8, .5), bille(.2, c, .26, 2.6, 0, .8, 2.8, .5), bille(.07, n, -.2, 1.8, .52), bille(.07, n, .2, 1.8, .52), bille(.08, M('#ff8fb0'), 0, 1.64, .58), bille(.24, c, -.55, .95, .3), bille(.24, c, .55, .95, .3), bille(.27, c, -.34, .2, .4), bille(.27, c, .34, .2, .4)); },
};
