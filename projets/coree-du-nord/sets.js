// Décors 3D du documentaire « Voici pourquoi fuir la Corée du Nord peut coûter la vie »
import { THREE, makeSet, mat, glow, basic, box, cyl, plane, rod, windowsTex, person, soldierCap, helmet, backpack, crutch, torch,
  V3, rng, clamp, lerp, ease, easeOut, prog } from './core.js';

const OLIVE = 0x4b5233, NAVY = 0x23304a, WHITE = 0xeeeae4, GREY = 0x9a9a9a;
export const COL = { OLIVE, NAVY, WHITE, GREY };

// petites lumières décoratives
function lampPost(g, x, z, h = 6, c = 0xffd9a0, light = true) {
  cyl(.06, .08, h, mat(0x333333, .6), x, h / 2, z, g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), glow(c, 4)); b.position.set(x, h, z); g.add(b);
  if (light) { const l = new THREE.PointLight(c, 3, 14, 1.6); l.position.set(x, h - .3, z); g.add(l); }
}
function fence(g, x0, x1, z, h = 2.6, step = 2.2, coil = true, m = mat(0x5c5c5c, .5, .6)) {
  const len = x1 - x0, n = Math.max(1, Math.round(len / step));
  const posts = new THREE.Group(); g.add(posts);
  for (let i = 0; i <= n; i++) { const x = x0 + len * i / n; const p = cyl(.05, .05, h, m, x, h / 2, z, posts, 6); p.castShadow = true; }
  for (let k = 0; k < 5; k++) rod(V3(x0, .4 + k * (h - .6) / 4, z), V3(x1, .4 + k * (h - .6) / 4, z), .008, m, posts);
  if (coil) { const tor = new THREE.TorusGeometry(.28, .01, 4, 16); for (let x = x0; x < x1; x += .22) { const c = new THREE.Mesh(tor, m); c.position.set(x, h + .2, z); c.rotation.y = Math.PI / 2 + .3; posts.add(c); } }
  return posts;
}
function tower(g, x, z, h = 6, withLight = true) {
  const m = mat(0x4a4a46, .8), t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
  for (const [dx, dz] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) rod(V3(dx, 0, dz), V3(dx * .6, h, dz * .6), .06, m, t);
  box(2, .15, 2, m, 0, h, 0, t); box(2, 1.2, .08, m, 0, h + .7, -1, t); box(2, 1.2, .08, m, 0, h + .7, 1, t); box(.08, 1.2, 2, m, -1, h + .7, 0, t); box(.08, 1.2, 2, m, 1, h + .7, 0, t);
  box(2.4, .12, 2.4, mat(0x3a3a36, .8), 0, h + 1.4, 0, t);
  if (withLight) {
    const sl = new THREE.SpotLight(0xf2f6ff, 45, 40, .16, .4, 1.2); sl.position.set(0, h + 1, 0); const tg = new THREE.Object3D(); tg.position.set(0, 0, 10); t.add(sl, tg); sl.target = tg;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 16, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    cone.geometry.translate(0, -8, 0); const piv = new THREE.Group(); piv.position.set(0, h + 1, 0); piv.add(cone); t.add(piv);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), glow(0xffffff, 6)); bulb.position.set(0, h + 1, 0); t.add(bulb);
    t.userData = { sl, tg, piv, h };
  }
  return t;
}
// orientation d'une tour : vise un point (x,z) au sol
function aimTower(t, x, z) { const u = t.userData; if (!u.sl) return; u.tg.position.set(x - t.position.x, 0, z - t.position.z);
  const d = V3(x - t.position.x, -u.h - 1, z - t.position.z).normalize(); u.piv.quaternion.setFromUnitVectors(V3(0, -1, 0), d); }
function jeep(color = OLIVE) {
  const g = new THREE.Group(), m = mat(color, .7), dark = mat(0x151515, .6);
  box(1.8, .7, 3.8, m, 0, .75, 0, g); box(1.7, .55, 1.6, m, 0, 1.35, -.5, g);
  box(1.6, .45, .05, mat(0x223344, .1, .5), 0, 1.4, .32, g);
  for (const [x, z] of [[-.9, 1.2], [.9, 1.2], [-.9, -1.2], [.9, -1.2]]) { const w = cyl(.38, .38, .3, dark, x, .38, z, g, 18); w.rotation.z = Math.PI / 2; }
  for (const x of [-.6, .6]) { const h = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), glow(0xfff2d0, 5)); h.position.set(x, .85, 1.91); g.add(h); }
  const hl = new THREE.SpotLight(0xfff2d0, 12, 30, .5, .6, 1.4); hl.position.set(0, .9, 2); const tg = new THREE.Object3D(); tg.position.set(0, 0, 12); g.add(hl, tg); hl.target = tg;
  return g;
}
function bus() {
  const g = new THREE.Group();
  box(2.5, 2.6, 11, mat(0xd8d4c8, .5), 0, 1.6, 0, g);
  const wt = windowsTex(10, 1, .9, 4, '#fff0c8'); wt.repeat.set(1, 1);
  for (const x of [-1.26, 1.26]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(9.5, .8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 1.2 })); w.position.set(x, 2.2, -.3); w.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(w); }
  for (const z of [-3.8, 3.6]) for (const x of [-1.2, 1.2]) { const w = cyl(.5, .5, .35, mat(0x111111, .6), x, .5, z, g, 16); w.rotation.z = Math.PI / 2; }
  for (const x of [-.8, .8]) { const h = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), glow(0xfff2d0, 5)); h.position.set(x, .9, 5.51); g.add(h); }
  return g;
}
function dollars(g) { const s = new THREE.Group(); for (let i = 0; i < 4; i++) box(.16, .03, .07, mat(0x6f8f5a, .8), 0, i * .032, 0, s); g.add(s); return s; }

// =====================================================================
// 1) JSA de nuit (accroche + fin)
// =====================================================================
export function buildJSA() {
  const S = makeSet('jsa'), g = S.g; S.env = { bg: 0x07090d, fog: [0x07090d, 25, 90], exp: .85 };
  plane(160, 160, mat(0x26282b, .92), g);
  box(70, .14, .55, mat(0xc9c4b8, .7), 0, .07, 0, g);            // ligne de démarcation en béton
  box(70, .04, 30, mat(0x5a5850, .95), 0, .02, -16, g);           // gravier côté nord
  for (const x of [-7, 0, 7]) {                                    // baraquements bleus
    const h = new THREE.Group(); h.position.set(x, 0, 0); g.add(h);
    box(3.4, 2.8, 9, mat(0x3f74c0, .55), 0, 1.4, 0, h); box(3.6, .25, 9.2, mat(0x5b8ad0, .5), 0, 2.9, 0, h);
    for (const z of [-3, 0, 3]) for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.9, .7), glow(0xbcd6ff, .6)); w.position.set(sx * 1.71, 1.7, z); w.rotation.y = sx * Math.PI / 2; h.add(w); }
  }
  // bâtiment nord (Panmungak) et sud
  const nb = new THREE.Group(); nb.position.set(0, 0, -26); g.add(nb);
  box(30, 10, 8, mat(0x8a8c86, .85), 0, 5, 0, nb); box(32, .6, 9, mat(0x6f716b, .8), 0, 10.3, 0, nb);
  for (let i = -6; i <= 6; i++) box(.6, 9, .6, mat(0xa3a59f, .7), i * 2.3, 4.5, 4.3, nb);
  const nw = new THREE.Mesh(new THREE.PlaneGeometry(28, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: windowsTex(24, 5, .25, 9, '#cfe0ff'), emissiveIntensity: .8 })); nw.position.set(0, 5, 4.01); nb.add(nw);
  const sb = new THREE.Group(); sb.position.set(0, 0, 28); g.add(sb);
  box(34, 8, 9, mat(0xc8c4b8, .6), 0, 4, 0, sb);
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(32, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: windowsTex(28, 4, .6, 12), emissiveIntensity: 1 })); sw.position.set(0, 4, -4.51); sw.rotation.y = Math.PI; sb.add(sw);
  for (const x of [-16, 16]) { lampPost(g, x, -8); lampPost(g, x, 8); }
  // lumières
  g.add(new THREE.HemisphereLight(0x8fa6d8, 0x101010, .35));
  const moon = new THREE.DirectionalLight(0x9fb6ff, .9); moon.position.set(-20, 30, 10); g.add(moon);
  const flood = new THREE.SpotLight(0xdfe8ff, 160, 80, .55, .5, 1.3); flood.position.set(4, 16, -20); flood.target.position.set(0, 0, 0); flood.castShadow = true; flood.shadow.mapSize.set(2048, 2048); flood.shadow.bias = -.0005; g.add(flood, flood.target);
  const warm = new THREE.SpotLight(0xffd7a0, 300, 60, .6, .6, 1.3); warm.position.set(-6, 12, 22); warm.target.position.set(0, 0, 3); g.add(warm, warm.target);
  // aube (fin) : lumière qui se lève
  const dawn = new THREE.DirectionalLight(0xffb27a, 0); dawn.position.set(40, 8, 20); g.add(dawn);
  S.dawn = (k) => { dawn.intensity = 2.2 * k; flood.intensity = 160 * (1 - k * .8); S.env.bg = k > .5 ? 0x2b2a33 : 0x07090d; };

  // la jeep
  const J = jeep(); g.add(J); J.position.set(-3.5, 0, -20);
  // éléments animés : réglés par la scène
  S.jeep = J;
  S.runner = person(S, { clip: 'Sprint_Loop', color: WHITE, x: -2.5, z: -8 });
  S.runner.attach('Head', soldierCap(), [0, .12, .01]);
  S.shooters = [];
  for (const [x, z, ry] of [[-6, -12, .25], [-1.5, -13, .1], [2.5, -11.5, -.2]]) {
    const p = person(S, { seq: [[-1e9, 'Pistol_Idle_Loop']], color: OLIVE, joint: 0x2e3320, x, z, ry, ph: x });
    p.attach('Head', helmet(), [0, .1, 0]); S.shooters.push(p);
  }
  // traçantes + éclairs de bouche
  S.tracers = []; const tm = glow(0xffb347, 8);
  for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 5), tm); r.visible = false; g.add(r); S.tracers.push(r); }
  S.flashes = S.shooters.map(() => { const f = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), glow(0xffd27a, 12)); const l = new THREE.PointLight(0xffb060, 0, 8, 2); f.add(l); f.visible = false; g.add(f); return { f, l }; });
  return S;
}

// =====================================================================
// 2) Carte en relief (Natural Earth, domaine public)
// =====================================================================
export const LON0 = 120, LAT0 = 36, KX = Math.cos(36 * Math.PI / 180);
export const geo = (lon, lat, y = 0) => V3((lon - LON0) * KX, y, -(lat - LAT0));
export async function buildMap() {
  const S = makeSet('map'), g = S.g; S.env = { bg: 0x0b0d10, fog: [0x0b0d10, 40, 140], exp: 1.0 };
  const [A, F] = await Promise.all(['/assets/geo/asie.json', '/assets/geo/fleuves.json'].map(u => fetch(u).then(r => r.json())));
  const sea = plane(400, 400, mat(0x0e1216, .55, .1), g); sea.position.y = -.02;
  const COLS = { PRK: 0x34302f, KOR: 0xe6e1d6, CHN: 0xcdbf9e, JPN: 0xe4ded2, MNG: 0xd9cfba, RUS: 0xd6cfc2, LAO: 0xd9d0b7, THA: 0xe0d8c3, VNM: 0xd4ccb6, MMR: 0xd4ccb6, KHM: 0xd4ccb6, TWN: 0xe4ded2 };
  S.land = {}; S.mats = {};
  const H0 = .22;
  for (const f of A.features) {
    const id = f.properties.id, polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const m = mat(COLS[id] ?? 0xd5cdbb, .85); m.userData.c0 = m.color.clone(); S.mats[id] = m;
    const grp = new THREE.Group(); grp.name = id; g.add(grp); S.land[id] = grp;
    for (const poly of polys) {
      const ring = poly[0].map(([lo, la]) => [clamp(lo, 60, 160), clamp(la, 0, 58)]);
      if (ring.every(([lo, la]) => lo < 80 || la < 3)) continue;
      const shape = new THREE.Shape(ring.map(([lo, la]) => new THREE.Vector2((lo - LON0) * KX, (la - LAT0))));
      const geom = new THREE.ExtrudeGeometry(shape, { depth: H0, bevelEnabled: false }); geom.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geom, m); mesh.castShadow = mesh.receiveShadow = true; grp.add(mesh);
      const pts = ring.map(([lo, la]) => geo(lo, la, H0 + .004));
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: id === 'PRK' ? 0xe1262d : 0x6d6658 })); grp.add(ln);
    }
  }
  // fleuves (néon bleu)
  S.rivers = {};
  for (const f of F.features) {
    const nm = f.properties.name; const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const l of lines) { if (l.length < 2) continue;
      const curve = new THREE.CatmullRomCurve3(l.map(([lo, la]) => geo(lo, la, H0 + .03)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, l.length * 2), nm === 'Mekong' ? .05 : .035, 6), glow(0x46c8ff, 3));
      g.add(tube); (S.rivers[nm] = S.rivers[nm] || []).push(tube); }
  }
  // zone démilitarisée (trait rouge)
  const dmz = [[126.1, 37.75], [126.68, 37.95], [127.1, 38.3], [127.6, 38.32], [128.05, 38.3], [128.35, 38.6]];
  S.dmz = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dmz.map(([a, b]) => geo(a, b, H0 + .04))), 40, .06, 6), glow(0xff3b30, 4)); g.add(S.dmz);
  // frontière Corée du Nord - Chine (le long des fleuves) : surbrillance jaune
  S.border = new THREE.Group(); g.add(S.border);
  for (const nm of ['Yalu', 'Tumen']) for (const t of S.rivers[nm] || []) { const c = t.clone(); c.material = glow(0xffd21f, 4); c.scale.setScalar(1); S.border.add(c); }
  S.border.visible = false;
  // itinéraire de fuite (s'allonge)
  const route = [[128.18, 41.4], [126.6, 41.9], [123.4, 41.8], [119.5, 40.6], [116.4, 39.9], [113.6, 34.7], [108.9, 30.5], [104.1, 30.6], [102.7, 25.0], [101.6, 21.2], [100.4, 20.27], [100.08, 20.2], [100.5, 13.75]];
  const rc = new THREE.CatmullRomCurve3(route.map(([a, b]) => geo(a, b, H0 + .08)));
  const rg = new THREE.TubeGeometry(rc, 400, .09, 8); S.routeGeo = rg; S.routeCurve = rc;
  S.route = new THREE.Mesh(rg, glow(0xffd21f, 4)); S.route.visible = false; g.add(S.route);
  S.routeHead = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), glow(0xffffff, 6)); S.routeHead.visible = false; g.add(S.routeHead);
  S.setRoute = (k) => { S.route.visible = k > 0; S.routeHead.visible = k > 0 && k < 1; const n = rg.index.count; rg.setDrawRange(0, Math.floor(n * k / 6) * 6); S.routeHead.position.copy(rc.getPointAt(clamp(k, 0, 1))); };
  // lumières de nuit (image satellite)
  const pts = [], R = rng(21);
  const inside = (poly, lo, la) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > la) !== (yj > la) && lo < (xj - xi) * (la - yi) / (yj - yi) + xi) c = !c; } return c; };
  const sample = (id, n, bb, filt = () => true) => { const f = A.features.find(x => x.properties.id === id); const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => p[0]);
    let k = 0, tries = 0; while (k < n && tries++ < n * 60) { const lo = bb[0] + R() * (bb[2] - bb[0]), la = bb[1] + R() * (bb[3] - bb[1]); if (!filt(lo, la)) continue; if (polys.some(p => inside(p, lo, la))) { pts.push(geo(lo, la, H0 + .05)); k++; } } };
  sample('KOR', 2600, [125.5, 34, 129.6, 38.7]); sample('JPN', 2200, [129, 31, 142, 41.5]); sample('CHN', 2600, [113, 28, 125, 42.5]);
  for (let i = 0; i < 40; i++) pts.push(geo(125.75 + (R() - .5) * .25, 39.03 + (R() - .5) * .2, H0 + .05));   // Pyongyang seulement
  const pg = new THREE.BufferGeometry().setFromPoints(pts);
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  S.night = new THREE.Points(pg, new THREE.PointsMaterial({ size: .16, map: dot, color: 0xffd08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); S.night.visible = false; g.add(S.night);
  S.setNight = (k) => { S.sun.intensity = lerp(1.15, .25, k); S.hemi.intensity = lerp(.5, .15, k); for (const m of Object.values(S.mats)) m.color.copy(m.userData.c0).lerp(new THREE.Color(0x0b0b0d), k * .92); S.night.visible = k > .02; S.night.material.opacity = k; };
  // lumière
  S.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, .5); g.add(S.hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 1.15); sun.position.set(-30, 50, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 150 }); sun.target.position.set(0, 0, 0); g.add(sun, sun.target); S.sun = sun;
  S.H0 = H0;
  return S;
}

// =====================================================================
// 3) Zone démilitarisée en coupe
// =====================================================================
export function buildDMZ() {
  const S = makeSet('dmz'), g = S.g; S.env = { bg: 0x090b0e, fog: [0x090b0e, 20, 70], exp: 1.0 };
  plane(200, 200, mat(0x2a2f26, .95), g);
  const strip = plane(70, 8, mat(0x4a5638, .95), g); strip.position.y = .01;
  fence(g, -35, 35, -4.2); fence(g, -35, 35, 4.2);
  S.towers = [];
  for (const x of [-24, -8, 8, 24]) { S.towers.push(tower(g, x, -6.5)); S.towers.push(tower(g, x + 8, 6.5)); }
  S.towers.forEach((t, i) => { if (i % 2) t.rotation.y = Math.PI; });
  // mines
  S.mines = []; const R = rng(4), mm = mat(0x3b4430, .7), rm = glow(0xff2a2a, 0);
  for (let i = 0; i < 220; i++) { const x = (R() - .5) * 66, z = (R() - .5) * 7; const mi = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .06, 10), mm); mi.position.set(x, .03, z); g.add(mi);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.18, .26, 16), rm); ring.rotation.x = -Math.PI / 2; ring.position.set(x, .05, z); g.add(ring); S.mines.push(ring); }
  S.mineMat = rm;
  g.add(new THREE.HemisphereLight(0x8a9ac0, 0x111111, .3));
  const moon = new THREE.DirectionalLight(0x9fb6ff, .7); moon.position.set(-10, 25, 15); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 20, bottom: -20, far: 80 }); g.add(moon);
  S.upd.push(t => S.towers.forEach((tw, i) => aimTower(tw, tw.position.x + Math.sin(t * .4 + i) * 7, Math.sin(t * .3 + i * 2) * 3)));
  return S;
}

// =====================================================================
// 4) Ville et immeuble en coupe (inminban)
// =====================================================================
export function buildCity() {
  const S = makeSet('city'), g = S.g; S.env = { bg: 0x0a0b0e, fog: [0x0a0b0e, 30, 120], exp: 1.0 };
  plane(300, 300, mat(0x2c2d30, .95), g);
  const R = rng(8);
  for (let i = -4; i <= 4; i++) for (let j = -5; j <= 0; j++) {
    if (Math.abs(i) <= 1 && j >= -1) continue;
    const h = 14 + R() * 30, w = 10 + R() * 4, d = 9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat(0xb8b4aa, .9), mat(0xb8b4aa, .9), mat(0x8c8980, .9), mat(0x8c8980, .9),
      new THREE.MeshStandardMaterial({ color: 0xa8a49a, roughness: .9, emissive: 0xffffff, emissiveMap: windowsTex(8, Math.round(h / 3), .12, i * 9 + j), emissiveIntensity: .7 }), mat(0xa8a49a, .9)]);
    b.position.set(i * 18, h / 2, j * 18 - 12); g.add(b);
  }
  // immeuble en coupe : 4 étages x 3 appartements, façade avant ouverte
  const B = new THREE.Group(); g.add(B); S.block = B;
  const wall = mat(0xd9d3c6, .9), floorM = mat(0x8a6f55, .8), inner = mat(0xcfc8b8, .9);
  const UW = 4.2, UH = 3, UD = 4.5;
  for (let f = 0; f < 4; f++) {
    box(UW * 3 + .4, .2, UD, mat(0x9d978b, .9), 0, f * UH, 0, B);
    for (let u = 0; u <= 3; u++) box(.15, UH, UD, inner, -UW * 1.5 + u * UW, f * UH + UH / 2, 0, B);
    const l = new THREE.PointLight(0xffd9a0, 1.6, 6, 1.8); l.position.set(-UW + (f % 3) * UW, f * UH + 2.5, 0); B.add(l);
  }
  box(UW * 3 + .4, .2, UD, mat(0x9d978b, .9), 0, 4 * UH, 0, B);
  box(UW * 3 + .4, UH * 4, .2, wall, 0, UH * 2, -UD / 2, B);
  for (let f = 0; f < 4; f++) for (let u = 0; u < 3; u++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), glow(0x1a2a44, .5)); w.position.set(-UW + u * UW, f * UH + 1.8, -UD / 2 + .11); B.add(w); }
  S.units = []; const roomPos = (f, u) => V3(-UW + u * UW, f * UH + .1, 0);
  // habitants
  const R2 = rng(3), idle = ['Idle_Loop', 'Sitting_Idle_Loop', 'Idle_Talking_Loop', 'Idle_FoldArms_Loop'];
  S.family = []; S.watcher = null; S.residents = [];
  for (let f = 0; f < 4; f++) for (let u = 0; u < 3; u++) {
    const p0 = roomPos(f, u);
    if (f === 1 && u === 1) { // la famille (4 personnes)
      [[-1.1, 0, WHITE, 1, false], [-.3, .5, WHITE, 1, true], [.5, 0, WHITE, .72, false], [1.2, .4, WHITE, .95, true]].forEach(([dx, dz, c, s, fem]) => {
        const p = person(S, { clip: 'Idle_Loop', f: fem, color: c, x: p0.x + dx, y: p0.y, z: p0.z + dz, s, ry: .2, ph: dx * 3 }); S.family.push(p); });
      continue;
    }
    if (f === 1 && u === 2) { S.watcher = person(S, { clip: 'Idle_FoldArms_Loop', color: GREY, x: p0.x - 1.4, y: p0.y, z: p0.z, ry: -Math.PI / 2, ph: 1 }); continue; }
    if (R2() < .75) S.residents.push(person(S, { clip: idle[Math.floor(R2() * 4)], f: R2() < .5, color: 0xd8d4cc, x: p0.x + (R2() - .5) * 2, y: p0.y, z: p0.z + (R2() - .5), ry: (R2() - .5) * 1.5, ph: R2() * 5 }));
  }
  S.roomPos = roomPos; S.UW = UW; S.UH = UH;
  g.add(new THREE.HemisphereLight(0x8fa0c8, 0x151515, .45));
  const key = new THREE.SpotLight(0xffe2b8, 240, 80, .5, .6, 1.3); key.position.set(10, 25, 25); key.target.position.set(0, 5, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); g.add(key, key.target);
  for (let x = -40; x <= 40; x += 20) lampPost(g, x, 8, 6, 0xffc070, false);
  return S;
}

// =====================================================================
// 5) Train de charbon de nuit + salle d'opération
// =====================================================================
export function buildTrain() {
  const S = makeSet('train'), g = S.g; S.env = { bg: 0x06070a, fog: [0x06070a, 18, 70], exp: 1.05 };
  plane(300, 300, mat(0x1d1e20, .95), g);
  box(300, .25, 3.2, mat(0x3a3530, .95), 0, .12, 0, g);
  for (const z of [-.72, .72]) box(300, .12, .08, mat(0x6b6b6b, .3, .8), 0, .31, z, g);
  for (let x = -150; x < 150; x += .9) box(.22, .08, 2.4, mat(0x3a2a1e, .9), x, .27, 0, g);
  const train = new THREE.Group(); g.add(train); S.train = train;
  const coal = mat(0x141414, .55, .2), wag = mat(0x3d3a36, .8, .3);
  for (let i = 0; i < 7; i++) {
    const w = new THREE.Group(); w.position.x = -i * 9.2; train.add(w);
    box(8.6, .3, 2.8, wag, 0, 1.2, 0, w); box(8.6, 1.6, .1, wag, 0, 2.1, 1.35, w); box(8.6, 1.6, .1, wag, 0, 2.1, -1.35, w); box(.1, 1.6, 2.8, wag, 4.25, 2.1, 0, w); box(.1, 1.6, 2.8, wag, -4.25, 2.1, 0, w);
    for (const x of [-3, 3]) for (const z of [-.72, .72]) { const wh = cyl(.42, .42, .15, mat(0x222222, .5, .6), x, .75, z, w, 14); wh.rotation.x = Math.PI / 2; }
    const R = rng(i + 1); for (let k = 0; k < 26; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.35 + R() * .4, 0), coal); c.position.set((R() - .5) * 7.8, 2.6 + R() * .3, (R() - .5) * 2.2); c.scale.y = .6; w.add(c); }
  }
  // l'enfant sur le 3e wagon
  S.boy = person(S, { seq: [[-1e9, 'Crouch_Idle_Loop']], color: WHITE, s: .8, x: 0, y: 2.75, z: 0, ry: Math.PI / 2 });
  S.sack = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), mat(0x8a7a5a, .9)); S.sack.scale.y = 1.2; g.add(S.sack);
  g.add(new THREE.HemisphereLight(0x6f86b8, 0x0a0a0a, .3));
  const moon = new THREE.DirectionalLight(0xa7bcff, 1.2); moon.position.set(-15, 30, 20); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -25, right: 25, top: 15, bottom: -15, far: 80 }); g.add(moon); S.moon = moon;
  // salle d'opération (à côté, hors champ)
  const OR = new THREE.Group(); OR.position.set(0, 0, 60); g.add(OR); S.or = OR;
  box(14, .1, 10, mat(0x4f5a56, .7), 0, 0, 0, OR); box(14, 5, .2, mat(0x45524d, .8), 0, 2.5, -4, OR);
  box(2.2, .9, .8, mat(0x8a948f, .4, .3), 0, .45, 0, OR); box(2.1, .12, .75, mat(0x6f8f86, .6), 0, .96, 0, OR);
  const lampShade = cyl(.6, .3, .3, mat(0xd8d8d8, .4, .5), 0, 3.2, 0, OR, 24);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), glow(0xf2fff8, 2.5)); bulb.rotation.x = Math.PI / 2; bulb.position.set(0, 3.04, 0); OR.add(bulb);
  const ol = new THREE.SpotLight(0xeefff6, 7, 12, .5, .4, 1.3); ol.position.set(0, 3, 0); ol.target.position.set(0, 1, 0); ol.castShadow = true; ol.shadow.mapSize.set(1024, 1024); OR.add(ol, ol.target); ol.target.updateMatrixWorld();
  S.patient = person(S, { seq: [[-1e9, 'LayToIdle', { once: true, speed: 0 }]], color: WHITE, s: .8, x: 0, y: 1.0, z: 60, ry: Math.PI / 2 });
  S.surgeon = person(S, { clip: 'Idle_Loop', color: 0x6f8f86, x: .1, z: 61.2, ry: Math.PI });
  return S;
}

// =====================================================================
// 6) Fenêtre de Hyesan (lumières de la Chine en face)
// =====================================================================
export function buildWindow() {
  const S = makeSet('window'), g = S.g; S.env = { bg: 0x05070b, fog: null, exp: 1.0 };
  // pièce
  const wm = mat(0x6d6256, .95);
  box(10, .1, 8, mat(0x4a3d30, .9), 0, 0, 0, g);
  box(3.5, 3.2, .2, wm, -3.25, 1.6, -3, g); box(3.5, 3.2, .2, wm, 3.25, 1.6, -3, g); box(3, 1, .2, wm, 0, .5, -3, g); box(3, .9, .2, wm, 0, 2.75, -3, g);
  box(3, .08, .35, mat(0x5a4635, .8), 0, 1.04, -2.95, g);
  for (const x of [-1.5, 1.5]) box(.08, 1.3, .1, mat(0x3a2c20, .8), x, 1.65, -3, g); box(.06, 1.3, .08, mat(0x3a2c20, .8), 0, 1.65, -3, g);
  box(.2, 3.2, 8, wm, -5, 1.6, 1, g);
  S.girl = person(S, { f: true, clip: 'Idle_Loop', color: WHITE, x: .2, z: -1.9, ry: Math.PI });
  // dehors : fleuve gelé puis rive chinoise illuminée
  const river = plane(200, 30, mat(0x5d6773, .9), g); river.position.set(0, -2, -30);
  const bank = plane(200, 60, mat(0x101216, .9), g); bank.position.set(0, -1.9, -70);
  const R = rng(17);
  for (let i = 0; i < 26; i++) { const h = 6 + R() * 20, w = 4 + R() * 6; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5), new THREE.MeshStandardMaterial({ color: 0x15161a, emissive: 0xffffff, emissiveMap: windowsTex(6, Math.round(h / 2), .55, i + 40), emissiveIntensity: 1.2 })); b.position.set(-60 + i * 4.8 + R() * 2, -2 + h / 2, -55 - R() * 25); g.add(b); }
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(3 + R() * 3, .8), glow([0xff3355, 0x33d0ff, 0xffd21f, 0x6aff7a][i % 4], 4)); s.position.set(-40 + i * 10, 4 + R() * 6, -52); g.add(s); }
  g.add(new THREE.HemisphereLight(0x55688f, 0x0a0a0a, .25));
  const back = new THREE.DirectionalLight(0xffd6a8, .8); back.position.set(0, 6, -30); g.add(back);
  const fill = new THREE.PointLight(0x7a8cc0, 1.2, 8); fill.position.set(2, 2.4, 2); g.add(fill);
  return S;
}

// =====================================================================
// 7) Fleuve frontière en coupe (eau ou glace), gardes, clôtures
// =====================================================================
export function buildRiver() {
  const S = makeSet('river'), g = S.g; S.env = { bg: 0x06080c, fog: [0x06080c, 22, 70], exp: 1.0 };
  // lit du fleuve (coupe) : z de -7 à 7, profondeur 1.7
  const bankM = mat(0x2d2a25, .95), snow = mat(0x8f98a3, .85);
  box(80, 3, 30, bankM, 0, -1.5, -22, g); box(80, 3, 30, bankM, 0, -1.5, 22, g);
  S.snowN = box(80, .05, 30, snow, 0, .02, -22, g); S.snowS = box(80, .05, 30, snow, 0, .02, 22, g);
  box(80, 1.4, 14, bankM, 0, -2.4, 0, g);
  S.water = new THREE.Mesh(new THREE.BoxGeometry(80, 1.7, 14), new THREE.MeshStandardMaterial({ color: 0x1d4a6a, roughness: .1, metalness: .1, transparent: true, opacity: .55, depthWrite: false }));
  S.water.position.set(0, -.85, 0); g.add(S.water);
  S.ice = box(80, .12, 14, new THREE.MeshStandardMaterial({ color: 0x8a9aaa, roughness: .75, transparent: true, opacity: .9 }), 0, .02, 0, g); S.ice.visible = false;
  S.cracks = new THREE.Group(); g.add(S.cracks); const R = rng(9);
  for (let i = 0; i < 18; i++) { let p = V3((R() - .5) * 3, .09, (R() - .5) * 3); for (let k = 0; k < 4; k++) { const q = p.clone().add(V3((R() - .5) * 1.4, 0, (R() - .5) * 1.4)); rod(p, q, .012, basic(0x1a2a3a), S.cracks); p = q; } }
  S.cracks.visible = false;
  // clôtures côté nord (z=-8) : elles « poussent » au fil des années
  S.fences = []; for (let i = 0; i < 8; i++) { const f = fence(g, -40 + i * 10, -30 + i * 10, -8.5); S.fences.push(f); }
  S.cams = []; for (let i = 0; i < 6; i++) { const c = new THREE.Group(); c.position.set(-30 + i * 12, 0, -9.5); g.add(c); cyl(.06, .06, 4, mat(0x444444, .5), 0, 2, 0, c); box(.35, .2, .5, mat(0xdddddd, .4), 0, 4, .2, c); const led = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), glow(0xff2020, 8)); led.position.set(.1, 4.05, .46); c.add(led); S.cams.push(c); }
  S.tower = tower(g, 6, -14, 7); S.tower.rotation.y = 0;
  // gardes avec lampes torches
  S.guards = [];
  for (const [x, z, ph] of [[-4, -10, 0], [10, -11, 1.3]]) {
    const p = person(S, { clip: 'Idle_Torch_Loop', color: OLIVE, joint: 0x2e3320, x, z, ry: .1, ph });
    p.attach('Head', soldierCap(), [0, .12, .01]); const tch = torch(); p.attach('hand_r', tch, [0, .05, .05], [0, Math.PI / 2, 0]); S.guards.push(p);
  }
  // fugitif + passeur + argent
  S.fugitive = person(S, { clip: 'Walk_Loop', color: WHITE, x: 0, z: -12 }); S.fugitive.attach('spine_03', backpack(), [0, .05, -.2]);
  S.broker = person(S, { clip: 'Idle_Talking_Loop', color: GREY, x: -12, z: -12, ry: Math.PI / 2 });
  S.cash = dollars(g); S.cash.visible = false;
  S.ji = person(S, { clip: 'Walk_Loop', color: WHITE, x: 0, z: -12 });
  S.ji.attach('hand_l', crutch(), [0, .05, 0]); S.ji.attach('hand_r', crutch(), [0, .05, 0]);
  S.girl = person(S, { f: true, clip: 'Walk_Loop', color: WHITE, x: 0, z: -12 });
  // rive chinoise : quelques lumières
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(5, 6 + i % 3 * 4, 4), new THREE.MeshStandardMaterial({ color: 0x15161a, emissive: 0xffffff, emissiveMap: windowsTex(5, 5, .5, i + 70), emissiveIntensity: 1 })); b.position.set(-40 + i * 7, 3, 30 + (i % 3) * 4); g.add(b); }
  g.add(new THREE.HemisphereLight(0x7b8fbf, 0x0a0a0a, .35));
  const moon = new THREE.DirectionalLight(0xa9bfff, 1.0); moon.position.set(-12, 25, 18); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -25, right: 25, top: 20, bottom: -20, far: 80 }); g.add(moon);
  S.upd.push(t => aimTower(S.tower, S.tower.position.x + Math.sin(t * .35) * 12, Math.sin(t * .23) * 5));
  return S;
}

// =====================================================================
// 8) Ruelle chinoise de nuit + route vers la frontière (bus)
// =====================================================================
export function buildAlley() {
  const S = makeSet('alley'), g = S.g; S.env = { bg: 0x07070a, fog: [0x07070a, 15, 60], exp: 1.05 };
  const wet = mat(0x1a1b1f, .18, .4); plane(30, 200, wet, g);
  const R = rng(31);
  for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
    const h = 7 + R() * 10, d = 6 + R() * 3, z = -60 + i * 8.5;
    const b = new THREE.Mesh(new THREE.BoxGeometry(6, h, d), [mat(0x3a3632, .9), mat(0x3a3632, .9), mat(0x2e2b28, .9), mat(0x2e2b28, .9), mat(0x2e2b28, .9), mat(0x2e2b28, .9)]);
    b.position.set(side * 6.5, h / 2, z); g.add(b);
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(d * .9, h - 4), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: windowsTex(4, Math.round((h - 4) / 2), .45, i * 7 + (side > 0 ? 100 : 0)), emissiveIntensity: .9 }));
    wn.position.set(side * 3.49, (h - 4) / 2 + 3.6, z); wn.rotation.y = -side * Math.PI / 2; g.add(wn);
    const shop = new THREE.Mesh(new THREE.PlaneGeometry(d * .7, .8), glow([0xff3a4a, 0xffc23a, 0x3ad0ff, 0xff6aa0, 0x7aff8a][(i + (side > 0 ? 2 : 0)) % 5], 2.5));
    shop.position.set(side * 3.48, 3, z); shop.rotation.y = -side * Math.PI / 2; g.add(shop);
    if (i % 2 === 0) { const ln = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10), glow(0xff2a1a, 3)); ln.scale.y = 1.25; ln.position.set(side * 3.1, 4.2, z + 2); g.add(ln);
      if (i % 4 === 0) { const l = new THREE.PointLight(0xff4a2a, 6, 9, 1.8); l.position.copy(ln.position); g.add(l); } }
  }
  S.walker = person(S, { clip: 'Walk_Loop', color: WHITE, x: .5, z: -10, ry: Math.PI });
  S.walker.attach('spine_03', backpack(), [0, .05, -.2]);
  S.police = person(S, { clip: 'Idle_Torch_Loop', color: NAVY, joint: 0x141b2a, x: -1, z: -24 });
  S.police.attach('Head', soldierCap(NAVY, 0xd8b23a), [0, .12, .01]); S.police.attach('hand_r', torch(), [0, .05, .05], [0, Math.PI / 2, 0]);
  // voiture de police (gyrophare)
  const car = new THREE.Group(); car.position.set(2.2, 0, -28); g.add(car); S.car = car;
  box(1.9, .8, 4.4, mat(0xe8e8e8, .4), 0, .7, 0, car); box(1.7, .6, 2.2, mat(0x1d2b45, .4), 0, 1.35, -.2, car);
  S.blue = new THREE.Mesh(new THREE.BoxGeometry(.5, .14, .22), glow(0x2a6bff, 6)); S.blue.position.set(-.3, 1.72, -.2); car.add(S.blue);
  S.red = new THREE.Mesh(new THREE.BoxGeometry(.5, .14, .22), glow(0xff2a2a, 6)); S.red.position.set(.3, 1.72, -.2); car.add(S.red);
  S.bl = new THREE.PointLight(0x2a6bff, 0, 14, 1.6); S.bl.position.set(-.3, 2, -.2); car.add(S.bl);
  S.rl = new THREE.PointLight(0xff2a2a, 0, 14, 1.6); S.rl.position.set(.3, 2, -.2); car.add(S.rl);
  for (const [x, z] of [[-.9, 1.4], [.9, 1.4], [-.9, -1.4], [.9, -1.4]]) { const w = cyl(.36, .36, .25, mat(0x111111, .6), x, .36, z, car, 16); w.rotation.z = Math.PI / 2; }
  // femmes et trafiquant (camionnette)
  const van = new THREE.Group(); van.position.set(-2.4, 0, 8); van.rotation.y = .15; g.add(van); S.van = van;
  box(2, 2.1, 5, mat(0x5a5a5e, .5), 0, 1.25, 0, van); for (const [x, z] of [[-1, 1.6], [1, 1.6], [-1, -1.6], [1, -1.6]]) { const w = cyl(.38, .38, .25, mat(0x111111, .6), x, .38, z, van, 16); w.rotation.z = Math.PI / 2; }
  S.women = [[-.6, 11.2], [.4, 11.6], [-.1, 12.6]].map(([x, z], i) => person(S, { f: true, clip: 'Idle_Loop', color: WHITE, x, z, ry: -Math.PI / 2 - .4, ph: i * 2 }));
  S.trafficker = person(S, { clip: 'Idle_Talking_Loop', color: 0x55555a, x: -1.6, z: 10.4, ry: Math.PI / 2 - .3 });
  g.add(new THREE.HemisphereLight(0x5a6a90, 0x0a0a0a, .3));
  const key = new THREE.SpotLight(0xffd0a0, 220, 50, .7, .7, 1.4); key.position.set(0, 14, 6); key.target.position.set(0, 0, -10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); g.add(key, key.target);
  // route de nuit vers la frontière + bus
  const road = new THREE.Group(); road.position.set(200, 0, 0); g.add(road); S.road = road;
  box(9, .05, 300, mat(0x222326, .7), 0, .02, 0, road); for (let z = -150; z < 150; z += 6) box(.18, .06, 2.5, mat(0xd8d2c0, .6), 0, .03, z, road);
  for (let z = -140; z < 150; z += 22) lampPost(road, -6, z, 7, 0xffb46a, true);
  const gate = new THREE.Group(); gate.position.set(0, 0, -60); road.add(gate);
  box(.8, 7, .8, mat(0x9a9890, .7), -6, 3.5, 0, gate); box(.8, 7, .8, mat(0x9a9890, .7), 6, 3.5, 0, gate); box(13, 1.4, 1, mat(0xb03030, .6), 0, 7.4, 0, gate);
  const red = new THREE.Mesh(new THREE.PlaneGeometry(4, .6), glow(0xffd21f, 2)); red.position.set(0, 7.4, .51); gate.add(red);
  S.bus = bus(); S.bus.position.set(-2, 0, 30); S.bus.rotation.y = Math.PI; road.add(S.bus);
  return S;
}

// =====================================================================
// 9) Salle d'interrogatoire + couloir à deux portes
// =====================================================================
export function buildRoom() {
  const S = makeSet('room'), g = S.g; S.env = { bg: 0x050505, fog: [0x050505, 10, 40], exp: 1.0 };
  const conc = mat(0x6e6b66, .95);
  box(12, .1, 12, mat(0x4d4a46, .9), 0, 0, 0, g); box(12, 5, .2, conc, 0, 2.5, -4, g); box(.2, 5, 12, conc, -5, 2.5, 0, g); box(.2, 5, 12, conc, 5, 2.5, 0, g);
  box(2, .08, 1.1, mat(0x5a4636, .7), 0, .8, 0, g); for (const [x, z] of [[-.9, -.5], [.9, -.5], [-.9, .5], [.9, .5]]) box(.06, .8, .06, mat(0x333333, .5, .5), x, .4, z, g);
  S.chairs = [];
  for (const z of [1.1, -1.1]) { const c = new THREE.Group(); c.position.set(0, 0, z); g.add(c); box(.5, .05, .5, mat(0x333333, .5, .5), 0, .47, 0, c); box(.5, .55, .05, mat(0x333333, .5, .5), 0, .75, z > 0 ? .25 : -.25, c); for (const [x, zz] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) box(.03, .47, .03, mat(0x222222, .5, .5), x, .235, zz, c); S.chairs.push(c); }
  // lampe suspendue (se balance)
  S.lamp = new THREE.Group(); S.lamp.position.set(0, 4.9, 0); g.add(S.lamp);
  rod(V3(0, 0, 0), V3(0, -2.4, 0), .01, mat(0x111111), S.lamp);
  const sh = cyl(.12, .4, .3, mat(0x2a3a2a, .5, .4), 0, -2.5, 0, S.lamp, 20); sh.material.side = THREE.DoubleSide;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), glow(0xfff2c8, 8)); bulb.position.y = -2.6; S.lamp.add(bulb);
  S.light = new THREE.SpotLight(0xfff0c8, 28, 9, .75, .45, 1.4); S.light.position.y = -2.6; const tg = new THREE.Object3D(); tg.position.y = -6; S.lamp.add(S.light, tg); S.light.target = tg; S.light.castShadow = true; S.light.shadow.mapSize.set(2048, 2048);
  g.add(new THREE.AmbientLight(0x404040, .2));
  S.prisoner = person(S, { clip: 'Sitting_Idle_Loop', color: WHITE, x: 0, y: .05, z: 1.15, ry: Math.PI });
  S.officer = person(S, { clip: 'Idle_FoldArms_Loop', color: OLIVE, joint: 0x2e3320, x: .3, z: -1.5, ry: 0 });
  S.cap = S.officer.attach('Head', soldierCap(), [0, .12, .01]);
  S.setUniform = (china) => { S.officer.body.color.set(china ? NAVY : OLIVE); S.cap.children[0].material.color.set(china ? NAVY : OLIVE); S.cap.children[1].material.color.set(china ? 0xd8b23a : 0xb3261e); };
  // couloir aux deux portes (plus loin)
  const C = new THREE.Group(); C.position.set(0, 0, 40); g.add(C); S.corridor = C;
  box(8, .1, 30, mat(0x4d4a46, .9), 0, 0, 0, C); box(.2, 4, 30, conc, -4, 2, 0, C); box(.2, 4, 30, conc, 4, 2, 0, C); box(8, .2, 30, conc, 0, 4, 0, C);
  box(8, 4, .2, conc, 0, 2, -12, C);
  S.doors = [];
  for (const x of [-1.8, 1.8]) { box(1.4, 2.6, .1, mat(0x3a3f3a, .5, .6), x, 1.3, -11.85, C); const l = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .12), glow(x < 0 ? 0xffd21f : 0xff3030, 3)); l.position.set(x, 2.75, -11.8); C.add(l); S.doors.push(l); }
  for (let z = -10; z < 14; z += 5) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, .06, .3), glow(0xe8f0e0, 3)); b.position.set(0, 3.88, z); C.add(b); const l = new THREE.PointLight(0xe8f0e0, 3, 7, 1.6); l.position.set(0, 3.6, z); C.add(l); }
  S.walkerC = person(S, { clip: 'Walk_Loop', color: WHITE, x: 0, z: 48, ry: Math.PI });
  return S;
}

// =====================================================================
// 10) Camp de prisonniers (vue aérienne)
// =====================================================================
export function buildCamp() {
  const S = makeSet('camp'), g = S.g; S.env = { bg: 0x2a2d31, fog: [0x2a2d31, 40, 150], exp: 1.0 };
  plane(400, 400, mat(0x5e5546, .95), g);
  const R = rng(55);
  for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = 60 + R() * 60; const m = new THREE.Mesh(new THREE.ConeGeometry(10 + R() * 14, 10 + R() * 18, 7), mat(0x4a4a44, .95)); m.position.set(Math.cos(a) * r, 4, Math.sin(a) * r); g.add(m); }
  // enceinte + tours
  const L = 44, Wd = 30; fence(g, -L, L, -Wd, 3, 3); fence(g, -L, L, Wd, 3, 3);
  const fz = new THREE.Group(); fz.rotation.y = Math.PI / 2; g.add(fz); fence(fz, -Wd, Wd, -L, 3, 3); fence(fz, -Wd, Wd, L, 3, 3);
  S.towers = [[-L, -Wd], [L, -Wd], [-L, Wd], [L, Wd]].map(([x, z]) => tower(g, x, z, 7, false));
  // baraquements
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const b = new THREE.Group(); b.position.set(-30 + i * 11, 0, -18 + j * 9); g.add(b); box(8, 2.6, 5, mat(0x8a857a, .9), 0, 1.3, 0, b); const roof = box(8.4, .3, 5.6, mat(0x4f4b45, .8), 0, 2.75, 0, b); }
  // champs + prisonniers au travail
  const field = plane(40, 18, mat(0x6e6a4a, .95), g); field.position.set(8, .02, 14);
  S.prisoners = [];
  const jobs = ['Farm_Harvest', 'TreeChopping_Loop', 'Farm_Harvest', 'Walk_Carry_Loop', 'Farm_PlantSeed'];
  for (let i = 0; i < 28; i++) { const x = -10 + (i % 7) * 5.5 + R() * 1.5, z = 8 + Math.floor(i / 7) * 3.6 + R(); const job = jobs[i % 5];
    S.prisoners.push(person(S, { clip: job, color: 0x9d9a92, joint: 0x6a675f, x, z, ry: R() * 6.28, ph: R() * 5, path: job === 'Walk_Carry_Loop' ? (t => ({ x: x + ((t * .8 + i * 3) % 14) - 7, ry: Math.PI / 2 })) : null })); }
  S.guard = person(S, { clip: 'Idle_Loop', color: OLIVE, joint: 0x2e3320, x: -14, z: 10, ry: Math.PI / 2 }); S.guard.attach('Head', soldierCap(), [0, .12, .01]);
  // famille emmenée
  S.family = [[0, 0, 1, false], [1, -.6, 1, true], [2, 0, .72, false], [3, -.5, .95, true]].map(([k, dz, s, f]) => person(S, { clip: 'Walk_Loop', f, color: WHITE, s, x: -40 + k * 1.2, z: -26 + dz, ry: Math.PI / 2, ph: k }));
  S.escort = person(S, { clip: 'Walk_Loop', color: OLIVE, joint: 0x2e3320, x: -44, z: -26, ry: Math.PI / 2 }); S.escort.attach('Head', soldierCap(), [0, .12, .01]);
  g.add(new THREE.HemisphereLight(0xc8ccd4, 0x3a342c, .9));
  const sun = new THREE.DirectionalLight(0xe8ecf4, 1.4); sun.position.set(-30, 50, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 50, bottom: -50, far: 160 }); g.add(sun);
  return S;
}

// =====================================================================
// 11) Hémicycle (Congrès) : Ji lève ses béquilles
// =====================================================================
export function buildCongress() {
  const S = makeSet('congress'), g = S.g; S.env = { bg: 0x0a0806, fog: [0x0a0806, 25, 70], exp: 1.0 };
  plane(120, 120, mat(0x3b2a1f, .8), g);
  const desk = mat(0x6a4a32, .55), seatM = mat(0x2a3a5a, .7);
  for (let r = 0; r < 7; r++) { const R0 = 8 + r * 1.6, n = 16 + r * 4;
    for (let i = 0; i < n; i++) { const a = -Math.PI * .42 + Math.PI * .84 * i / (n - 1); const x = Math.sin(a) * R0, z = Math.cos(a) * R0;
      const d = box(1.0, .75 + r * .25, .4, desk, x, (.75 + r * .25) / 2, z, g); d.rotation.y = a; } }
  box(16, 5, .5, mat(0x4a3424, .6), 0, 2.5, -4, g); box(5, 1.2, 1.6, mat(0x6a4a32, .5), 0, .6, -2.5, g);
  const flagL = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), mat(0x2b3f86, .8)); flagL.position.set(-5, 3.2, -3.7); g.add(flagL);
  const flagR = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), mat(0x8a2a2a, .8)); flagR.position.set(5, 3.2, -3.7); g.add(flagR);
  // public assis (gris)
  S.crowd = []; const R = rng(77);
  for (let r = 0; r < 6; r++) { const R0 = 8.6 + r * 1.6, n = 10 + r * 2; for (let i = 0; i < n; i++) { if (R() < .35) continue; const a = -Math.PI * .4 + Math.PI * .8 * i / (n - 1);
    S.crowd.push(person(S, { clip: R() < .5 ? 'Sitting_Idle_Loop' : 'Sitting_Talking_Loop', f: R() < .4, color: 0x8d8a84, joint: 0x5a5852, x: Math.sin(a) * (R0 + .6), y: r * .25, z: Math.cos(a) * (R0 + .6), ry: a + Math.PI, ph: R() * 5 })); } }
  // balcon + Ji
  box(10, .3, 3, mat(0x4a3424, .6), 0, 5, 22, g); box(10, 1, .15, mat(0x5a4030, .6), 0, 5.6, 20.6, g);
  box(40, 14, .5, mat(0x3a2a1e, .7), 0, 7, 24, g); for (let i = -3; i <= 3; i++) { const p = box(.6, 12, .6, mat(0x5a4632, .6), i * 5.5, 6, 23.5, g); const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .5), glow(0xffd9a0, 1.5)); w.position.set(i * 5.5 + 2.7, 10, 23.7); w.rotation.y = Math.PI; g.add(w); }
  for (const x of [-4, -2.6, 2.6, 4]) person(S, { clip: "Sitting_Idle_Loop", color: 0x8d8a84, joint: 0x5a5852, x, y: 5.15, z: 22.6, ry: Math.PI, ph: x });
  S.ji = person(S, { clip: 'Idle_Loop', color: WHITE, x: 0, y: 5.15, z: 21.4, ry: Math.PI });
  S.cl = S.ji.attach('hand_l', crutch(), [0, .05, 0]); S.cr = S.ji.attach('hand_r', crutch(), [0, .05, 0]);
  S.raise = 0;
  const bones = ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'].map(n => S.ji.obj.getObjectByName(n));
  const qUp = [new THREE.Quaternion(), new THREE.Quaternion()];
  S.ji.pose = (t) => { const k = S.raise; if (k <= 0) return;
    // bras levés : rotation des épaules vers le haut
    bones[0].rotateX(-2.3 * k); bones[1].rotateX(-2.3 * k); bones[2].rotateX(-.3 * k); bones[3].rotateX(-.3 * k); };
  g.add(new THREE.HemisphereLight(0xffe0c0, 0x1a120c, .35));
  const key = new THREE.SpotLight(0xffe6c8, 220, 60, .5, .6, 1.3); key.position.set(0, 20, 0); key.target.position.set(0, 0, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); g.add(key, key.target);
  S.spot = new THREE.SpotLight(0xffffff, 0, 30, .12, .3, 1.2); S.spot.position.set(0, 16, 6); S.spot.target.position.set(0, 5.5, 21.4); g.add(S.spot, S.spot.target);
  return S;
}

// =====================================================================
// 12) Le Mékong de nuit (barque)
// =====================================================================
export function buildMekong() {
  const S = makeSet('mekong'), g = S.g; S.env = { bg: 0x070a10, fog: [0x070a10, 20, 90], exp: 1.0 };
  const water = plane(300, 300, mat(0x0d1a24, .12, .3), g); water.position.y = 0;
  const R = rng(88), leaf = mat(0x0f2016, .9), trunk = mat(0x1f160f, .9);
  for (const zs of [-1, 1]) { const bank = box(300, 2, 60, mat(0x14140f, .95), 0, -.6, zs * 52, g);
    for (let i = 0; i < 90; i++) { const x = -120 + R() * 240, z = zs * (24 + R() * 30); cyl(.25, .35, 6 + R() * 6, trunk, x, 3, z, g, 6); const c = new THREE.Mesh(new THREE.SphereGeometry(2 + R() * 2.5, 8, 6), leaf); c.position.set(x, 7 + R() * 5, z); g.add(c); } }
  for (let i = 0; i < 18; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), glow(0xffc070, 5)); l.position.set(-60 + i * 7 + R() * 3, 1.5 + R() * 3, 24 + R() * 6); g.add(l); }
  const boat = new THREE.Group(); g.add(boat); S.boat = boat;
  box(1.4, .5, 7, mat(0x4a3324, .8), 0, .2, 0, boat); box(1.2, .1, 6.6, mat(0x2a1d14, .8), 0, .46, 0, boat);
  S.people = [[0, -1.8], [0, 0], [0, 1.6]].map(([x, z], i) => { const p = person(S, { clip: 'Sitting_Idle_Loop', f: i === 1, color: WHITE, x, y: .4, z, ry: Math.PI, ph: i }); boat.add(p.obj); return p; });
  S.pilot = person(S, { clip: 'Idle_Loop', color: GREY, x: 0, y: .45, z: -3.1, ry: Math.PI }); boat.add(S.pilot.obj);
  g.add(new THREE.HemisphereLight(0x5a70a0, 0x050505, .35));
  const moon = new THREE.DirectionalLight(0xb8c8ff, 1.4); moon.position.set(-20, 30, -10); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 80 }); g.add(moon);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 32), basic(0xeef2ff)); moonDisc.position.set(-60, 40, -80); moonDisc.lookAt(0, 0, 0); g.add(moonDisc);
  return S;
}
