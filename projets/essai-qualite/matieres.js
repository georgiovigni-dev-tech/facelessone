// Essai « blocs presque réels » : matières calculées (relief + teinte), formes et rendu.
// Tout est fabriqué en code, sauf le ciel (photo HDRI libre de Poly Haven).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export { THREE };

const PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lisse = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const fr = x => x - Math.floor(x);
export const hach = (x, y, s) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);

// ---------- bruit qui se répète sans couture ----------
const bruit = (u, v, fu, fv, s = 0) => {
  const x = u * fu, y = v * fv, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const w = (X, Y) => hach(((X % fu) + fu) % fu, ((Y % fv) + fv) % fv, s);
  return lerp(lerp(w(i, j), w(i + 1, j), p), lerp(w(i, j + 1), w(i + 1, j + 1), p), q);
};
const fbm = (u, v, f, s = 0) => .5 * bruit(u, v, f, f, s) + .27 * bruit(u, v, f * 2, f * 2, s + 1)
  + .15 * bruit(u, v, f * 4, f * 4, s + 2) + .08 * bruit(u, v, f * 8, f * 8, s + 3);

// Chaque matière rend [relief 0-1, teinte 0-1].
const MATIERES = {
  tissu: (u, v) => {
    const n = 44, c = (Math.floor(u * n) + Math.floor(v * n)) & 1;
    const fil = c ? Math.abs(Math.sin(PI * n * u)) : Math.abs(Math.sin(PI * n * v));
    return [fil * .7 + fbm(u, v, 6) * .5, .86 + .2 * fbm(u, v, 5, 4)];
  },
  tricot: (u, v) => {
    const x = fr(u * 12) - .5, y = fr(v * 14 + Math.abs(x) * 1.15);
    const h = Math.pow(1 - Math.abs(2 * y - 1), .6) * Math.sqrt(Math.max(0, 1 - Math.pow((Math.abs(x) - .25) * 4, 2)));
    return [h + bruit(u, v, 90, 90) * .16, .7 + .34 * h];
  },
  jean: (u, v) => {
    const h = .5 + .5 * Math.sin(2 * PI * (56 * u + 56 * v));
    return [h * .6 + fbm(u, v, 10) * .4, .7 + .18 * h + .24 * fbm(u, v, 5, 9)];
  },
  peau: (u, v) => [fbm(u, v, 24), .95 + .06 * fbm(u, v, 4, 3)],
  cheveux: (u, v) => {
    const w = fr(u + .012 * Math.sin(4 * PI * v)), h = .55 * bruit(w, v, 46, 3) + .45 * bruit(w, v, 120, 4, 5);
    return [h, .5 + .75 * h];
  },
  crepi: (u, v) => [fbm(u, v, 22), .84 + .22 * fbm(u, v, 3, 8)],
  pierre: (u, v) => [fbm(u, v, 9), .78 + .3 * fbm(u, v, 6, 2)],
  dalles: (u, v) => {
    const r = Math.floor(v * 4), U = fr(u + (r & 1) * .25), c = Math.floor(U * 2), x = fr(U * 2), y = fr(v * 4);
    const b = lisse(.012, .06, Math.min(Math.min(x, 1 - x) * 2, Math.min(y, 1 - y)));
    return [b * .75 + fbm(u, v, 14) * .28 * b, (.5 + .5 * b) * (.76 + .24 * hach(c, r, 3) + .16 * fbm(u, v, 5, 6))];
  },
  tuiles: (u, v) => {
    const r = Math.floor(v * 6), x = fr(u * 6 + (r & 1) * .5) - .5, y = fr(v * 6);
    const bord = y - .28 * (1 - Math.sqrt(Math.max(0, 1 - x * x * 3.6)));
    return [clamp(1 - bord) * .7 + (bord < .06 ? 0 : .3), (.6 + .4 * lisse(0, .2, bord)) * (.76 + .3 * hach(Math.floor(u * 6 + (r & 1) * .5), r, 7))];
  },
  bois: (u, v) => { const h = .6 * bruit(u, v, 34, 2) + .4 * bruit(u, v, 90, 5, 3); return [h, .64 + .5 * h]; },
};
const TA = 512, bases = new Map();
function matiere(nom) {
  if (bases.has(nom)) return bases.get(nom);
  const f = MATIERES[nom], H = new Float32Array(TA * TA), A = new Uint8ClampedArray(TA * TA * 4), N = new Uint8ClampedArray(TA * TA * 4);
  for (let j = 0; j < TA; j++) for (let i = 0; i < TA; i++) {
    const k = j * TA + i, [h, a] = f(i / TA, j / TA);
    H[k] = h; A[k * 4] = A[k * 4 + 1] = A[k * 4 + 2] = clamp(a) * 255; A[k * 4 + 3] = 255;
  }
  const at = (x, y) => H[((y + TA) % TA) * TA + (x + TA) % TA];
  for (let j = 0; j < TA; j++) for (let i = 0; i < TA; i++) {
    const x = (at(i - 1, j) - at(i + 1, j)) * 2.2, y = (at(i, j - 1) - at(i, j + 1)) * 2.2, l = 1 / Math.hypot(x, y, 1), k = (j * TA + i) * 4;
    N[k] = (x * l * .5 + .5) * 255; N[k + 1] = (y * l * .5 + .5) * 255; N[k + 2] = (l * .5 + .5) * 255; N[k + 3] = 255;
  }
  const T = (d, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array(d.buffer), TA, TA);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  const r = { a: T(A, true), n: T(N) }; bases.set(nom, r); return r;
}

// nom : [répétitions par mètre, rugosité, force du relief]
const REGLAGES = {
  tissu: [3, .9, .75], tricot: [.8, .95, 1.5], jean: [2.2, .92, .9], peau: [1.4, .52, .16], cheveux: [1.1, .5, 1.1],
  crepi: [.32, .95, .8], pierre: [.5, .9, .8], dalles: [.5, .74, 1.1], tuiles: [.42, .75, 1.3], bois: [.6, .62, .7], lisse: [1, .4, 0],
};
const mats = new Map();
export function mat(couleur, nom = 'lisse', o = {}) {
  const { rep, relief = 1, carte, ...reste } = o;
  const cle = [couleur, nom, rep, relief, carte?.uuid, JSON.stringify(reste)].join('|');
  if (mats.has(cle)) return mats.get(cle);
  const [r0, rough, nor] = REGLAGES[nom], r = rep || r0, p = { color: couleur, roughness: rough, envMapIntensity: .75, ...reste };
  if (nom !== 'lisse') {
    const b = matiere(nom), a = b.a.clone(), n = b.n.clone();
    a.repeat.set(r, r); n.repeat.set(r, r); a.needsUpdate = n.needsUpdate = true;
    Object.assign(p, { map: a, normalMap: n, normalScale: new THREE.Vector2(nor * relief, nor * relief) });
  }
  if (carte) p.map = carte;
  if (nom === 'tissu' || nom === 'tricot') Object.assign(p, { sheen: .5, sheenRoughness: .5, sheenColor: new THREE.Color(couleur).lerp(new THREE.Color('#fff'), .3) });
  if (nom === 'peau') Object.assign(p, { sheen: .35, sheenRoughness: .4, sheenColor: new THREE.Color('#ff9a7a') });
  const m = new THREE.MeshPhysicalMaterial(p); mats.set(cle, m); return m;
}
// Motifs colorés (carreaux, rayures) à l'échelle du vêtement.
const motifs = new Map();
export function motif(type, c1, c2, rep = 1) {
  const k = [type, c1, c2, rep].join(); if (motifs.has(k)) return motifs.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.fillStyle = c2;
  if (type === 'carreaux') {
    x.globalAlpha = .55; x.fillRect(0, 0, 128, 256); x.fillRect(0, 0, 256, 128);
    x.globalAlpha = .8; x.fillStyle = '#fff'; x.fillRect(188, 0, 6, 256); x.fillRect(0, 188, 256, 6);
  } else x.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; motifs.set(k, t); return t;
}

// ---------- formes : dépliage en mètres, la matière garde la même échelle partout ----------
const geos = new Map();
export function boite(w, h, d, r = .08) {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join(); if (geos.has(k)) return geos.get(k);
  const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), p = g.attributes.position, u = g.attributes.uv, n = p.count / 6;
  for (let i = 0; i < p.count; i++) {
    const f = Math.floor(i / n / 2), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
    if (f === 0) u.setXY(i, Z, Y); else if (f === 1) u.setXY(i, X, Z); else u.setXY(i, X, Y);
  }
  geos.set(k, g); return g;
}
export const M = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); return o; };
export const B = (w, h, d, m, x = 0, y = 0, z = 0, r) => M(boite(w, h, d, r), m, x, y, z);
export const cyl = (a, b, h, m, x, y, z, n = 24) => M(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z);
export const boule = (r, m, x, y, z, n = 24) => M(new THREE.SphereGeometry(r, n, Math.round(n * .7)), m, x, y, z);
export const toile = (w, h, f, R = 256) => {
  const c = document.createElement('canvas'); c.width = w * R; c.height = h * R; f(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
};
export const plaque = (w, h, f) => {
  const m = M(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: toile(w, h, f), roughness: .6, envMapIntensity: .6 }));
  m.castShadow = false; return m;
};

// ---------- rendu ----------
export async function initRendu(W = 1080, H = 1920) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, .1, 500);
  const nom = 'kloofendal_48d_partly_cloudy_puresky';
  const hdr = await new HDRLoader().loadAsync(`/assets/hdris/${nom}/${nom}_2k.hdr`); hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.environmentIntensity = .42; scene.background = hdr; scene.backgroundIntensity = .62; scene.backgroundRotation.y = 2.6;
  const sun = new THREE.DirectionalLight('#ffe0b8', 4.4);
  sun.position.set(-17, 19, 21); sun.target.position.set(0, 0, -8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.radius = 3; sun.shadow.bias = -.0003; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target, new THREE.HemisphereLight('#bcd8ff', '#d9a878', .55));
  scene.fog = new THREE.Fog('#cfdcec', 45, 170);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 8, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, W, H);
  ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.5, thickness: 1.1, scale: 1.25, samples: 20 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  const dof = new BokehPass(scene, camera, { focus: 10, aperture: .0008, maxblur: .009 });
  composer.addPass(ao); composer.addPass(dof);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .16, .5, 1.6)); composer.addPass(new OutputPass());
  // Étalonnage : couleurs plus riches, ombres un peu froides, bords assombris.
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,v).rgb; float l=dot(c,vec3(.299,.587,.114));
      c=mix(vec3(l),c,1.2); c=mix(c,c*c*(3.-2.*c),.32); c+=vec3(-.012,-.002,.02)*(1.-l);
      float d=length((v-.5)*vec2(.86,1.)); c*=1.-.42*smoothstep(.36,.82,d); gl_FragColor=vec4(c,1.); }`,
  }));
  return { renderer, scene, camera, composer, dof, sun };
}
export function cadre(R, p, k) {
  const c = R.camera, e = lisse(-.15, 1.15, k), a = p.a || p.de, w = p.viseA || p.vise;
  c.position.set(...p.de.map((v, i) => lerp(v, a[i], e)));
  const v = new THREE.Vector3(...p.vise.map((x, i) => lerp(x, w[i], e)));
  c.fov = p.fov; c.lookAt(v); if (p.roulis) c.rotateZ(p.roulis); c.updateProjectionMatrix();
  R.dof.uniforms.focus.value = p.net ?? c.position.distanceTo(v); R.dof.uniforms.aperture.value = p.flou ?? .0004;
}
