// Personnages en blocs : cheveux sculptés, doigts, coutures, vrais vêtements, visage peint.
import { THREE, clamp, fr, hach, mat, motif, boite, M, B, cyl, boule } from './matieres.js';
const PI = Math.PI;

const EXPR = {
  serieux: { s: 'colere', b: 'plate' },
  sourire: { s: 'neutre', b: 'sourire' },
  retient: { s: 'tristes', b: 'pince', oeil: 1.16, rouge: 2.3 },
  craque: { s: 'hauts', b: 'pince', oeil: 1.3, rouge: 2.4 },
  rire: { s: 'hauts', b: 'grande', ferme: 1, rouge: 1.4 },
  surprise: { s: 'hauts', b: 'o', oeil: 1.3 },
};
const visages = new Map();
function texVisage(P, nom, cligne) {
  const cle = [nom, cligne, P.iris, P.poil, P.peau, P.taches, P.moustache].join(); if (visages.has(cle)) return visages.get(cle);
  const S = 1024, e = EXPR[nom], c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), ey = 520, ENC = '#1b1412'; x.lineCap = x.lineJoin = 'round';
  const ell = (X, Y, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill(); };
  for (const X of [215, 809]) { // joues
    const g = x.createRadialGradient(X, 690, 5, X, 690, 110);
    g.addColorStop(0, `rgba(235,70,70,${Math.min(.6, .24 * (e.rouge || 1))})`); g.addColorStop(1, 'rgba(235,70,70,0)');
    x.fillStyle = g; x.fillRect(X - 115, 575, 230, 230);
  }
  if (P.taches) for (let i = 0; i < 18; i++) ell((i % 2 ? 225 : 800) + (hach(i, 1, 2) - .5) * 140, 672 + (hach(i, 2, 5) - .5) * 70, 4 + hach(i, 3, 1) * 4, 5, 'rgba(140,70,35,.45)');
  [340, 684].forEach((X, i) => {
    const s = i ? 1 : -1;
    if (e.ferme || cligne) {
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
    const g = new THREE.Group(), c = new THREE.Group(), m = main(mp); g.position.set(s * (T.tw / 2 + .2), T.th - .2, 0); haut.add(g);
    g.add(B(.42, .62, .46, mh, 0, -.13, 0, .13), c); c.position.y = -.4; c.add(B(.4, .42, .44, mh, 0, -.13, 0, .11), B(.42, .1, .46, mh, 0, -.31, 0, .04), m);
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
    dome(.72, mat(P.chapC, 'tricot', { rep: 5 }), H + .02, .95, .92, .87); tete.add(B(hw + .24, .34, hd + .24, mat(P.chapC, 'tricot'), 0, H + .02, 0, .15));
    for (let i = 0; i < 40; i++) { const A = i * 2.4, y = 1 - i / 20, r = Math.sqrt(1 - y * y); tete.add(boule(.095, mat('#f6efe2', 'tissu'), Math.cos(A) * r * .16, H + .82 + y * .16, Math.sin(A) * r * .16, 10)); }
  }
  if (P.chapeau === 'casquette') {
    const m = mat(P.chapC, 'tissu'); dome(.7, mat(P.chapC, 'tissu', { rep: 7 }), H - .04, .98, .86, .92); visiere(.07, m, H - .05, hd / 2 - .02, .95, .16);
    tete.add(B(hw + .15, .2, hd + .15, m, 0, H - .03, 0, .09), boule(.07, m, 0, H + .57, 0, 12));
  }
  if (P.chapeau === 'police') {
    const m = mat('#1d2c58', 'tissu'), e = M(new THREE.CylinderGeometry(.12, .12, .05, 6), or(), 0, H + .15, hd / 2 + .16); e.rotation.x = PI / 2;
    tete.add(B(hw + .12, .26, hd + .12, m, 0, H - .02, 0, .1), B(hw + .36, .24, hd + .34, m, 0, H + .2, -.02, .11), B(hw + .14, .05, hd + .14, or(), 0, H - .07, 0, .02), e);
    visiere(.05, mat('#0e0f14', 'lisse', { roughness: .18, clearcoat: 1 }), H - .1, hd / 2 + .02, .7, .2);
  }
  if (P.chapeau === 'melon') {
    const m = mat('#24201f', 'tissu'); dome(.6, mat('#24201f', 'tissu', { rep: 7 }), H, 1, 1.05, .94);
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
export { clamp };
