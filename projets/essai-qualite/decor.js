// Décor : une rue française pleine de détails (volets, balcons, stores, vitrines, guirlandes, arbres).
import { THREE, hach, mat, M, B, cyl, boule, plaque, toile } from './matieres.js';
const PI = Math.PI;
const fer = () => mat('#1d1f24', 'lisse', { roughness: .45, metalness: .5 });

const feuille = new THREE.IcosahedronGeometry(1, 0);
export function feuillage(n, r, graine, c = ['#4b7a34', '#6b9445', '#38602b']) {
  const g = new THREE.Group(), d = new THREE.Object3D();
  c.forEach((coul, q) => {
    const m = new THREE.InstancedMesh(feuille, mat(coul, 'lisse', { roughness: .85, flatShading: true }), n);
    for (let i = 0; i < n; i++) {
      const A = hach(i, q, graine) * 6.28, y = hach(i, q, graine + 1) * 2 - 1, R = r * (.75 + .3 * hach(i, q, graine + 2)), k = Math.sqrt(1 - y * y);
      d.position.set(Math.cos(A) * k * R, y * R * .85, Math.sin(A) * k * R); d.rotation.set(A * 3, A, y * 3);
      d.scale.set(1, .55, 1).multiplyScalar(r * (.075 + .06 * hach(i, q, graine + 3))); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.castShadow = m.receiveShadow = true; g.add(m);
  });
  return g;
}
export function arbre(graine) {
  const g = new THREE.Group(); g.add(cyl(.16, .26, 3.4, mat('#6b4a31', 'bois'), 0, 1.7, 0));
  for (const [x, y, z, r] of [[0, 4.6, 0, 1.5], [.9, 4, .4, 1], [-.9, 4.2, -.2, 1.05], [.1, 5.5, .1, 1]]) {
    const f = feuillage(420, r, graine + x); f.position.set(x, y, z);
    g.add(f, M(new THREE.IcosahedronGeometry(r * .8, 2), mat('#2c5a22', 'lisse', { roughness: 1 }), x, y, z));
  }
  return g;
}
function fenetre(volets, g, x, y, z, i) {
  const blanc = mat('#f4efe3', 'bois', { relief: .3 }), pi = mat('#e9dfc9', 'pierre'), W = 1.15, H = 1.95, mv = mat(volets, 'bois', { relief: .5 });
  g.add(B(W + .34, H + .34, .16, pi, x, y, z + .02, .04), B(W + .5, .14, .34, pi, x, y - H / 2 - .18, z + .12, .04));
  g.add(B(W, H, .06, mat(i % 3 ? '#3c556b' : '#6d5a44', 'lisse', { roughness: .06, metalness: .1, envMapIntensity: 1.8 }), x, y, z + .1, .01));
  for (const s of [-1, 1]) g.add(B(.26, H * .92, .03, mat('#f7f1e4', 'tissu'), x + s * .4, y, z + .115, .012));
  g.add(B(.08, H, .09, blanc, x, y, z + .14, .02));
  for (const [dy, h] of [[.32, .07], [-H / 2 + .04, .09], [H / 2 - .04, .09]]) g.add(B(W, h, .1, blanc, x, y + dy, z + .14, .02));
  for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.set(x + s * (W / 2 + .33), y, z + .13); q.add(B(.54, H + .1, .08, mv, 0, 0, 0, .025));
    for (let k = 0; k < 11; k++) { const l = B(.42, .1, .05, mv, 0, -H / 2 + .16 + k * .165, .045, .02); l.rotation.x = .45; q.add(l); }
    q.rotation.y = s * -.12; g.add(q);
  }
}
function jardiniere(g, x, y, z, i) {
  const cs = ['#e5384a', '#ff8fb0', '#ffd34d', '#ffffff'], f = feuillage(60, .22, i, ['#3f7d2c', '#55983a']);
  f.scale.set(2.7, .9, .8); f.position.set(x, y + .2, z); g.add(B(1.3, .26, .3, mat('#8c4a2c', 'bois'), x, y, z, .05), f);
  for (let k = 0; k < 14; k++) g.add(boule(.065, mat(cs[(i + (k % 2)) % 4], 'lisse', { roughness: .7 }), x - .58 + k * .09, y + .32 + hach(k, i, 1) * .13, z + .06 + hach(k, i, 2) * .13, 10));
}
export function immeuble(o) {
  const { w = 8, etages = 3, c = '#f0d9b0', volets = '#2f6b5a', enseigne, boutique = '#1f4d46', store = ['#c8352e', '#fff6e8'], g0 = 1, toit = '#b5573a', vitrine = ['#d79a4b'] } = o;
  const g = new THREE.Group(), mur = mat(c, 'crepi'), pi = mat('#e6dac0', 'pierre'), D = 7, h0 = 4.1, he = 3.25, H = h0 + etages * he, z = D / 2;
  g.add(B(w, H, D, mur, 0, H / 2, 0, .05));
  for (const s of [-1, 1]) for (let y = .35, k = 0; y < H - .2; y += .62, k++) g.add(B(k % 2 ? .5 : .78, .56, .16, pi, s * (w / 2 - (k % 2 ? .25 : .39)), y, z + .03, .05));
  for (let e = 0; e <= etages; e++) { const der = e === etages; g.add(B(w + (der ? .5 : .1), der ? .42 : .2, der ? .7 : .34, pi, 0, h0 + e * he - .1, z + .06, .06)); }
  for (let k = 0; k < w * 2; k++) g.add(B(.18, .26, .3, pi, -w / 2 + .3 + k * .5, H - .44, z + .2, .04));
  const n = Math.round(w / 2.7);
  for (let e = 0; e < etages; e++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n), y = h0 + e * he + 1.55; fenetre(volets, g, x, y, z, i + e + g0);
    if ((i + e + g0) % 3 === 0) jardiniere(g, x, y - 1.05, z + .38, i + e + g0);
  }
  const yb = h0 + (g0 % etages) * he + .02; g.add(B(w * .82, .14, 1, pi, 0, yb, z + .5, .04)); // balcon
  for (let k = 0; k <= w * 3; k++) g.add(cyl(.022, .022, .8, fer(), -w * .4 + k * w * .8 / (w * 3), yb + .47, z + .95, 6));
  g.add(B(w * .82, .06, .07, fer(), 0, yb + .88, z + .95, .02), B(w * .82, .04, .05, fer(), 0, yb + .22, z + .95, .015));
  const bo = mat(boutique, 'bois', { relief: .4 }), vi = mat('#26313a', 'lisse', { roughness: .05, envMapIntensity: 1.7 });
  g.add(B(w * .9, 3.5, .22, bo, 0, 1.75, z + .06, .05), B(w * .5, 2.1, .1, vi, -w * .14, 1.75, z + .17, .02), B(1.25, 2.75, .14, bo, w * .29, 1.42, z + .19, .04), B(.86, 1.75, .06, vi, w * .29, 1.75, z + .27, .02));
  g.add(boule(.06, mat('#e6bb4c', 'lisse', { metalness: .9, roughness: .25 }), w * .29 + .48, 1.3, z + .32, 12), B(w * .5, .05, .5, mat('#b98a5a', 'bois'), -w * .14, .82, z + .1, .02));
  for (let k = 0; k < 3; k++) g.add(B(.08, 2.1, .08, bo, -w * .39 + (k + .5) * w * .167, 1.75, z + .24, .02));
  for (let k = 0; k < 9; k++) g.add(B(.42, .22, .2, mat(vitrine[k % vitrine.length], 'pierre'), -w * .35 + k * w * .052, .97 + (k % 2) * .24, z + .27, .09));
  const en = plaque(w * .82, .56, (x, W, h) => {
    x.fillStyle = boutique; x.fillRect(0, 0, W, h); x.strokeStyle = '#e9c877'; x.lineWidth = 7; x.strokeRect(12, 12, W - 24, h - 24);
    x.fillStyle = '#f5dfa6'; x.font = `800 ${h * .56}px Poppins`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '10px'; x.fillText(enseigne, W / 2, h * .54);
  }); en.position.set(0, 3.82, z + .19); g.add(en);
  const L = w * .88, nb = Math.round(L / .42);
  for (let k = 0; k < nb; k++) { // store rayé
    const m = mat(store[k % 2], 'tissu', { side: THREE.DoubleSide }), x = -L / 2 + (k + .5) * L / nb, t = B(L / nb + .005, .05, 1.65, m, x, 3.12, z + .92, .015); t.rotation.x = .42;
    const f = cyl(L / nb / 2, L / nb / 2, .05, m, x, 2.76, z + 1.66, 18); f.rotation.x = PI / 2; g.add(t, f);
  }
  const s = new THREE.Shape(); s.moveTo(-z - .35, 0); s.lineTo(z + .35, 0); s.lineTo(z - 1.1, 2.5); s.lineTo(-z + 1.1, 2.5);
  const gt = new THREE.ExtrudeGeometry(s, { depth: w + .2, bevelEnabled: false }); gt.translate(0, 0, -(w + .2) / 2);
  const t = M(gt, mat(toit, 'tuiles'), 0, H + .1, 0); t.rotation.y = -PI / 2; g.add(t);
  for (const k of [-1, 1]) {
    g.add(B(.7, 1.9, .9, mat('#b9674a', 'pierre'), k * w * .33, H + 3, -.6, .05));
    for (const d of [-.2, .2]) g.add(cyl(.1, .13, .45, mat('#a4452c'), k * w * .33, H + 4.15, -.6 + d, 14));
  }
  return g;
}
export function mairie() {
  const g = new THREE.Group(), p = mat('#efe3c8', 'pierre');
  g.add(B(20, 9, 6, p, 0, 4.5, 0, .08), B(21, .5, 7, p, 0, 9, 0, .1), B(5, 14, 5, p, 0, 7, 1.2, .08), B(5.7, .5, 5.7, p, 0, 14, 1.2, .1), B(10.4, .6, 2.6, p, 0, 5.2, 4, .08));
  for (let e = 0; e < 2; e++) for (const x of [-8, -5.2, 5.2, 8]) fenetre('#7b93a8', g, x, 2.4 + e * 3.8, 3, 1);
  for (let i = 0; i < 6; i++) g.add(cyl(.3, .34, 5, p, -4.4 + i * 1.76, 2.5, 4.9));
  const t = M(new THREE.ConeGeometry(3.9, 5.5, 4), mat('#54616e', 'tuiles', { rep: 6 }), 0, 17, 1.2); t.rotation.y = PI / 4; g.add(t);
  const cadran = toile(2, 2, (x, W) => {
    const c = W / 2; x.fillStyle = '#fff8e6'; x.fillRect(0, 0, W, W); x.strokeStyle = '#1b1412'; x.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const A = i * PI / 6; x.lineWidth = i % 3 ? 8 : 18; x.beginPath(); x.moveTo(c + Math.sin(A) * c * .86, c - Math.cos(A) * c * .86); x.lineTo(c + Math.sin(A) * c * .7, c - Math.cos(A) * c * .7); x.stroke(); }
    for (const [dx, dy, l] of [[90, 50, 20], [-40, -170, 13]]) { x.lineWidth = l; x.beginPath(); x.moveTo(c, c); x.lineTo(c + dx, c + dy); x.stroke(); }
  });
  g.add(M(new THREE.CircleGeometry(1.25, 48), new THREE.MeshPhysicalMaterial({ map: cadran, roughness: .4 }), 0, 11.6, 3.73), M(new THREE.TorusGeometry(1.27, .1, 12, 48), mat('#d9ab45', 'lisse', { metalness: .8, roughness: .3 }), 0, 11.6, 3.74));
  return g;
}
export function reverbere() {
  const g = new THREE.Group(), f = fer();
  g.add(cyl(.09, .13, 4.3, f, 0, 2.15, 0), cyl(.22, .3, .5, f, 0, .25, 0), cyl(.16, .16, .1, f, 0, 1, 0), B(.9, .06, .06, f, 0, 3.8, 0, .02), cyl(.2, .2, .07, f, 0, 4.32, 0, 6));
  g.add(M(new THREE.CylinderGeometry(.3, .18, .62, 6), mat('#fff2cf', 'lisse', { emissive: '#ffc766', emissiveIntensity: .7, roughness: .2 }), 0, 4.65, 0), M(new THREE.ConeGeometry(.42, .36, 6), f, 0, 5.12, 0), boule(.07, f, 0, 5.33, 0, 12));
  return g;
}
export function panneauRegle() {
  const g = new THREE.Group(), b = mat('#7a5233', 'bois'); g.add(B(2.75, 2.3, .16, b, 0, 2.3, 0, .06));
  for (const s of [-1, 1]) g.add(B(.17, 3.5, .17, b, s * 1.08, 1.7, -.12, .04));
  const f = plaque(2.52, 2.07, (x, W, H) => {
    const T = (t, y, s, c, p = 900) => { x.fillStyle = c; x.font = `${p} ${H * s}px Poppins`; x.fillText(t, W / 2, H * y); };
    x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, W, H); x.fillStyle = '#c62f2a'; x.fillRect(0, 0, W, H * .24); x.textAlign = 'center'; x.textBaseline = 'middle';
    T('ARRÊTÉ DU MAIRE', .125, .105, '#fff', 800); T('INTERDIT', .41, .2, '#1b1412'); T('DE RIRE', .62, .2, '#c62f2a'); T('Amende : 100 €', .85, .1, '#1b1412', 700);
  }); f.position.set(0, 2.3, .085); g.add(f);
  for (const [x, y] of [[-1.31, 3.38], [1.31, 3.38], [-1.31, 1.22], [1.31, 1.22]]) g.add(boule(.045, mat('#cfc8bb', 'lisse', { metalness: .8, roughness: .35 }), x, y, .09, 12));
  return g;
}
export function guirlande(a, b, n, creux) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), Z = new THREE.Vector3(...b), cs = ['#d8322f', '#ffffff', '#2657b8', '#ffc93c'], F = [];
  const p = k => { const v = A.clone().lerp(Z, k); v.y -= creux * 4 * k * (1 - k); return v; };
  g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => p(i / 12))), 40, .022, 5), mat('#2b2623')));
  const s = new THREE.Shape(); s.moveTo(-.24, 0); s.lineTo(.24, 0); s.lineTo(0, -.56); const gf = new THREE.ShapeGeometry(s);
  for (let i = 1; i < n; i++) { const f = M(gf, mat(cs[i % 4], 'tissu', { side: THREE.DoubleSide })); f.position.copy(p(i / n)); f.rotation.y = Math.atan2(-(Z.z - A.z), Z.x - A.x); g.add(f); F.push(f); }
  g.userData.bouge = t => F.forEach((f, i) => { f.rotation.x = Math.sin(t * 2.4 + i * .7) * .28; }); return g;
}
export function pigeon() {
  const g = new THREE.Group(), gr = mat('#8b95a3', 'tissu'), fo = mat('#5d6875', 'tissu'), or = mat('#e8912d'), corps = boule(.3, gr, 0, .32, 0); corps.scale.set(.8, .85, 1.25);
  const cou = boule(.17, mat('#3f7f74', 'tissu'), 0, .55, .24), tete = boule(.17, gr, 0, .74, .3), bec = M(new THREE.ConeGeometry(.05, .17, 10), or, 0, .72, .5); bec.rotation.x = PI / 2;
  const queue = B(.26, .06, .36, fo, 0, .3, -.44, .025); queue.rotation.x = .2; g.add(corps, cou, tete, bec, queue);
  const ailes = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .2, .42, 0); a.add(B(.1, .32, .56, fo, s * .06, -.08, -.04, .045)); g.add(a); return a; });
  for (const s of [-1, 1]) g.add(boule(.05, mat('#ffffff'), s * .13, .78, .37, 12), boule(.028, mat('#0d0806'), s * .155, .78, .41, 10), cyl(.022, .022, .16, or, s * .1, .06, 0, 8));
  return { g, ailes, bat: k => ailes.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * k; }) };
}
export function sol(w, l, m, y = 0) {
  const g = new THREE.PlaneGeometry(w, l), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * l);
  const o = M(g, m, 0, y, 0); o.rotation.x = -PI / 2; o.castShadow = false; return o;
}
