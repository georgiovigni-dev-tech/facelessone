/**
 * Le monde 3D du moteur commun : matières, personnages, lumière, caméra. Tout est décrit en données
 * (geste, type d'objet, décor, cadre) ; les couleurs viennent de l'allure du style. Les objets et
 * les décors sont dans objets3d.js, les scènes dans scenes-3d.js. L'image ne dépend que de t.
 *
 * Matières, ciel et finition réalistes : reel.js (niveau de qualité : faceless/ANALYSE_QUALITE_2026-12-22.md).
 * Sans carte graphique (serveur), la qualité passe seule en « legere » : mêmes matières, sans la finition.
 *
 * Quatre rendus : « argile » (mannequins d'une seule couleur), « habille » (mannequins vêtus),
 * « toon » (personnages plats dessinés dans un monde 3D), « croquis » (blanc, traits noirs).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { acteurBloc, batonBloc, footballeurBloc } from './acteurs.js';
import { modeLeger, chargerCiel, deviner, finition, matiere, rugosite } from './reel.js';
import { alea, BOIS, borne, decors, FLOTTANTS, MOMENTS, objets, V } from './objets3d.js';
import { POSES } from './scenes-motion.js';
export { THREE, V, alea, borne, chargerCiel };

/* ---------- Gestes : [fichier, animation, options] ; va = vitesse en m/s ---------- */
export const GESTES = {
  debout: ['ual', 'Idle_Loop'], parle: ['ual', 'Idle_Talking_Loop'], marche: ['ual', 'Walk_Loop', { va: 1.35 }], court: ['ual', 'Jog_Fwd_Loop', { va: 3.4 }], sprint: ['ual', 'Sprint_Loop', { va: 5.6 }],
  assis: ['ual', 'Sitting_Idle_Loop', { siege: 1 }], parle_assis: ['ual', 'Sitting_Talking_Loop', { siege: 1 }], conduit: ['ual', 'Driving_Loop', { siege: 1, volant: 1 }],
  pousse: ['ual', 'Push_Loop', { va: .8, caisse: 1 }], porte: ['ual2', 'Walk_Carry_Loop', { va: 1.1, charge: 1 }], telephone: ['ual2', 'Idle_TalkingPhone_Loop', { mobile: 1 }],
  danse: ['ual', 'Dance_Loop'], tombe: ['ual', 'Death01', { une: 1 }], dort: ['ual2', 'LayToIdle', { fige: .02, lit: 1 }], nage: ['ual', 'Swim_Fwd_Loop', { va: 1, y: .6 }],
  ramasse: ['ual', 'PickUp_Table'], repare: ['ual', 'Fixing_Kneeling'], montre: ['ual', 'Interact'], bras_croises: ['ual2', 'Idle_FoldArms_Loop'], creuse: ['ual2', 'Farm_Harvest'], coupe: ['ual2', 'TreeChopping_Loop'],
  boit: ['ual2', 'Consume'], grimpe: ['ual2', 'ClimbUp_1m'], frappe: ['ual', 'Punch_Cross'], lance: ['ual2', 'OverhandThrow'], garde: ['ual', 'Idle_Torch_Loop'], accroupi: ['ual', 'Crouch_Idle_Loop'], non: ['ual2', 'Idle_No_Loop'], oui: ['ual2', 'Yes'], appuye: ['ual2', 'Idle_Rail_Loop'],
};
/** Le même geste, pour les personnages dessinés au trait. */
const TRAIT = { marche: 'marche', court: 'court', sprint: 'court', assis: 'assis', parle_assis: 'assis', conduit: 'assis', pousse: 'pousse', porte: 'marche', danse: 'joie', montre: 'montre', telephone: 'pense', triste: 'triste', tombe: 'triste', frappe: 'montre', lance: 'montre', oui: 'joie' };

const chargeur = new GLTFLoader(), charger = u => new Promise((ok, ko) => chargeur.load(u, ok, undefined, ko));
/** Charge les mannequins dont les scènes ont besoin, une seule fois. */
export async function chargerModeles(gestes, femme) {
  const deux = gestes.some(g => GESTES[g]?.[0] === 'ual2');
  const [a, b, f] = await Promise.all([gestes.length ? charger('/assets/ual/mannequin_ual.glb') : null, deux ? charger('/assets/ual/mannequin_ual2.glb') : null, femme ? charger('/assets/ual/mannequin_femme.glb') : null]);
  const clips = {}; for (const m of [a, b]) for (const c of m?.animations || []) clips[c.name] = c;
  return { homme: a?.scene, femme: f?.scene || a?.scene, clips };
}

const dessine_ = r => r === 'croquis';

/** « haute » si une carte graphique est là, « legere » sinon (rendu logiciel : 40 fois plus lent). */
function qualiteAuto(R) { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '') ? 'legere' : 'haute'; }

export function creerMonde({ S, L, H, rendu = 'argile', modeles, icones = {}, echelle = 1, hdr, qualite }) {
  const canvas = document.createElement('canvas');
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(Math.round(L * echelle), Math.round(H * echelle), false); R.setClearColor(0, 0);
  R.toneMapping = dessine_(rendu) ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const ENV = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
  const Q = qualite || window.QUALITE_3D || qualiteAuto(R), haute = Q === 'haute' && !dessine_(rendu), CIELENV = hdr && !dessine_(rendu) ? new THREE.PMREMGenerator(R).fromEquirectangular(hdr).texture : null;
  modeLeger(!haute);
  const croquis = rendu === 'croquis', dessine = croquis, ENCRE = croquis ? '#111111' : '#3a2438';
  const rampe = new THREE.DataTexture(new Uint8Array(croquis ? [235, 255, 255, 255] : [150, 205, 255, 255]), 4, 1, THREE.RedFormat); rampe.minFilter = rampe.magFilter = THREE.NearestFilter; rampe.needsUpdate = true;

  /* ---------- Matières et formes ---------- */
  const couleur = c => new THREE.Color(croquis ? '#ffffff' : c), memo = new Map();
  /** Une matière ; options de MeshPhysicalMaterial, plus `matiere` (tissu, bois, pierre, herbe… ; null = lisse) et `rep`. */
  const mat = (c, o = {}) => {
    const cle = c + JSON.stringify(o); if (memo.has(cle)) return memo.get(cle);
    const { transparent, opacity, side, matiere: _, rep, relief, ...reste } = o, nom = dessine ? null : deviner(c, o), m = dessine && !o.emissive
      ? new THREE.MeshToonMaterial({ color: couleur(c), gradientMap: rampe, ...(transparent ? { transparent, opacity } : {}), ...(side != null ? { side } : {}) })
      : matiere(new THREE.MeshPhysicalMaterial({ color: couleur(c), roughness: rugosite(nom) ?? .6, envMapIntensity: .55, ...reste }), nom, { rep, relief });
    memo.set(cle, m); return m;
  };
  const cote = new THREE.MeshBasicMaterial({ color: ENCRE, side: THREE.BackSide });
  /** Le trait d'encre autour d'une forme : la même, un peu plus grande, vue de l'intérieur. */
  const encrer = (m, e = .022) => {
    if (!dessine) return; m.geometry.computeBoundingBox();
    const s = m.geometry.boundingBox.getSize(V()), c = m.geometry.boundingBox.getCenter(V()), b = new THREE.Mesh(m.geometry, cote), k = a => 1 + 2 * e / Math.max(a, .05);
    b.scale.set(k(s.x), k(s.y), k(s.z)); b.position.set(c.x * (1 - b.scale.x), c.y * (1 - b.scale.y), c.z * (1 - b.scale.z)); m.add(b);
  };
  const M = (g, c, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(g, c?.isMaterial ? c : mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; encrer(m); return m; };
  const G = (...l) => { const g = new THREE.Group(); l.forEach(x => x && g.add(x)); return g; };
  const boite = (l, h, p, c, x = 0, y = 0, z = 0, r = .03, o) => M(new RoundedBoxGeometry(l, h, p, 2, Math.min(r, l / 2.1, h / 2.1, p / 2.1)), c, x, y, z, o);
  const tube = (r1, r2, h, c, x = 0, y = 0, z = 0, o) => M(new THREE.CylinderGeometry(r1, r2, h, 28), c, x, y, z, o);
  const boule = (r, c, x = 0, y = 0, z = 0, o) => M(new THREE.SphereGeometry(r, 28, 20), c, x, y, z, o);
  const tour = (pts, c, o) => M(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48), c, 0, 0, 0, { side: THREE.DoubleSide, ...o });
  const tourne = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
  const poser = (o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; return o; };
  const plan = (l, p, m, y = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(l, p), m); q.rotation.x = -Math.PI / 2; q.position.y = y; q.receiveShadow = true; return q; };
  const lueur = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, toneMapped: !dessine });
  function barre(a, b, r, c, o) { const d = b.clone().sub(a), m = M(new THREE.CylinderGeometry(r, r, d.length(), 10), c, 0, 0, 0, o); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
  const toile = (l, h, f) => { const c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /** Un mot écrit avec la police du style, en texture. */
  const ecrit = (texte, encre = '#fff', fond, l = 1024, h = 512) => toile(l, h, x => { if (fond) { x.fillStyle = fond; x.fillRect(0, 0, l, h); } x.fillStyle = encre; x.textAlign = 'center'; x.textBaseline = 'middle'; let t = h * .5; do { x.font = `${t}px Titre,sans-serif`; t -= 6; } while (x.measureText(texte).width > l * .86 && t > 30); x.fillText(texte, l / 2, h / 2); });
  const immeuble = (l, h, p, c, g = 1, nuit) => {
    if (!dessine) return facade(l, h, p, c, g, nuit);
    const co = Math.max(2, Math.round(l * 1.1)), ra = Math.max(2, Math.round(h / 1.5)), r = alea(g), t = toile(co * 32, ra * 40, x => { x.fillStyle = croquis ? '#ffffff' : c; x.fillRect(0, 0, co * 32, ra * 40); for (let i = 0; i < co; i++) for (let j = 0; j < ra; j++) { x.fillStyle = r() < (nuit ? .45 : .06) ? '#ffdf9a' : croquis ? '#dcdcdc' : nuit ? '#1b2436' : '#8fb4cc'; x.fillRect(i * 32 + 8, j * 40 + 9, 16, 22); } });
    const f = new THREE.MeshStandardMaterial({ map: t, roughness: .8, envMapIntensity: .4, ...(nuit ? { emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .55 } : {}) }), m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), [f, f, mat(c), mat(c), f, f]); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; encrer(m, .06);
    return G(m, boite(l + .3, .25, p + .3, c, 0, h, 0));
  };
  /** Un immeuble détaillé : fenêtres en relief, appuis, corniche, boutique et store. */
  function facade(l, h, p, c, g, nuit) {
    const r = alea(g), g_ = new THREE.Group(), pi = new THREE.Color(c).lerp(new THREE.Color('#fff6e4'), .45).getStyle(), rdc = 2.6, co = Math.max(2, Math.round(l / 1.35)), ra = Math.max(1, Math.floor((h - rdc - .3) / 1.75)), pas = l / co, d = new THREE.Object3D();
    g_.add(boite(l, h, p, c, 0, h / 2, 0, .02, { matiere: 'crepi' }), boite(l + .34, .3, p + .34, pi, 0, h, 0, .04, { matiere: 'pierre' }), boite(l + .16, .14, p + .16, pi, 0, rdc, 0, .03, { matiere: 'pierre' }));
    const faces = [[0, p / 2, 0, l, co], [Math.PI, p / 2, 0, l, co], [Math.PI / 2, l / 2, 0, p, Math.max(2, Math.round(p / 1.35))], [-Math.PI / 2, l / 2, 0, p, Math.max(2, Math.round(p / 1.35))]], cadres = [], eteints = [], allumes = [], appuis = [];
    for (const [ry, dist, , larg, n] of faces) for (let i = 0; i < n; i++) for (let j = 0; j < ra; j++) { const x = (i - (n - 1) / 2) * larg / n, y = rdc + .95 + j * 1.75, q = { ry, dist, x, y }; cadres.push(q); appuis.push({ ...q, y: y - .68 }); (r() < (nuit ? .45 : .05) ? allumes : eteints).push(q); }
    const serie = (liste, geo, m, avance, ombre) => { if (!liste.length) return; const q = new THREE.InstancedMesh(geo, m, liste.length); liste.forEach((e, i) => { d.position.set(Math.sin(e.ry) * (e.dist + avance) + Math.cos(e.ry) * e.x, e.y, Math.cos(e.ry) * (e.dist + avance) - Math.sin(e.ry) * e.x); d.rotation.set(0, e.ry, 0); d.updateMatrix(); q.setMatrixAt(i, d.matrix); }); q.castShadow = ombre; q.receiveShadow = true; g_.add(q); };
    const lf = Math.min(.78, pas * .6); serie(cadres, new THREE.BoxGeometry(lf + .16, 1.28, .1), mat(pi, { matiere: 'pierre' }), .02, true); serie(appuis, new THREE.BoxGeometry(lf + .3, .09, .22), mat(pi, { matiere: 'pierre' }), .08, true);
    serie(eteints, new THREE.BoxGeometry(lf, 1.1, .06), mat(nuit ? '#141c2c' : '#3f5668', { roughness: .08, metalness: .1, envMapIntensity: 1.5 }), .06); serie(allumes, new THREE.BoxGeometry(lf, 1.1, .06), lueur('#ffc46e', nuit ? 1.7 : .5), .06);
    serie(cadres, new THREE.BoxGeometry(.05, 1.12, .05), mat('#f1ece0', { matiere: 'peinture' }), .1);
    const vol = ['#2f6b5a', '#2f4f7a', '#8a3b2c', '#7d6a4a'][g % 4], volets = cadres.flatMap(e => [-1, 1].map(s => ({ ...e, x: e.x + s * (lf / 2 + .2) }))); if (pas > lf + .6) serie(volets, new RoundedBoxGeometry(.24, 1.16, .05, 2, .015), mat(vol, { matiere: 'bois' }), .06, true);
    serie(eteints.flatMap(e => [-1, 1].map(s => ({ ...e, x: e.x + s * lf * .36 }))), new THREE.BoxGeometry(lf * .24, 1.06, .02), mat('#f3ead8', { matiere: 'tissu' }), .1);
    { const fl = cadres.filter((e, i) => !e.ry && (i + g) % 3 === 0).map(e => ({ ...e, y: e.y - .52 })); serie(fl, new THREE.BoxGeometry(lf + .1, .16, .18), mat('#8c4a2c', { matiere: 'bois' }), .2, true); const pt = fl.flatMap((e, i) => Array.from({ length: haute ? 26 : 16 }, () => ({ ...e, x: e.x + (r() - .5) * lf, y: e.y + .1 + r() * .16, a: r() }))); serie(pt.filter(e => e.a < .6), new THREE.OctahedronGeometry(haute ? .07 : .09, 0), mat('#55983a', { matiere: null, roughness: .8 }), .22); serie(pt.filter(e => e.a > .6), new THREE.IcosahedronGeometry(.05, haute ? 1 : 0), mat(['#e5384a', '#ffd34d', '#ff8fb0'][g % 3], { matiere: null, roughness: .7 }), .25); }
    if (g % 3 !== 1) { const t = new THREE.Shape([[-p / 2 - .25, 0], [p / 2 + .25, 0], [0, p * .34]].map(q => new THREE.Vector2(...q))), to = M(new THREE.ExtrudeGeometry(t, { depth: l + .3, bevelEnabled: false }), g % 2 ? '#b5573a' : '#5d6b78', -l / 2 - .15, h + .14, 0, { matiere: 'dalles', rep: 2.4 }); to.rotation.y = Math.PI / 2; g_.add(to, boite(.7, 1.3, .6, '#a5553d', l * .25, h + p * .3, 0, .03, { matiere: 'dalles', rep: 2.5 })); }
    const teinte = ['#7a2f22', '#1f4d46', '#1f3f5c', '#5a3a22', '#5c2340'][g % 5], store = ['#c8352e', '#2f7d55', '#2657b8', '#d9962a'][g % 4], z = p / 2, nb = Math.max(4, Math.round(l * .86 / .34));
    g_.add(boite(l * .9, 2.2, .12, teinte, 0, 1.1, z + .02, .03, { matiere: 'bois' }), boite(l * .5, 1.3, .06, nuit ? lueur('#ffcf85', 1.2) : mat('#26313a', { roughness: .06, envMapIntensity: 1.4 }), -l * .14, 1.15, z + .09, .01), boite(l * .17, 1.85, .08, pi, l * .27, .93, z + .08, .02, { matiere: 'bois' }));
    for (let k = 0; k < nb; k++) g_.add(tourne(boite(l * .86 / nb + .004, .04, .95, k % 2 ? '#fbf4e6' : store, (k - (nb - 1) / 2) * l * .86 / nb, 2.05, z + .5, .01, { matiere: 'tissu' }), .42));
    return g_;
  }
  const outils = { haute, S, M, G, boite, tube, boule, tour, tourne, barre, lueur, toile, ecrit, plan, poser, immeuble, mat, dessine, rampe };
  const OBJETS = outils.OBJETS = objets(outils), DECORS = decors(outils);

  /** N'importe quel pictogramme Lucide devient un objet : ses traits, en tubes. */
  function icone3d(nom, c = S.accent) {
    const g = new THREE.Group(), P = q => V((q.x - 12) / 13, (12 - q.y) / 13 + .95), o = { roughness: .35 }; if (!icones[nom]) return g;
    for (const p of new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${icones[nom]}</svg>`).paths) for (const s of p.subPaths) {
      const lg = s.getLength(); if (lg < .05) { const q = s.getPoints(1)[0]; if (q) g.add(boule(.085, c, ...P(q).toArray(), o)); continue; }
      const l = s.getSpacedPoints(Math.max(8, Math.round(lg * 2))).map(P); g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, false, 'catmullrom', 0), l.length * 2, .07, 10), c, 0, 0, 0, o), boule(.07, c, ...l[0].toArray(), o), boule(.07, c, ...l.at(-1).toArray(), o));
    }
    return g;
  }
  /** { type | icone, couleur, taille, texte } → { g, l, h, p (dimensions), maj(t) } */
  function objet(o) {
    const g = new THREE.Group(), i = o.icone ? icone3d(o.icone, o.couleur) : (OBJETS[o.type] || OBJETS.caisse)(o.couleur, o), k = o.taille || 1, flotte = o.icone || FLOTTANTS.has(o.type), b = new THREE.Box3().setFromObject(i), t = b.getSize(V()), haut = o.type === 'avion' ? 2.2 : flotte ? .12 : 0; g.add(i); i.scale.setScalar(k);
    return { g, l: t.x * k, h: (b.max.y || 1) * k + haut, p: t.z * k, maj(x) { if (flotte) { i.position.y = haut + Math.sin(x * 1.6) * .07; i.rotation.y = Math.sin(x * .7) * .45; } } };
  }

  /* ---------- Personnages ---------- */
  const OS = [[/Head|neck/, 'tete'], [/hand|index|middle|pinky|ring|thumb/, 'mains'], [/lowerarm/, 'avant'], [/spine|clavicle/, 'torse'], [/upperarm/, 'bras'], [/pelvis/, 'bassin'], [/thigh/, 'cuisse'], [/calf/, 'mollet'], [/foot|ball/, 'pied']];
  const partie = n => OS.find(([r]) => r.test(n))?.[1] || 'torse';
  /** Peint chaque point du corps selon l'os qui le tient : des vêtements, sans modèle supplémentaire. */
  function peindre(m, table, cheveux, seules) {
    const os_ = [], NOIR = new THREE.Color('#000');
    const a = m.geometry, g = new THREE.BufferGeometry(), n = a.attributes.position.count, ti = new Float32Array(n), col = new Float32Array(n * 4).fill(1), si = a.attributes.skinIndex, sw = a.attributes.skinWeight, noms = m.skeleton.bones.map(b => partie(b.name)), cc = {};
    for (const k in a.attributes) g.setAttribute(k, a.attributes[k]); g.setIndex(a.index); for (const k in table) cc[k] = new THREE.Color(table[k]);
    for (let i = 0; i < n; i++) { let best = 0, w = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > w) { w = sw.getComponent(i, j); best = si.getComponent(i, j); } const p = noms[best]; os_[i] = m.skeleton.bones[best].name; ti[i] = /tete|mains|pied/.test(p) || cc[p] && cc.tete && cc[p].equals(cc.tete) ? .04 : 1; (cc[p] || cc.torse || NOIR).toArray(col, i * 4); if (seules && !cc[p]) col[i * 4 + 3] = 0; }
    if (cheveux) {  // la chevelure : le haut et l'arrière du crâne, peints et un peu gonflés
      const po = a.attributes.position.clone(), no = a.attributes.normal, b = new THREE.Box3(), v = V(), c = new THREE.Color(cheveux.c); for (let i = 0; i < n; i++) if (os_[i] === 'Head') b.expandByPoint(v.fromBufferAttribute(po, i));
      const t = b.getSize(V()), haut = t.y >= t.z ? 'y' : 'z', av = haut === 'y' ? 'z' : 'y', sens = haut === 'y' ? 1 : -1;
      for (let i = 0; i < n; i++) if (os_[i] === 'Head') { v.fromBufferAttribute(po, i); const h = (v[haut] - b.min[haut]) / t[haut], f = ((v[av] - b.min[av]) / t[av] - .5) * sens; if (h > Math.min(.8, (cheveux.long ? .1 : .34) + Math.max(0, f + .12) * 1.75)) { c.toArray(col, i * 4); po.setXYZ(i, v.x + no.getX(i) * .011, v.y + no.getY(i) * .011, v.z + no.getZ(i) * .011); } }
      g.setAttribute('position', po);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('tissage', new THREE.BufferAttribute(ti, 1)); m.geometry = g;
  }
  const PEAUX = ['#8d5a3b', '#c68b5e', '#5e3b28', '#e7b48a', '#a9714a'], HAUTS = [S.accent, S.second, '#f0efe9', '#4a7bbd', '#b5475a', '#5b8f5a'].filter(c => { const q = new THREE.Color(c).getHSL({}); return !(q.h > .04 && q.h < .13 && q.l > .3 && q.l < .85); }), BAS = ['#2c3440', '#4a4038', '#39465a'];
  /** Les zones qui s'allument en « rayons X » : parties du corps, ou organes [os, taille, décalage]. */
  const ZONES = { jambes: ['cuisse', 'mollet'], cuisses: ['cuisse'], mollets: ['mollet'], pieds: ['pied'], bras: ['bras', 'avant'], mains: ['mains'], dos: ['torse'], tete: ['tete'] };
  const ORGANES = { coeur: [['spine_03', [.055, .065, .05], [.04, .02, .06]]], cerveau: [['Head', [.075, .06, .085], [0, .13, .01]]], poumons: [['spine_03', [.055, .11, .05], [.09, .03, .03]], ['spine_03', [.055, .11, .05], [-.09, .03, .03]]], ventre: [['spine_01', [.085, .075, .06], [.02, .07, .05]]], genoux: [['calf_l', [.06, .06, .06], [0, 0, .02]], ['calf_r', [.06, .06, .06], [0, 0, .02]]] };
  ORGANES.estomac = ORGANES.ventre;
  const CAPS = { face: 0, droite: Math.PI / 2, gauche: -Math.PI / 2, dos: Math.PI, trois_quarts: .6 };
  let numero = 0;

  /** o : { geste, couleur, femme, enfant, vers, vitesse, rayons_x, zones, tenue } → { g, h, l, p, va, os, maj(t, loc) } */
  function mannequin(o) {
    const n = numero++, [, nom, op = {}] = GESTES[o.geste] || GESTES.debout, g = new THREE.Group(), c = SkeletonUtils.clone(o.femme ? modeles.femme : modeles.homme), k = o.enfant ? .68 : 1; c.scale.setScalar(k); g.add(c);
    const uni = rendu === 'argile' && !o.tenue, teinte = o.couleur || (uni ? [S.clair ? '#f3efe8' : '#e9e6df', S.accent, S.second][n % 3] : HAUTS[n % HAUTS.length]), peau = PEAUX[n % PEAUX.length], bas = BAS[n % 3];
    const table = o.tenue || { tete: peau, mains: peau, avant: n % 2 ? peau : teinte, torse: teinte, bras: teinte, bassin: bas, cuisse: bas, mollet: bas, pied: '#22242a' };
    const ms = [], os = {}; c.traverse(m => { if (m.isMesh) ms.push(m); if (m.isBone) os[m.name] = m; });
    for (const m of ms) {
      m.frustumCulled = false; m.castShadow = m.receiveShadow = !o.rayons_x;
      if (o.rayons_x) { m.material = new THREE.MeshStandardMaterial({ color: '#2f6bff', transparent: true, roughness: .35, emissive: '#1747c9', emissiveIntensity: .35 }); m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(.3, .95, pow(1. - abs(dot(normalize(vViewPosition), normal)), 1.5));\n#include <opaque_fragment>'); }; }
      else if (uni) m.material = mat(m.material.name === 'M_Joints' ? new THREE.Color(teinte).lerp(new THREE.Color('#5b5d63'), .55).getStyle() : teinte, { matiere: 'crepi', rep: 3, relief: .25, roughness: .62 });
      else { peindre(m, croquis && !o.tenue ? { torse: '#ffffff' } : table, { c: croquis ? '#ffffff' : ['#1d1512', '#2b1c14', '#4a2f1d', '#151313'][n % 4], long: o.femme }); m.material = dessine ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampe }) : matiere(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .78, envMapIntensity: .5, sheen: .25, sheenRoughness: .5 }), 'tissu', { masque: true, rep: .8, relief: 1.4 }); }
    }
    const double = (m, mt) => { const e = new THREE.SkinnedMesh(m.geometry, mt); e.bind(m.skeleton, m.bindMatrix); e.frustumCulled = false; m.parent.add(e); return e; };
    if (dessine) for (const m of ms) { const e = double(m, new THREE.MeshBasicMaterial({ color: ENCRE, side: THREE.BackSide })); e.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * .012;'); }; }
    const allume = [];
    if (o.rayons_x) {
      const z = o.zones?.length ? o.zones : ['coeur'], parts = z.flatMap(x => ZONES[x] || []);
      if (parts.length) for (const m of ms) { const e = double(m, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); e.renderOrder = 4; peindre(e, Object.fromEntries(parts.map(p => [p, '#ff5a2e'])), null, true); allume.push(e); }
      for (const [b, s, d] of z.flatMap(x => ORGANES[x] || [])) { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshBasicMaterial({ color: '#ff3b1f', transparent: true, opacity: .9, toneMapped: false, depthTest: false })); q.userData = { b, s, d: V(...d) }; q.renderOrder = 5; g.add(q); allume.push(q); }
    }
    const mx = new THREE.AnimationMixer(c), clip = modeles.clips[nom] || modeles.clips.Idle_Loop, ac = mx.clipAction(clip); ac.play();
    // Ce que le geste demande : un siège, une caisse à pousser, une charge, un téléphone.
    const tenus = [], tient = (b, m, d, tourneAvec) => { m.userData.s = m.scale.clone(); g.add(m); tenus.push({ b, m, d, tourneAvec }); };
    if (op.siege) g.add(boite(.5, .44 * k, .5, BOIS, 0, .22 * k, -.12)); if (op.volant) g.add(tourne(M(new THREE.TorusGeometry(.19, .025, 10, 28), '#22252b', 0, .92 * k, .46), -.5)); if (op.caisse) g.add(boite(1, 1, 1, S.accent, 0, .5, 1.12, .04));
    if (op.lit) { g.add(OBJETS.lit()); c.position.y = .52; } if (op.charge) tient('spine_03', boite(.42, .34, .34, '#b98a56'), V(0, -.12, .42)); if (op.mobile) tient('hand_r', boite(.075, .15, .02, '#17181c'), V(0, .05, .03), 1);
    const cap = CAPS[o.vers || (op.va ? 'droite' : 'face')] ?? 0, vit = o.vitesse || 1, p = V(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(); g.rotation.y = cap;
    return {
      /** D'autres gestes sur le même corps (football) : `libre` règle leur dosage à chaque image. */
      ac, clip: x => { const a = mx.clipAction(modeles.clips[GESTES[x][1]]); a.play(); a.weight = 0; return a; },
      g, os, h: (op.lit ? .95 : op.siege ? 1.42 : op.y ? .9 : 1.82) * k, l: op.lit ? 2.1 : .75 * k, p: op.caisse ? 2.2 : .7, va: op.va ? op.va * vit * Math.round(Math.sin(cap)) : 0,
      maj(t, loc = t, instant) {
        if (this.libre) this.libre(t, loc); else ac.time = instant ?? op.fige ?? (op.une ? Math.min(clip.duration - .01, Math.max(0, loc - .5)) : (t * vit + n * .37) % clip.duration); mx.update(0); if (op.y) c.position.y = op.y;
        this.apres?.(t, loc); g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(); g.getWorldQuaternion(qi).invert();
        for (const { b, m, d, tourneAvec } of tenus) if (os[b]) { p.setFromMatrixPosition(os[b].matrixWorld).applyMatrix4(inv); const e = d.clone().multiplyScalar(k); if (tourneAvec) { os[b].getWorldQuaternion(q).premultiply(qi); e.applyQuaternion(q); m.quaternion.copy(q); } m.position.copy(p).add(e); m.scale.copy(m.userData.s).multiplyScalar(k); }
        for (const e of allume) if (e.userData.b) { p.setFromMatrixPosition(os[e.userData.b].matrixWorld).applyMatrix4(inv); e.position.copy(p).add(e.userData.d); e.scale.set(...e.userData.s).multiplyScalar(k * (1 + .16 * Math.max(0, Math.sin(t * 7)))); } else e.material.opacity = .55 + .35 * Math.sin(t * 5);
      },
      point: b => V().setFromMatrixPosition(os[b].matrixWorld),
    };
  }

  /** Un personnage plat, dessiné au trait : tête en haricot, membres bâtons, contour prune. */
  function carton(o) {
    const n = numero++, c = document.createElement('canvas'); c.width = 384; c.height = 512; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(), k = o.enfant ? .7 : 1, m = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * k, 2.4 * k), new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .35, toneMapped: false, side: THREE.DoubleSide })); m.position.y = 1.12 * k; m.castShadow = true; g.add(m);
    const po = POSES[TRAIT[o.geste]] || POSES.debout, haut = croquis ? '#fff' : o.couleur || HAUTS[n % HAUTS.length], peau = croquis ? '#fff' : PEAUX[n % PEAUX.length], bas = croquis ? '#fff' : BAS[n % 3], poil = croquis ? '#fff' : ['#1d1512', '#5a3620', '#c98b3c', '#2a2a30'][n % 4], sens = o.vers === 'gauche' ? -1 : 1, va = GESTES[o.geste]?.[2]?.va || 0;
    const bout = (a, b, d, l) => [a + Math.sin(d * Math.PI / 180) * l, b + Math.cos(d * Math.PI / 180) * l], trait = (l, cc, e) => { x.strokeStyle = cc; x.lineWidth = e; x.beginPath(); l.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); };
    const membre = (a, b, [u, v], d, l1, l2, pli) => { const q = bout(a, b, u + d, l1); return [[a, b], q, bout(...q, v + d + pli, l2)]; }, bordure = () => { x.fill(); x.strokeStyle = ENCRE; x.stroke(); };
    return {
      g, h: 2.05 * k, l: .9 * k, p: .4, va: va * sens, plat: m, point: () => g.localToWorld(V(0, 1.7 * k, 0)),
      maj(t) {
        const vite = po.pas > 40 ? 11 : 6.5, s = po.pas ? Math.sin(t * vite + n) * po.pas : Math.sin(t * 2 + n) * 3, saut = po.saut ? Math.abs(Math.sin(t * 5 + n)) * 34 : po.pas ? Math.abs(Math.cos(t * vite + n)) * 9 : 0, gen = d => po.pas ? -Math.max(0, -d) * .9 : 0, coude = po.pas ? 38 : 0, te = po.tete || 0;
        x.clearRect(0, 0, 384, 512); x.save(); if (sens < 0) { x.translate(384, 0); x.scale(-1, 1); } x.lineCap = x.lineJoin = 'round';
        const by = 330 - saut + (po === POSES.assis ? 40 : 0), [cx, cy] = bout(192, by, 180 - (po.pench || 0), 118);
        const jg = membre(178, by, po.jg, po.pas ? s : 0, 66, 66, gen(s)), jd = membre(206, by, po.jd, po.pas ? -s : 0, 66, 66, gen(-s)), bg = membre(cx - 26, cy + 14, po.bg, -s, 56, 52, coude), bd = membre(cx + 26, cy + 14, po.bd, po.pas ? s : -s, 56, 52, coude), corps = [[cx, cy + 14], [(cx + 192) / 2, (cy + by) / 2], [192, by]];
        for (const [l, cc] of [[jg, bas], [jd, bas], [bg, haut]]) { trait(l, ENCRE, 30); trait(l, cc, 18); }
        x.fillStyle = ENCRE; for (const l of [jg, jd]) { x.beginPath(); x.ellipse(l[2][0] + 9, l[2][1] + 2, 24, 13, 0, 0, 7); x.fill(); }
        trait(corps, ENCRE, 84); trait(corps, haut, 70); trait(bd, ENCRE, 30); trait(bd, haut, 18); x.lineWidth = 6; x.fillStyle = peau; for (const l of [bg, bd]) { x.beginPath(); x.arc(...l[2], 13, 0, 7); bordure(); }
        x.translate(cx + 4 + te, cy - 58 + te * .5); x.rotate((po.pench ? .12 : 0) + Math.sin(t * 1.9 + n) * .04 + (te ? .25 : 0)); x.lineWidth = 8; x.beginPath(); x.ellipse(0, 0, 47, 58, .06, 0, 7); bordure();
        x.fillStyle = poil; x.beginPath(); if (n % 3 === 2) { x.rect(-34, -88, 72, 44); bordure(); x.beginPath(); x.ellipse(2, -44, 58, 12, 0, 0, 7); } else { x.ellipse(-4, -28, 51, 38, .05, Math.PI, 0); x.quadraticCurveTo(10, -14, -55, -26); } bordure();
        x.fillStyle = ENCRE; for (const e of [2, 27]) { x.beginPath(); x.ellipse(e, -2, 5.5, ((t + n * .7) % 3.1) < .12 ? 1 : 8.5, 0, 0, 7); x.fill(); }
        x.lineWidth = 6; x.beginPath(); if (po.saut) x.arc(15, 18, 13, 0, Math.PI); else if (te) x.arc(15, 36, 11, Math.PI, 0); else if (/parle/.test(o.geste)) { x.ellipse(15, 24, 9, 3 + 7 * Math.abs(Math.sin(t * 9 + n)), 0, 0, 7); x.fill(); } else { x.moveTo(5, 24); x.lineTo(25, 22); } x.stroke(); x.restore(); tx.needsUpdate = true;
      },
    };
  }

  /* ---------- Lumière et scène ---------- */
  function scene(decor = 'studio', moment = 'jour') {  // decor : un nom, ou une fonction (r) qui le construit
    const s = new THREE.Scene(), studio = decor === 'studio', m = studio ? { cle: '#fff0dc', force: dessine ? (S.clair ? 2.1 : 2.4) : S.clair ? 1.9 : 3, amb: dessine ? (S.clair ? .8 : .45) : .25 } : MOMENTS[moment] || MOMENTS.jour; s.environment = dessine ? null : !studio && moment === 'jour' && CIELENV || ENV; if (!studio && !dessine && CIELENV) s.environmentIntensity = moment === 'nuit' ? .12 : .42; if (studio && !dessine) s.environmentIntensity = .5;
    s.add(new THREE.HemisphereLight(studio ? '#ffffff' : dessine ? new THREE.Color(m.ciel[1]).lerp(new THREE.Color('#ffffff'), .6) : moment === 'jour' && !studio ? '#bcd8ff' : m.ciel[1], studio ? (S.clair ? '#d9d2c6' : '#20232b') : dessine ? '#8c8372' : '#d9a878', m.amb * (dessine ? studio ? 2.4 : 4.6 : 1)));
    const cle = new THREE.DirectionalLight(dessine ? new THREE.Color(m.cle).lerp(new THREE.Color('#ffffff'), .6) : m.cle, m.force * (dessine ? studio ? 1 : 1.35 : 1)); cle.castShadow = true; cle.shadow.mapSize.set(2048, 2048); cle.shadow.radius = 5; cle.shadow.bias = -.0006; cle.shadow.normalBias = .03;
    const contre = new THREE.DirectionalLight(studio && !S.clair ? S.second : '#dfe8ff', S.clair || !studio ? .6 : 1.8); contre.position.set(-5, 4, -7); s.add(cle, cle.target, contre);
    const r = { s, cle, contre, decor, haute, ciel: studio ? null : m.ciel, maj: [],
      /** La lumière et son ombre suivent le sujet : { centre, rayon }. */
      eclaire(c, ray) { const bas = !dessine && !studio; cle.position.set(c.x + ray * (bas ? -1.35 : 1.1), c.y + ray * (bas ? 1.5 : 2.1), c.z + ray * (bas ? 1.75 : 1.5)); cle.target.position.copy(c); const q = cle.shadow.camera, e = ray * 1.5; q.left = q.bottom = -e; q.right = q.top = e; q.near = .1; q.far = ray * 7; q.updateProjectionMatrix(); if (r.cyclo) { r.cyclo.position.set(c.x, 0, c.z); r.cyclo.scale.setScalar(Math.max(.4, ray / 2.4)); } if (r.flaque) { r.flaque.position.set(c.x, -.004, c.z); r.flaque.scale.setScalar(ray * 5.5); } } };
    (typeof decor === 'function' ? decor : DECORS[decor] || DECORS.studio)(r, moment); if (r.ciel && decor !== 'interieur' && decor !== 'espace') s.fog = new THREE.Fog(r.ciel[1], dessine ? 26 : 45, dessine ? 95 : 170);
    if (!dessine && r.ciel) { // un vrai ciel le jour ; un dégradé le soir, la nuit et dedans
      if (hdr && moment === 'jour' && !/interieur|espace/.test(decor)) { s.background = hdr; s.backgroundIntensity = .62; s.backgroundRotation.set(.3, 2.6, 0); }
      else { const [h0, h1] = r.ciel, f = toile(4, 512, x => { const q = x.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, h0); q.addColorStop(.62, h1); x.fillStyle = q; x.fillRect(0, 0, 4, 512); }); s.background = f; }
    }
    return r;
  }

  /* ---------- Caméra ---------- */
  const cam = new THREE.PerspectiveCamera(32, L / H, .1, 300); let net = 8, fini = null;
  /** Place la caméra pour que la boîte { c, l, h } tienne dans l'image, vue sous (az, el) en degrés. */
  function cadrer({ c, l, h }, az, el, marge = 1.2, haut = 0, asp = L / H) {
    const f = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h / 2 / f, l / 2 / (f * asp)) * marge, a = az * Math.PI / 180, e = el * Math.PI / 180; cam.aspect = asp;
    cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, Math.max(c.y < 0 ? -1e9 : .12, c.y + Math.sin(e) * d), c.z + Math.cos(a) * Math.cos(e) * d); cam.setViewOffset(1000 * asp, 1000, 0, haut * 1000, 1000 * asp, 1000); cam.lookAt(c); cam.updateMatrixWorld(); net = d; return d;
  }
  return {
    pelouse: t => matiere(new THREE.MeshPhysicalMaterial({ map: t, roughness: .95, envMapIntensity: .3 }), 'herbe', { rep: 1.2, relief: .8 }),
    ...outils, batonBloc, footballeurBloc, dessine, R, cam, canvas, objet, mannequin, acteur: o => o.rayons_x ? mannequin(o) : rendu === 'croquis' ? mannequin(o) : acteurBloc(o, numero++), scene, cadrer, rendu, croquis, ENV, L, H, echelle,
    /** Dessine la scène dans la toile 2D `x` (zone facultative [x, y, l, h], en pixels de la toile). */
    rendre(s, x, zone) { const [a, b, l, h] = zone || [0, 0, x.canvas.width, x.canvas.height]; if (canvas.width !== l || canvas.height !== h) { R.setSize(l, h, false); fini?.taille(l, h); } if (s.fog && !dessine) { s.fog.near = Math.max(45, net * 1.6); s.fog.far = Math.max(170, net * 6); } if (haute && s.background) (fini ||= finition(R, s, cam, { l, h })).dessiner(s, cam, { net, ouverture: .0022 / Math.max(net, 2), halo: s.userData.halo }); else R.render(s, cam); x.clearRect(a, b, l, h);
      if (haute || dessine || !s.background) return void x.drawImage(canvas, a, b, l, h);
      // Sans carte graphique, l'étalonnage (couleurs plus riches, bords assombris) se fait en 2D : presque gratuit.
      x.filter = 'saturate(1.14) contrast(1.07)'; x.drawImage(canvas, a, b, l, h); x.filter = 'none'; const v = x.createRadialGradient(a + l / 2, b + h / 2, Math.min(l, h) * .45, a + l / 2, b + h / 2, Math.hypot(l, h) * .58); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0006'); x.fillStyle = v; x.fillRect(a, b, l, h); },
    /** Où tombe un point du monde dans l'image (0 à 1), et s'il est devant la caméra. */
    projeter(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2, p.z < 1]; },
  };
}
