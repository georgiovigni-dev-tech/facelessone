// kit-bloc : boîte à outils 3D « jouet en blocs » pour la chaîne Faceless IA créative.
// Personnages en boîtes arrondies avec visage dessiné expressif, décors, rendu soigné
// (ombres douces, occlusion ambiante, profondeur de champ, légère lueur), caméra par plans.
// Utilisation : import * as K from '/faceless/kit/bloc.js'  (voir projets/test-bloc/scene.html)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export { THREE };

// ---------- outils ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
export const pop = k => { k = clamp(k); const c = 1.70158 * 1.5; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }; // rebond
const rbCache = new Map();
export function rbox(w, h, d, r = .12) {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join();
  if (!rbCache.has(k)) rbCache.set(k, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)));
  return rbCache.get(k);
}
const matCache = new Map();
export function mat(color, o = {}) { // plastique mat légèrement satiné
  const k = color + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: 0, envMapIntensity: .35, ...o }));
  return matCache.get(k);
}
export function bloc(w, h, d, color, r = .12, o) {
  const m = new THREE.Mesh(rbox(w, h, d, r), typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color);
  m.castShadow = m.receiveShadow = true; return m;
}
export function at(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }

// ---------- rendu ----------
export function initRendu({ W = 1080, H = 1920, fond = '#cfe8f7' } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(fond);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new THREE.PerspectiveCamera(50, W / H, .1, 600);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, W, H);
  ao.updateGtaoMaterial({ radius: .7, distanceExponent: 1.6, thickness: 1.2, scale: 1.1, samples: 16 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  ao.blendIntensity = .9; composer.addPass(ao);
  const dof = new BokehPass(scene, camera, { focus: 10, aperture: .0008, maxblur: .012 });
  dof.enabled = false; composer.addPass(dof);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .2, .35, 2.2); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return { renderer, scene, camera, composer, ao, dof, bloom, W, H };
}

// lumière de jour : ciel + soleil à ombres douces
export function lumiereJour(R, { soleil = [14, 22, 10], cible = [0, 0, -6], taille = 26, intens = 2.1, ciel = .85 } = {}) {
  const hemi = new THREE.HemisphereLight('#d8ecff', '#c9b79a', ciel); R.scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3e0', intens);
  sun.position.set(...soleil); sun.target.position.set(...cible);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -taille, right: taille, top: taille, bottom: -taille, near: 1, far: 120 });
  sun.shadow.radius = 7; sun.shadow.blurSamples = 20; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  R.scene.add(sun, sun.target); return { hemi, sun };
}

// ciel en dégradé + brume assortie
export function ciel(R, { haut = '#4f9fe8', horizon = '#d6ecfa', brume = [40, 190] } = {}) {
  const g = new THREE.SphereGeometry(400, 32, 16);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(haut) }, b: { value: new THREE.Color(horizon) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 p; void main(){ float k = smoothstep(-.02,.45,p.y); gl_FragColor = vec4(mix(b,a,k),1.);\n#include <colorspace_fragment>\n}' });
  const s = new THREE.Mesh(g, m); s.renderOrder = -1; R.scene.add(s);
  R.scene.fog = new THREE.Fog(horizon, ...brume); R.scene.background = new THREE.Color(horizon);
  return s;
}

// ---------- visage dessiné ----------
// Une expression = yeux + sourcils + bouche + extras (joues, larmes, sueur).
export const EXPR = {
  neutre:   { yeux: 'ouverts', sourcils: 'neutres', bouche: 'plate' },
  sourire:  { yeux: 'ouverts', sourcils: 'neutres', bouche: 'sourire', joues: 1 },
  joie:     { yeux: 'heureux', sourcils: 'hauts', bouche: 'grande', joues: 1 },
  rire:     { yeux: 'plisses', sourcils: 'hauts', bouche: 'grande', joues: 1, larmes: 'joie' },
  triste:   { yeux: 'ouverts', sourcils: 'tristes', bouche: 'triste' },
  pleure:   { yeux: 'fermes', sourcils: 'tristes', bouche: 'vague', larmes: 'flot', joues: 1 },
  peur:     { yeux: 'grands', sourcils: 'tristes', bouche: 'vague', sueur: 1 },
  surprise: { yeux: 'grands', sourcils: 'hauts', bouche: 'o' },
  colere:   { yeux: 'ouverts', sourcils: 'colere', bouche: 'triste' },
  retient:  { yeux: 'serres', sourcils: 'colere', bouche: 'dents', sueur: 1 },
  dort:     { yeux: 'fermes', sourcils: 'neutres', bouche: 'plate', joues: 1 },
  serieux:  { yeux: 'ouverts', sourcils: 'colere', bouche: 'plate' },
  fier:     { yeux: 'heureux', sourcils: 'neutres', bouche: 'sourire', joues: 1 },
};
const INK = '#1d1a1c';
function dessineVisage(c, e, parle = 0) {
  const x = c.getContext('2d'), S = c.width; x.clearRect(0, 0, S, S);
  x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = INK;
  const ex = [S * .34, S * .66], ey = S * .44;
  if (e.joues) { x.fillStyle = 'rgba(255,120,130,.38)'; for (const X of ex) { x.beginPath(); x.ellipse(X + (X < S / 2 ? -22 : 22), ey + 62, 34, 20, 0, 0, 7); x.fill(); } x.fillStyle = INK; }
  // yeux
  for (const [i, X] of ex.entries()) {
    const s = i ? 1 : -1; x.lineWidth = 15;
    switch (e.yeux) {
      case 'heureux': x.beginPath(); x.arc(X, ey + 14, 28, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); break;
      case 'plisses': x.beginPath(); x.moveTo(X - 28 * s, ey - 18); x.lineTo(X + 18 * s, ey); x.lineTo(X - 28 * s, ey + 18); x.stroke(); break;
      case 'fermes': x.beginPath(); x.arc(X, ey - 6, 26, Math.PI * .15, Math.PI * .85); x.stroke(); break;
      case 'serres': x.lineWidth = 13; x.beginPath(); x.moveTo(X - 30, ey - 4); x.lineTo(X + 30, ey + 4 * s); x.stroke();
        x.beginPath(); x.moveTo(X - 26, ey + 14); x.lineTo(X + 26, ey + 12); x.stroke(); break;
      case 'grands': x.fillStyle = '#fff'; x.beginPath(); x.ellipse(X, ey, 44, 50, 0, 0, 7); x.fill(); x.lineWidth = 7; x.stroke();
        x.fillStyle = INK; x.beginPath(); x.ellipse(X, ey + 4, 20, 24, 0, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(X - 7, ey - 6, 7, 0, 7); x.fill(); x.fillStyle = INK; break;
      default: x.beginPath(); x.ellipse(X, ey, 25, 34, 0, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(X - 8, ey - 12, 9, 0, 7); x.fill(); x.fillStyle = INK;
    }
  }
  // sourcils
  x.lineWidth = 13; const by = ey - (e.yeux === 'grands' ? 82 : 66);
  for (const [i, X] of ex.entries()) {
    const s = i ? 1 : -1, inn = X - 30 * s, out = X + 30 * s; let yi = by, yo = by;
    if (e.sourcils === 'hauts') { yi = yo = by - 14; }
    if (e.sourcils === 'tristes') { yi = by - 16; yo = by + 8; }
    if (e.sourcils === 'colere') { yi = by + 18; yo = by - 8; }
    x.beginPath(); x.moveTo(inn, yi); x.quadraticCurveTo(X, Math.min(yi, yo) - 6, out, yo); x.stroke();
  }
  // bouche
  const mx = S / 2, my = S * .72; x.lineWidth = 12;
  const b = parle > .5 && ['plate', 'sourire', 'triste'].includes(e.bouche) ? 'o' : e.bouche;
  switch (b) {
    case 'sourire': x.beginPath(); x.arc(mx, my - 36, 46, Math.PI * .2, Math.PI * .8); x.stroke(); break;
    case 'triste': x.beginPath(); x.arc(mx, my + 40, 40, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); break;
    case 'grande': { x.fillStyle = '#5a1e22'; x.beginPath(); x.moveTo(mx - 62, my - 22); x.quadraticCurveTo(mx, my - 30, mx + 62, my - 22);
      x.quadraticCurveTo(mx + 58, my + 62, mx, my + 64); x.quadraticCurveTo(mx - 58, my + 62, mx - 62, my - 22); x.fill();
      x.save(); x.clip(); x.fillStyle = '#ff8a95'; x.beginPath(); x.ellipse(mx, my + 62, 40, 28, 0, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.fillRect(mx - 60, my - 30, 120, 18); x.restore(); x.fillStyle = INK; break; }
    case 'o': x.fillStyle = '#5a1e22'; x.beginPath(); x.ellipse(mx, my + 4, 20, 26, 0, 0, 7); x.fill(); x.fillStyle = INK; break;
    case 'vague': x.beginPath(); x.moveTo(mx - 44, my + 6); for (let i = 1; i <= 6; i++) x.lineTo(mx - 44 + i * 14.6, my + 6 + (i % 2 ? -10 : 8)); x.stroke(); break;
    case 'dents': x.fillStyle = '#fff'; x.beginPath(); x.roundRect(mx - 62, my - 22, 124, 46, 14); x.fill(); x.lineWidth = 8; x.stroke();
      x.lineWidth = 5; x.beginPath(); x.moveTo(mx - 58, my + 1); x.lineTo(mx + 58, my + 1);
      for (let i = 1; i < 5; i++) { x.moveTo(mx - 62 + i * 24.8, my - 20); x.lineTo(mx - 62 + i * 24.8, my + 22); } x.stroke(); break;
    default: x.beginPath(); x.moveTo(mx - 30, my); x.lineTo(mx + 30, my); x.stroke();
  }
  // larmes et sueur
  if (e.larmes) {
    x.fillStyle = 'rgba(90,180,255,.95)';
    for (const X of ex) {
      if (e.larmes === 'flot') { x.beginPath(); x.roundRect(X - 9, ey + 22, 18, 120, 9); x.fill(); }
      else { x.beginPath(); x.moveTo(X + (X < S / 2 ? -40 : 40), ey + 6); x.quadraticCurveTo(X + (X < S / 2 ? -56 : 56), ey + 40, X + (X < S / 2 ? -40 : 40), ey + 46); x.quadraticCurveTo(X + (X < S / 2 ? -26 : 26), ey + 40, X + (X < S / 2 ? -40 : 40), ey + 6); x.fill(); }
    }
  }
  if (e.sueur) { x.fillStyle = 'rgba(110,195,255,.95)'; x.strokeStyle = '#fff'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(S * .86, S * .12); x.quadraticCurveTo(S * .91, S * .22, S * .86, S * .25); x.quadraticCurveTo(S * .81, S * .22, S * .86, S * .12); x.fill(); x.stroke(); }
}
const faceCache = new Map();
function texVisage(nom, parle) {
  const k = nom + (parle > .5 ? ':p' : '');
  if (!faceCache.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    dessineVisage(c, EXPR[nom] || EXPR.neutre, parle);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceCache.set(k, t);
  }
  return faceCache.get(k);
}

// ---------- personnage ----------
// o : { peau, cheveux, coiffure ('court'|'boucles'|'chignon'|'chauve'), haut, bas, chaussures, chapeau ('casquette'|'haut-de-forme'|'bonnet'|'couronne'), cravate, lunettes, taille }
export function perso(o = {}) {
  const P = { peau: '#f0c08e', cheveux: '#4a2c1d', coiffure: 'court', haut: '#3f7fd6', bas: '#2d3446', chaussures: '#1e1e22', taille: 1, ...o };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const L = 1.0, TH = 1.12, TW = 1.18, TD = .62, AW = .42, AH = 1.06, HH = .98, HW = 1.06, HD = .96;
  // jambes (pivot à la hanche)
  const jambe = s => { const g = new THREE.Group(); g.position.set(s * .3, L, 0);
    const m = bloc(.54, L - .16, .56, P.bas, .1); m.position.y = -(L - .16) / 2; g.add(m);
    const c = bloc(.56, .2, .66, P.chaussures, .08); c.position.set(0, -L + .1, .05); g.add(c); body.add(g); return g; };
  const jg = jambe(-1), jd = jambe(1);
  const torse = bloc(TW, TH, TD, P.haut, .14); torse.position.y = L + TH / 2; body.add(torse);
  if (P.cravate) { const cr = bloc(.16, .62, .05, P.cravate, .03); cr.position.set(0, L + TH - .42, TD / 2 + .01); body.add(cr);
    const col = bloc(.42, .16, .06, '#f4f4f4', .04); col.position.set(0, L + TH - .08, TD / 2); body.add(col); }
  if (P.motif) { const mo = bloc(.36, .36, .04, P.motif, .1); mo.position.set(.22, L + TH * .62, TD / 2 + .005); body.add(mo); }
  // bras (pivot à l'épaule) : manche + main
  const bras = s => { const g = new THREE.Group(); g.position.set(s * (TW / 2 + AW / 2 + .02), L + TH - .2, 0);
    const m = bloc(AW, AH * .72, AW, P.manches || P.haut, .1); m.position.y = -AH * .36 + .1; g.add(m);
    const h = bloc(AW * .96, AH * .3, AW * .96, P.peau, .12); h.position.y = -AH * .86 + .1; g.add(h); body.add(g); return g; };
  const bg = bras(-1), bd = bras(1);
  // tête
  const tete = new THREE.Group(); tete.position.y = L + TH + .02; body.add(tete);
  const crane = bloc(HW, HH, HD, P.peau, .26); crane.position.y = HH / 2; tete.add(crane);
  const faceMat = new THREE.MeshStandardMaterial({ map: texVisage('neutre', 0), transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(HW * .92, HH * .92), faceMat); face.position.set(0, HH / 2, HD / 2 + .004); tete.add(face);
  const C = P.cheveux;
  if (P.coiffure === 'court') { const h = bloc(HW + .06, .34, HD + .06, C, .14); h.position.y = HH - .04; tete.add(h);
    const d = bloc(HW + .06, .6, .3, C, .12); d.position.set(0, HH * .62, -HD / 2 + .1); tete.add(d);
    const f = bloc(HW * .7, .16, .2, C, .07); f.position.set(-.12, HH - .14, HD / 2 + .02); f.rotation.z = .12; tete.add(f); }
  if (P.coiffure === 'boucles') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = .42;
    const b = bloc(.32, .3, .32, C, .14); b.position.set(Math.cos(a) * r, HH + .02 + (i % 2) * .06, Math.sin(a) * r * .9 - .04); tete.add(b); }
  if (P.coiffure === 'boucles') { const h = bloc(HW + .04, .28, HD + .04, C, .12); h.position.y = HH - .06; tete.add(h); }
  if (P.coiffure === 'chignon') { const h = bloc(HW + .06, .3, HD + .06, C, .14); h.position.y = HH - .04; tete.add(h);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), mat(C)); ch.position.set(0, HH + .32, -.1); ch.castShadow = true; tete.add(ch);
    const d = bloc(HW + .06, .7, .26, C, .12); d.position.set(0, HH * .58, -HD / 2 + .08); tete.add(d); }
  if (P.chapeau === 'casquette') { const c = bloc(HW + .1, .34, HD + .1, P.chapeauCouleur || '#d93a2f', .16); c.position.y = HH + .06; tete.add(c);
    const v = bloc(HW * .9, .07, .5, P.chapeauCouleur || '#d93a2f', .03); v.position.set(0, HH - .06, HD / 2 + .2); tete.add(v); }
  if (P.chapeau === 'haut-de-forme') { const c = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .8, 32), mat('#1c1c22')); c.position.y = HH + .42; c.castShadow = true;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .06, 32), mat('#1c1c22')); r.position.y = HH + .04;
    const ru = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .14, 32), mat('#9b4dd6')); ru.position.y = HH + .16; tete.add(c, r, ru); }
  if (P.chapeau === 'bonnet') { const c = bloc(HW + .08, .4, HD + .08, P.chapeauCouleur || '#e0569b', .18); c.position.y = HH + .08; tete.add(c);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), mat('#f6f6f6')); p.position.y = HH + .38; tete.add(p); }
  if (P.lunettes) { const g = mat('#1d1a1c'); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .025, 8, 24), g); r.position.set(s * .17, HH * .56, HD / 2 + .03); tete.add(r); }
    const pt = new THREE.Mesh(new THREE.BoxGeometry(.1, .025, .02), g); pt.position.set(0, HH * .58, HD / 2 + .03); tete.add(pt); }
  root.scale.setScalar(P.taille);
  const p = { root, body, tete, face, faceMat, bg, bd, jg, jd, P, expr: 'neutre' };
  return p;
}
export function expression(p, nom, parle = 0) { const t = texVisage(nom, parle); if (p.faceMat.map !== t) { p.faceMat.map = t; p.faceMat.needsUpdate = true; } p.expr = nom; }

// ---------- animations (fonction du temps t, en secondes) ----------
// type : 'repos' | 'marche' | 'court' | 'danse' | 'bras_leves' | 'rire' | 'porte' | 'montre' | 'salut' | 'assis' | 'a_genoux'
export function anime(p, type, t, k = 1) {
  const { body, tete, bg, bd, jg, jd } = p;
  for (const o of [body, tete, bg, bd, jg, jd]) o.rotation.set(0, 0, 0);
  body.position.set(0, 0, 0); tete.position.x = 0;
  const br = Math.sin(t * 2.2) * .02;
  bg.rotation.z = -.06; bd.rotation.z = .06; tete.rotation.z = br * 1.5; body.position.y = br * .5;
  if (type === 'marche' || type === 'court') {
    const f = type === 'court' ? 11 : 7.5, a = type === 'court' ? .9 : .55, s = Math.sin(t * f);
    jg.rotation.x = s * a; jd.rotation.x = -s * a; bg.rotation.x = -s * a * .9; bd.rotation.x = s * a * .9;
    body.position.y = Math.abs(Math.cos(t * f)) * .09; body.rotation.y = s * .06;
    if (type === 'court') body.rotation.x = .12;
  }
  if (type === 'danse') {
    const s = Math.sin(t * 9), c = Math.cos(t * 9);
    bg.rotation.z = -2.3 - s * .4; bd.rotation.z = 2.3 + c * .4; body.position.y = Math.abs(s) * .18 - .05;
    body.rotation.z = s * .12; jg.rotation.x = Math.max(0, s) * -.6; jd.rotation.x = Math.max(0, -s) * -.6; tete.rotation.z = -s * .18;
  }
  if (type === 'bras_leves' || type === 'rire') {
    const s = Math.sin(t * (type === 'rire' ? 16 : 6));
    bg.rotation.z = -2.6 + s * .12; bd.rotation.z = 2.6 - s * .12;
    if (type === 'rire') { body.rotation.x = -.18 + s * .05; tete.rotation.x = -.25 + s * .08; body.position.y = Math.abs(s) * .06; bg.rotation.z = -2.2 + s * .2; bd.rotation.z = 2.2 - s * .2; }
  }
  if (type === 'porte') { bg.rotation.x = bd.rotation.x = -1.45; bg.rotation.z = .25; bd.rotation.z = -.25; }
  if (type === 'montre') { bd.rotation.x = -1.5; bd.rotation.z = -.1; }
  if (type === 'salut') { bd.rotation.z = 2.5 + Math.sin(t * 9) * .35; }
  if (type === 'assis') { jg.rotation.x = jd.rotation.x = -1.5; body.position.y = -.55; }
  if (type === 'a_genoux') { jg.rotation.x = jd.rotation.x = .2; body.position.y = -.5; body.rotation.x = .2; bg.rotation.x = bd.rotation.x = -.5; }
}

// ---------- décors ----------
const PALETTE_MAISONS = ['#d9493b', '#f2bf3c', '#3c8ad1', '#ea8434', '#4fae6a', '#e8e1d3', '#b6402c', '#7b5bc9', '#f08a8a'];
function toit(w, d, h, color) { // prisme triangulaire
  const s = new THREE.Shape(); s.moveTo(-w / 2 - .3, 0); s.lineTo(w / 2 + .3, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + .5, bevelEnabled: false }); g.translate(0, 0, -(d + .5) / 2);
  const m = new THREE.Mesh(g, mat(color, { roughness: .8 })); m.castShadow = m.receiveShadow = true; return m;
}
export function maison({ w = 4.2, d = 4.4, h = 6, color = '#d9493b', toitCouleur = '#33343d', fenetresAllumees = false } = {}) {
  const g = new THREE.Group();
  const corps = bloc(w, h, d, color, .08); corps.position.y = h / 2; g.add(corps);
  const t = toit(d, w, 2.2, toitCouleur); t.rotation.y = Math.PI / 2; t.position.y = h; g.add(t);
  const verre = fenetresAllumees ? mat('#ffe3a1', { emissive: '#ffcc66', emissiveIntensity: 1.6 }) : mat('#9cc7e6', { roughness: .15, envMapIntensity: 1.2 });
  const etages = Math.max(1, Math.floor((h - 1) / 2.4));
  for (let e = 0; e < etages; e++) for (const z of [-w * .25, w * .25]) {
    const y = 1.9 + e * 2.4; if (e === 0 && z > 0) continue;
    const f = bloc(.14, 1.35, 1.0, '#f6f6f2', .04); f.position.set(d / 2 + .04, y, z); g.add(f);
    const v = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.12, .78), verre); v.position.set(d / 2 + .1, y, z); g.add(v);
    const bar = bloc(.08, 1.12, .06, '#f6f6f2', .02); bar.position.set(d / 2 + .12, y, z); g.add(bar);
  }
  const porte = bloc(.16, 2.1, 1.05, '#8e2a25', .05); porte.position.set(d / 2 + .05, 1.05, w * .25); g.add(porte);
  const cadre = bloc(.1, 2.3, 1.3, '#f6f6f2', .04); cadre.position.set(d / 2 + .01, 1.15, w * .25); g.add(cadre);
  const poignee = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), mat('#e7c35a', { metalness: .6, roughness: .3 })); poignee.position.set(d / 2 + .16, 1.05, w * .25 - .35); g.add(poignee);
  return g; // façade tournée vers +x
}
export function lampadaire(allume = false) {
  const g = new THREE.Group();
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 4.6, 16), mat('#22232a', { roughness: .4 })); pied.position.y = 2.3; pied.castShadow = true;
  const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 24, 16), mat('#fbfbf6', { emissive: '#fff1c7', emissiveIntensity: allume ? 2.5 : .25 })); b.position.y = 4.75;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .18, 16), mat('#22232a')); c.position.y = 4.5;
  g.add(pied, b, c); return g;
}
export function arbre(s = 1) {
  const g = new THREE.Group();
  const tr = bloc(.35, 1.6, .35, '#7a5233', .06); tr.position.y = .8; g.add(tr);
  const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), mat('#5cb85c', { flatShading: true, roughness: .8 })); f.position.y = 2.3; f.castShadow = true; g.add(f);
  g.scale.setScalar(s); return g;
}
export function montagnes(R, { z = -170, n = 9 } = {}) {
  for (let i = 0; i < n; i++) {
    const h = 30 + (i * 37 % 25), r = 26 + (i * 13 % 14), x = -110 + i * 28;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mat('#9fb6cc', { flatShading: true, roughness: 1 })); m.position.set(x, h / 2 - 2, z - (i % 3) * 12);
    const n2 = new THREE.Mesh(new THREE.ConeGeometry(r * .32, h * .32, 5), mat('#f4f7fa', { flatShading: true })); n2.position.set(x, h - h * .16 - 2, m.position.z); R.scene.add(m, n2);
  }
}
// panneau avec texte (canvas) : lignes = [{t, taille, couleur}]
export function panneau({ w = 3, h = 2, fond = '#fbf7ee', bord = '#c9302c', lignes = [], pieds = true, hPieds = 1.4 } = {}) {
  const g = new THREE.Group(), c = document.createElement('canvas'), R = 256;
  c.width = Math.round(w * R); c.height = Math.round(h * R); const x = c.getContext('2d');
  x.fillStyle = fond; x.fillRect(0, 0, c.width, c.height); x.lineWidth = R * .08; x.strokeStyle = bord; x.strokeRect(R * .1, R * .1, c.width - R * .2, c.height - R * .2);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const tot = lignes.reduce((a, l) => a + l.taille * 1.15, 0); let y = c.height / 2 - tot * R / 2;
  for (const l of lignes) { x.font = `900 ${l.taille * R}px Poppins`; x.fillStyle = l.couleur || '#1d1a1c'; y += l.taille * 1.15 * R / 2; x.fillText(l.t, c.width / 2, y); y += l.taille * 1.15 * R / 2; }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const plaque = bloc(w + .16, h + .16, .14, '#6b4a2f', .04); plaque.position.y = hPieds + h / 2; g.add(plaque);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 })); face.position.set(0, hPieds + h / 2, .075); g.add(face);
  if (pieds) for (const s of [-1, 1]) { const p = bloc(.16, hPieds + .1, .16, '#6b4a2f', .04); p.position.set(s * (w / 2 - .3), (hPieds + .1) / 2, -.1); g.add(p); }
  return g;
}

// rue avec maisons des deux côtés, trottoirs, lampadaires, arbres. La rue suit l'axe z, de z0 à z1.
export function rue(R, { z0 = 30, z1 = -90, largeur = 8, trottoir = 2.6, nuit = false, graine = 1 } = {}) {
  const S = R.scene, L = z0 - z1, zc = (z0 + z1) / 2;
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#7cc36b', { roughness: .95 })); sol.rotation.x = -Math.PI / 2; sol.position.y = -.02; sol.receiveShadow = true; S.add(sol);
  const route = new THREE.Mesh(new THREE.PlaneGeometry(largeur, L), mat('#5b5f66', { roughness: .9 })); route.rotation.x = -Math.PI / 2; route.position.set(0, 0, zc); route.receiveShadow = true; S.add(route);
  for (let z = z0 - 2; z > z1; z -= 5) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.22, 2.4), mat('#f3f3ee')); t.rotation.x = -Math.PI / 2; t.position.set(0, .01, z); t.receiveShadow = true; S.add(t); }
  for (const s of [-1, 1]) {
    const tr = bloc(trottoir, .2, L, '#d7d5d0', .04); tr.position.set(s * (largeur / 2 + trottoir / 2), .1, zc); S.add(tr);
    for (let z = z0; z > z1; z -= 1.3) { const j = new THREE.Mesh(new THREE.PlaneGeometry(trottoir, .03), mat('#bdbab4')); j.rotation.x = -Math.PI / 2; j.position.set(s * (largeur / 2 + trottoir / 2), .205, z); S.add(j); }
  }
  let r = graine; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const xm = largeur / 2 + trottoir + 2.4;
  for (const s of [-1, 1]) for (let z = z0 - 3, i = 0; z > z1; i++) {
    const w = 3.8 + rnd() * 1.4, h = 4.6 + Math.floor(rnd() * 3) * 1.6;
    const m = maison({ w, h, color: PALETTE_MAISONS[Math.floor(rnd() * PALETTE_MAISONS.length)], fenetresAllumees: nuit && rnd() > .3 });
    m.position.set(s * xm, 0, z - w / 2); m.rotation.y = s > 0 ? Math.PI : 0; S.add(m); z -= w + .05;
  }
  for (const s of [-1, 1]) for (let z = z0 - 6; z > z1; z -= 11) { const l = lampadaire(nuit); l.position.set(s * (largeur / 2 + .5), .2, z); S.add(l); }
  for (let i = 0; i < 30; i++) { const a = arbre(.9 + rnd() * .6); a.position.set((rnd() > .5 ? 1 : -1) * (xm + 6 + rnd() * 10), 0, z0 - rnd() * L); S.add(a); }
}

// caméra : plan = { de:[x,y,z], a:[x,y,z], vise:[x,y,z], viseA?, fov?, flou? (distance de mise au point) }
export function cameraPlan(R, plan, k) {
  const e = ease(k), c = R.camera;
  c.position.set(...plan.de.map((v, i) => lerp(v, plan.a[i], e)));
  const v = plan.viseA ? plan.vise.map((x, i) => lerp(x, plan.viseA[i], e)) : plan.vise;
  c.lookAt(...v); c.fov = plan.fov || 50; c.updateProjectionMatrix();
  R.dof.enabled = !!plan.flou;
  if (plan.flou) { R.dof.uniforms.focus.value = c.position.distanceTo(new THREE.Vector3(...v)); R.dof.uniforms.aperture.value = plan.ouverture || .0011; R.dof.uniforms.maxblur.value = .011; }
}
