// moteur-blocs : monte une vidéo « histoire en blocs » à partir d'un PLAN DE MONTAGE (données),
// sans que l'agent écrive de code. Le serveur fabrique la page : <importmap three> + lancer(PLAN).
//
// PLAN = {
//   largeur, hauteur, duree,
//   personnages: { id: { nom, peau, cheveux, coiffure, haut, bas, chapeau, chapeauCouleur, cravate, lunettes, motif, taille } },
//   plans: [{ t, decor, cadre, sujet, action, expression, parle, autres:[{qui, action, expression}], foule,
//             objet:{type, texte, couleur}, enseigne, ambiance, titre, incrust:[{style, t, sous, a, de, jusqua}], fondu }],
//   ambiance, neige,                           // style du projet : ambiance par défaut, flocons
//   mots: [[mot, debut, fin, jaune?]],          // sous-titres, calculés par le serveur depuis la voix
//   pieces: { slug: { type: 'decor'|'objet', url } },   // modules de la bibliothèque partagée
// }
// Repère : le sujet se tient en (0,0,0) et regarde la caméra (+z). Le fond est vers -z.
import * as K from './bloc.js';
const { THREE } = K;

const FONTES = ['700', '800', '900'].map(p => [p, new URL(`../../assets/fonts/poppins-${p}.woff2`, import.meta.url).href]);

const CSS = `
html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}
#hud{position:fixed;inset:0;pointer-events:none;font-family:Poppins,sans-serif}
.cap{position:absolute;left:0;right:0;top:60%;text-align:center;font-weight:800;font-size:86px;color:#fff;letter-spacing:-.01em;-webkit-text-stroke:14px #111;paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,.35);transform-origin:50% 50%;padding:0 40px}
.cap.j{color:#ffd23a}
.chap{position:absolute;left:44px;top:150px;background:#ffcf2e;color:#111;font-weight:900;font-size:38px;padding:8px 20px 6px;border-radius:10px;letter-spacing:.02em;transform-origin:0 50%;box-shadow:0 6px 0 rgba(0,0,0,.25)}
.nom{position:absolute;left:60px;bottom:420px;transform-origin:0 50%}
.nom b{display:block;background:#ffcf2e;color:#111;font-weight:900;font-size:64px;padding:6px 26px 2px;border-radius:12px 12px 12px 0}
.nom i{display:inline-block;background:#111;color:#fff;font-style:normal;font-weight:700;font-size:34px;padding:4px 18px;border-radius:0 0 10px 10px}
.chrono{position:absolute;left:50%;top:210px;font-weight:900;font-size:96px;padding:6px 36px;border-radius:26px;background:#1a0d10;border:6px solid #ff3b45;color:#ff3b45;font-variant-numeric:tabular-nums;box-shadow:0 0 40px rgba(255,59,69,.45)}
.tampon{position:absolute;left:50%;top:9%;font-weight:900;font-size:130px;color:#e8262f;border:14px solid #e8262f;border-radius:26px;padding:0 40px;transform-origin:50% 50%;background:rgba(255,255,255,.12);letter-spacing:.02em;white-space:nowrap;text-align:center}
.tampon small{display:block;font-size:64px;margin-top:-24px}
.onomat{position:absolute;left:50%;top:21%;font-weight:900;font-size:140px;color:#ffcf2e;-webkit-text-stroke:16px #111;paint-order:stroke fill;transform-origin:50% 50%;white-space:nowrap}
.gros{position:absolute;left:6%;right:6%;top:30%;text-align:center;font-weight:900;font-size:110px;line-height:1.05;color:#fff;-webkit-text-stroke:16px #111;paint-order:stroke fill;transform-origin:50% 50%}
.gros small{display:block;font-size:56px;color:#ffd23a}
.bulle{position:absolute;left:50%;top:12%;max-width:760px;background:#fff;color:#111;font-weight:800;font-size:58px;line-height:1.1;padding:26px 40px;border-radius:60px;border:8px solid #111;transform-origin:50% 100%;text-align:center}
.bulle:after{content:'';position:absolute;left:46%;bottom:-62px;width:44px;height:44px;border-radius:50%;background:#fff;border:8px solid #111}
#fondu{position:fixed;inset:0;background:#000;opacity:0}
`;

// ---------- cadres (caméra autour du sujet en 0,0,0) ----------
const CADRES = {
  large:          { de: [.6, 3, 13], a: [.9, 3.3, 15], vise: [0, 2.2, -6], fov: 50 },
  decor:          { de: [0, 6, 22], a: [0, 5, 18], vise: [0, 2, -6], fov: 50 },
  moyen:          { de: [1.9, 2.4, 6.4], a: [1.5, 2.35, 5.4], vise: [0, 1.95, 0], fov: 42 },
  gros:           { de: [.6, 2.6, 6.2], a: [.4, 2.55, 5.4], vise: [0, 2.3, 0], fov: 38, flou: 1 },
  visage:         { de: [.3, 2.6, 5.4], a: [.15, 2.6, 4.9], vise: [0, 2.45, 0], fov: 34, flou: 1 },
  plongee:        { de: [0, 6.5, 8], a: [0, 6, 7], vise: [0, 1.8, 0], fov: 48 },
  contre_plongee: { de: [.9, .7, 4.6], a: [.6, .8, 4], vise: [0, 2.7, 0], fov: 48 },
  travelling:     { de: [-6, 2.3, 6.5], a: [6, 2.3, 6.5], vise: [-1, 1.9, 0], viseA: [1, 1.9, 0], fov: 44 },
  zoom:           { de: [.3, 2.5, 10], a: [.1, 2.6, 3.2], vise: [0, 2.4, 0], fov: 40 },
  objet:          { de: [2.7, 1.7, 3.6], a: [2.3, 1.5, 2.9], vise: [1.6, .7, .6], fov: 38, flou: 1 },
  groupe:         { de: [0, 3.2, 10], a: [0, 3, 9], vise: [0, 2, -1.5], fov: 50 },
};

// ---------- ambiances ----------
const AMBIANCES = {
  jour: { haut: '#4f9fe8', horizon: '#d6ecfa', soleil: 2.1, ciel: .85, couleur: '#fff3e0' },
  soir: { haut: '#5a4fa8', horizon: '#f6a86b', soleil: 1.5, ciel: .6, couleur: '#ffb27a' },
  nuit: { haut: '#0c1433', horizon: '#26355e', soleil: .35, ciel: .35, couleur: '#9fb5ff' },
};

// ---------- décors (chacun dans son groupe, centré sur le sujet) ----------
const sol = (couleur, taille = 120) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), K.mat(couleur, { roughness: .95 })); m.rotation.x = -Math.PI / 2; m.position.y = -.02; m.receiveShadow = true; return m; };
const enseigneTex = (texte, { fond = '#fbf7ee', encre = '#1d1a1c', w = 4, h = 1 } = {}) =>
  K.panneau({ w, h, fond, bord: encre, pieds: false, hPieds: 0, lignes: [{ t: texte, taille: Math.min(.62, 3.6 * w / Math.max(4, texte.length) / 1.6), couleur: encre }] });
const faceAvant = m => { m.rotation.y = -Math.PI / 2; return m; }; // maison() regarde +x ; on la tourne vers +z

function horlogeObj(texte) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#fbf7ee'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.lineWidth = 22; x.strokeStyle = '#1d1a1c'; x.stroke();
  x.fillStyle = '#1d1a1c'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.arc(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200, 14, 0, 7); x.fill(); }
  x.lineCap = 'round'; x.lineWidth = 22; x.beginPath(); x.moveTo(256, 256); x.lineTo(256, 110); x.stroke(); x.lineWidth = 16; x.beginPath(); x.moveTo(256, 256); x.lineTo(370, 256); x.stroke();
  if (texte) { x.font = '900 60px Poppins'; x.textAlign = 'center'; x.fillText(texte, 256, 360); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const d = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); g.add(d); return g;
}

function batiment(w, h, d, couleur) { const g = new THREE.Group(), b = K.bloc(w, h, d, couleur, .08); b.position.y = h / 2; g.add(b); return g; }
function fenetres(g, w, h, d, { rangs = 2, cols = 3, y0 = 1.8 } = {}) {
  const verre = K.mat('#9cc7e6', { roughness: .15, envMapIntensity: 1.2 });
  for (let r = 0; r < rangs; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + .5) * w / cols, y = y0 + r * 2.3;
    const f = K.bloc(1.1, 1.4, .12, '#f6f6f2', .04); f.position.set(x, y, d / 2 + .03); g.add(f);
    const v = new THREE.Mesh(new THREE.BoxGeometry(.86, 1.14, .05), verre); v.position.set(x, y, d / 2 + .1); g.add(v);
  }
}

const DECORS = {
  rue(o) { const g = new THREE.Group(), R = { scene: g }; K.rue(R, { graine: o.graine || 7, nuit: o.ambiance === 'nuit' }); K.montagnes(R); return g; },

  place(o) {
    const g = new THREE.Group(); g.add(sol('#d9cbb4'));
    const herbe = sol('#7cc36b', 400); herbe.position.y = -.05; g.add(herbe);
    const bassin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, .6, 40), K.mat('#cfc6b8')); bassin.position.set(0, .3, -9); bassin.castShadow = bassin.receiveShadow = true;
    const eau = new THREE.Mesh(new THREE.CircleGeometry(2.35, 40), K.mat('#5fb4e8', { roughness: .1 })); eau.rotation.x = -Math.PI / 2; eau.position.set(0, .58, -9);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(.25, .35, 1.8, 16), K.mat('#cfc6b8')); jet.position.set(0, 1.4, -9); g.add(bassin, eau, jet);
    const tour = batiment(3, 12, 3, '#e8dcc4'); tour.position.set(-7, 0, -15); g.add(tour);
    const toitTour = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3, 4), K.mat('#33343d')); toitTour.position.set(-7, 13.5, -15); toitTour.rotation.y = Math.PI / 4; g.add(toitTour);
    const h = horlogeObj(o.texte_horloge); h.scale.setScalar(1.15); h.position.set(-7, 9.6, -13.45); g.add(h);
    const cols = ['#d9493b', '#f2bf3c', '#3c8ad1', '#ea8434', '#4fae6a', '#e8e1d3', '#7b5bc9'];
    for (let i = 0; i < 9; i++) { const a = -1.25 + i * (2.5 / 8); if (Math.abs(a + .45) < .12) continue;
      const m = faceAvant(K.maison({ w: 4.4, h: 5 + (i % 3) * 1.6, color: cols[i % cols.length] }));
      const r = 19; m.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); m.rotation.y = -Math.PI / 2 - a; g.add(m); }
    for (const x of [-5, 5]) { const l = K.lampadaire(o.ambiance === 'nuit'); l.position.set(x, 0, -4); g.add(l); }
    for (const [x, z] of [[-9, -3], [9, -4], [11, -11]]) { const a = K.arbre(1.1); a.position.set(x, 0, z); g.add(a); }
    return g;
  },

  mairie(o) {
    const g = new THREE.Group(); g.add(sol('#d9cbb4')); const herbe = sol('#7cc36b', 400); herbe.position.y = -.05; g.add(herbe);
    const b = batiment(15, 7.5, 5, '#efe6d2'); b.position.z = -9; fenetres(b, 15, 7.5, 5, { rangs: 2, cols: 6 }); g.add(b);
    for (let i = 0; i < 3; i++) { const m = K.bloc(9 - i * .8, .35, 1.4, '#dcd4c4', .04); m.position.set(0, .17 + i * .35, -5.6 - i * .6); g.add(m); }
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.32, .36, 6.2, 20), K.mat('#f8f4ea')); c.position.set(-5 + i * 2, 3.1 + 1, -6); c.castShadow = true; g.add(c); }
    const fr = new THREE.Shape(); fr.moveTo(-8, 0); fr.lineTo(8, 0); fr.lineTo(0, 2.6); fr.closePath();
    const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 1.4, bevelEnabled: false }), K.mat('#f3ecdd')); fm.position.set(0, 7.5 + 1.1, -6.7); fm.castShadow = true; g.add(fm);
    const ens = enseigneTex(o.enseigne || 'MAIRIE', { w: 5, h: 1.1 }); ens.position.set(0, 6.4 + 1.1, -5.55); g.add(ens);
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 5, 10), K.mat('#c9c9c9', { metalness: .6, roughness: .3 })); mat.position.set(0, 7.5 + 1.1 + 2.6 + 2.5, -6.2); g.add(mat);
    const dr = new THREE.Group(); [['#2b4fae'], ['#f5f5f5'], ['#d8262f']].forEach(([c], i) => { const p = K.bloc(.6, 1.1, .04, c, .01); p.position.set(.32 + i * .6, 0, 0); dr.add(p); });
    dr.position.set(0, 7.5 + 1.1 + 2.6 + 4.3, -6.2); g.add(dr);
    for (const x of [-7, 7]) { const l = K.lampadaire(o.ambiance === 'nuit'); l.position.set(x, 0, -3); g.add(l); const a = K.arbre(1.2); a.position.set(x * 1.6, 0, -6); g.add(a); }
    return g;
  },

  boutique(o) {
    const g = new THREE.Group(); g.add(sol('#7cc36b', 400));
    const trot = K.bloc(30, .2, 5, '#d7d5d0', .04); trot.position.set(0, -.08, -1.5); g.add(trot);
    const route = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), K.mat('#5b5f66', { roughness: .9 })); route.rotation.x = -Math.PI / 2; route.position.set(0, -.01, 5); route.receiveShadow = true; g.add(route);
    const coul = o.couleur || '#e8b04a';
    const b = batiment(9, 6, 3.2, coul); b.position.z = -5.6; g.add(b);
    const vitrine = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.4, .1), K.mat('#bfe0f2', { roughness: .08, envMapIntensity: 1.4 })); vitrine.position.set(-1.3, 1.5, -3.95); g.add(vitrine);
    const cadre = K.bloc(5.8, 2.8, .16, '#f6f6f2', .04); cadre.position.set(-1.3, 1.5, -4.02); g.add(cadre);
    const porte = K.bloc(1.3, 2.4, .16, '#6b3a24', .05); porte.position.set(2.9, 1.2, -3.94); g.add(porte);
    for (let i = 0; i < 9; i++) { const s = K.bloc(1, .12, 1.7, i % 2 ? '#f6f6f2' : (o.rayures || '#d9493b'), .03); s.position.set(-4 + i, 3.25, -3.2); s.rotation.x = .35; g.add(s); }
    const ens = enseigneTex(o.enseigne || 'BOUTIQUE', { w: 6.5, h: 1.1 }); ens.position.set(0, 4.5, -3.92); g.add(ens);
    if (o.rideau) { const r = K.bloc(5.8, 2.8, .14, '#9aa0a8', .02); r.position.set(-1.3, 1.5, -3.86); g.add(r);
      for (let i = 0; i < 9; i++) { const l = K.bloc(5.8, .04, .02, '#7d838c', .01); l.position.set(-1.3, .3 + i * .3, -3.78); g.add(l); } }
    for (const x of [-10, 10]) { const m = faceAvant(K.maison({ w: 5.6, d: 6, h: 6.5, color: x < 0 ? '#3c8ad1' : '#4fae6a' })); m.position.set(x, 0, -6); g.add(m); }
    const l = K.lampadaire(o.ambiance === 'nuit'); l.position.set(-5.5, 0, .4); g.add(l);
    return g;
  },

  parc() {
    const g = new THREE.Group(); g.add(sol('#7cc36b', 400));
    const allee = new THREE.Mesh(new THREE.PlaneGeometry(3, 60), K.mat('#e3cf9f', { roughness: 1 })); allee.rotation.x = -Math.PI / 2; allee.position.set(0, 0, -20); allee.receiveShadow = true; g.add(allee);
    const banc = new THREE.Group(); const as = K.bloc(2.4, .14, .7, '#a8673a', .04); as.position.y = .7; const dos = K.bloc(2.4, .6, .12, '#a8673a', .04); dos.position.set(0, 1.15, -.32);
    banc.add(as, dos); for (const x of [-1, 1]) { const p = K.bloc(.12, .7, .6, '#33343d', .02); p.position.set(x, .35, 0); banc.add(p); } banc.position.set(-3.4, 0, -2.2); banc.rotation.y = .4; g.add(banc);
    const port = new THREE.Group(); for (const x of [-1.6, 1.6]) for (const z of [-.6, .6]) { const p = K.bloc(.16, 3.4, .16, '#d9493b', .04); p.position.set(x, 1.6, z * .8); p.rotation.x = z * .25; port.add(p); }
    const bar = K.bloc(3.5, .16, .16, '#d9493b', .04); bar.position.y = 3.3; port.add(bar);
    for (const x of [-.7, .7]) { const s = K.bloc(.7, .08, .4, '#f2bf3c', .03); s.position.set(x, 1, 0); port.add(s);
      for (const d of [-.3, .3]) { const c = K.bloc(.03, 2.3, .03, '#888', .01); c.position.set(x + d, 2.15, 0); port.add(c); } }
    port.position.set(4.5, 0, -5); g.add(port);
    const mare = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), K.mat('#4fa6dd', { roughness: .1 })); mare.rotation.x = -Math.PI / 2; mare.position.set(-5.5, .01, -9); g.add(mare);
    for (let i = 0; i < 3; i++) { const c = new THREE.Group(); const corps = K.bloc(.5, .35, .7, '#f6f6f2', .15); corps.position.y = .2; const t = K.bloc(.3, .3, .3, '#4fae6a', .12); t.position.set(0, .5, .3);
      const bec = K.bloc(.16, .08, .2, '#f2a13c', .03); bec.position.set(0, .48, .52); c.add(corps, t, bec); c.position.set(-6.4 + i * 1.1, 0, -8.6 + (i % 2) * .8); c.rotation.y = i; g.add(c); }
    const sable = K.bloc(3, .3, 3, '#e9d59a', .05); sable.position.set(5, .15, 1.5); g.add(sable);
    for (const [x, z, s] of [[-9, -4, 1.3], [8, -10, 1.5], [-11, -14, 1.6], [3, -16, 1.2], [11, -2, 1.1], [-3, -20, 1.4]]) { const a = K.arbre(s); a.position.set(x, 0, z); g.add(a); }
    return g;
  },

  maison(o) {
    const g = new THREE.Group(); g.add(sol('#7cc36b', 400));
    // w ≤ d : sinon le kit cache fenêtres et porte dans le mur
    const m = faceAvant(K.maison({ w: 6, d: 6.6, h: 5.6, color: o.couleur || '#f08a8a' })); m.position.set(0, 0, -8); g.add(m);
    const allee = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6), K.mat('#d7d5d0')); allee.rotation.x = -Math.PI / 2; allee.position.set(1.75, .01, -2.5); g.add(allee);
    for (let x = -7; x <= 7; x += .7) { if (x > .9 && x < 2.6) continue; const p = K.bloc(.18, 1, .1, '#f6f6f2', .04); p.position.set(x, .5, -3.6); g.add(p); }
    const tr = K.bloc(14.4, .1, .06, '#f6f6f2', .02); tr.position.set(0, .75, -3.6); g.add(tr);
    for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), K.mat(['#e0569b', '#f2bf3c', '#9b59d0'][i % 3])); f.position.set(-6.5 + i * .45 + (i > 7 ? 2 : 0), .25, -4.5); g.add(f); }
    const bal = K.bloc(.5, .4, .6, '#3c8ad1', .08); bal.position.set(3.2, 1.3, -3.3); const pb = K.bloc(.1, 1.1, .1, '#33343d', .02); pb.position.set(3.2, .55, -3.3); g.add(bal, pb);
    if (o.enseigne) { const p = K.panneau({ w: 2.8, h: 1.2, hPieds: 1, lignes: [{ t: o.enseigne, taille: .32, couleur: '#c9302c' }] }); p.position.set(-3.2, 0, -2.6); g.add(p); }
    for (const [x, z] of [[-8, -9], [8, -11], [-12, -2]]) { const a = K.arbre(1.3); a.position.set(x, 0, z); g.add(a); }
    return g;
  },

  estrade(o) {
    const g = new THREE.Group();
    const plancher = K.bloc(20, .4, 14, '#9a6b42', .04); plancher.position.set(0, -.2, -2); g.add(plancher);
    const fond = sol('#141018', 400); fond.position.y = -.6; g.add(fond);
    for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 10, 12), K.mat(o.couleur || '#b3192a', { roughness: .7 })); p.position.set(-12 + i * .95, 5, -8 + (i % 2) * .35); p.castShadow = p.receiveShadow = true; g.add(p); }
    const lambr = K.bloc(26, 1.4, .6, '#7a0f1c', .06); lambr.position.set(0, 9.6, -7.4); g.add(lambr);
    if (o.enseigne) { const e = enseigneTex(o.enseigne, { w: 7, h: 1.2, fond: '#ffd23a' }); e.position.set(0, 7.2, -7.2); g.add(e); }
    for (const x of [-6, 6]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.5, .8, 1, 16, 1, true), K.mat('#22232a', { side: THREE.DoubleSide })); s.position.set(x, 8.5, 2); s.lookAt(0, 0, 0); g.add(s);
      const b = new THREE.Mesh(new THREE.CircleGeometry(.5, 20), K.mat('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 3 })); b.position.copy(s.position); b.lookAt(0, 0, 0); g.add(b); }
    return g;
  },

  interieur(o) {
    const g = new THREE.Group();
    const plancher = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), K.mat('#b98654', { roughness: .8 })); plancher.rotation.x = -Math.PI / 2; plancher.position.set(0, 0, -1); plancher.receiveShadow = true; g.add(plancher);
    const mur = K.bloc(14, 7, .3, o.couleur || '#f1e3c8', .02); mur.position.set(0, 3.5, -6); g.add(mur);
    const murG = K.bloc(.3, 7, 12, o.couleur || '#ead7b6', .02); murG.position.set(-7, 3.5, -1); g.add(murG);
    const fen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), K.mat('#bfe4ff', { emissive: '#bfe4ff', emissiveIntensity: .6 })); fen.position.set(3, 3.6, -5.84); g.add(fen);
    const cf = K.bloc(2.9, 2.5, .12, '#f6f6f2', .03); cf.position.set(3, 3.6, -5.9); g.add(cf);
    const cadre = K.bloc(1.6, 1.2, .08, '#c9a24a', .02); cadre.position.set(-2.6, 4, -5.82); g.add(cadre);
    const toile = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .9), K.mat('#6fa7d8')); toile.position.set(-2.6, 4, -5.77); g.add(toile);
    const table = new THREE.Group(); const pl = K.bloc(2.4, .14, 1.3, '#8e5a33', .04); pl.position.y = 1.05; table.add(pl);
    for (const x of [-1, 1]) for (const z of [-.5, .5]) { const p = K.bloc(.12, 1, .12, '#8e5a33', .02); p.position.set(x, .5, z); table.add(p); }
    table.position.set(-3.2, 0, -2.5); g.add(table);
    const tapis = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), K.mat('#c44f6a')); tapis.rotation.x = -Math.PI / 2; tapis.position.set(0, .01, -.6); g.add(tapis);
    const lamp = K.lampadaire(true); lamp.scale.setScalar(.6); lamp.position.set(5.5, 0, -4.5); g.add(lamp);
    return g;
  },
};

// ---------- objets ----------
function trophee() { const g = new THREE.Group(), or = K.mat('#f2c230', { metalness: .7, roughness: .25 });
  const socle = K.bloc(.6, .25, .6, '#33343d', .04); socle.position.y = .12; const pied = new THREE.Mesh(new THREE.CylinderGeometry(.08, .14, .45, 16), or); pied.position.y = .48;
  const coupe = new THREE.Mesh(new THREE.CylinderGeometry(.38, .14, .55, 24, 1, true), or); coupe.position.y = .98; coupe.material.side = THREE.DoubleSide;
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.16, .04, 8, 16, Math.PI), or); a.position.set(s * .42, 1.02, 0); a.rotation.z = s * Math.PI / 2; g.add(a); }
  g.add(socle, pied, coupe); g.traverse(m => m.castShadow = true); return g; }
const OBJETS = {
  panneau: o => K.panneau({ w: 2.6, h: 1.6, hPieds: .9, lignes: String(o.texte || '').split('\n').slice(0, 3).map(t => ({ t, taille: .3, couleur: o.couleur || '#c9302c' })) }),
  trophee,
  pieces: () => { const g = new THREE.Group(), or = K.mat('#f2c230', { metalness: .7, roughness: .3 });
    for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .06, 24), or); const pile = i % 4; p.position.set((pile - 1.5) * .45, .03 + Math.floor(i / 4) * .065, (pile % 2) * .3); p.castShadow = true; g.add(p); } return g; },
  lingots: () => { const g = new THREE.Group(), or = K.mat('#f2c230', { metalness: .75, roughness: .25 });
    [[0, 0, 0], [.55, 0, 0], [-.55, 0, 0], [.27, .24, 0], [-.27, .24, 0], [0, .48, 0]].forEach(([x, y, z]) => { const l = K.bloc(.5, .22, .9, or, .05); l.position.set(x, .11 + y, z); g.add(l); }); return g; },
  lettre: o => { const g = new THREE.Group(); const e = K.bloc(.9, .6, .04, '#fbf7ee', .03); e.position.y = 1; const s = K.bloc(.18, .18, .02, o.couleur || '#d9493b', .02); s.position.set(.3, 1.15, .03); g.add(e, s); return g; },
  sacoche: o => { const g = new THREE.Group(); const s = K.bloc(.9, .7, .35, o.couleur || '#8e5a33', .1); s.position.y = .35; const r = K.bloc(.92, .3, .37, '#6b3f22', .08); r.position.y = .62; g.add(s, r); return g; },
  pupitre: o => { const g = new THREE.Group(); const p = K.bloc(1.2, 1.3, .7, '#7a4a2a', .05); p.position.y = .65; const h = K.bloc(1.4, .1, .9, '#8e5a33', .03); h.position.y = 1.33; h.rotation.x = -.2; g.add(p, h);
    if (o.texte) { const e = enseigneTex(o.texte, { w: 1.1, h: .45 }); e.position.set(0, .45, .36); g.add(e); } return g; },
  horloge: o => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 2.2, 12), K.mat('#22232a')); p.position.y = 1.1; const h = horlogeObj(o.texte); h.scale.setScalar(.55); h.position.y = 2.5; g.add(p, h); return g; },
  cadeau: o => { const g = new THREE.Group(); const b = K.bloc(.8, .7, .8, o.couleur || '#d9493b', .06); b.position.y = .35; const r1 = K.bloc(.84, .72, .14, '#f2bf3c', .02); r1.position.y = .35; const r2 = K.bloc(.14, .72, .84, '#f2bf3c', .02); r2.position.y = .35; g.add(b, r1, r2); return g; },
  gateau: o => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .4, 32), K.mat(o.couleur || '#f4d9b8')); a.position.y = .9; const c = new THREE.Mesh(new THREE.CylinderGeometry(.57, .57, .1, 32), K.mat('#f08aa8')); c.position.y = 1.12;
    const tb = K.bloc(.9, .8, .9, '#f6f6f2', .04); tb.position.y = .4; g.add(tb, a, c); return g; },
  baguette: () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.09, 1.3, 6, 12), K.mat('#d9a050')); b.rotation.z = Math.PI / 2.3; b.position.y = 1; g.add(b); return g; },
};

// ---------- foule ----------
const PEAUX = ['#efbf8f', '#8d5a3b', '#f2c9a0', '#c68b5e', '#5e3b28', '#e7b48a', '#f4d2b0'];
const HAUTS = ['#e85d3a', '#9b59d0', '#47b36b', '#f2bf3c', '#f4f4f4', '#2f6fd0', '#e0569b', '#1f2430', '#ea8434'];
const COIFF = ['court', 'boucles', 'chignon', 'chauve', 'court'];
const POS_FOULE = [[-2.6, -5], [2.8, -5.6], [-4.6, -7.2], [4.4, -7.6], [-1, -8.6], [1.6, -9.4], [-6.2, -4], [6.4, -4.4], [-3.4, -10.6], [3.6, -11.2], [0, -12.4], [-5.6, -12]];
const ETATS_FOULE = { calme: ['repos', 'sourire'], serieuse: ['repos', 'serieux'], rit: ['rire', 'rire'], choquee: ['repos', 'surprise'], peur: ['repos', 'peur'],
  applaudit: ['bras_leves', 'joie'], triste: ['repos', 'triste'], colere: ['repos', 'colere'], passants: ['marche', 'neutre'] };
const POS_AUTRES = [[-2.1, -.5], [2.3, -.7], [-3.7, -2], [3.9, -2.3]];

export async function lancer(PLAN) {
  window.READY = false;
  const W = PLAN.largeur || 1080, H = PLAN.hauteur || 1920, DUREE = PLAN.duree || 10;
  const st = document.createElement('style'); st.textContent = CSS + FONTES.map(([p, u]) => `@font-face{font-family:Poppins;font-weight:${p};src:url(${u})}`).join(''); document.head.appendChild(st);
  await Promise.all(FONTES.map(([p]) => document.fonts.load(`${p} 40px Poppins`).catch(() => {})));
  const hud = document.createElement('div'); hud.id = 'hud'; const fondu = document.createElement('div'); fondu.id = 'fondu';

  const R = K.initRendu({ W, H });
  document.body.append(hud, fondu);
  const cielM = K.ciel(R); const L = K.lumiereJour(R, { soleil: [16, 24, 14], cible: [0, 0, -4], taille: 24 });
  // Pièces de la bibliothèque partagée (écrites par des agents, réutilisées par tous) :
  // modules « export default function (outils, o) » qui rendent un objet 3D. Une pièce cassée
  // ne casse pas la vidéo : elle est remplacée par un groupe vide et notée dans ERREURS_PIECES.
  const erreurs = window.ERREURS_PIECES = [], modules = {};
  await Promise.all(Object.entries(PLAN.pieces || {}).map(async ([slug, p]) => {
    try { modules[slug] = { type: p.type, f: (await import(p.url)).default } } catch (e) { erreurs.push(`${slug} : ${e.message}`); }
  }));
  const piece = (slug, type, o) => {
    const m = modules[slug]; if (!m || m.type !== type) return null;
    try { const obj = m.f({ K, THREE }, o || {}); if (obj?.isObject3D) { obj.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); return obj; } erreurs.push(`${slug} : ne renvoie pas un objet 3D`); }
    catch (e) { erreurs.push(`${slug} : ${e.message}`); }
    return new THREE.Group();
  };

  // décors : un groupe par combinaison utilisée, montré seulement pendant ses plans
  const plans = [...PLAN.plans].sort((a, b) => a.t - b.t);
  const decors = new Map();
  // Le style du projet donne l'ambiance par défaut (ex. « nuit / neige ») ; un plan peut la changer.
  const amb = p => p.ambiance || PLAN.ambiance || 'jour';
  const cleDecor = p => [p.decor, p.enseigne || '', amb(p) === 'nuit' ? 'n' : '', p.rideau ? 'r' : '', p.couleur || ''].join('|');
  for (const p of plans) {
    const k = cleDecor(p); if (decors.has(k)) continue;
    const o = { enseigne: p.enseigne, ambiance: amb(p), rideau: p.rideau, couleur: p.couleur, texte_horloge: p.texte_horloge };
    const g = DECORS[p.decor] ? DECORS[p.decor](o) : (piece(p.decor, 'decor', o) || DECORS.rue(o));
    g.visible = false; R.scene.add(g); decors.set(k, g);
  }
  // objets : un par plan qui en demande un
  const objets = plans.map(p => { if (!p.objet?.type) return null;
    const o = OBJETS[p.objet.type] ? OBJETS[p.objet.type](p.objet) : piece(p.objet.type, 'objet', p.objet);
    if (!o) return null; o.visible = false; R.scene.add(o); return o; });

  // personnages
  const persos = {};
  for (const [id, d] of Object.entries(PLAN.personnages || {})) { const p = K.perso(d); p.nom = d.nom || id; R.scene.add(p.root); p.root.visible = false; persos[id] = p; }
  const foule = POS_FOULE.map((pos, i) => { const p = K.perso({ peau: PEAUX[i % PEAUX.length], haut: HAUTS[(i * 4) % HAUTS.length], bas: ['#26282e', '#3b3b48', '#2a3a5c'][i % 3],
    coiffure: COIFF[i % COIFF.length], cheveux: ['#1b1412', '#b8632e', '#d8d8d8', '#3b2416'][i % 4], chapeau: i % 5 === 2 ? 'bonnet' : i % 7 === 3 ? 'haut-de-forme' : undefined, lunettes: i % 4 === 1 ? 1 : 0, taille: .92 + (i % 3) * .05 });
    p.root.visible = false; R.scene.add(p.root); return p; });

  // Neige (style « nuit / neige ») : flocons qui tombent, position fonction de t seulement.
  let neige = null;
  if (PLAN.neige) { neige = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 6, 4), K.mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .4 }), 700);
    let r = 3; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    neige.userData.p = Array.from({ length: 700 }, () => [(rnd() - .5) * 30, rnd() * 16, 8 - rnd() * 30, .8 + rnd() * .9]); R.scene.add(neige); }
  const MOTS = PLAN.mots || [];
  const motA = t => { let m = null; for (const w of MOTS) { if (w[1] <= t) m = w; else break; } return m; };
  const ambiance = nom => { const a = AMBIANCES[nom] || AMBIANCES.jour;
    cielM.material.uniforms.a.value.set(a.haut); cielM.material.uniforms.b.value.set(a.horizon); R.scene.fog.color.set(a.horizon); R.scene.background.set(a.horizon);
    L.sun.intensity = a.soleil; L.sun.color.set(a.couleur); L.hemi.intensity = a.ciel; };

  const sauf = (x, d) => (x == null ? d : x);
  function rendre(t) {
    const iP = Math.max(0, plans.findLastIndex(p => t >= p.t)), P = plans[iP];
    const debut = iP === 0 ? 0 : P.t, fin = (plans[iP + 1] || { t: DUREE }).t, k = (t - debut) / Math.max(.01, fin - debut), loc = t - debut;
    ambiance(P.decor === 'estrade' && !P.ambiance && !PLAN.ambiance ? 'soir' : amb(P));
    if (neige) { neige.visible = P.decor !== 'interieur'; const pos = neige.userData.p, m = new THREE.Matrix4();
      for (let i = 0; i < pos.length; i++) { const [x, y0, z, v] = pos[i]; m.makeTranslation(x + Math.sin(t * 1.3 + i) * .3, ((y0 - t * v) % 16 + 16) % 16 - 1, z); neige.setMatrixAt(i, m); } neige.instanceMatrix.needsUpdate = true; }
    const kd = cleDecor(P); for (const [cle, g] of decors) g.visible = cle === kd;
    objets.forEach((o, i) => { if (o) o.visible = i === iP; });
    for (const p of Object.values(persos)) p.root.visible = false;

    // sujet
    const S = persos[P.sujet];
    const mot = motA(t), parle = mot && t < mot[2] + .05 ? (Math.sin(t * 26) > 0 ? 1 : 0) : 0;
    if (S) {
      S.root.visible = true; let z = 0, x = 0;
      if (P.action === 'marche' || P.action === 'court') z = K.lerp(P.action === 'court' ? -9 : -6, 0, K.clamp(k * 1.15));
      K.at(S.root, x, 0, z, 0);
      const act = ['saute', 'tremble'].includes(P.action) ? 'repos' : (P.action || 'repos');
      K.anime(S, (P.action === 'marche' || P.action === 'court') && k > .87 ? 'repos' : act, t);
      if (P.action === 'saute') S.body.position.y = Math.abs(Math.sin(t * 6)) * .9;
      if (P.action === 'tremble') S.body.position.x = Math.sin(t * 60) * .04;
      K.expression(S, P.expression || 'neutre', P.parle ? parle : 0);
      const o = objets[iP];
      if (o) { if (P.action === 'porte') { o.position.set(0, 1.2, .95); o.scale.setScalar(.6); o.rotation.set(0, 0, 0); o.position.add(S.root.position); } else { o.scale.setScalar(1); K.at(o, 1.6, 0, .6, -.3); } }
    } else if (objets[iP]) { objets[iP].scale.setScalar(1); K.at(objets[iP], 0, 0, 0); }
    (P.autres || []).slice(0, 4).forEach((a, i) => { const p = persos[a.qui]; if (!p || p === S) return; p.root.visible = true;
      const [x, z] = POS_AUTRES[i]; K.at(p.root, x, 0, z, Math.atan2(-x * .5, 4)); K.anime(p, a.action || 'repos', t + i); K.expression(p, a.expression || 'neutre'); });
    // foule
    const ef = ETATS_FOULE[P.foule];
    foule.forEach((f, i) => { f.root.visible = !!ef; if (!ef) return; const [x, z] = POS_FOULE[i];
      if (P.foule === 'passants') { const v = i % 2 ? .9 : -.9, zz = ((z + loc * v + 20) % 24 + 24) % 24 - 20; K.at(f.root, x * 1.3, 0, zz, v > 0 ? 0 : Math.PI); }
      else K.at(f.root, x, 0, z, Math.atan2(-x, -z) * (P.foule === 'choquee' || P.foule === 'peur' ? 1 : .4));
      K.anime(f, ef[0], t + i * .37); K.expression(f, ef[1]); });

    // caméra
    const C = CADRES[P.cadre] || CADRES.moyen, cam = { ...C };
    if (S && (P.action === 'marche' || P.action === 'court') && P.cadre !== 'large' && P.cadre !== 'decor') { const dz = S.root.position.z;
      cam.de = C.de.map((v, j) => j === 2 ? v + dz : v); cam.a = C.a.map((v, j) => j === 2 ? v + dz : v); cam.vise = C.vise.map((v, j) => j === 2 ? v + dz : v); if (C.viseA) cam.viseA = C.viseA.map((v, j) => j === 2 ? v + dz : v);
      K.cameraPlan(R, { ...cam, de: cam.a.map((v, j) => K.lerp(cam.de[j], v, K.ease(k))), a: cam.a.map((v, j) => K.lerp(cam.de[j], v, K.ease(k))) }, 0); }
    else K.cameraPlan(R, cam, k);
    R.composer.render();

    // habillage
    let h = '';
    if (P.titre) h += `<div class="chap" style="transform:scale(${K.pop(loc / .35)})">${esc(P.titre)}</div>`;
    for (const it of P.incrust || []) {
      const a0 = sauf(it.a, .3), a1 = it.jusqua != null ? it.jusqua : fin - debut, l = loc - a0; if (l < 0 || loc > a1) continue; const kk = l / .3;
      const T = esc(it.t || ''), sous = it.sous ? esc(it.sous) : '';
      if (it.style === 'nom') h += `<div class="nom" style="transform:translateX(${(1 - K.easeOut(kk)) * -700}px)"><b>${T}</b>${sous ? `<i>${sous}</i>` : ''}</div>`;
      else if (it.style === 'tampon') h += `<div class="tampon" style="transform:translate(-50%,0) rotate(-12deg) scale(${K.lerp(2.2, 1, K.easeOut(l / .22))});opacity:${K.clamp(l / .11)}">${T}${sous ? `<small>${sous}</small>` : ''}</div>`;
      else if (it.style === 'onomat') h += `<div class="onomat" style="transform:translateX(-50%) rotate(-6deg) scale(${K.pop(l / .25)})">${T}</div>`;
      else if (it.style === 'chrono') { const de = sauf(it.de, 10), ar = sauf(it.a_valeur, 0), v = Math.max(Math.min(de, ar), Math.min(Math.max(de, ar), de + (ar - de) * K.clamp(l / Math.max(.1, a1 - a0))));
        const s = Math.floor(v), cs = Math.floor((v - s) * 100); h += `<div class="chrono" style="transform:translateX(-50%) scale(${K.pop(l / .3)})">${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(cs).padStart(2, '0')}</div>`; }
      else if (it.style === 'bulle') h += `<div class="bulle" style="transform:translateX(-50%) scale(${K.pop(kk)})">${T}</div>`;
      else h += `<div class="gros" style="transform:scale(${K.pop(kk)})">${T}${sous ? `<small>${sous}</small>` : ''}</div>`;
    }
    if (mot && t < mot[2] + .35) { const kk = (t - mot[1]) / .16; h += `<div class="cap${mot[3] ? ' j' : ''}" style="transform:scale(${.7 + .3 * K.pop(kk)})">${esc(mot[0])}</div>`; }
    hud.innerHTML = h;
    // fondu au noir autour du début d'un plan qui le demande
    const pf = plans.find(p => p.fondu && Math.abs(t - p.t) < .3); fondu.style.opacity = pf ? String(1 - Math.abs(t - pf.t) / .3) : '0';
  }
  rendre(0);
  // Son : un souffle aux changements de décor, un bruit pour chaque incrustation, la foule quand elle réagit.
  const BRUIT = { nom: 'pop', tampon: 'tampon', onomat: 'tampon', chrono: 'tictac', bulle: 'pop', gros: 'ding' };
  window.DUR = DUREE; window.MUSIQUE = PLAN.musique || 'espoir';
  window.SFX = plans.flatMap((p, i) => [...(i && p.decor !== plans[i - 1].decor ? [[p.t - .15, 'whoosh']] : []), ...(p.foule === 'applaudit' && plans[i - 1]?.foule !== 'applaudit' ? [[p.t, 'foule']] : []),
    ...(p.incrust || []).map(x => [p.t + sauf(x.a, .3), BRUIT[x.style] || 'pop'])]).filter(x => x[0] >= 0 && x[0] < DUREE).sort((a, b) => a[0] - b[0]);
  window.rendre = rendre; window.render = rendre; window.READY = true;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Ce que le moteur sait faire : le serveur en tire les listes données à l'agent. */
export const CATALOGUE = {
  decors: Object.keys(DECORS), objets: Object.keys(OBJETS), cadres: Object.keys(CADRES),
  ambiances: Object.keys(AMBIANCES), foules: Object.keys(ETATS_FOULE), expressions: Object.keys(K.EXPR),
  actions: ['repos', 'marche', 'court', 'danse', 'bras_leves', 'rire', 'porte', 'montre', 'salut', 'assis', 'a_genoux', 'saute', 'tremble'],
  incrustations: ['nom', 'tampon', 'onomat', 'chrono', 'bulle', 'gros'],
};
