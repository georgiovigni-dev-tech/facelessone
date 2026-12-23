// village.js : la boîte à outils du format « Histoire en blocs » (personnages, matières, maisons, ciel).
// Règle du style, relevée sur la référence 13224c07 : formes simples, imprimés dessinés, couleurs franches,
// grand ciel bleu à gros nuages, soleil chaud, fond flou. Ne rien ajouter qui ne soit pas dans la référence.
// Hauteur d'un habitant : 5,3 ; pieds à y = 0 ; il regarde vers +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const lisse = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ressort = (t, a, d = .45) => { const k = clamp((t - a) / d); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); };
export const alea = g => () => { g = (g * 16807 + 11) % 2147483647; return (g & 0xffffff) / 0xffffff; };

export function toile(l, h, f) { const c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); return c; }
/** Ambiance en cours de construction : lue par les matières (vitres allumées la nuit, toits blancs sous la neige). */
export const AMB = { nuit: false, soir: false, neige: false };
/** Monde de la vidéo (village-univers.js) : lu par les constructeurs. Vide = le village de la référence 13224c07. */
export const UNI = {};
export const vert = c => (AMB.neige ? '#eef4fb' : UNI.vert || c);
export const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .78, metalness: 0, ...o });
const grain = (x, l, h, n, a, r) => { for (let i = 0; i < n; i++) { x.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; const s = 1 + r() * 2.4; x.fillRect(r() * l, r() * h, s, s); } };
export const B = (l, h, p, m, x = 0, y = 0, z = 0, r = .04) => { const o = new THREE.Mesh(new RoundedBoxGeometry(l, h, p, 3, Math.min(r, l / 2.01, h / 2.01, p / 2.01)), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const ombre = g => { g.traverse(o => { if (o.isMesh && !o.userData.sans) o.castShadow = o.receiveShadow = true; }); return g; };

// --- tissu imprimé : bords assombris, plis, coutures
const MEM = {};
export function tissu(c, motif, c2 = '#fff', g = 1, devant = true) {
  g = g % 3 + 1; const cle = [c, motif, c2, g, devant].join(); if (MEM[cle]) return MEM[cle];
  const r = alea(g * 97 + 3);
  return MEM[cle] = tex(toile(512, 512, (x, l, h) => {
    x.fillStyle = c; x.fillRect(0, 0, l, h);
    if (motif === 'carreaux') { x.fillStyle = c2; for (const [a, k] of [[.55, 46], [.95, 12]]) { x.globalAlpha = a; for (let i = 0; i < 5; i++) { const p = 40 + i * 104 + (k < 20 ? 60 : 0); x.fillRect(p, 0, k, h); x.fillRect(0, p, l, k); } } x.globalAlpha = 1; }
    if (motif === 'rayures') { x.fillStyle = c2; for (let i = 0; i < 6; i++) x.fillRect(0, 34 + i * 86, l, 40); }
    if (motif === 'fleurs') for (let i = 0; i < 20; i++) { const X = 40 + r() * 432, Y = 40 + r() * 432, s = 13 + r() * 6; x.fillStyle = [c2, '#ffd34d', '#ff9ec0'][i % 3]; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(X + Math.cos(k * 1.257) * s, Y + Math.sin(k * 1.257) * s, s * .72, 0, 7); x.fill(); } x.fillStyle = '#e07a1f'; x.beginPath(); x.arc(X, Y, s * .55, 0, 7); x.fill(); }
    if (motif === 'etoile' && devant) { x.fillStyle = c2; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 48 : 116; x.lineTo(256 + Math.cos(a) * R, 235 + Math.sin(a) * R); } x.fill(); }
    if (motif === 'echarpe' && devant) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(175, 0); x.lineTo(337, 0); x.lineTo(256, 230); x.fill(); x.fillStyle = '#7a3fb0'; x.beginPath(); x.moveTo(234, 0); x.lineTo(278, 0); x.lineTo(286, 120); x.lineTo(256, 190); x.lineTo(226, 120); x.fill(); x.save(); x.translate(256, 256); x.rotate(.78); for (const [k, a] of [['#dc2430', -66], ['#fff', -22], ['#1f3fa8', 22]]) { x.fillStyle = k; x.fillRect(-420, a, 840, 45); } x.restore(); }
    if (motif === 'salopette') { x.fillStyle = c2; if (devant) x.fillRect(130, 150, 252, 362); x.fillRect(0, 400, l, 112); x.fillRect(120, 0, 52, 200); x.fillRect(340, 0, 52, 200); x.fillStyle = '#f2c23a'; for (const X of [146, 366]) { x.beginPath(); x.arc(X, 178, 17, 0, 7); x.fill(); } }
    if (motif === 'police' && devant) { x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 6; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.stroke(); x.fillStyle = '#f2c23a'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(280, 90 + i * 105, 12, 0, 7); x.fill(); } x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 18 : 42; x.lineTo(385 + Math.cos(a) * R, 130 + Math.sin(a) * R); } x.fill(); x.fillStyle = '#15161c'; x.fillRect(0, 440, l, 72); x.fillStyle = '#f2c23a'; x.fillRect(222, 448, 68, 56); }
    if (['costume', 'veste'].includes(motif) && devant) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(170, 0); x.lineTo(342, 0); x.lineTo(256, 250); x.fill();
      if (motif === 'costume') { x.fillStyle = c2; x.beginPath(); x.moveTo(232, 0); x.lineTo(280, 0); x.lineTo(290, 140); x.lineTo(256, 215); x.lineTo(222, 140); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,.18)'; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(256 + k * 88, 0); x.lineTo(256 + k * 140, 0); x.lineTo(256 + k * 120, 130); x.lineTo(256, 262); x.fill(); }
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 5; x.beginPath(); x.moveTo(256, 255); x.lineTo(256, 512); x.stroke(); x.fillStyle = 'rgba(0,0,0,.6)'; for (const Y of [310, 390]) for (const X of motif === 'veste' ? [205, 307] : [280]) { x.beginPath(); x.arc(X, Y, 12, 0, 7); x.fill(); } }
    if (motif === 'capuche' && devant) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round'; for (const X of [222, 290]) { x.beginPath(); x.moveTo(X, 20); x.lineTo(X - 4, 150); x.stroke(); } x.fillStyle = 'rgba(0,0,20,.16)'; x.beginPath(); x.moveTo(170, 330); x.lineTo(342, 330); x.lineTo(385, 455); x.lineTo(127, 455); x.fill(); }
    if (motif === 'tablier') { x.fillStyle = c2; if (devant) { x.fillRect(110, 120, 292, 392); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 5; x.strokeRect(170, 330, 172, 110); } x.fillRect(0, 330, l, 34); }
    // plis et bords
    x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const b = r() > .5 ? 1 : 0, Y = 250 + r() * 240, X = b ? 512 : 0, s = b ? -1 : 1; x.strokeStyle = `rgba(0,0,0,${.05 + r() * .09})`; x.lineWidth = 3 + r() * 7; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + s * (60 + r() * 60), Y + 10, X + s * (110 + r() * 80), Y + 50 + r() * 50); x.stroke(); }
    const bas = x.createLinearGradient(0, 0, 0, h); bas.addColorStop(0, 'rgba(255,255,255,.10)'); bas.addColorStop(.35, 'rgba(255,255,255,0)'); bas.addColorStop(.75, 'rgba(0,0,0,0)'); bas.addColorStop(1, 'rgba(0,0,20,.30)'); x.fillStyle = bas; x.fillRect(0, 0, l, h);
    for (const [a, b2] of [[0, 46], [l, l - 46]]) { const d = x.createLinearGradient(a, 0, b2, 0); d.addColorStop(0, 'rgba(0,0,20,.20)'); d.addColorStop(1, 'rgba(0,0,20,0)'); x.fillStyle = d; x.fillRect(0, 0, l, h); }
    grain(x, l, h, 2600, .035, r);
  }));
}
// --- visage : deux yeux noirs, un trait de bouche
function visage(peau, { yeux = 'ouverts', bouche = 'sourire', moustache, sourcils = 0, couleur = '#2a1a12', barbe, rides, joues, goutte, lunettes, fin, iris = '#4a8f2f' } = {}) {
  const Q = fin ? 2 : 1; return tex(toile(1024 * Q, 512 * Q, x => { const l = 1024, h = 512; x.scale(Q, Q);
    x.fillStyle = peau; x.fillRect(0, 0, l, h); const d = x.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,.08)'); d.addColorStop(.6, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(90,20,0,.28)'); x.fillStyle = d; x.fillRect(0, 0, l, h);
    { const r = alea(77); grain(x, l, h, 5200, .02, r); }
    const X = 512, ink = '#17110f'; if (joues) { x.fillStyle = 'rgba(255,90,110,.42)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(X + s * 112, 292, 25, 16, 0, 0, 7); x.fill(); } } x.lineCap = 'round'; x.strokeStyle = x.fillStyle = ink;
    for (const s of [-1, 1]) {
      const ex = X + s * 62, ey = 246;
      if (yeux === 'coeur') { x.fillStyle = '#ff2f55'; x.beginPath(); x.moveTo(ex, ey + 30); x.bezierCurveTo(ex - 56, ey - 10, ex - 26, ey - 46, ex, ey - 16); x.bezierCurveTo(ex + 26, ey - 46, ex + 56, ey - 10, ex, ey + 30); x.fill(); x.fillStyle = ink; }
      else if (yeux === 'serres') { x.lineWidth = 11; x.beginPath(); x.moveTo(ex + s * 28, ey - 22); x.lineTo(ex - s * 22, ey); x.lineTo(ex + s * 28, ey + 22); x.stroke(); }
      else if (yeux === 'dort') { x.lineWidth = 9; x.beginPath(); x.arc(ex, ey - 8, 24, Math.PI * .14, Math.PI * .86); x.stroke(); }
      else if (yeux === 'rieurs') { x.lineWidth = 9; x.beginPath(); x.arc(ex, ey + 12, 24, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); }
      else {
        if (yeux === 'surpris') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, 34, 42, 0, 0, 7); x.fill(); x.lineWidth = 5; x.stroke(); x.fillStyle = ink; x.beginPath(); x.ellipse(ex, ey + 2, 13, 17, 0, 0, 7); x.fill(); }
        else if (UNI.yeux === 'grands' || UNI.yeux === 'blancs') { const q = UNI.yeux === 'grands' ? 1 : .72; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, 38 * q, 44 * q, 0, 0, 7); x.fill(); x.lineWidth = 4; x.stroke(); x.fillStyle = ink; x.beginPath(); x.ellipse(ex - s * 5 * q, ey + 2, 17 * q, 24 * q, 0, 0, 7); x.fill(); }
        else if (UNI.yeux === 'iris') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, 30, 32, 0, 0, 7); x.fill(); x.lineWidth = 7; x.beginPath(); x.arc(ex, ey, 31, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.fillStyle = iris; x.beginPath(); x.arc(ex, ey + 2, 22, 0, 7); x.fill(); x.fillStyle = ink; x.beginPath(); x.arc(ex, ey + 2, 11, 0, 7); x.fill(); }
        else { x.beginPath(); x.ellipse(ex, ey - 2, 19, 33, 0, 0, 7); x.fill(); }
        x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex - 5, ey - 14, 7, 9, 0, 0, 7); x.fill(); x.fillStyle = ink;
      }
      if (sourcils) { x.strokeStyle = couleur; x.lineWidth = 13; x.beginPath(); x.moveTo(ex - s * 26, ey - 46 + sourcils * 11); x.lineTo(ex + s * 30, ey - 50 - sourcils * 8); x.stroke(); x.strokeStyle = ink; }
    }
    if (rides) { x.strokeStyle = 'rgba(120,60,30,.35)'; x.lineWidth = 5; for (const y of [140, 160]) { x.beginPath(); x.moveTo(X - 60, y); x.quadraticCurveTo(X, y - 10, X + 60, y); x.stroke(); } x.strokeStyle = ink; }
    if (barbe) { x.fillStyle = couleur; x.beginPath(); x.moveTo(X - 190, 235); x.quadraticCurveTo(X - 120, 300, X, 288); x.quadraticCurveTo(X + 120, 300, X + 190, 235); x.lineTo(X + 190, h); x.lineTo(X - 190, h); x.fill(); }
    if (moustache) { x.fillStyle = couleur; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X, 292); x.quadraticCurveTo(X + s * 40, 268, X + s * 78, 306); x.quadraticCurveTo(X + s * 38, 318, X, 306); x.fill(); } }
    if (lunettes) { x.strokeStyle = '#1a1a22'; x.lineWidth = 11; for (const s of [-1, 1]) { x.fillStyle = 'rgba(200,235,255,.22)'; x.beginPath(); x.roundRect(X + s * 62 - 46, 186, 92, 90, 30); x.fill(); x.stroke(); x.beginPath(); x.moveTo(X + s * 108, 222); x.lineTo(X + s * 250, 212); x.stroke(); } x.beginPath(); x.moveTo(X - 16, 226); x.lineTo(X + 16, 226); x.stroke(); x.strokeStyle = ink; }
    const by = moustache ? 342 : 322; x.strokeStyle = barbe ? '#fff' : ink;
    if (bouche === 'rire') { x.fillStyle = '#5c1016'; x.beginPath(); x.moveTo(X - 46, by - 6); x.quadraticCurveTo(X, by + 4, X + 46, by - 6); x.quadraticCurveTo(X + 34, by + 48, X, by + 48); x.quadraticCurveTo(X - 34, by + 48, X - 46, by - 6); x.fill(); x.fillStyle = '#fff'; x.fillRect(X - 34, by - 1, 68, 10); x.fillStyle = '#f0707c'; x.beginPath(); x.ellipse(X, by + 38, 20, 9, 0, 0, 7); x.fill(); }
    else if (bouche === 'crie') { x.fillStyle = '#5c1016'; x.beginPath(); x.ellipse(X, by + 26, 42, 38, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(X - 30, by - 6, 60, 13); x.fillStyle = '#f0707c'; x.beginPath(); x.ellipse(X, by + 48, 24, 13, 0, 0, 7); x.fill(); }
    else if (bouche === 'vague') { x.lineWidth = 9; x.beginPath(); x.moveTo(X - 46, by + 14); x.bezierCurveTo(X - 26, by - 14, X - 12, by + 34, X + 6, by + 8); x.bezierCurveTo(X + 20, by - 8, X + 30, by + 26, X + 46, by + 10); x.stroke(); }
    else if (bouche === 'triste') { x.lineWidth = 9; x.beginPath(); x.moveTo(X - 38, by + 22); x.quadraticCurveTo(X, by - 12, X + 38, by + 22); x.stroke(); }
    else if (bouche === 'o') { x.fillStyle = '#5c1016'; x.beginPath(); x.ellipse(X, by + 16, 19, 25, 0, 0, 7); x.fill(); }
    else if (bouche === 'fache') { x.fillStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.roundRect(X - 40, by - 6, 80, 30, 9); x.fill(); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(X - 40, by + 9); x.lineTo(X + 40, by + 9); for (const k of [-20, 0, 20]) { x.moveTo(X + k, by - 6); x.lineTo(X + k, by + 24); } x.stroke(); }
    else if (bouche === 'malin') { x.lineWidth = 9; x.beginPath(); x.moveTo(X - 34, by + 10); x.quadraticCurveTo(X + 14, by + 20, X + 44, by - 12); x.stroke(); }
    else { x.lineWidth = 9; x.beginPath(); const c = bouche === 'droite' ? 0 : 1; x.moveTo(X - 42, by - c * 6); x.quadraticCurveTo(X, by + c * 26, X + 42, by - c * 6); x.stroke(); }
    if (goutte === 2) for (const s of [-1, 1]) { x.fillStyle = '#35a4f2'; x.beginPath(); x.ellipse(X + s * 84, 312, 13, 46, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(X + s * 88, 296, 4, 16, 0, 0, 7); x.fill(); }
    else if (goutte) { x.fillStyle = '#4fb4f2'; for (const [a, b, k] of [[X + 128, 150, 1], [X - 134, 196, .7]]) { x.beginPath(); x.moveTo(a, b - 26 * k); x.quadraticCurveTo(a + 19 * k, b + 6 * k, a, b + 14 * k); x.quadraticCurveTo(a - 19 * k, b + 6 * k, a, b - 26 * k); x.fill(); x.fillStyle = '#4fb4f2'; } }
  }));
}
const tourner = b => {
  const p = [], R = .66, H = .61; p.push(new THREE.Vector2(0, -H));
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + i / 7 * Math.PI / 2; p.push(new THREE.Vector2(R - b + Math.cos(a) * b, -H + b + Math.sin(a) * b)); }
  for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; p.push(new THREE.Vector2(R - b + Math.cos(a) * b, H - b + Math.sin(a) * b)); }
  p.push(new THREE.Vector2(0, H)); const g = new THREE.LatheGeometry(p, 48, Math.PI, Math.PI * 2), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) + H) / (2 * H)); return g;
};
const TETE = tourner(.22); let RONDE;
const meche = (c, g = 1) => { const r = alea(g * 31 + 7); return M('#fff', { roughness: .62, side: THREE.DoubleSide, map: tex(toile(256, 256, (x, l, h) => { x.fillStyle = c; x.fillRect(0, 0, l, h); for (let i = 0; i < 90; i++) { x.strokeStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)'; x.lineWidth = 1 + r() * 4; const X = r() * l; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + 10, 80, X - 10, 160, X + 6, h); x.stroke(); } })) }); };
const boule = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; return o; };
// calotte de cheveux : enveloppe la tête, coupée devant au-dessus des yeux
function calotte(m, bas = .02, nuque = -.42, gr = 1.07) {
  const g = new THREE.Group(), R = .66 * gr;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 18, 0, 7, 0, Math.PI / 2), m); dome.scale.y = .66; dome.position.y = .3; g.add(dome);
  const tour = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .3 - bas, 40, 1, true, -.95, 1.9), m); tour.position.y = (.3 + bas) / 2; g.add(tour);
  const ar = new THREE.Mesh(new THREE.CylinderGeometry(R, R * .97, .3 - nuque, 40, 1, true, .95, Math.PI * 2 - 1.9), m); ar.position.y = (.3 + nuque) / 2; g.add(ar); return g;
}
function coiffe(type, c, g) {
  const G = new THREE.Group(), m = meche(c, g), r = alea(g * 53 + 1);
  if (type === 'court') G.add(calotte(m, .24, -.2));
  if (type === 'boules') { G.add(calotte(m, .3, -.2, 1.1)); for (let i = 0; i < 8; i++) { const a = -.95 + i * .27; G.add(boule(.13, m, Math.sin(a) * .73, .33 - (i % 2) * .03, Math.cos(a) * .73)); } }
  if (type === 'couettes') { G.add(calotte(m, .2, -.32, 1.08)); const e = M('#ffd21f', { roughness: .4 }); for (const s of [-1, 1]) { G.add(boule(.4, m, s * .78, .66, -.05), boule(.17, e, s * .56, .48, .06)); for (let i = 0; i < 9; i++) { const a = i * .7; G.add(boule(.17, m, s * .78 + Math.cos(a) * .3, .66 + Math.sin(a) * .3, .1)); } } }
  if (type === 'long') { G.add(calotte(m, .25, -.35, 1.08)); G.add(B(1.3, 1.25, .34, m, 0, -.3, -.55, .16)); for (const s of [-1, 1]) G.add(B(.2, .95, .55, m, s * .7, -.15, -.12, .09)); }
  if (type === 'mamie') { G.add(calotte(m, .28, -.38, 1.08)); for (let i = 0; i < 9; i++) { const a = -1 + i * .25; G.add(boule(.13, m, Math.sin(a) * .74, .31, Math.cos(a) * .74)); } G.add(boule(.3, m, 0, .82, -.12, 1.1, .8, 1.1)); }
  if (type === 'afro') for (let i = 0; i < 70; i++) { const u = i / 70, ph = Math.acos(1 - u * 1.18), a = i * 2.4, y = Math.cos(ph) * .62 + .28, z = Math.sin(ph) * Math.cos(a) * .72; if (z > .3 && y < .38) continue; G.add(boule(.2 + r() * .05, m, Math.sin(ph) * Math.sin(a) * .72, y, z)); }
  if (type === 'epis') { G.add(calotte(m, .2, -.15)); for (let i = 0; i < 16; i++) { const a = i * 2.4, R = .1 + (i % 4) * .15, o = new THREE.Mesh(new THREE.ConeGeometry(.15, .42, 8), m); o.position.set(Math.sin(a) * R, .82 - R * .32, Math.cos(a) * R); o.rotation.set(Math.cos(a) * R * 1.1, 0, -Math.sin(a) * R * 1.1); G.add(o); } }
  if (type === 'chauve') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) G.add(boule(.15, m, s * .64, .02 - (i % 2) * .16, -.08 - i * .12));
  if (type === 'chignon') { G.add(calotte(m, .25, -.3)); G.add(boule(.26, m, 0, .92, -.05)); }
  return G;
}
function chapeau(type, c) {
  const G = new THREE.Group(), m = M('#fff', { map: tissu(c, null, '#fff', 4) });
  if (type === 'beret') { G.add(boule(.82, m, 0, .5, 0, 1, .42, 1)); G.add(boule(.07, m, 0, .87, 0)); const b = new THREE.Mesh(new THREE.TorusGeometry(.68, .07, 10, 40), m); b.rotation.x = Math.PI / 2; b.position.y = .3; G.add(b); }
  if (type === 'casquette') { const d = new THREE.Mesh(new THREE.SphereGeometry(.78, 32, 16, 0, 7, 0, Math.PI / 2), m); d.scale.y = .72; d.position.y = .28; G.add(d); G.add(B(.98, .08, .56, m, 0, .3, .8, .04)); }
  if (type === 'paille') { const p = M('#e6bd62', { roughness: .95 }); const a = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .07, 40), p); a.position.y = .4; const b = new THREE.Mesh(new THREE.CylinderGeometry(.58, .68, .5, 32), p); b.position.y = .66; const r = new THREE.Mesh(new THREE.CylinderGeometry(.69, .7, .14, 32), M('#c8352e')); r.position.y = .5; G.add(a, b, r); }
  if (type === 'toque') { const w = M('#fbfbf7', { roughness: .95 }), b = new THREE.Mesh(new THREE.CylinderGeometry(.68, .68, .5, 32), w); b.position.y = .55; G.add(b, boule(.5, w, 0, 1.15, 0)); for (let i = 0; i < 7; i++) G.add(boule(.42, w, Math.cos(i * .9) * .48, 1.05, Math.sin(i * .9) * .48)); }
  if (type === 'bonnet') { const d = new THREE.Mesh(new THREE.SphereGeometry(.76, 32, 16, 0, 7, 0, Math.PI / 2), m); d.scale.y = .95; d.position.y = .3; const b = new THREE.Mesh(new THREE.TorusGeometry(.7, .13, 12, 40), M('#fff', { map: tissu('#f5f0e6', null, '#fff', 5) })); b.rotation.x = Math.PI / 2; b.position.y = .34; G.add(d, b, boule(.24, M('#f5f0e6', { roughness: 1 }), 0, 1.12, 0)); }
  if (type === 'haut-de-forme') { const n = M(c, { roughness: .45 }), a = new THREE.Mesh(new THREE.CylinderGeometry(.66, .6, 1.05, 36), n), b = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .07, 40), n), l = new THREE.Mesh(new THREE.CylinderGeometry(.63, .625, .2, 36), M('#c8352e')); a.position.y = 1; b.position.y = .48; l.position.y = .62; G.add(a, b, l); }
  if (type === 'couronne') { const o = M('#f2b91e', { roughness: .3 }), a = new THREE.Mesh(new THREE.CylinderGeometry(.68, .64, .34, 36, 1, true), M('#f2b91e', { roughness: .3, side: THREE.DoubleSide })); a.position.y = .62; G.add(a); for (let i = 0; i < 8; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(.17, .42, 4), o), an = i * Math.PI / 4; k.position.set(Math.sin(an) * .63, .95, Math.cos(an) * .63); G.add(k, boule(.075, M(['#e3202c', '#2f86e8'][i % 2]), Math.sin(an) * .67, .64, Math.cos(an) * .67)); } }
  if (type === 'kepi') { const n = M('#1b2a5c'), a = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .42, 36), n); a.position.y = .56; const l = new THREE.Mesh(new THREE.CylinderGeometry(.72, .72, .1, 36), M('#f2c23a', { roughness: .4 })); l.position.y = .42; G.add(a, l, B(.95, .07, .42, M('#111', { roughness: .3 }), 0, .37, .76, .03)); }
  return G;
}
/** Un habitant. Hauteur 5,3 ; pieds à y = 0 ; regarde vers +z. */
export function habitant(o = {}) {
  const g = new THREE.Group(), n = o.graine || 1, peau = o.peau || '#f6d3b0', mp = M(peau), haut = o.haut || '#2f7de0', bas = M('#fff', { map: tissu(o.bas || '#1f3f9a', null, '#fff', n + 2) }), ch = M(o.chauss || '#6a3a22');
  const manche = M('#fff', { map: tissu(o.manches || haut, o.motif === 'rayures' && !o.manches ? 'rayures' : null, o.haut2, n + 1, false) });
  const av = M('#fff', { map: tissu(haut, o.motif, o.haut2, n) }), cote = M('#fff', { map: tissu(haut, ['carreaux', 'rayures', 'fleurs', 'salopette', 'tablier'].includes(o.motif) ? o.motif : null, o.haut2, n + 5, false) });
  const rond = UNI.corps === 'rond', fl = rond ? .8 : 1, ar = rond ? .36 : .07, torse = B(rond ? 1.9 : 2, 2, 1, [cote, cote, cote, cote, av, cote], 0, 3.1, 0, rond ? .4 : .07); g.add(torse);
  const membre = (l, m, x, y, bout, bm) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(B(l * fl, 2 - bout, fl, m, 0, -(2 - bout) / 2, 0, ar), B(l * fl * (bout > .4 ? .96 : 1.03), bout, fl * (bout > .4 ? .96 : 1.2), bm, 0, -2 + bout / 2, rond && bout < .4 ? .08 : 0, rond ? .2 : .06)); g.add(p); return p; };
  const jg = membre(.99, bas, -.5, 2.1, .3, ch), jd = membre(.99, bas, .5, 2.1, .3, ch), bg = membre(.94, manche, rond ? -1.34 : -1.5, 4.08, .46, mp), bd = membre(.94, manche, rond ? 1.34 : 1.5, 4.08, .46, mp);
  const tete = new THREE.Group(); tete.position.y = 4.12; g.add(tete); tete.add(new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .3, 24), mp));
  const F = {}, tm = M('#fff', { roughness: .7 }); const humeur = (y, b, s = 0, gt = 0) => { const k = `${y}|${b}|${s}|${gt}`; tm.map = F[k] ||= visage(peau, { yeux: y, bouche: b, sourcils: s, goutte: gt, joues: o.joues, fin: o.fin, moustache: o.moustache, barbe: o.barbe, rides: o.rides, lunettes: o.lunettes, couleur: o.poil, iris: o.iris }); };
  humeur(o.yeux || 'ouverts', o.bouche || 'sourire', o.sourcils || 0); const t = new THREE.Mesh(rond ? (RONDE ||= tourner(.52)) : TETE, tm); if (rond) tete.scale.setScalar(1.26); t.position.y = .68; tete.add(t);
  for (const c of [o.coiffure && coiffe(o.chapeau && ['epis', 'boules', 'afro', 'chignon'].includes(o.coiffure) ? 'court' : o.coiffure, o.poil || '#3a2114', n), o.chapeau && chapeau(o.chapeau, o.chapC || '#2f9a4a')]) if (c) { c.position.y = .68; tete.add(c); }
  bg.rotation.z = -.07; bd.rotation.z = .07; ombre(g);
  return { g, tete, bg, bd, jg, jd, torse, humeur };
}

// --- décor
export const crepi = (c, n = 1, rx = 1, ry = 1) => { const r = alea(n * 71 + 5); return M('#fff', { roughness: .95, map: tex(toile(512, 512, (x, l, h) => { x.fillStyle = c; x.fillRect(0, 0, l, h); for (let i = 0; i < 70; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(80,50,20,.045)'; x.beginPath(); x.ellipse(r() * l, r() * h, 30 + r() * 70, 14 + r() * 40, r() * 3, 0, 7); x.fill(); } grain(x, l, h, 9000, .05, r); }), rx, ry) }); };
export const bardage = (c, n = 1) => M('#fff', { map: tex(toile(256, 512, (x, l, h) => { x.fillStyle = c; x.fillRect(0, 0, l, h); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,40,.16)'; x.fillRect(i * 64, 0, 5, h); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * 64 + 5, 0, 4, h); } grain(x, l, h, 1500, .04, alea(n)); }), 3, 1) });
export const tuile = (c0, n = 1) => { const c = AMB.neige ? '#eef3fa' : c0, r = alea(n * 13 + 9); return M('#fff', { roughness: .85, map: tex(toile(512, 512, (x, l, h) => { x.fillStyle = c; x.fillRect(0, 0, l, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const X = i * 64 + (j % 2) * 32, Y = j * 64; x.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .10})`; x.fillRect(X, Y, 64, 64); x.fillStyle = 'rgba(0,0,20,.17)'; x.fillRect(X, Y + 56, 64, 8); x.fillRect(X, Y, 3, 60); } }), 3, 2) }); };
export const bitume = () => { const r = alea(5); return M('#fff', { roughness: .95, map: tex(toile(1024, 1024, (x, l, h) => { x.fillStyle = '#4a4d5c'; x.fillRect(0, 0, l, h); for (let i = 0; i < 60; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,20,.05)'; x.beginPath(); x.ellipse(r() * l, r() * h, 50 + r() * 130, 30 + r() * 90, r() * 3, 0, 7); x.fill(); } grain(x, l, h, 26000, .07, r); }), 2, 12) }); };
export const opus = (rep = 3) => {
  const N = 512, r = alea(21), P = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) P.push([(i + .5 + (r() - .5) * .7) * N / 6, (j + .5 + (r() - .5) * .7) * N / 6, .86 + r() * .2]);
  return M('#fff', { roughness: .9, map: tex(toile(N, N, x => { const I = x.createImageData(N, N); for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) { let a = 1e9, b = 1e9, k = 1; for (const p of P) { let dx = Math.abs(X - p[0]), dy = Math.abs(y - p[1]); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; k = p[2]; } else if (d < b) b = d; } const j = clamp((b - a - 3) / 6), e = clamp((b - a) / 26) * .14 + .86, q = (y * N + X) * 4, s = lerp(.42, k * e, j) + (r() - .5) * .05; I.data[q] = 214 * s; I.data[q + 1] = 206 * s; I.data[q + 2] = 198 * s; I.data[q + 3] = 255; } x.putImageData(I, 0, 0); }), rep, rep) });
};
function toit(l, h, p, m, deb = .5) { const g = new THREE.Group(), pente = Math.hypot(p / 2 + deb, h), a = Math.atan2(h, p / 2 + deb); for (const k of [-1, 1]) { const o = B(l + deb * 2, .24, pente, m, 0, h / 2, k * (p / 2 + deb) / 2, .05); o.rotation.x = k * a; g.add(o); } return g; }
export function fenetre(l, h, volets, fleurs) {
  const g = new THREE.Group(), bl = M('#fdfaf2'), v = AMB.nuit ? M('#ffd98a', { emissive: '#ffb23e', emissiveIntensity: .95 }) : AMB.soir ? M('#ffe0a0', { emissive: '#ff9c3a', emissiveIntensity: .5 }) : M('#8fd0f5', { roughness: .15, emissive: '#2a78b8', emissiveIntensity: .25 });
  g.add(B(l + .3, h + .3, .2, bl, 0, 0, .05), B(l, h, .22, v, 0, 0, .08, .01), B(.1, h, .28, bl, 0, 0, .08, .02), B(l, .1, .28, bl, 0, 0, .08, .02));
  if (volets) for (const s of [-1, 1]) { g.add(B(l * .5, h + .24, .16, M(volets), s * (l * .75 + .2), 0, .1, .03)); for (let i = 0; i < 6; i++) g.add(B(l * .36, .06, .06, M(volets), s * (l * .75 + .2), -h * .42 + i * h * .17, .2, .02)); }
  if (fleurs) { g.add(B(l + .3, .32, .45, M('#a8552e'), 0, -h / 2 - .3, .35)); for (let i = 0; i < 9; i++) { g.add(boule(.16, M('#2f9a3e'), -l / 2 + i * l / 8, -h / 2 - .06, .36)); g.add(boule(.1, M(['#ff4d5e', '#ffd34d', '#fff'][i % 3]), -l / 2 + i * l / 8, -h / 2 + .08 + (i % 2) * .08, .46)); } }
  return g;
}
export function maison(l, h, p, o) {
  const g = new THREE.Group(), ht = o.ht || 3.4; g.add(B(l, h, p, o.mur || crepi(o.c, l), 0, h / 2, 0, .06), B(l + .16, .7, p + .16, crepi('#9aa3b5', 8, 2, 1), 0, .35, 0, .05));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(B(.34, h, .34, M('#8a4b26'), x * l / 2, h / 2, z * p / 2));
  const t = toit(l, ht, p, tuile(o.toit || '#ff7a1f', l)); t.position.y = h; g.add(t);
  const pi = new THREE.Shape(); pi.moveTo(-p / 2, 0); pi.lineTo(0, ht * .9); pi.lineTo(p / 2, 0); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(pi), M(o.c, { side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; m.position.set(s * (l / 2 - .02), h, 0); g.add(m); }
  g.add(B(1, 2.2, 1, M('#c4492f'), l * .28, h + ht * .8, -.4), B(1.25, .3, 1.25, M('#8f2f1f'), l * .28, h + ht * .8 + 1.1, -.4)); return ombre(g);
}
export function guirlande(a, b, n, creux, cs = UNI.fanions || ['#e3202c', '#ffffff', '#1f49c8']) {
  if (UNI.guirlande) return UNI.guirlande(a, b, n, creux);
  const g = new THREE.Group(), pt = k => V(...a).lerp(V(...b), k).add(V(0, -Math.sin(Math.PI * k) * creux, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(24)].map((_, i) => pt(i / 23))), 40, .045, 6), M('#1c1f2c')));
  const T = new THREE.Shape(); T.moveTo(-.5, 0); T.lineTo(.5, 0); T.lineTo(0, -1.15); const G = new THREE.ExtrudeGeometry(T, { depth: .05, bevelEnabled: false }); g.userData.f = [];
  for (let i = 0; i < n; i++) { const o = new THREE.Mesh(G, M(cs[i % cs.length], { side: THREE.DoubleSide, roughness: .9 })); o.position.copy(pt((i + .5) / n)); g.add(o); g.userData.f.push(o); } return ombre(g);
}
export function herbe(l, p, n, h = .9, g = 3, teinte = .27, sat = .72) {
  if (UNI.sansHerbe) n = 1;
  const r = alea(g), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-.07, 0, 0, .07, 0, 0, -.045, .55, .06, .045, .55, .06, 0, 1, .26], 3)); geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, .9, .4, 0, .9, .4, 0, .95, .3, 0, .95, .3, 0, 1, .1], 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute([.35, .42, .3, .35, .42, .3, .8, .85, .7, .8, .85, .7, 1.15, 1.2, .9], 3));
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n), d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { d.position.set((r() - .5) * l, 0, (r() - .5) * p); d.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .5); const s = h * (.55 + r() * .7); d.scale.set(s * 1.1, s, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, AMB.neige ? c.setHSL(.58, .25, .82 + r() * .14) : c.setHSL(teinte + r() * .05, sat, .30 + r() * .12)); }
  m.receiveShadow = true; m.userData.sans = 1; return m;
}
export function buisson(s, n = 1) { if (UNI.buisson) return UNI.buisson(s * .8, n); const g = new THREE.Group(), r = alea(n * 7 + 1); for (let i = 0; i < 16; i++) g.add(boule(.62, M(AMB.neige ? new THREE.Color().setHSL(.58, .3, .8 + r() * .14) : new THREE.Color().setHSL(.33 + r() * .03, .62, .25 + r() * .1), { roughness: .95 }), (r() - .5) * 2.4, .4 + r() * .9, (r() - .5) * 1.4)); g.scale.setScalar(s); return g; }
export function lampadaire() { const g = new THREE.Group(), n = M('#1a1c26', { roughness: .5 }); const p = new THREE.Mesh(new THREE.CylinderGeometry(.11, .16, 7, 14), n); p.position.y = 3.5; g.add(p, B(1.1, .14, .14, n, 0, 6.9, 0), B(.72, .16, .72, n, 0, 7.55, 0), B(.6, .7, .6, M('#ffe9b0', { emissive: '#ffc860', emissiveIntensity: AMB.nuit ? 1.5 : .5 }), 0, 7.12, 0)); return ombre(g); }
export function pancarte(l, h, lignes, o = {}) {
  const g = new THREE.Group(), f = tex(toile(1024, Math.round(1024 * h / l), (x, L, H) => { x.fillStyle = o.fond || '#fffdf5'; x.fillRect(0, 0, L, H); x.strokeStyle = o.bord || '#dc2430'; x.lineWidth = 44; x.strokeRect(22, 22, L - 44, H - 44); x.textAlign = 'center'; x.textBaseline = 'middle'; lignes.forEach(([t, s, c], i) => { x.font = `900 ${s}px Poppins`; x.fillStyle = c; x.fillText(t, L / 2, H * (i + .62) / (lignes.length + .24)); }); })), b = M('#e8e2d2');
  g.add(B(l, h, .14, [b, b, b, b, M('#fff', { map: f }), b], 0, 0, 0, .03)); if (o.manche) g.add(B(.2, o.manche, .2, M('#a8683a'), 0, -h / 2 - o.manche / 2 + .2, -.12)); return ombre(g);
}

// --- ciel peint : dégradé franc et gros nuages en relief, éclairés d'en haut à gauche. L'horizon est à la ligne HORIZON.
export const HORIZON = 1900;
const bruit2 = (() => { const r = alea(907), T = Float32Array.from({ length: 65536 }, () => r()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (p, q) => T[((q & 255) << 8) + (p & 255)]; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); }; })();
const fbm = (x, y) => bruit2(x, y) * .5 + bruit2(x * 2.1 + 9, y * 2.1) * .27 + bruit2(x * 4.3, y * 4.3 + 5) * .15 + bruit2(x * 8.9 + 3, y * 8.9) * .08;
export const TEINTES = {
  jour: { d: [[0, '#0a55c8'], [.45, '#1c80ec'], [.8, '#58aef8'], [1, '#bfe3ff']], h: [255, 255, 255], b: [176, 196, 224] },
  soir: { d: [[0, '#2f3f98'], [.45, '#8a5aa8'], [.78, '#f28a6a'], [1, '#ffcf8a']], h: [255, 226, 190], b: [176, 98, 128] },
  nuit: { d: [[0, '#040a22'], [.5, '#0c1a4a'], [.85, '#20367a'], [1, '#3a549c']], h: [96, 118, 176], b: [30, 44, 92] },
};
TEINTES.gris = { d: [[0, '#3f6fb0'], [.4, '#6a86ab'], [.75, '#9aa9bd'], [1, '#c3ccd8']], h: [176, 184, 198], b: [96, 106, 124], lourd: 1 };
const CIELS = {};
export function peindreCiel(ambiance = 'jour', g = 4) {
  const cle = ambiance + g; if (CIELS[cle]) return CIELS[cle]; const T = UNI.teintes?.[ambiance] || TEINTES[ambiance] || TEINTES.jour, l = 1700, h = 2100;
  return CIELS[cle] = toile(l, h, x => {
    const d = x.createLinearGradient(0, 200, 0, HORIZON); for (const [k, c] of T.d) d.addColorStop(k, c); x.fillStyle = d; x.fillRect(0, 0, l, h); const r = alea(g * 19 + 2);
    if (ambiance === 'nuit') { for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.25 + r() * .7})`; x.beginPath(); x.arc(r() * l, 100 + r() * 1500, .8 + r() * 2.2, 0, 7); x.fill(); } x.shadowColor = '#cfe0ff'; x.shadowBlur = 90; x.fillStyle = '#f4f2df'; x.beginPath(); x.arc(l * .68, 1010, 74, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(180,180,190,.4)'; for (const [a, b, c] of [[-20, -14, 16], [22, 20, 12], [8, -34, 9]]) { x.beginPath(); x.arc(l * .68 + a, 1010 + b, c, 0, 7); x.fill(); } }
    // Chaque nuage : des boules rangées en dôme sur une base plate ; leur relief, bousculé par du bruit, reçoit la lumière.
    const E = 2.5, w = Math.round(l / E), y0 = 880, hh = Math.round(980 / E), P = [];
    const nuage = (X, Y, W, H, n) => { for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, haut = Math.sqrt(Math.max(0, 1 - u * u)) * (.62 + .38 * bruit2(u * 2.6 + X, g)), k = 1 + Math.round(haut * 3); for (let q = 0; q < k; q++) P.push([(X + (u + (r() - .5) * .1) * W) / E, (Y - H * haut * q / k - y0) / E, (H * (.17 + .15 * haut) * (.8 + r() * .5)) / E, (Y - y0) / E]); } };
    nuage(1130, 1770, 430, 330, 11); nuage(420, 1790, 330, 210, 9); nuage(1600, 1800, 260, 170, 7); nuage(60, 1800, 200, 230, 6); if (T.lourd) { nuage(300, 1420, 520, 260, 14); nuage(1250, 1330, 560, 300, 14); nuage(820, 1130, 620, 220, 14); }
    const N = toile(w, hh, y => { const I = y.createImageData(w, hh), Z = new Float32Array(w * hh), A = new Float32Array(w * hh);
      for (const [a, b, R, base] of P) for (let j = Math.max(0, Math.floor(b - R * 1.3)); j < Math.min(hh, b + R * 1.3); j++) for (let i = Math.max(0, Math.floor(a - R * 1.3)); i < Math.min(w, a + R * 1.3); i++) {
        const n = fbm(i * .045, j * .045) - .5, dx = (i - a + n * R * .5) / R, dy = (j - b + (fbm(i * .045 + 40, j * .045) - .5) * R * .5) / R, q = 1 - dx * dx - dy * dy; if (q <= 0) continue;
        const z = Math.sqrt(q) * R, k = j * w + i, f = clamp((base + 6 - j) / 14); if (z > Z[k]) Z[k] = z; A[k] = Math.max(A[k], clamp(q * 3.4) * f); }
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (!A[k]) continue; const gx = (Z[k + 1] || 0) - (Z[k - 1] || 0), gy = (Z[k + w] || 0) - (Z[k - w] || 0), m = Math.hypot(gx, gy, 3.2), lum = clamp(.56 + (gx * .42 + gy * .62) / m * .52 + (fbm(i * .11, j * .11) - .5) * .22 - clamp((j - hh * .72) / hh) * .5), q = k * 4;
        for (let c = 0; c < 3; c++) I.data[q + c] = lerp(T.b[c], T.h[c], Math.pow(lum, .7)); I.data[q + 3] = 255 * A[k]; }
      y.putImageData(I, 0, 0); });
    x.imageSmoothingQuality = 'high'; x.filter = 'blur(2px)'; x.drawImage(N, 0, y0, w * E, hh * E); x.filter = 'none';
    // voiles légers tout en haut
    if (ambiance !== 'nuit') { const v = toile(340, 200, y => { const I = y.createImageData(340, 200); for (let j = 0; j < 200; j++) for (let i = 0; i < 340; i++) { const q = (j * 340 + i) * 4, k = fbm(i * .012 + g, j * .035) - .53; I.data[q] = I.data[q + 1] = I.data[q + 2] = 255; I.data[q + 3] = clamp(k * 5) * 120 * Math.sin(Math.PI * j / 200); } y.putImageData(I, 0, 0); }); x.drawImage(v, 0, 350, l, 1000); }
  });
}

export const planches = (c, rx = 1, ry = 1, n = 6) => { const r = alea(33); return M('#fff', { roughness: .7, map: tex(toile(1024, 512, (x, l, h) => { const e = h / n; for (let j = 0; j < n; j++) { x.fillStyle = c; x.fillRect(0, j * e, l, e); x.fillStyle = `rgba(${r() > .5 ? '255,220,170' : '40,10,0'},${r() * .16})`; x.fillRect(0, j * e, l, e); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(60,20,0,${.04 + r() * .1})`; x.lineWidth = 1 + r() * 2; const y = j * e + r() * e; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(l * .3, y + r() * 8 - 4, l * .6, y + r() * 8 - 4, l, y); x.stroke(); } x.fillStyle = 'rgba(30,8,0,.55)'; x.fillRect(0, j * e, l, 4); x.fillRect(r() * l, j * e, 4, e); } }), rx, ry) }); };
export const pierre = (rx = 1, ry = 1) => { const r = alea(41); return M('#fff', { roughness: .95, map: tex(toile(1024, 1024, (x, l, h) => {
  x.fillStyle = '#5c5953'; x.fillRect(0, 0, l, h); const R = 14, e = h / R;
  for (let j = 0; j < R; j++) for (let X = -(j % 2) * 40 - r() * 20; X < l;) { const w = 62 + r() * 66, v = 138 + r() * 62, t = r() * 10; x.fillStyle = `rgb(${v},${v - 4 - t * .4},${v - 12 - t})`; x.beginPath(); x.roundRect(X + 3, j * e + 3, w - 6, e - 6, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.17)'; x.fillRect(X + 7, j * e + 5, w - 14, 5); x.fillStyle = 'rgba(0,0,10,.2)'; x.fillRect(X + 7, j * e + e - 11, w - 14, 6);
    for (let k = 0; k < 5; k++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.08)' : 'rgba(30,25,20,.12)'; x.beginPath(); x.ellipse(X + r() * w, j * e + r() * e, 5 + r() * 13, 3 + r() * 8, r() * 3, 0, 7); x.fill(); } X += w; }
  grain(x, l, h, 26000, .07, r); }), rx * .62, ry * .62) }); };
export const briques = (c, rx = 1, ry = 1) => { const r = alea(61); return M('#fff', { roughness: .85, map: tex(toile(512, 512, (x, l, h) => { x.fillStyle = 'rgba(40,14,4,1)'; x.fillRect(0, 0, l, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const X = i * 150 + (j % 2) * 75, Y = j * 64; x.fillStyle = c; x.fillRect(X + 3, Y + 3, 144, 58); x.fillStyle = `rgba(${r() > .5 ? '255,200,150' : '30,8,0'},${r() * .2})`; x.fillRect(X + 3, Y + 3, 144, 58); x.fillStyle = 'rgba(255,220,180,.14)'; x.fillRect(X + 3, Y + 3, 144, 5); for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(40,12,0,.13)'; x.fillRect(X + 6, Y + 8 + r() * 46, 138, 1 + r() * 2.5); } } grain(x, l, h, 5000, .05, r); }), rx, ry) }); };
export const terre = () => { const r = alea(51); return M('#fff', { roughness: 1, map: tex(toile(512, 1024, (x, l, h) => { const d = x.createLinearGradient(0, 0, l, 0); for (const [k, c] of [[0, '#c79a58'], [.22, '#b98a4a'], [.3, '#d8ae6c'], [.5, '#caa05e'], [.7, '#d8ae6c'], [.78, '#b98a4a'], [1, '#c79a58']]) d.addColorStop(k, c); x.fillStyle = d; x.fillRect(0, 0, l, h); grain(x, l, h, 16000, .08, r); }), 1, 4) }); };
export const papierPeint = (a, b, rx) => M('#fff', { roughness: .95, map: tex(toile(256, 256, (x, l, h) => { x.fillStyle = a; x.fillRect(0, 0, l, h); x.fillStyle = b; x.fillRect(0, 0, 92, h); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(100, 0, 8, h); x.fillRect(240, 0, 8, h); grain(x, l, h, 2500, .04, alea(3)); }), rx, 1) });
export const store = (c, n) => M('#fff', { side: THREE.DoubleSide, map: tex(toile(512, 64, (x, l, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#fff8ea' : c; x.fillRect(i * l / n, 0, l / n + 1, h); } })) });
export const piece = (R = .3, ep = .1) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ep, 28), M('#ffcb2e', { roughness: .3, emissive: '#c98200', emissiveIntensity: .32 })); o.castShadow = o.receiveShadow = true; return o; };
export function tirelire() { const g = new THREE.Group(), f = tex(toile(512, 400, (x, l, h) => { x.fillStyle = '#e3202c'; x.fillRect(0, 0, l, h); x.fillStyle = '#fff'; x.font = '900 230px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1 F', l / 2, h / 2 + 14); })), m = M('#e3202c'); g.add(B(1.7, 1.3, 1.2, [m, m, m, m, M('#fff', { map: f }), m], 0, 0, 0, .07), B(.8, .05, .16, M('#1a0a0a'), 0, .65, 0, .01)); return ombre(g); }
export function arbre(s = 1, n = 1) { if (UNI.arbre) return UNI.arbre(s, Math.abs(Math.round(n))); const g = new THREE.Group(), r = alea(n * 17 + 3), t = new THREE.Mesh(new THREE.CylinderGeometry(.3, .45, 3.4, 12), M('#7a4a26')); t.position.y = 1.7; g.add(t); for (let i = 0; i < 18; i++) { const a = r() * 6.3, R = r() * 1.5; g.add(boule(.95 + r() * .4, M(AMB.neige ? new THREE.Color().setHSL(.58, .3, .8 + r() * .14) : new THREE.Color().setHSL(.31 + r() * .03, .62, .24 + r() * .1), { roughness: .95 }), Math.cos(a) * R, 4.1 + r() * 2.2, Math.sin(a) * R)); } g.scale.setScalar(s); return ombre(g); }
const PX = ['#ffdcb8', '#e8b184', '#8f5530', '#ffd9b0', '#7a4526', '#f2c69a'], PH = ['#e02a35', '#1f78e8', '#ffb21e', '#1fa046', '#8a3fd0', '#ff6a10', '#16a08a', '#f5f0e6', '#c22a86', '#2a3347'], PB = ['#1d3a94', '#39405a', '#5a3a26', '#22335e'], PC = ['boules', 'afro', 'epis', 'court', 'chauve', 'mamie', 'long', 'chignon'], PO = ['#17110f', '#6a3218', '#e6b23a', '#c9793a', '#cfd6e2', '#2a1a14'];
/** Un habitant de la foule, toujours le même pour un numéro donné. */
export const quidam = (i, o = {}) => habitant({ haut: PH[i * 7 % 10], motif: [null, 'carreaux', null, 'rayures', 'fleurs', null][i % 6], haut2: '#fff4dc', bas: PB[i % 4], chauss: ['#6a3a22', '#fff', '#111'][i % 3], peau: PX[i * 5 % 6], coiffure: PC[i * 3 % 8], poil: PO[(i * 2 + 1) % 6], chapeau: [null, null, 'beret', null, null, 'paille', null, 'casquette'][i % 8], chapC: ['#2f6fe8', '#ff6a1c', '#22a347'][i % 3], graine: i + 1, ...o });
