// Moteur commun du documentaire 3D (16:9) : rendu, temps calé sur la voix, personnages, caméra, incrustations.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
export { THREE };

export const W = 1920, H = 1080;
// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const easeOut = k => 1 - Math.pow(1 - k, 3);
export const backE = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const win = (t, a, b, fi = .4, fo = .4) => clamp(Math.min((t - a) / fi, (b - t) / fo));
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed);
  x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- temps : recherche de phrases dans la transcription ----------
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/-/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
export function makeTime(TL) {
  const TOK = [];
  TL.segments.forEach(s => s.words.forEach(w => norm(w.w).forEach(x => TOK.push({ x, s: w.s, e: w.e }))));
  const missing = [];
  // P('phrase', apres) : instant du 1er mot de la phrase (1re occurrence après « apres »)
  function P(phrase, after = 0, end = false) {
    const q = norm(phrase);
    for (let i = 0; i < TOK.length; i++) {
      if (TOK[i].s < after - .01) continue;
      let ok = true; for (let j = 0; j < q.length; j++) if (!TOK[i + j] || TOK[i + j].x !== q[j]) { ok = false; break; }
      if (ok) return end ? TOK[i + q.length - 1].e : TOK[i].s;
    }
    missing.push(phrase); console.error('PHRASE INTROUVABLE', phrase); return after;
  }
  return { P, E: (p, a) => P(p, a, true), missing, TOK };
}

// ---------- rendu ----------
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0c0e);
export const camera = new THREE.PerspectiveCamera(35, W / H, .05, 400);
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
export const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .5, .5, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());
window.onResize = () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };

// ---------- matériaux / formes ----------
export const mat = (c, r = .8, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
export const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, roughness: 1 });
export const basic = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });
export const shadowed = (o, cast = true, rec = true) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = rec; } }); return o; };
export function box(w, h, d, m, x, y, z, parent) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
export function cyl(r1, r2, h, m, x, y, z, parent, seg = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
export function plane(w, h, m, parent, rx = -Math.PI / 2) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.rotation.x = rx; o.receiveShadow = true; parent.add(o); return o; }
// tube entre deux points (fils, barres, traçantes)
export function rod(a, b, r, m, parent) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); parent.add(o); return o;
}
// texture de fenêtres (immeubles)
export function windowsTex(cols, rows, lit = .35, seed = 3, warm = '#ffd9a0') {
  const c = document.createElement('canvas'); c.width = cols * 16; c.height = rows * 24; const g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (r() < lit) { g.fillStyle = warm; g.globalAlpha = .55 + r() * .45; g.fillRect(i * 16 + 4, j * 24 + 5, 8, 13); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- ensembles (décors) : un seul visible à la fois ----------
export const SETS = {};
export function makeSet(name) { const g = new THREE.Group(); g.name = name; g.visible = false; scene.add(g); SETS[name] = { g, upd: [] , env: {} }; return SETS[name]; }

// ---------- personnages (mannequins Quaternius UAL, CC0) ----------
const loader = new GLTFLoader();
const loadGLB = u => new Promise((res, rej) => loader.load(u, res, undefined, rej));
let BASE = {}; export const CLIPS = {};
export async function loadPeople() {
  const [a, b, f] = await Promise.all(['/assets/ual/mannequin_ual.glb', '/assets/ual/mannequin_ual2.glb', '/assets/ual/mannequin_femme.glb'].map(loadGLB));
  BASE = { h: a.scene, f: f.scene };
  for (const c of [...a.animations, ...b.animations]) CLIPS[c.name] = c;
}
export const PEOPLE = [];
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
// seq : [[t, 'Clip', {once, speed}], ...] ; path(t) -> {x,y,z,ry} optionnel
export function person(set, o = {}) {
  const obj = SkeletonUtils.clone(BASE[o.f ? 'f' : 'h']);
  const body = mat(o.color ?? 0xeeeae4, o.rough ?? .42, 0, { envMapIntensity: .7 });
  const joint = mat(o.joint ?? 0x8a8a8a, .4);
  obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.name === 'M_Joints' ? joint : body; m.frustumCulled = false; } });
  obj.scale.setScalar(o.s ?? 1);
  obj.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); obj.rotation.y = o.ry ?? 0;
  set.g.add(obj);
  const mixer = new THREE.AnimationMixer(obj);
  const seq = o.seq || [[-1e9, o.clip || 'Idle_Loop']];
  const acts = {};
  for (const [, n] of seq) if (!acts[n]) { const c = CLIPS[n]; if (!c) { console.error('clip absent', n); continue; } acts[n] = mixer.clipAction(c); acts[n].play(); acts[n].setEffectiveWeight(0); }
  const P = { obj, mixer, seq, acts, body, joint, o, att: [], ph: o.ph ?? 0, path: o.path, set };
  // accessoires (casquette, sac...) collés à un os
  P.attach = (boneName, mesh, off = [0, 0, 0], rot = [0, 0, 0]) => { const bone = obj.getObjectByName(boneName); if (!bone) { console.error('os absent', boneName); return; } set.g.add(mesh); shadowed(mesh); P.att.push({ bone, mesh, off: V3(...off), rq: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)) }); return mesh; };
  PEOPLE.push(P); return P;
}
export function updatePerson(P, t) {
  if (!P.set.g.visible || !P.obj.visible) { P.att.forEach(a => a.mesh.visible = false); return; }
  if (P.path) { const p = P.path(t); if (p.x !== undefined) P.obj.position.x = p.x; if (p.y !== undefined) P.obj.position.y = p.y; if (p.z !== undefined) P.obj.position.z = p.z; if (p.ry !== undefined) P.obj.rotation.y = p.ry; }
  let i = 0; while (i < P.seq.length - 1 && t >= P.seq[i + 1][0]) i++;
  const blend = .3;
  for (const a of Object.values(P.acts)) a.setEffectiveWeight(0);
  const set1 = (k, w) => { const [t0, n, opt = {}] = P.seq[k]; const a = P.acts[n]; if (!a) return; const d = a.getClip().duration; let lt = (t - Math.max(t0, -1e8)) * (opt.speed ?? 1) + (opt.off ?? 0) + (t0 < -1e8 ? P.ph : 0);
    if (t0 < -1e8) lt = t * (opt.speed ?? 1) + P.ph;
    a.time = opt.once ? Math.min(lt, d - .001) : ((lt % d) + d) % d; a.setEffectiveWeight(a.getEffectiveWeight() + w); };
  const k = i > 0 ? clamp((t - P.seq[i][0]) / blend) : 1;
  set1(i, k); if (k < 1) set1(i - 1, 1 - k);
  P.mixer.update(0);
  if (P.pose) P.pose(t, P);
  P.obj.updateMatrixWorld(true);
  for (const a of P.att) { a.bone.getWorldPosition(a.mesh.position); a.bone.getWorldQuaternion(tmpQ); a.mesh.quaternion.copy(tmpQ).multiply(a.rq); a.mesh.position.add(tmpV.copy(a.off).applyQuaternion(tmpQ)); a.mesh.visible = true; }
}
// accessoires
export function soldierCap(color = 0x4b5233, band = 0xb3261e) {
  const g = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(.13, .11, .07, 20), mat(color, .7)); crown.position.y = .05; crown.scale.z = 1.08; g.add(crown);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.112, .112, .03, 20), mat(band, .6)); b.position.y = .02; g.add(b);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .012, 16, 1, false, -Math.PI / 2, Math.PI), mat(0x111111, .3)); brim.position.set(0, .005, .07); brim.scale.set(1.1, 1, .9); g.add(brim);
  return g;
}
export function helmet(color = 0x4b5233) { const m = new THREE.Mesh(new THREE.SphereGeometry(.135, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, .6)); m.scale.set(1, .85, 1.1); const g = new THREE.Group(); g.add(m); return g; }
export function backpack(color = 0x3a3f46) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .38, .16), mat(color, .8)); g.add(b); return g; }
export function crutch() { const g = new THREE.Group(); const m = mat(0x8a6440, .7); const s = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.25, 8), m); s.position.y = -.4; g.add(s); const top = new THREE.Mesh(new THREE.BoxGeometry(.16, .03, .04), m); top.position.y = .22; g.add(top); return g; }
export function torch() { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .2, 10), mat(0x222222, .4)); b.rotation.x = Math.PI / 2; g.add(b);
  const l = new THREE.SpotLight(0xfff1d0, 30, 18, .35, .5, 1.4); l.position.set(0, 0, .1); const tg = new THREE.Object3D(); tg.position.set(0, -.3, 3); g.add(l, tg); l.target = tg; l.castShadow = false;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.03, 12), basic(0xffffff)); lens.position.z = .101; g.add(lens);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.9, 4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  cone.rotation.x = -Math.PI / 2; cone.position.z = 2.1; g.add(cone); g.userData.light = l; return g; }

// ---------- caméra continue (Catmull-Rom) ----------
// keys : [[t, [px,py,pz], [lx,ly,lz], fov?], ...] en temps absolus
export function camPath(keys, t, shake = 0) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[i], k1 = keys[Math.min(i + 1, keys.length - 1)];
  const k = keys.length === 1 ? 0 : ease(prog(t, k0[0], k1[0]));
  const pm = keys[Math.max(0, i - 1)], pn = keys[Math.min(keys.length - 1, i + 2)];
  const cr = (a, b, c, d, u) => { const u2 = u * u, u3 = u2 * u; return .5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3); };
  const P = [0, 1, 2].map(j => cr(pm[1][j], k0[1][j], k1[1][j], pn[1][j], k)), L = [0, 1, 2].map(j => cr(pm[2][j], k0[2][j], k1[2][j], pn[2][j], k));
  if (shake) { P[0] += Math.sin(t * 1.3) * shake + Math.sin(t * 2.9) * shake * .4; P[1] += Math.sin(t * 1.7 + 1) * shake * .6; L[0] += Math.sin(t * 1.1 + 2) * shake * .5; }
  camera.position.set(...P); camera.lookAt(...L);
  const f0 = k0[3] ?? 35, f1 = k1[3] ?? f0; const fov = lerp(f0, f1, k); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------- incrustations 2D ----------
export const ui = document.getElementById('ui');
export const OV = [];
export function ov(t0, t1, html, cls = '', upd = null, opt = {}) {
  const el = document.createElement('div'); el.className = 'ov ' + cls; el.innerHTML = html; el.style.display = 'none'; (opt.parent || ui).appendChild(el);
  const o = { t0, t1, el, upd, fi: opt.fi ?? .35, fo: opt.fo ?? .3, anim: opt.anim ?? 'pop', at: opt.at, z: opt.z }; OV.push(o); return o;
}
export function updateOV(t) {
  for (const o of OV) {
    const on = t >= o.t0 && t < o.t1; o.el.style.display = on ? '' : 'none'; if (!on) continue;
    const kin = clamp((t - o.t0) / o.fi), kout = clamp((o.t1 - t) / o.fo);
    let tr = '';
    if (o.anim === 'pop') { const s = .85 + .15 * backE(kin); tr = `scale(${s})`; o.el.style.opacity = Math.min(easeOut(kin), kout); }
    else if (o.anim === 'up') { tr = `translateY(${(1 - easeOut(kin)) * 30}px)`; o.el.style.opacity = Math.min(easeOut(kin), kout); }
    else if (o.anim === 'fade') { o.el.style.opacity = Math.min(kin, kout); }
    else o.el.style.opacity = 1;
    if (o.at) { const p = o.at(t).clone().project(camera); const x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H; o.el.style.left = x + 'px'; o.el.style.top = y + 'px'; o.el.style.visibility = p.z < 1 ? 'visible' : 'hidden'; }
    o.el.style.transform = (o.el.dataset.base || '') + ' ' + tr;
    if (o.upd) o.upd(o.el, t, t - o.t0, kin, kout);
  }
}
export const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');
