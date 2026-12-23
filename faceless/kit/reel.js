/**
 * Le rendu réaliste, partagé par tous les moteurs 3D (blocs, monde 3D). Trois choses :
 *  - matiere(THREE.Material, nom) : ajoute grain, teinte et relief (tissu, bois, pierre, herbe…) à une matière
 *    existante. La texture est projetée sur les trois axes : aucune forme n'a besoin d'être préparée.
 *  - chargerCiel() : un vrai ciel photographié (HDRI libre de Poly Haven), qui éclaire aussi la scène.
 *  - finition() : ombres de contact, flou d'arrière-plan, halo, étalonnage.
 * Référence de qualité : faceless/ANALYSE_QUALITE_2026-12-22.md. Rien ne dépend du temps ni du hasard.
 */
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, fr = x => x - Math.floor(x);
const lisse = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hach = (x, y, s) => fr(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);

/* ---------- Bruit qui se répète sans couture ---------- */
const bruit = (u, v, fu, fv, s = 0) => {
  const x = u * fu, y = v * fv, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const w = (X, Y) => hach(((X % fu) + fu) % fu, ((Y % fv) + fv) % fv, s);
  return mix(mix(w(i, j), w(i + 1, j), p), mix(w(i, j + 1), w(i + 1, j + 1), p), q);
};
const fbm = (u, v, f, s = 0) => .5 * bruit(u, v, f, f, s) + .27 * bruit(u, v, f * 2, f * 2, s + 1) + .15 * bruit(u, v, f * 4, f * 4, s + 2) + .08 * bruit(u, v, f * 8, f * 8, s + 3);

/* ---------- Les matières : (u, v) → [relief 0-1, teinte 0-1] ---------- */
const RECETTES = {
  tissu: (u, v) => { const n = 44, c = (Math.floor(u * n) + Math.floor(v * n)) & 1; return [Math.abs(Math.sin(Math.PI * n * (c ? u : v))) * .7 + fbm(u, v, 6) * .5, .84 + .22 * fbm(u, v, 5, 4)]; },
  tricot: (u, v) => { const x = fr(u * 12) - .5, y = fr(v * 14 + Math.abs(x) * 1.15), h = Math.pow(1 - Math.abs(2 * y - 1), .6) * Math.sqrt(Math.max(0, 1 - Math.pow((Math.abs(x) - .25) * 4, 2))); return [h + bruit(u, v, 90, 90) * .16, .7 + .34 * h]; },
  jean: (u, v) => { const h = .5 + .5 * Math.sin(2 * Math.PI * 56 * (u + v)); return [h * .6 + fbm(u, v, 10) * .4, .7 + .18 * h + .24 * fbm(u, v, 5, 9)]; },
  peau: (u, v) => [fbm(u, v, 24), .95 + .06 * fbm(u, v, 4, 3)],
  cheveux: (u, v) => { const w = fr(u + .012 * Math.sin(4 * Math.PI * v)), h = .55 * bruit(w, v, 46, 3) + .45 * bruit(w, v, 120, 4, 5); return [h, .5 + .75 * h]; },
  peinture: (u, v) => [fbm(u, v, 20), .93 + .1 * fbm(u, v, 3, 8)],
  crepi: (u, v) => [fbm(u, v, 22), .82 + .24 * fbm(u, v, 3, 8)],
  pierre: (u, v) => [fbm(u, v, 9), .76 + .32 * fbm(u, v, 6, 2)],
  dalles: (u, v) => {
    const r = Math.floor(v * 4), U = fr(u + (r & 1) * .25), c = Math.floor(U * 2), x = fr(U * 2), y = fr(v * 4), b = lisse(.012, .06, Math.min(Math.min(x, 1 - x) * 2, y, 1 - y));
    return [b * .75 + fbm(u, v, 14) * .28 * b, (.5 + .5 * b) * (.76 + .24 * hach(c, r, 3) + .16 * fbm(u, v, 5, 6))];
  },
  bois: (u, v) => { const p = Math.floor(u * 6), j = lisse(0, .035, Math.min(fr(u * 6), 1 - fr(u * 6))), h = .6 * bruit(u, v, 34, 2, p) + .4 * bruit(u, v, 90, 5, 3); return [h * .5 * j + .4 * j, (.62 + .42 * h) * (.6 + .4 * j) * (.88 + .2 * hach(p, 1, 5))]; },
  terre: (u, v) => [fbm(u, v, 12) * .6 + bruit(u, v, 80, 80) * .4, .68 + .45 * fbm(u, v, 7, 2)],
  herbe: (u, v) => { const h = .5 * bruit(u, v, 110, 26) + .5 * bruit(u, v, 60, 90, 4); return [h, .5 + .5 * h + .22 * fbm(u, v, 4, 6)]; },
  feuilles: (u, v) => { const h = .6 * bruit(u, v, 26, 26) + .4 * bruit(u, v, 60, 60, 2); return [h, .42 + .8 * h]; },
  asphalte: (u, v) => [bruit(u, v, 170, 170) * .7 + fbm(u, v, 20) * .3, .74 + .28 * bruit(u, v, 120, 120, 5) + .1 * fbm(u, v, 3, 7)],
};
/** nom : [répétitions par mètre, force du relief, rugosité, velours] */
const REGLAGES = {
  tissu: [3, .006, .9, .4], tricot: [.9, .03, .95, .5], jean: [2.2, .006, .92, .2], peau: [1.4, .003, .55, .25], cheveux: [1.1, .02, .5, 0], peinture: [.7, .006, .5, 0],
  crepi: [.7, .012, .93, 0], pierre: [.8, .02, .88, 0], dalles: [.5, .035, .74, 0], bois: [.55, .02, .62, 0], terre: [.8, .02, .98, 0], herbe: [.8, .035, .95, 0], feuilles: [.8, .14, .85, 0], asphalte: [.7, .008, .92, 0],
};
export const MATIERES = Object.keys(RECETTES);

/** Sans carte graphique (serveur) : mêmes matières, lues sur la face dominante seulement, sans velours ni filtrage coûteux. */
let LEGER = false;
export const modeLeger = v => { LEGER = !!v; };

const TA = 512, textures = new Map();
function texture(nom) { // teinte dans R, relief dans G
  if (textures.has(nom)) return textures.get(nom);
  const d = new Uint8Array(TA * TA * 4), f = RECETTES[nom];
  for (let j = 0; j < TA; j++) for (let i = 0; i < TA; i++) { const k = (j * TA + i) * 4, [h, a] = f(i / TA, j / TA); d[k] = borne(a) * 255; d[k + 1] = borne(h) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, TA, TA); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LEGER ? 1 : 8; t.needsUpdate = true;
  textures.set(nom, t); return t;
}

/** Devine la matière d'une surface d'après sa couleur, quand l'objet ne la précise pas. */
export function deviner(couleur, o = {}) {
  if (o.matiere !== undefined) return o.matiere;
  if (o.emissive || o.transparent || o.map || o.metalness > .2 || o.roughness < .3) return null;
  const { h, s, l } = new THREE.Color(couleur).getHSL({}, THREE.SRGBColorSpace);
  if (h > .035 && h < .115 && s > .22 && s < .68 && l > .16 && l < .56) return 'bois';
  if (h > .2 && h < .46 && s > .15 && l < .72) return 'feuilles';
  return s < .16 ? 'crepi' : 'peinture';
}

/**
 * Ajoute grain et relief à une matière (Standard ou Physical).
 * options : rep (échelle), relief (force, 1 = normal), masque (attribut « tissage » : 0 = peau, 1 = vêtement).
 */
export function matiere(m, nom, { rep = 1, relief = 1, masque = false } = {}) {
  if (!nom || !RECETTES[nom]) return m;
  const [r, force, , velours] = REGLAGES[nom], u = { tMat: { value: texture(nom) }, uMat: { value: new THREE.Vector2(r * rep, force * relief) } };
  const leger = LEGER; if (velours && m.isMeshPhysicalMaterial && !leger) { m.sheen = velours; m.sheenRoughness = .5; m.sheenColor = new THREE.Color(m.color).lerp(new THREE.Color('#ffffff'), .3); }
  const avant = m.onBeforeCompile;
  m.onBeforeCompile = (s, R) => {
    avant?.call(m, s, R); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMatP; varying vec3 vMatN; varying float vMatK;${masque ? '\nattribute float tissage;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvMatP = position; vMatN = normal; vMatK = ${masque ? 'tissage' : '1.'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMatP; varying vec3 vMatN; varying float vMatK; uniform sampler2D tMat; uniform vec2 uMat; vec3 matX, matY;
      ${leger ? `vec3 matPoids(){ vec3 a = abs(vMatN); return a.x > a.y && a.x > a.z ? vec3(1., 0., 0.) : a.y > a.z ? vec3(0., 1., 0.) : vec3(0., 0., 1.); }
      vec2 matLire(vec3 p, vec3 w){ return textureGrad(tMat, w.x > .5 ? p.zy : w.y > .5 ? p.xz : p.xy, w.x > .5 ? matX.zy : w.y > .5 ? matX.xz : matX.xy, w.x > .5 ? matY.zy : w.y > .5 ? matY.xz : matY.xy).rg; }`
      : `vec3 matPoids(){ vec3 w = pow(abs(normalize(vMatN)), vec3(6.)); return w / (w.x + w.y + w.z); }
      vec2 matLire(vec3 p, vec3 w){ return texture2D(tMat, p.zy).rg * w.x + texture2D(tMat, p.xz).rg * w.y + texture2D(tMat, p.xy).rg * w.z; }`}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 matW = matPoids(), matP = vMatP * uMat.x; matX = dFdx(matP); matY = dFdy(matP); vec2 matV = matLire(matP, matW); diffuseColor.rgb *= mix(1., matV.r * matV.r * 1.08, vMatK);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1) * faceDirection;
        vec2 dh = vec2(matLire(matP + matX, matW).g, matLire(matP + matY, matW).g) - matV.g; dh *= uMat.y * vMatK;
        vec3 gr = sign(de) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(de) * normal - gr); }`);
  };
  m.customProgramCacheKey = () => `matiere-${masque}-${leger}-${m.userData.cle || ''}`;
  return m;
}
export const rugosite = nom => REGLAGES[nom]?.[2];

/* ---------- Le ciel ---------- */
const CIEL = 'kloofendal_48d_partly_cloudy_puresky';
let ciel_;
export function chargerCiel() {
  return ciel_ ||= new HDRLoader().loadAsync(new URL(`../../assets/hdris/${CIEL}/${CIEL}_2k.hdr`, import.meta.url).href).then(t => { t.mapping = THREE.EquirectangularReflectionMapping; return t; }).catch(() => null);
}

/* ---------- La finition de l'image ---------- */
const ETALONNAGE = {
  uniforms: { tDiffuse: { value: null }, vignette: { value: .36 }, vif: { value: 1.16 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float vignette, vif; void main(){ vec3 c = texture2D(tDiffuse, v).rgb; float l = dot(c, vec3(.299, .587, .114));
    c = mix(vec3(l), c, vif); c = mix(c, c * c * (3. - 2. * c), .3); c += vec3(-.01, -.002, .016) * (1. - l); float d = length((v - .5) * vec2(.86, 1.)); c *= 1. - vignette * smoothstep(.38, .84, d); gl_FragColor = vec4(c, 1.); }`,
};
/** qualite : « haute » (carte graphique) ou « legere » (serveur : sans occlusion, sans flou, sans lissage lourd). */
export function finition(renderer, scene, camera, { l, h, qualite = 'haute' }) {
  const haute = qualite === 'haute', c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(l, h, { samples: haute ? 8 : 0, type: THREE.HalfFloatType })); c.setPixelRatio(1);
  const rendu = new RenderPass(scene, camera), passes = [rendu]; let ao, flou, bloom;
  if (haute) {
    ao = new GTAOPass(scene, camera, l, h); ao.updateGtaoMaterial({ radius: .4, distanceExponent: 1.5, thickness: 1, scale: 1.2, samples: 16 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
    flou = new BokehPass(scene, camera, { focus: 10, aperture: .0004, maxblur: .008 }); bloom = new UnrealBloomPass(new THREE.Vector2(l, h), .15, .5, 1.6); passes.push(ao, flou, bloom);
  }
  const etal = new ShaderPass(ETALONNAGE); passes.push(new OutputPass(), etal); passes.forEach(p => c.addPass(p));
  return {
    composer: c, etal, taille(a, b) { c.setSize(a, b); },
    dessiner(s, cam, { net = 10, ouverture = .0004, halo = 1 } = {}) { if (bloom) bloom.enabled = !!halo; rendu.scene = s; rendu.camera = cam; if (ao) { ao.scene = s; ao.camera = cam; } if (flou) { flou.scene = s; flou.camera = cam; flou.uniforms.focus.value = net; flou.uniforms.aperture.value = ouverture; } c.render(); },
  };
}
