/**
 * Les objets qu'on voit le plus, en version détaillée : voiture, avion, maison, bureau, sapin, buisson.
 * Ils remplacent les formes simples d'objets3d.js, sauf en rendu « croquis ». Même contrat : couleur → groupe posé sur y = 0.
 */
import * as THREE from 'three';

export function objetsReels(o, { touffe, V, OR }) {
  const { S, M, G, boite, tube, boule, tour, tourne, lueur, mat } = o, A = S.accent;
  const LAQUE = { matiere: null, roughness: .28, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1 }, VITRE = { matiere: null, roughness: .06, envMapIntensity: 1.5 }, CHROME = { matiere: null, metalness: .95, roughness: .22, envMapIntensity: 1.2 }, GOMME = { matiere: null, roughness: .85 }, MAT = { matiere: null, roughness: .7 };
  const profil = (pts, e, c, opt, biseau = .06) => { const s = new THREE.Shape(); pts.forEach((p, i) => p.length === 2 ? s[i ? 'lineTo' : 'moveTo'](...p) : s.quadraticCurveTo(...p)); s.closePath(); return M(new THREE.ExtrudeGeometry(s, { depth: e - biseau * 2, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 5, curveSegments: 14 }), c, 0, 0, -e / 2 + biseau, opt); };
  const roue = (r, e, x, z) => {
    const g = G(tourne(M(new THREE.TorusGeometry(r - .1, .1, 16, 40), '#1b1c1f', 0, 0, 0, GOMME)), tourne(tube(r - .07, r - .07, e * .8, '#1b1c1f', 0, 0, 0, GOMME), Math.PI / 2), tourne(tube(r * .6, r * .6, e * .86, '#c9ccd2', 0, 0, 0, CHROME), Math.PI / 2), tourne(tube(r * .5, r * .5, e * .9, '#33363c', 0, 0, 0, MAT), Math.PI / 2));
    for (let i = 0; i < 5; i++) g.add(tourne(boite(r * .13, r * 1.12, e * .96, '#d5d8dd', 0, 0, 0, .015, CHROME), 0, 0, i * Math.PI / 5)); g.add(tourne(tube(r * .15, r * .15, e, '#eceef1', 0, 0, 0, CHROME), Math.PI / 2)); g.position.set(x, r, z); return g;
  };
  return {
    voiture: c => {
      const k = c || A, g = G(profil([[-1.9, .34], [1.88, .34], [1.99, .4, 1.97, .62], [1.93, .8, 1.7, .84], [.95, .95], [-1.62, .95], [-1.95, .94, -1.95, .72]], 1.66, k, LAQUE, .1), profil([[-1.42, .9], [.98, .9], [.42, 1.42], [.34, 1.48, .2, 1.48], [-.92, 1.48], [-1.06, 1.48, -1.14, 1.4]], 1.4, '#1d2a35', VITRE, .07), profil([[-1.02, 1.42], [.4, 1.42], [.28, 1.53, .16, 1.53], [-.86, 1.53], [-.98, 1.53, -1.02, 1.42]], 1.36, k, LAQUE, .04));
      for (const z of [-.72, .72]) g.add(tourne(boite(.09, .62, .05, k, -.24, 1.18, z, .02, LAQUE), 0, 0, 0), tourne(boite(.09, .74, .06, k, .68, 1.16, z * .985, .02, LAQUE), 0, 0, .82), tourne(boite(.12, .62, .06, k, -1.22, 1.17, z * .985, .02, LAQUE), 0, 0, -.5));
      for (const z of [-1, 1]) {
        for (const x of [-1.18, 1.2]) g.add(tourne(tube(.44, .44, .06, '#121316', x, .4, z * .812, MAT), Math.PI / 2), roue(.37, .24, x, z * .78));
        for (const x of [-.98, -.22, .72]) g.add(boite(.014, .5, .012, '#191a1d', x, .67, z * .832, .004, MAT)); for (const x of [-.42, .5]) g.add(boite(.18, .035, .03, '#e4e6ea', x, .82, z * .84, .012, CHROME));
        g.add(boite(.18, .13, .16, k, .72, 1, z * .88, .05, LAQUE), boite(3.1, .05, .02, '#d9dce1', 0, .5, z * .834, .008, CHROME), tourne(tube(.11, .11, .06, lueur('#fff4d0', 1.1), 1.93, .68, z * .58), 0, 0, Math.PI / 2), tourne(M(new THREE.TorusGeometry(.12, .02, 10, 28), '#e4e6ea', 1.96, .68, z * .58, CHROME), 0, Math.PI / 2), boite(.05, .14, .3, lueur('#c8241c', .7), -1.97, .74, z * .56));
      }
      for (let i = 0; i < 4; i++) g.add(boite(.04, .025, .72, '#e4e6ea', 1.965, .6 + i * .05, 0, .01, CHROME)); g.add(boite(.14, .13, 1.6, '#d5d8dd', 1.97, .4, 0, .05, CHROME), boite(.14, .13, 1.6, '#d5d8dd', -1.97, .42, 0, .05, CHROME), boite(.03, .11, .44, '#f5f3ea', 2.05, .41, 0, .01, MAT), boite(1.9, .05, 1.2, '#101114', 0, .3, 0, .02, MAT)); return g;
    },
    avion: c => {
      const k = c || '#f2f3f5', R = .62, g = new THREE.Group(), fus = tourne(tour([[0, 3.6], [.14, 3.56], [.33, 3.38], [.5, 3.05], [.6, 2.6], [R, 2.1], [R, -1.5], [.55, -2.3], [.36, -3.2], [.14, -3.9], [0, -3.95]], k, LAQUE), 0, 0, -Math.PI / 2); g.add(fus);
      const aile = (pts, e, m, x, y, z) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), a = M(new THREE.ExtrudeGeometry(s, { depth: e, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), m, x, y, z, LAQUE); a.rotation.x = Math.PI / 2; return a; };
      for (const z of [-1, 1]) {
        const w = aile([[.95, 0], [-.5, 0], [-1.25, 3.7], [-.75, 3.7]], .07, '#dfe2e7', 0, -.18, z * .3), q = aile([[-2.75, 0], [-3.5, 0], [-3.85, 1.35], [-3.5, 1.35]], .05, '#dfe2e7', 0, .2, z * .12); if (z < 0) { w.scale.y = -1; q.scale.y = -1; } g.add(w, q, boite(.5, .32, .05, A, -1, 0, z * 4, .02, LAQUE));
        const n = tourne(tour([[.2, -.55], [.27, -.3], [.3, .1], [.29, .45], [.25, .5], [.22, .42], [0, .3]], A, LAQUE), 0, 0, -Math.PI / 2); n.position.set(.35, -.5, z * 1.55); g.add(n, tourne(tube(.23, .23, .02, '#1a1c20', .74, -.5, z * 1.55, MAT), 0, 0, Math.PI / 2), tourne(M(new THREE.ConeGeometry(.08, .16, 20), '#e6e8ec', .83, -.5, z * 1.55, CHROME), 0, 0, -Math.PI / 2), boite(.5, .3, .07, '#dfe2e7', .2, -.28, z * 1.55, .03, LAQUE));
        for (let i = 0; i < 15; i++) g.add(boite(.13, .19, .03, '#20303e', 2 - i * .27, .16, z * .598, .05, VITRE)); g.add(boite(.36, .78, .02, '#cfd3d9', 2.42, .02, z * .598, .05, MAT), boite(4.4, .07, .02, A, -.1, -.08, z * .618, .01, LAQUE), tourne(boite(.34, .2, .03, '#15202b', 3, .27, z * .41, .05, VITRE), 0, z * .42, 0));
      }
      const d = new THREE.Shape([[-2.6, .3], [-3.7, .3], [-4.05, 1.95], [-3.55, 1.95]].map(p => new THREE.Vector2(...p))); g.add(M(new THREE.ExtrudeGeometry(d, { depth: .07, bevelSize: .03, bevelThickness: .03 }), A, 0, 0, -.035, LAQUE), tourne(boite(.06, .24, .62, '#15202b', 3.17, .3, 0, .05, VITRE), 0, 0, .75)); return g;
    },
    maison: c => {
      const mur = c || '#efdcbc', g = G(boite(3.4, 2.3, 2.8, mur, 0, 1.25, 0, .02, { matiere: 'crepi' }), boite(3.52, .36, 2.92, '#a39a8c', 0, .18, 0, .03, { matiere: 'pierre', rep: 2 })), p = .72, L = 1.95, tuiles = [A, new THREE.Color(A).multiplyScalar(.8).getStyle(), new THREE.Color(A).lerp(new THREE.Color('#7a3b22'), .4).getStyle()];
      const f = new THREE.Shape([[-1.4, 0], [1.4, 0], [0, 1.26]].map(q => new THREE.Vector2(...q))), pi = M(new THREE.ExtrudeGeometry(f, { depth: 3.36, bevelEnabled: false }), mur, -1.68, 2.38, 0, { matiere: 'crepi' }); pi.rotation.y = Math.PI / 2; g.add(pi);
      for (const s of [-1, 1]) { const pan = new THREE.Group(), n = [[], [], []]; for (let j = 0; j < 8; j++) for (let i = 0; i < 14; i++) n[(i * 5 + j * 3) % 3].push([(i - 6.5) * .275 + (j % 2 ? .06 : -.06), .05 + (j % 2) * .004, (j - 3.5) * .245]); const d = new THREE.Object3D();
        n.forEach((l, q) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .15, .31, 12, 1, false, 0, Math.PI), mat(tuiles[q], { matiere: 'peinture', roughness: .75 }), l.length); l.forEach(([x, y, z], i) => { d.position.set(x, y - .05, z); d.rotation.set(Math.PI / 2 + .1, 0, Math.PI / 2, 'XYZ'); d.rotation.set(Math.PI / 2 - .08, Math.PI / 2, 0, 'XYZ'); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; pan.add(m); });
        pan.add(boite(3.8, .07, L + .06, tuiles[1], 0, -.02, 0, .02)); pan.position.set(0, 3.04, s * .82); pan.rotation.x = s * p; g.add(pan); }
      g.add(tourne(tube(.11, .11, 3.84, tuiles[1], 0, 3.72, 0), 0, 0, Math.PI / 2), boite(.42, 1.1, .42, '#a5553d', .95, 3.6, -.5, .02, { matiere: 'dalles', rep: 3 }), boite(.52, .1, .52, '#d6cdbd', .95, 4.18, -.5, .02, { matiere: 'pierre' }));
      const z = 1.4; g.add(boite(.98, 1.7, .1, '#f4ecdc', 0, 1.15, z + .02, .02, { matiere: 'bois', relief: .3 }), boite(.76, 1.52, .09, '#2f6b5a', 0, 1.1, z + .06, .02, { matiere: 'bois' }), boite(.4, .36, .04, '#2a3b49', 0, 1.52, z + .1, .02, VITRE), boule(.04, OR, .27, 1.05, z + .14, CHROME), boite(1.25, .16, .6, '#b5ab9b', 0, .08, z + .32, .03, { matiere: 'pierre', rep: 2 }));
      for (const x of [-1.12, 1.12]) { g.add(boite(.74, .88, .09, '#f4ecdc', x, 1.42, z + .02, .02, { matiere: 'bois', relief: .3 }), boite(.58, .72, .06, '#34495b', x, 1.42, z + .05, .01, VITRE), boite(.045, .74, .05, '#f4ecdc', x, 1.42, z + .09, .01, MAT), boite(.6, .045, .05, '#f4ecdc', x, 1.5, z + .09, .01, MAT), boite(.86, .15, .2, '#8c4a2c', x, .9, z + .13, .03, { matiere: 'bois' }));
        const h = touffe(.2, '#55983a', x, 1.03, z + .14, x > 0 ? 8 : 9); h.scale.set(2, .7, .7); g.add(h); ['#e5384a', '#ffd34d', '#ffffff', '#ff8fb0', '#e5384a', '#ffd34d'].forEach((q, i) => g.add(boule(.045, q, x - .32 + i * .128, 1.12 + (i % 2) * .05, z + .22, MAT)));
        for (const s of [-1, 1]) g.add(boite(.2, .84, .05, '#2f6b5a', x + s * .48, 1.42, z + .04, .015, { matiere: 'bois' })); } return g;
    },
    // L'ordinateur est ouvert vers celui qui travaille : son dos reste bas, on voit le visage.
    bureau: c => {
      const b = c || '#9b6a43', g = G(boite(1.7, .08, .85, b, 0, .74, 0, .02, { matiere: 'bois', rep: 1.6 }), boite(1.6, .1, .75, b, 0, .66, 0, .01, { matiere: 'bois' })); for (const x of [-.74, .74]) for (const z of [-.33, .33]) g.add(boite(.08, .66, .08, b, x, .33, z, .01, { matiere: 'bois' }));
      g.add(boite(.56, .025, .36, '#b9bdc4', 0, .795, .05, .01, CHROME), tourne(boite(.56, .34, .02, '#b9bdc4', 0, .95, -.17, .012, CHROME), -.24), tourne(M(new THREE.PlaneGeometry(.5, .28), lueur(A, .6), 0, .955, -.152), -.24), tube(.05, .045, .12, '#f4efe4', .58, .84, .12, { matiere: null, roughness: .3 }), tourne(M(new THREE.TorusGeometry(.035, .01, 8, 20), '#f4efe4', .64, .84, .12, MAT)), tourne(boite(.24, .012, .33, '#fbf8ef', -.52, .787, .1, .003, MAT), 0, .2), tourne(boite(.24, .012, .33, '#fbf8ef', -.55, .8, .06, .003, MAT), 0, -.1), boite(.3, .05, .22, A, -.55, .83, -.18, .012, { matiere: 'tissu' }), boite(.28, .045, .2, S.second, -.54, .878, -.18, .012, { matiere: 'tissu' })); return g;
    },
    sapin: c => {
      const n = o.haute ? 420 : 200, geo = new THREE.ConeGeometry(o.haute ? .055 : .085, o.haute ? .34 : .42, o.haute ? 5 : 3), q = new THREE.InstancedMesh(geo, mat('#ffffff', { matiere: null, roughness: .85 }), n), d = new THREE.Object3D(), k = new THREE.Color(), t = new THREE.Color(c || '#2f6b46'), h = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
      for (let i = 0; i < n; i++) { const e = Math.floor(h(i, 1) * 5), y0 = .55 + e * .42, R = .86 - e * .16, u = Math.sqrt(h(i, 2)), a = h(i, 3) * 6.283; d.position.set(Math.cos(a) * R * u, y0 + (1 - u) * .62, Math.sin(a) * R * u); d.rotation.set(0, -a, -1.95 + (h(i, 4) - .5) * .4, 'YXZ'); d.scale.setScalar(.8 + h(i, 5) * .7); d.updateMatrix(); q.setMatrixAt(i, d.matrix); q.setColorAt(i, k.copy(t).multiplyScalar(.55 + .75 * u * h(i, 6) + .1)); }
      q.castShadow = q.receiveShadow = true; const s = new THREE.Color(t).multiplyScalar(.4).getStyle(); return G(tube(.09, .13, .6, '#6b472f', 0, .3), ...[0, 1, 2, 3, 4].map(e => tube(.02, .74 - e * .14, .62, s, 0, .86 + e * .42, 0, MAT)), q);
    },
  };
}
