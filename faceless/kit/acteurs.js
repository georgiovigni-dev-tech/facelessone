/**
 * Les personnages en blocs « presque réels », communs à tous les moteurs 3D : cheveux sculptés, doigts, coutures,
 * vrais vêtements, visage peint avec des expressions. Niveau validé par l'utilisateur le 2026-12-22 (projets/essai-qualite).
 *  - perso(options) : le personnage ; expr(p, humeur, t) ; pose(p, angles) ; marche(p, t).
 *  - acteurBloc({ geste, couleur, femme, enfant, vers, humeur }) : le même, qui fait un geste du monde 3D (monde3d.js).
 * Ajouter un geste = une entrée dans JEU. L'image ne dépend que de t.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { matiere, rugosite } from './reel.js';
const PI = Math.PI, fr = x => x - Math.floor(x), hach = (x, y, s) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453), borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- Formes et matières ---------- */
const memo = new Map(), formes = new Map(), motifs = new Map();
export function mat(couleur, nom = 'lisse', o = {}) {
  const { rep, relief, carte, ...reste } = o, cle = [couleur, nom, rep, relief, carte?.uuid, JSON.stringify(reste)].join('|');
  if (!memo.has(cle)) memo.set(cle, matiere(new THREE.MeshPhysicalMaterial({ color: couleur, roughness: rugosite(nom) ?? .4, envMapIntensity: .7, ...(carte ? { map: carte } : {}), ...reste }), nom === 'lisse' ? null : nom, { rep: (rep ?? 1) * .55, relief: (relief ?? 1) * (nom === 'peau' ? .16 : .4) }));
  return memo.get(cle);
}
function motif(type, c1, c2, rep = 1) {
  const k = [type, c1, c2, rep].join(); if (motifs.has(k)) return motifs.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.fillStyle = c2;
  if (type === 'carreaux') { x.globalAlpha = .55; x.fillRect(0, 0, 128, 256); x.fillRect(0, 0, 256, 128); x.globalAlpha = .8; x.fillStyle = '#fff'; x.fillRect(188, 0, 6, 256); x.fillRect(0, 188, 256, 6); } else x.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; motifs.set(k, t); return t;
}
/** Boîte arrondie dépliée en mètres : un motif garde la même taille sur toutes les faces. */
function boite(w, h, d, r = .08) {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join(); if (formes.has(k)) return formes.get(k);
  const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), p = g.attributes.position, u = g.attributes.uv, n = p.count / 6;
  for (let i = 0; i < p.count; i++) { const f = Math.floor(i / n / 2); u.setXY(i, f ? p.getX(i) : p.getZ(i), f === 1 ? p.getZ(i) : p.getY(i)); }
  formes.set(k, g); return g;
}
const M = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); return o; };
const B = (w, h, d, m, x = 0, y = 0, z = 0, r) => M(boite(w, h, d, r), m, x, y, z);
const cyl = (a, b, h, m, x, y, z, n = 24) => M(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
const boule = (r, m, x, y, z, n = 24) => M(new THREE.SphereGeometry(r, n, Math.round(n * .7)), m, x, y, z);

/* ---------- Visage ---------- */
const EXPR = {
  serieux: { s: 'colere', b: 'plate' },
  sourire: { s: 'neutre', b: 'sourire' },
  retient: { s: 'tristes', b: 'pince', oeil: 1.16, rouge: 2.3 },
  craque: { s: 'hauts', b: 'pince', oeil: 1.3, rouge: 2.4 },
  rire: { s: 'hauts', b: 'grande', ferme: 1, rouge: 1.4 },
  surprise: { s: 'hauts', b: 'o', oeil: 1.3 },
  parle: { s: 'neutre', b: 'o' },
  triste: { s: 'tristes', b: 'moue' },
  colere: { s: 'colere', b: 'moue', rouge: 1.8 },
  dort: { s: 'neutre', b: 'plate', clos: 1 },
  effort: { s: 'colere', b: 'pince', rouge: 2 },
};
const visages = new Map();
function texVisage(P, nom, cligne) {
  const cle = [nom, cligne, P.iris, P.poil, P.peau, P.taches, P.moustache].join(); if (visages.has(cle)) return visages.get(cle);
  const S = 1024, e = EXPR[nom], c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), ey = 520, ENC = '#1b1412'; x.lineCap = x.lineJoin = 'round';
  const ell = (X, Y, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill(); };
  for (const X of [215, 809]) { // joues
    const g = x.createRadialGradient(X, 690, 5, X, 690, 110);
    g.addColorStop(0, `rgba(${new THREE.Color(P.peau).getHSL({}, THREE.SRGBColorSpace).l < .5 ? '190,60,50' : '235,70,70'},${Math.min(.6, .24 * (e.rouge || 1)) * (new THREE.Color(P.peau).getHSL({}, THREE.SRGBColorSpace).l < .5 ? .4 : 1)})`); g.addColorStop(1, 'rgba(235,70,70,0)');
    x.fillStyle = g; x.fillRect(X - 115, 575, 230, 230);
  }
  if (P.taches) for (let i = 0; i < 18; i++) ell((i % 2 ? 225 : 800) + (hach(i, 1, 2) - .5) * 140, 672 + (hach(i, 2, 5) - .5) * 70, 4 + hach(i, 3, 1) * 4, 5, 'rgba(140,70,35,.45)');
  [340, 684].forEach((X, i) => {
    const s = i ? 1 : -1;
    if (e.ferme || e.clos || cligne) {
      x.strokeStyle = ENC; x.lineWidth = 25; x.beginPath();
      if (e.ferme) x.arc(X, ey + 34, 70, PI * 1.12, PI * 1.88); else x.arc(X, ey - 30, 66, PI * .15, PI * .85);
      x.stroke();
    } else {
      const o = e.oeil || 1, rx = 76, ry = 88 * o, gx = X - s * 8 + (P.regard || 0) * 18, r = 53 / Math.sqrt(o);
      ell(X, ey + 8, rx + 12, ry + 14, 'rgba(80,30,10,.16)');
      x.save(); x.beginPath(); x.ellipse(X, ey, rx, ry, 0, 0, 7); x.clip(); x.fillStyle = '#fffdf8'; x.fillRect(X - 100, ey - 140, 200, 280);
      let g = x.createRadialGradient(gx, ey + 22, 8, gx, ey + 6, r);
      g.addColorStop(0, P.irisClair || '#a9743c'); g.addColorStop(.8, P.iris || '#5a3417'); g.addColorStop(1, '#1c0f07');
      ell(gx, ey + 6, r, r, g); ell(gx, ey + 6, r * .52, r * .52, '#0d0806'); ell(gx - 18, ey - 18, 16, 16, '#fff'); ell(gx + 17, ey + 27, 7, 7, '#fff');
      g = x.createLinearGradient(0, ey - ry, 0, ey - ry + 60); g.addColorStop(0, 'rgba(60,30,20,.5)'); g.addColorStop(1, 'rgba(60,30,20,0)');
      x.fillStyle = g; x.fillRect(X - 90, ey - ry, 180, 60);
      if (e.s === 'colere') { // paupière lourde
        x.fillStyle = P.peau; x.beginPath(); x.moveTo(X - 100, ey - ry - 20); x.lineTo(X + 100, ey - ry - 20);
        x.lineTo(X + 100, ey - ry + (s > 0 ? 14 : 46)); x.lineTo(X - 100, ey - ry + (s > 0 ? 46 : 14)); x.fill();
      }
      x.restore();
      x.strokeStyle = ENC; x.lineWidth = 15; x.beginPath(); x.ellipse(X, ey, rx, ry, 0, PI * 1.03, PI * 1.97); x.stroke();
      x.lineWidth = 6; x.strokeStyle = 'rgba(40,20,12,.5)'; x.beginPath(); x.ellipse(X, ey, rx, ry, 0, .1, PI - .1); x.stroke();
    }
    const by = ey - 140 - (e.s === 'hauts' ? 40 : 0), d = { colere: [30, -12], tristes: [-34, 14] }[e.s] || [0, 0];
    x.strokeStyle = P.poil; x.lineWidth = 32; x.beginPath(); x.moveTo(X - s * 62, by + d[0]);
    x.quadraticCurveTo(X + s * 5, by - 26 + (d[0] + d[1]) / 2, X + s * 72, by + d[1] + 8); x.stroke();
  });
  x.strokeStyle = 'rgba(110,50,25,.55)'; x.lineWidth = 11; x.beginPath(); x.arc(512, 640, 24, PI * .1, PI * .9); x.stroke(); // nez
  const my = 800; x.strokeStyle = '#4a1a14'; x.fillStyle = '#6b1b1f'; x.lineWidth = 17;
  if (e.b === 'plate') { x.beginPath(); x.moveTo(446, my + 6); x.quadraticCurveTo(512, my - 10, 578, my + 6); x.stroke(); }
  if (e.b === 'sourire') { x.beginPath(); x.arc(512, my - 90, 104, PI * .22, PI * .78); x.stroke(); }
  if (e.b === 'moue') { x.beginPath(); x.arc(512, my + 74, 82, PI * 1.24, PI * 1.76); x.stroke(); }
  if (e.b === 'pince') {
    x.beginPath(); x.moveTo(408, my - 6);
    for (let i = 1; i <= 8; i++) x.quadraticCurveTo(408 + (i - .5) * 26, my + (i % 2 ? -24 : 18), 408 + i * 26, my - 4);
    x.stroke(); x.lineWidth = 9;
    for (const s of [-1, 1]) { x.beginPath(); x.arc(512 + s * 128, my - 6, 26, s > 0 ? -1 : PI - 1, s > 0 ? 1 : PI + 1); x.stroke(); }
  }
  if (e.b === 'o') { ell(512, my + 8, 44, 58, '#6b1b1f'); ell(512, my + 44, 28, 18, '#e0606a'); }
  if (e.b === 'grande') {
    const contour = () => { x.beginPath(); x.moveTo(352, my - 66); x.quadraticCurveTo(512, my - 34, 672, my - 66); x.quadraticCurveTo(672, my + 142, 512, my + 144); x.quadraticCurveTo(352, my + 142, 352, my - 66); };
    x.save(); contour(); x.fill(); x.clip(); ell(512, my + 134, 104, 62, '#ef7680');
    x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(340, my - 90); x.lineTo(684, my - 90); x.lineTo(660, my - 18); x.quadraticCurveTo(512, my + 6, 364, my - 18); x.fill();
    x.restore(); x.lineWidth = 12; contour(); x.stroke();
  }
  if (P.moustache) for (const s of [-1, 1]) {
    x.fillStyle = P.poil; x.beginPath(); x.moveTo(512, 706); x.quadraticCurveTo(512 + s * 70, 668, 512 + s * 172, 756); x.quadraticCurveTo(512 + s * 80, 776, 512, 744); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; visages.set(cle, t); return t;
}

function main(peau) {
  const g = new THREE.Group(); g.add(B(.36, .3, .32, peau, 0, -.13, 0, .1));
  for (let i = 0; i < 4; i++) { const d = B(.105, .2, .2, peau, -.135 + i * .09, -.29, .1, .05); d.rotation.x = -.75; g.add(d); }
  const p = B(.12, .24, .13, peau, .2, -.14, .12, .055); p.rotation.z = .35; g.add(p); return g;
}
const T = { hw: 1.2, hh: 1.08, hd: 1.08, tw: 1.22, th: 1.12, td: .72, l: 1 };

export function perso(o = {}) {
  const P = { peau: '#eda98a', poil: '#4a2816', haut: '#2f7a4f', bas: '#2b4470', chauss: '#f2efe8', coiffure: 'meches', graine: 1, ...o };
  const racine = new THREE.Group(), corps = new THREE.Group(), haut = new THREE.Group(), tete = new THREE.Group(); racine.add(corps);
  const mp = mat(P.peau, 'peau'), mb = mat(P.bas, P.basM || 'jean'), or = () => mat('#e6bb4c', 'lisse', { metalness: .85, roughness: .3 });
  const mh = P.motif ? mat('#ffffff', 'tissu', { carte: motif(P.motif, P.haut, P.haut2 || '#fff', 2.1) }) : mat(P.haut, P.maille || 'tissu');
  const jambe = s => {
    const g = new THREE.Group(); g.position.set(s * .31, T.l, 0); corps.add(g);
    if (P.foot) { // short, genou nu, chaussette, crampons
      g.add(B(.6, .42, .66, mb, 0, -.19, 0, .1), B(.46, .3, .48, mp, 0, -.46, 0, .1), B(.48, .32, .5, mh, 0, -.68, 0, .1), B(.5, .07, .52, mat('#ffffff', 'tissu'), 0, -.56, 0, .03), B(.5, .16, .74, mat(P.chauss, 'lisse', { roughness: .4 }), 0, -.88, .09, .075), B(.46, .05, .66, mat(P.haut), 0, -.965, .09, .02)); return g;
    }
    if (P.assis) { // le genou plie : cuisse à plat, tibia vertical, pied au sol
      g.add(B(.57, .44, 1.02, mb, 0, -.2, .28, .1), B(.55, .5, .5, mb, 0, -.45, .54, .09), B(.58, .11, .54, mb, 0, -.69, .54, .04), B(.58, .18, .76, mat(P.chauss, 'tissu', { relief: .3 }), 0, -.785, .64, .08), B(.6, .07, .8, mat('#ffffff', 'lisse', { roughness: .7 }), 0, -.865, .64, .03)); return g;
    }
    g.add(B(.57, .82, .62, mb, 0, -.39, 0, .1), B(.6, .12, .65, mb, 0, -.76, 0, .045), B(.58, .2, .78, mat(P.chauss, 'tissu', { relief: .3 }), 0, -.89, .08, .085),
      B(.6, .07, .82, mat('#ffffff', 'lisse', { roughness: .7 }), 0, -.965, .08, .03)); return g;
  };
  const jg = jambe(-1), jd = jambe(1), zf = T.td / 2;
  haut.position.y = T.l; corps.add(haut); haut.add(B(T.tw, T.th, T.td, mh, 0, T.th / 2, 0, .15));
  if (P.salopette) {
    haut.add(B(T.tw + .03, .5, T.td + .03, mb, 0, .22, 0, .1), B(.8, .62, .07, mb, 0, .62, zf + .015, .05), B(.4, .3, .04, mb, 0, .6, zf + .05, .03), B(.4, .035, .05, mat('#d9a441', 'tissu'), 0, .72, zf + .055, .01));
    for (const k of [-1, 1]) {
      const b = boule(.06, or(), k * .33, .84, zf + .055, 18); b.scale.z = .45;
      haut.add(b, B(.17, .52, .06, mb, k * .33, .94, zf + .02, .028), B(.17, .06, T.td + .05, mb, k * .33, T.th + .005, 0, .028));
    }
  }
  if (P.capuche) {
    haut.add(B(.98, .24, .8, mh, 0, T.th + .02, -.05, .11), B(.74, .36, .06, mh, 0, .27, zf + .02, .05));
    for (const k of [-1, 1]) haut.add(cyl(.02, .02, .36, mat('#ffffff', 'tissu'), k * .14, .86, zf + .03));
  }
  if (P.costume) {
    const v = new THREE.Shape(); v.moveTo(-.24, 0); v.lineTo(.24, 0); v.lineTo(0, -.62);
    haut.add(M(new THREE.ShapeGeometry(v), mat('#f5f2ea', 'tissu', { side: THREE.DoubleSide }), 0, T.th - .015, zf + .006), B(.13, .52, .03, mat(P.costume, 'tissu'), 0, T.th - .3, zf + .02, .015), B(.17, .12, .06, mat(P.costume, 'tissu'), 0, T.th - .06, zf + .02, .03));
    for (const k of [-1, 1]) { const r = B(.13, .66, .035, mh, k * .19, T.th - .34, zf + .015, .015); r.rotation.z = -k * .36; haut.add(r); }
    for (let i = 0; i < 2; i++) haut.add(boule(.035, mat('#15110f'), 0, .3 - i * .17, zf + .01, 12));
  }
  if (P.police) {
    const e = M(new THREE.CylinderGeometry(.11, .11, .03, 6), or(), -.32, .8, zf + .02); e.rotation.x = PI / 2;
    haut.add(e, B(T.tw + .03, .13, T.td + .03, mat('#15161c'), 0, .08, 0, .04), B(.2, .15, .05, or(), 0, .08, zf + .02, .03));
    for (let i = 0; i < 3; i++) haut.add(boule(.035, or(), 0, .9 - i * .24, zf + .005, 12));
  }
  if (P.tablier) haut.add(B(.86, .98, .05, mat('#f3ede0', 'tissu'), 0, .4, zf + .025, .03), B(T.tw + .02, .08, T.td + .02, mat('#f3ede0', 'tissu'), 0, .5, 0, .03));
  const bras = s => {
    const g = new THREE.Group(), c = new THREE.Group(), m = main(P.gant ? mat('#f4f4f2', 'tissu') : mp); g.position.set(s * (T.tw / 2 + .2), T.th - .2, 0); haut.add(g);
    g.add(B(.42, .62, .46, mh, 0, -.13, 0, .13), c); c.position.y = -.4; if (P.foot && !P.gant) c.add(B(.32, .44, .34, mp, 0, -.13, 0, .1), m); else c.add(B(.4, .42, .44, mh, 0, -.13, 0, .11), B(.42, .1, .46, mh, 0, -.31, 0, .04), m);
    m.position.y = -.33; if (s > 0) m.scale.x = -1; return { e: g, c };
  };
  const bg = bras(-1), bd = bras(1), { hw, hh, hd } = T, Y = hh / 2 + .07, H = Y + hh / 2;
  tete.position.y = T.th; haut.add(tete);
  const gt = boite(hw, hh, hd, .24); tete.add(cyl(.28, .3, .16, mp, 0, .02, 0), M(gt, mp, 0, Y, 0));
  // Le visage est peint sur la face avant de la tête (il suit donc ses arrondis).
  const n = gt.attributes.position.count / 6, gf = new THREE.BufferGeometry();
  for (const a of ['position', 'normal']) gf.setAttribute(a, new THREE.BufferAttribute(gt.attributes[a].array.slice(n * 12, n * 15), 3));
  const uv = new Float32Array(n * 2), pp = gf.attributes.position;
  for (let i = 0; i < n; i++) { uv[i * 2] = pp.getX(i) / hw + .5; uv[i * 2 + 1] = pp.getY(i) / hh + .5; }
  gf.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const fm = new THREE.MeshPhysicalMaterial({ transparent: true, roughness: .75, envMapIntensity: .35, specularIntensity: .25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const face = M(gf, fm, 0, Y, .004); face.castShadow = false; tete.add(face);
  for (const s of [-1, 1]) tete.add(B(.13, .27, .23, mp, s * (hw / 2 + .03), Y - .06, 0, .06));

  const mc = mat(P.poil, 'cheveux'), al = i => hach(i, P.graine, 9) - .5;
  const meche = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.position.set(x, y, z); g.rotation.set(rx, ry, rz); tete.add(g); };
  const dos = () => {
    tete.add(B(hw + .09, hh * .74, .3, mc, 0, Y + .08, -hd / 2 + .06, .13));
    for (const s of [-1, 1]) tete.add(B(.11, .46, .62, mc, s * (hw / 2 + .02), Y + .26, -.2, .05));
  };
  if (P.coiffure === 'meches') {
    dos(); const ch = P.chapeau; // sous un chapeau, la frange reste dessous
    if (!ch) tete.add(B(hw + .1, .3, hd + .1, mc, 0, H - .03, 0, .14));
    if (ch) for (let i = 0; i < 6; i++) meche(B(.24, .26 + al(i) * .1, .12, mc, 0, 0, 0, .055), -.48 + i * .19, H - .23 + al(i + 9) * .04, hd / 2 - .005, .06, 0, al(i + 4) * .4);
    else for (let i = 0; i < 5; i++) meche(B(.3, .4 + al(i) * .1, .2, mc, 0, 0, 0, .09), -.47 + i * .235, H - .13 + al(i + 9) * .05, hd / 2 + .03, .16, 0, al(i + 4) * .35);
    if (!P.chapeau) for (let i = 0; i < 9; i++) meche(B(.42, .3, .56, mc, 0, 0, 0, .14), -.4 + (i % 3) * .4 + al(i) * .08, H + .16 + (i % 3 === 1 ? .09 : 0), .3 - Math.floor(i / 3) * .3, -.18 + al(i + 2) * .3, al(i) * .5, al(i + 5) * .4);
  }
  if (P.coiffure === 'boucles') {
    dos();
    for (let i = 0; i < 46; i++) { const A = i * 2.4, k = Math.sqrt((i + .5) / 46), r = .62 * k; tete.add(boule(.17 + al(i) * .05, mc, Math.cos(A) * r, H + .13 * Math.sqrt(1 - k * k * .9) + .03 + al(i + 3) * .05, Math.sin(A) * r * .92, 14)); }
    for (let i = 0; i < 7; i++) tete.add(boule(.13, mc, -.51 + i * .17, H - .07 + al(i) * .04, hd / 2 + .02, 14));
  }
  if (P.coiffure === 'chignon') {
    dos(); tete.add(B(hw + .1, .34, hd + .1, mc, 0, H - .05, 0, .16));
    for (const s of [-1, 1]) meche(B(.62, .26, .2, mc, 0, 0, 0, .1), s * .29, H - .15, hd / 2 + .02, .1, 0, s * -.28);
    const b = boule(.33, mc, 0, H + .32, -.12); b.scale.y = .9; tete.add(b);
    const an = M(new THREE.TorusGeometry(.21, .055, 10, 26), mat(P.ruban || '#e2503f', 'tissu'), 0, H + .12, -.12); an.rotation.x = PI / 2; tete.add(an);
  }
  if (P.coiffure === 'long') {
    tete.add(B(hw + .12, 1.5, .34, mc, 0, Y - .26, -hd / 2 + .06, .14), B(hw + .1, .32, hd + .1, mc, 0, H - .04, 0, .15));
    for (const s of [-1, 1]) tete.add(B(.17, 1.3, .52, mc, s * (hw / 2 + .04), Y - .16, -.06, .08));
    for (let i = 0; i < 5; i++) meche(B(.28, .3, .16, mc, 0, 0, 0, .07), -.46 + i * .23, H - .13, hd / 2 + .02, .1);
  }
  const dome = (r, m, y, sx, sy, sz) => { const d = M(new THREE.SphereGeometry(r, 40, 22, 0, PI * 2, 0, PI / 2), m, 0, y, 0); d.scale.set(sx, sy, sz); tete.add(d); };
  const visiere = (h, m, y, z, sz, rx) => { const v = M(new THREE.CylinderGeometry(.62, .62, h, 40, 1, false, -PI / 2, PI), m, 0, y, z); v.scale.z = sz; v.rotation.x = rx; tete.add(v); };
  if (P.chapeau === 'bonnet') {
    dome(.72, mat(P.chapC, 'tricot'), H + .02, .95, .92, .87); tete.add(B(hw + .24, .34, hd + .24, mat(P.chapC, 'tricot'), 0, H + .02, 0, .15));
    for (let i = 0; i < 40; i++) { const A = i * 2.4, y = 1 - i / 20, r = Math.sqrt(1 - y * y); tete.add(boule(.095, mat('#f6efe2', 'tissu'), Math.cos(A) * r * .16, H + .82 + y * .16, Math.sin(A) * r * .16, 10)); }
  }
  if (P.chapeau === 'casquette') {
    const m = mat(P.chapC, 'tissu'); dome(.7, mat(P.chapC, 'tissu'), H - .04, .98, .86, .92); visiere(.07, m, H - .05, hd / 2 - .02, .95, .16);
    tete.add(B(hw + .15, .2, hd + .15, m, 0, H - .03, 0, .09), boule(.07, m, 0, H + .57, 0, 12));
  }
  if (P.chapeau === 'police') {
    const m = mat('#1d2c58', 'tissu'), e = M(new THREE.CylinderGeometry(.12, .12, .05, 6), or(), 0, H + .15, hd / 2 + .16); e.rotation.x = PI / 2;
    tete.add(B(hw + .12, .26, hd + .12, m, 0, H - .02, 0, .1), B(hw + .36, .24, hd + .34, m, 0, H + .2, -.02, .11), B(hw + .14, .05, hd + .14, or(), 0, H - .07, 0, .02), e);
    visiere(.05, mat('#0e0f14', 'lisse', { roughness: .18, clearcoat: 1 }), H - .1, hd / 2 + .02, .7, .2);
  }
  if (P.chapeau === 'melon') {
    const m = mat('#24201f', 'tissu'); dome(.6, mat('#24201f', 'tissu'), H, 1, 1.05, .94);
    tete.add(cyl(.92, .92, .07, m, 0, H, 0, 44), cyl(.6, .6, .13, mat('#8d2f2a', 'tissu'), 0, H + .09, 0, 44));
  }
  if (P.lunettes) {
    const m = mat('#2a1c12', 'lisse', { roughness: .25 });
    for (const s of [-1, 1]) tete.add(M(new THREE.TorusGeometry(.18, .03, 12, 34), m, s * .2, Y - .01, hd / 2 + .05), B(.03, .03, .5, m, s * .5, Y + .02, hd / 2 - .2, .01));
    tete.add(B(.08, .035, .03, m, 0, Y + .02, hd / 2 + .06, .01));
  }
  if (P.barbe) for (let i = 0; i < 7; i++) meche(B(.24, .3, .16, mc, 0, 0, 0, .08), -.48 + i * .16, Y - hh / 2 + .04 + Math.abs(i - 3) * .06, hd / 2 - .02, -.1);
  racine.scale.setScalar(P.taille || 1);
  const q = { racine, corps, haut, tete, bg, bd, jg, jd, fm, P, H }; expr(q, 'serieux'); return q;
}
export function expr(p, nom, t = 1) {
  const cligne = !EXPR[nom].ferme && fr((t + p.P.graine * .37) / 2.7) < .05, m = texVisage(p.P, nom, cligne);
  if (p.fm.map !== m) { p.fm.map = m; p.fm.needsUpdate = true; }
}
export function pose(p, o = {}) {
  const s = (n, v) => n.rotation.set(...(v || [0, 0, 0]));
  s(p.bg.e, o.eg || [0, 0, -.1]); s(p.bd.e, o.ed || [0, 0, .1]); s(p.bg.c, o.cg || [-.15, 0, 0]); s(p.bd.c, o.cd || [-.15, 0, 0]);
  s(p.jg, o.jg); s(p.jd, o.jd); s(p.haut, o.haut); s(p.tete, o.tete); p.corps.position.y = o.y || 0;
}
export function marche(p, t, v = 7) {
  const a = Math.sin(t * v + p.P.graine), b = a * .55;
  pose(p, { jg: [b, 0, 0], jd: [-b, 0, 0], eg: [-b * .9, 0, -.1], ed: [b * .9, 0, .1], cg: [-.35, 0, 0], cd: [-.35, 0, 0], y: Math.abs(a) * .06, tete: [0, a * .04, 0] });
}

/* ---------- Les acteurs du monde 3D ---------- */
const PEAUX = ['#eda98a', '#8a5534', '#e2a276', '#5f3b28', '#f0bd9a', '#a86c43'];
const HABITS = [
  { salopette: 1, motif: 'carreaux', haut2: '#2a1512', bas: '#2f5590', poil: '#7a3d1c', taches: 1 }, { maille: 'tricot', bas: '#5b4636', poil: '#1d1512', coiffure: 'boucles' }, { capuche: 1, bas: '#39424f', poil: '#2b1a12' },
  { costume: '#a3272b', bas: '#2f323b', basM: 'tissu', chauss: '#1b1412', poil: '#3a2a20' }, { motif: 'rayures', haut2: '#f4efe2', bas: '#4a5668', poil: '#5a3620', barbe: 1 }, { maille: 'tricot', bas: '#2b4470', poil: '#a8431f' },
];
const FEMMES = [{ maille: 'tricot', coiffure: 'chignon', poil: '#c98b3a', bas: '#e9dfc9' }, { coiffure: 'long', poil: '#5a2c18', bas: '#2b4470' }, { capuche: 1, coiffure: 'long', poil: '#1d1512', bas: '#5b4636' }, { maille: 'tricot', coiffure: 'chignon', lunettes: 1, poil: '#2b1a12', bas: '#39465a' }];
const COULEURS = ['#c8352e', '#e0a22e', '#2f7d6a', '#3b4a78', '#d6577a', '#4a7bbd'];
const VERS = { face: 0, droite: PI / 2, gauche: -PI / 2, dos: PI, trois_quarts: .6 };
const s_ = Math.sin, va_ = (t, v, n) => s_(t * v + n);
/** geste → { h : humeur, va : vitesse, siege, lit, tenu, f(t, n, loc) → pose }. Un bras levé devant = angle x négatif. */
const JEU = {
  debout: { h: 'sourire', f: (t, n) => ({ tete: [0, va_(t, .9, n) * .12, 0], eg: [0, 0, -.1 - .02 * va_(t, 2, n)], ed: [0, 0, .1 + .02 * va_(t, 2, n)] }) },
  parle: { h: 'parle', f: (t, n) => ({ tete: [va_(t, 3, n) * .06, va_(t, 1.3, n) * .15, 0], ed: [-.55 + .2 * va_(t, 3.4, n), 0, .15], cd: [-1.1 + .3 * va_(t, 4.1, n), 0, -.2], eg: [-.35 + .15 * va_(t, 2.7, n), 0, -.1], cg: [-1 + .2 * va_(t, 3.1, n), 0, .2] }) },
  marche: { va: 1.35, v: 6.4, a: .55 }, court: { va: 3.4, v: 11, a: .95, h: 'effort' }, sprint: { va: 5.6, v: 14, a: 1.15, h: 'effort' },
  assis: { siege: 1, h: 'sourire', f: (t, n) => ({ tete: [0, va_(t, .8, n) * .14, 0], eg: [-.5, 0, -.08], ed: [-.5, 0, .08], cg: [-.7, 0, 0], cd: [-.7, 0, 0] }) },
  parle_assis: { siege: 1, h: 'parle', f: (t, n) => ({ tete: [va_(t, 3, n) * .06, .1, 0], eg: [-.5, 0, -.08], cg: [-.7, 0, 0], ed: [-.8 + .2 * va_(t, 3.3, n), 0, .1], cd: [-1 + .3 * va_(t, 4, n), 0, -.2] }) },
  conduit: { siege: 1, volant: 1, h: 'serieux', f: (t, n) => ({ tete: [0, va_(t, 1.1, n) * .1, 0], eg: [-1.15, 0, .05], ed: [-1.15, 0, -.05], cg: [-.35 + .08 * va_(t, 2, n), 0, .1], cd: [-.35 - .08 * va_(t, 2, n), 0, -.1] }) },
  pousse: { va: .8, v: 4.6, a: .4, caisse: 1, h: 'effort', bras: [-1.45, -.1], pench: .28 }, porte: { va: 1.1, v: 5.4, a: .42, tenu: 'carton', h: 'effort', bras: [-.75, -.8] },
  telephone: { tenu: 'mobile', h: 'parle', f: (t, n) => ({ tete: [0, va_(t, .8, n) * .1, -.08], ed: [-.95, 0, .35], cd: [-2, 0, -.35], eg: [-.3, 0, -.1], cg: [-.9 + .2 * va_(t, 3, n), 0, .2] }) },
  danse: { h: 'rire', f: (t, n) => ({ y: Math.abs(va_(t, 7, n)) * .16, eg: [-2.5 + .3 * va_(t, 7, n), 0, -.25], ed: [-2.5 - .3 * va_(t, 7, n), 0, .25], jg: [va_(t, 7, n) * .4, 0, 0], jd: [-va_(t, 7, n) * .4, 0, 0], haut: [0, va_(t, 3.5, n) * .25, va_(t, 3.5, n) * .08] }) },
  tombe: { h: 'surprise', chute: 1, f: (t, n, l) => ({ eg: [-2.2, 0, -.4], ed: [-2.2, 0, .4], jg: [-.35, 0, 0], jd: [-.6, 0, 0], corps: -PI / 2 * borne((l - .5) / .55) ** 2 }) },
  dort: { lit: 1, h: 'dort', f: t => ({ haut: [0, 0, 0], tete: [.05 * s_(t * 1.4), 0, 0], eg: [-.12, 0, -.05], ed: [-.12, 0, .05], corps: -PI / 2 }) },
  nage: { va: 1, h: 'effort', f: t => ({ corps: 1.35, y: .8, eg: [-1.6 + 1.5 * s_(t * 4), 0, 0], ed: [-1.6 - 1.5 * s_(t * 4), 0, 0], jg: [.35 * s_(t * 9), 0, 0], jd: [-.35 * s_(t * 9), 0, 0], tete: [-.9, 0, 0] }) },
  ramasse: { h: 'serieux', f: (t, n) => { const k = .5 + .5 * va_(t, 2.4, n); return { haut: [.75 * k, 0, 0], ed: [-1.1 * k, 0, 0], cd: [-.2, 0, 0], tete: [.15, 0, 0] }; } },
  repare: { h: 'serieux', outil: 'cle', f: (t, n) => ({ y: -.5, jg: [-1.45, 0, 0], jd: [1.1, 0, 0], haut: [.2, 0, 0], ed: [-.9, 0, 0], cd: [-.5 + .3 * va_(t, 9, n), 0, 0], eg: [-1, 0, 0], cg: [-.4, 0, 0], tete: [.2, 0, 0] }) },
  montre: { h: 'sourire', f: (t, n) => ({ tete: [0, -.3, 0], ed: [-1.45 + .06 * va_(t, 3, n), 0, .55], cd: [-.05, 0, 0], eg: [-.1, 0, -.1] }) },
  bras_croises: { h: 'serieux', f: (t, n) => ({ tete: [0, va_(t, .7, n) * .1, 0], eg: [-.75, 0, .12], ed: [-.85, 0, -.12], cg: [-.95, 0, 1.15], cd: [-.95, 0, -1.15] }) },
  creuse: { h: 'effort', outil: 'pelle', f: (t, n) => { const k = va_(t, 3.6, n); return { haut: [.35 + .3 * k, 0, 0], eg: [-1 + .3 * k, 0, .25], ed: [-1 + .3 * k, 0, -.25], cg: [-.4, 0, .3], cd: [-.4, 0, -.3] }; } },
  coupe: { h: 'effort', outil: 'hache', f: (t, n) => { const k = fr((t + n) / 1.1), q = k < .6 ? k / .6 : 1 - (k - .6) / .4; return { haut: [.35 - .5 * q, 0, 0], eg: [-.8 - 2 * q, 0, .25], ed: [-.8 - 2 * q, 0, -.25], cg: [-.2, 0, .3], cd: [-.2, 0, -.3] }; } },
  boit: { h: 'sourire', tenu: 'verre', f: (t, n) => { const k = .5 + .5 * va_(t, 1.5, n); return { ed: [-.9 - .5 * k, 0, -.05], cd: [-.9 - .7 * k, 0, -.3], tete: [-.2 * k, 0, 0] }; } },
  grimpe: { h: 'effort', f: t => ({ y: .5 + .5 * fr(t * .5), eg: [-2.6 + .35 * s_(t * 5), 0, 0], ed: [-2.6 - .35 * s_(t * 5), 0, 0], jg: [-.6 - .5 * s_(t * 5), 0, 0], jd: [-.6 + .5 * s_(t * 5), 0, 0] }) },
  frappe: { h: 'colere', f: (t, n) => { const k = Math.max(0, va_(t, 6, n)); return { haut: [.05, .5 * k - .2, 0], ed: [-1.5, 0, 0], cd: [-1.5 * (1 - k), 0, 0], eg: [-1.1, 0, 0], cg: [-1.5, 0, 0], jg: [-.25, 0, 0], jd: [.25, 0, 0] }; } },
  lance: { h: 'effort', f: (t, n) => { const k = fr((t + n) / 1.3), q = k < .55 ? k / .55 : 1 - (k - .55) / .45; return { haut: [-.15 * q, -.35 * q, 0], ed: [-1.2 - 1.9 * q, 0, .1], cd: [-.9 * q, 0, 0], eg: [-1, 0, 0] }; } },
  garde: { h: 'serieux', outil: 'torche', f: (t, n) => ({ ed: [-1.1, 0, .1], cd: [-.35, 0, 0], tete: [0, va_(t, .7, n) * .25, 0] }) },
  accroupi: { h: 'serieux', f: (t, n) => ({ y: -.45, jg: [-1.2, 0, -.1], jd: [-1.2, 0, .1], haut: [.25, 0, 0], eg: [-.8, 0, 0], ed: [-.8, 0, 0], tete: [-.1, va_(t, 1, n) * .2, 0] }) },
  non: { h: 'serieux', f: (t, n) => ({ tete: [0, .35 * va_(t, 7, n), 0], ed: [-.9, 0, .1], cd: [-1.3, 0, .3 * va_(t, 7, n)] }) }, oui: { h: 'sourire', f: (t, n) => ({ tete: [.18 * va_(t, 6, n), 0, 0], ed: [-1.2, 0, .1], cd: [-1.1, 0, 0] }) },
  appuye: { h: 'sourire', f: (t, n) => ({ haut: [.18, 0, 0], eg: [-.95, 0, .1], ed: [-.95, 0, -.1], cg: [-.5, 0, .2], cd: [-.5, 0, -.2], tete: [0, va_(t, .8, n) * .2, 0] }) },
};
const OUTILS = {
  pelle: () => { const g = new THREE.Group(); g.add(cyl(.05, .05, 1.9, mat('#9b6a43', 'bois'), 0, -.5, 0), B(.42, .55, .06, mat('#9aa0a8', 'lisse', { metalness: .85, roughness: .35 }), 0, -1.6, 0, .02)); return g; },
  hache: () => { const g = new THREE.Group(); g.add(cyl(.05, .05, 1.6, mat('#9b6a43', 'bois'), 0, -.45, 0), B(.1, .32, .55, mat('#9aa0a8', 'lisse', { metalness: .85, roughness: .35 }), 0, -1.15, .22, .03)); return g; },
  cle: () => B(.12, .9, .07, mat('#aab0b8', 'lisse', { metalness: .9, roughness: .3 }), 0, -.3, 0, .03),
  torche: () => { const g = new THREE.Group(); g.add(cyl(.07, .05, .9, mat('#6b4427', 'bois'), 0, .25, 0)); const f = boule(.17, mat('#ffb04a', 'lisse', { emissive: '#ff8a1f', emissiveIntensity: 3 }), 0, .85, 0); f.scale.y = 1.6; g.add(f); return g; },
  carton: () => B(1.15, .85, .8, mat('#b98a56', 'crepi', { relief: .4 }), 0, 0, 0, .03),
  mobile: () => B(.2, .4, .05, mat('#17181c', 'lisse', { roughness: .15 }), 0, 0, 0, .03),
  verre: () => cyl(.13, .1, .36, mat('#d9ecf5', 'lisse', { transparent: true, opacity: .55, roughness: .05 }), 0, 0, 0),
};
/** Même contrat que mannequin() dans monde3d.js : { g, h, l, p, va, maj(t, loc), point() }. */
export function acteurBloc(o, n = 0) {
  const J = JEU[o.geste] || JEU.debout, liste = o.femme ? FEMMES : HABITS, P = { ...liste[n % liste.length], haut: o.couleur || COULEURS[(n * 5 + (o.femme ? 4 : 0)) % COULEURS.length], peau: PEAUX[(n * 3 + (o.femme ? 2 : 0)) % PEAUX.length], graine: n + 1, assis: J.siege, ...o.look };
  if (P.costume && !o.couleur) P.haut = '#3b3f4a';
  const p = perso(P), g = new THREE.Group(), k = .535 * (o.enfant ? .7 : 1), cap = VERS[o.vers || (J.va ? 'droite' : 'face')] ?? 0, vit = o.vitesse || 1; p.racine.scale.setScalar(k); g.add(p.racine); g.rotation.y = cap;
  if (J.siege) { const b = mat('#8a5a34', 'bois'), c = new THREE.Group(); c.add(M(boite(.6, .07, .52, .025), b, 0, .235, -.02), M(boite(.6, .16, .05, .02), b, 0, .86, -.27), M(boite(.6, .12, .05, .02), b, 0, .62, -.27)); for (const x of [-.26, .26]) c.add(M(boite(.06, .94, .06, .015), b, x, .47, -.27), M(boite(.06, .22, .06, .015), b, x, .11, .2)); c.scale.setScalar(o.enfant ? .7 : 1); g.add(c); }
  if (J.volant) { const v = M(new THREE.TorusGeometry(.17, .025, 12, 32), mat('#22252b', 'lisse', { roughness: .6 }), 0, .86, .62); v.rotation.x = -.45; g.add(v); }
  if (J.caisse) g.add(M(boite(1, 1, 1, .03), mat('#b98a56', 'bois'), 0, .5, .98));
  if (J.outil) { const q = OUTILS[J.outil](); q.position.set(0, -.55, .15); if (J.outil === 'torche') q.rotation.x = 1.45; p.bd.c.add(q); }
  if (J.tenu === 'carton') { const q = OUTILS.carton(); q.position.set(0, .42, .92); p.haut.add(q); } else if (J.tenu) { const q = OUTILS[J.tenu](); q.position.set(0, -.62, .16); p.bd.c.add(q); }
  if (J.lit) { const bois = mat('#7a4a2a', 'bois'); g.add(M(boite(1.35, .3, 2.2, .03), bois, 0, .2), M(boite(1.35, .75, .1, .03), bois, 0, .5, -1.08), M(boite(1.28, .2, 2.1, .08), mat('#f4f1ea', 'tissu'), 0, .43), M(boite(.95, .16, .42, .07), mat('#ffffff', 'tissu'), 0, .57, -.78), M(boite(1.33, .34, 1.1, .1), mat(P.haut, 'tricot'), 0, .66, .5)); }
  const pas = (t) => { const a = s_(t * J.v * vit + n), b = a * J.a, c = J.bras; return { jg: [b, 0, 0], jd: [-b, 0, 0], eg: c ? [c[0], 0, .05] : [-b * .9, 0, -.1], ed: c ? [c[0], 0, -.05] : [b * .9, 0, .1], cg: [c ? c[1] : J.a > .8 ? -1.4 : -.35, 0, 0], cd: [c ? c[1] : J.a > .8 ? -1.4 : -.35, 0, 0], y: Math.abs(a) * .08 * J.a * 2, haut: [J.pench || (J.a > .8 ? .16 : 0), a * .06, 0], tete: [0, -a * .04, 0] }; };
  return {
    g, perso: p, h: (J.lit ? 1 : J.siege ? 1.78 : J.geste === 'nage' ? .9 : 1.84) * (o.enfant ? .7 : 1), l: J.lit ? 2.2 : (J.caisse && Math.abs(s_(cap)) > .5 ? 3 : 1.12) * (o.enfant ? .7 : 1), p: J.caisse ? 2.1 : .75, va: J.va ? J.va * vit * Math.round(s_(cap)) : 0,
    maj(t, loc = t) {
      const q = J.f ? J.f(t * vit, n, loc) : pas(t); if (J.siege) { q.jg = q.jd = null; q.y = -.1; }
      pose(p, q); p.corps.rotation.x = q.corps || 0; if (J.lit) { p.corps.position.set(0, 1.42, 1.62); } else p.corps.position.z = 0; if (J.chute) p.corps.position.y = .34 * borne((loc - .5) / .55);
      const h = o.humeur || J.h || 'serieux'; expr(p, h === 'parle' ? (fr(t * 3.1 + n * .4) < .5 || s_(t * 2.1 + n) > .8 ? 'sourire' : 'parle') : EXPR[h] ? h : 'serieux', t);
    },
    point: () => new THREE.Vector3().setFromMatrixPosition(p.tete.matrixWorld),
  };
}

/** Le même personnage, commandé par les poses de baton.js (format Motivation) : regarde vers +x, de trois quarts pour voir son visage. */
export function batonBloc(o = {}, n = 0) {
  const K = .62, p = perso({ graine: n + 1, ...HABITS[n % HABITS.length], ...o }), root = new THREE.Group(), main = new THREE.Group(); p.racine.scale.setScalar(K); p.racine.rotation.y = 1.22; root.add(p.racine); p.bd.c.add(main); main.position.set(0, -.5, .05); main.scale.setScalar(1 / K);
  return { root, main, pose(q, humeur = 'serieux', t = 0) {
    const g = k => q[k] || 0, haut = v => Math.abs(v) > 2 ? -Math.abs(v) : -v, assis = q.assis != null;
    pose(p, { haut: [g('pench'), 0, 0], tete: [-g('tete') * .8, 0, 0], eg: [haut(g('epG')), 0, -.08], ed: [haut(g('epD')), 0, .08], cg: [-Math.abs(g('coG')) * .8, 0, 0], cd: [-Math.abs(g('coD')) * .8, 0, 0], jg: [assis ? -1.45 : -(g('haG') - g('geG') * .55), assis ? -.12 : 0, 0], jd: [assis ? -1.45 : -(g('haD') - g('geD') * .55), assis ? .12 : 0, 0], y: assis ? (q.assis - .12) / K - .7 : 0 });
    expr(p, EXPR[humeur] ? humeur : 'serieux', t);
  } };
}

const dossards = new Map();
function dossard(num, c) {
  const k = num + c; if (dossards.has(k)) return dossards.get(k); const q = document.createElement('canvas'); q.width = q.height = 256; const x = q.getContext('2d'); x.fillStyle = c; x.font = '900 190px Titre,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(num, 128, 138);
  const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; dossards.set(k, t); return t;
}
/** Un joueur : maillot à manches courtes, short, chaussettes, crampons, numéro. jouer(t, …) règle la course, la frappe, la joie. */
export function footballeurBloc({ maillot, short, peau, gardien, num = 9 }, n = 0) {
  const clair = new THREE.Color(maillot).getHSL({}).l > .6, enc = clair ? '#15161a' : '#ffffff', p = perso({ foot: 1, haut: maillot, bas: short, basM: 'tissu', chauss: '#16171b', peau, graine: n + 1, gant: gardien, poil: ['#1d1512', '#2b1a12', '#5a3620', '#c98b3a', '#15110f'][n % 5], coiffure: n % 3 === 1 ? 'boucles' : 'meches', barbe: n % 4 === 2 }), g = new THREE.Group();
  p.racine.scale.setScalar(.56); g.add(p.racine);
  for (const [z, l, y] of [[-1, .78, .58], [1, .3, .8]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(l, l), new THREE.MeshStandardMaterial({ map: dossard(num, enc), transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })); q.position.set(z > 0 ? .3 : 0, y, z * (T.td / 2 + .006)); if (z < 0) q.rotation.y = PI; p.haut.add(q); }
  return { g, perso: p, bloc: 1, maj() {},
    jouer(t, { v = 0, tir = null, joie = 0, plonge = 0 } = {}) {
      const c = borne((v - 1) / 4), a = s_(t * (7 + c * 6) + n * 1.7), b = a * (.12 + .95 * c) * borne(v / .8), r = va_(t, 2.2, n) * .04; let q = { jg: [b, 0, 0], jd: [-b, 0, 0], eg: [-b * .95, 0, -.12], ed: [b * .95, 0, .12], cg: [-.35 - 1.05 * c, 0, 0], cd: [-.35 - 1.05 * c, 0, 0], haut: [.05 + .2 * c, a * .1 * c, 0], y: Math.abs(a) * .16 * c, tete: [-.1 * c, r, 0] }, h = c > .6 ? 'effort' : 'serieux';
      if (tir != null) { const k = tir < 0 ? s_((tir + 1) * PI) * .85 : -s_(borne(tir) * PI) * 1.45; q = { ...q, jd: [k, 0, 0], jg: [.12, 0, 0], eg: [-1, 0, -.75], ed: [.7, 0, .5], haut: [tir < 0 ? -.1 : .18, tir < 0 ? -.3 : .25, 0] }; h = 'effort'; }
      if (joie) { q = { ...q, eg: [-2.7, 0, -.3], ed: [-2.7, 0, .3], cg: [-.1, 0, 0], cd: [-.1, 0, 0], y: Math.abs(s_(t * 6 + n)) * .3 }; h = 'rire'; }
      if (gardien && !plonge) q = { ...q, eg: [-.9, 0, -.45], ed: [-.9, 0, .45], y: -.06, jg: [-.12, 0, -.12], jd: [-.12, 0, .12] }; if (plonge) { q = { ...q, eg: [-2.9, 0, -.05], ed: [-2.9, 0, .05], cg: [0, 0, 0], cd: [0, 0, 0], jg: [.2, 0, -.1], jd: [-.3, 0, .2] }; h = 'effort'; }
      pose(p, q); expr(p, h, t);
    } };
}
