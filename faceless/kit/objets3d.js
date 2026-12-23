/**
 * Objets et décors 3D du moteur commun, fabriqués avec des formes simples (aucun fichier à charger).
 * Ajouter un objet = une ligne dans `objets` + son nom dans src/lib/plan-3d.ts.
 * Un objet absent d'ici se demande avec { icone: 'nom-lucide' } : le pictogramme devient un objet 3D.
 */
import * as THREE from 'three';
import { matiere } from './reel.js';
import { objetsReels } from './objets-reels.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const alea = g => () => { g |= 0; g = g + 0x6d2b79f5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const BOIS = '#9b6a43', OR = '#e8b330', GRIS = '#9aa0a8', METAL = { metalness: .85, roughness: .28 };

export function objets(o) {
  const { S, M, G, boite, tube, boule, tour, tourne, barre, lueur, ecrit, immeuble, mat, dessine, haute } = o, A = S.accent, B = S.second, TISSU = { matiere: 'tissu' };
  const feuille = haute ? new THREE.IcosahedronGeometry(1, 0) : new THREE.OctahedronGeometry(1.15, 0);
  /** Une masse de feuillage : un cœur sombre et des centaines de feuilles. Sans carte graphique : moins de feuilles, plus grandes. */
  const touffe = (r, c, x, y, z, g = 1) => {
    if (dessine) return boule(r, c, x, y, z);
    const n = haute ? 900 : 260, a = alea(g * 97 + 5), d = new THREE.Object3D(), t = new THREE.Color(c), q = new THREE.InstancedMesh(feuille, mat('#ffffff', { matiere: null, roughness: .8, flatShading: true }), n), k = new THREE.Color();
    for (let i = 0; i < n; i++) { const an = a() * 6.283, h = a() * 2 - 1, s = Math.sqrt(1 - h * h), R = r * (.78 + .28 * a()); d.position.set(Math.cos(an) * s * R, h * R * .92, Math.sin(an) * s * R); d.rotation.set(a() * 6, a() * 6, 0); d.scale.set(1, .5, 1).multiplyScalar(r * (haute ? .055 + .045 * a() : .095 + .07 * a())); d.updateMatrix(); q.setMatrixAt(i, d.matrix); q.setColorAt(i, k.copy(t).multiplyScalar(.62 + .55 * a())); }
    q.castShadow = q.receiveShadow = true; return Object.assign(G(boule(r * .84, new THREE.Color(c).multiplyScalar(.45).getStyle(), 0, 0, 0), q), { }).translateX(x).translateY(y).translateZ(z);
  };
  const roue = (r, e, x, y, z) => { const g = G(tube(r, r, e, '#1d1e22'), tube(r * .55, r * .55, e * 1.08, '#c9ccd2')); g.rotation.x = Math.PI / 2; g.position.set(x, y, z); return g; };
  const T = {
    table: c => G(boite(1.5, .08, .85, c || BOIS, 0, .74), ...[[-.66, -.34], [.66, -.34], [-.66, .34], [.66, .34]].map(([x, z]) => boite(.07, .72, .07, c || BOIS, x, .36, z))),
    chaise: c => G(boite(.46, .07, .46, c || BOIS, 0, .45), boite(.46, .55, .06, c || BOIS, 0, .75, -.2), ...[[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].map(([x, z]) => boite(.05, .44, .05, c || BOIS, x, .22, z))),
    lit: c => G(boite(1.1, .28, 2.1, BOIS, 0, .2), boite(1.04, .2, 2.02, '#f4f1ea', 0, .43, 0, .08, TISSU), boite(1.08, .1, 1.3, c || B, 0, .5, .34, .05, { matiere: 'tricot' }), boite(.7, .14, .36, '#ffffff', 0, .56, -.75, .07, TISSU)),
    bureau: c => G(T.table(c), boite(.72, .44, .04, '#1c1e24', 0, 1.12, -.12), M(new THREE.PlaneGeometry(.66, .38), lueur(A, .7), 0, 1.12, -.095), boite(.06, .16, .06, '#1c1e24', 0, .86, -.13), boite(.5, .03, .18, '#d9dce2', 0, .8, .18)),
    ordinateur: c => G(boite(1.1, .05, .75, c || '#c6cad1', 0, .03, .1), tourne(boite(1.1, .72, .04, c || '#c6cad1', 0, .4, -.32), -.18), tourne(M(new THREE.PlaneGeometry(1, .62), lueur(A, .75), 0, .4, -.295), -.18)),
    telephone: () => G(boite(.72, 1.5, .09, '#17181c', 0, .75, 0, .09), M(new THREE.PlaneGeometry(.64, 1.36), lueur(A, .7), 0, .75, .047)),
    voiture: c => G(boite(3.9, .62, 1.7, c || A, 0, .62, 0, .22, { roughness: .32 }), boite(2.1, .6, 1.5, '#2a3440', -.15, 1.14, 0, .25, { roughness: .15 }), boite(1.7, .08, 1.42, c || A, -.15, 1.45, 0, .04),
      ...[[-1.2, .78], [1.2, .78], [-1.2, -.78], [1.2, -.78]].map(([x, z]) => roue(.36, .24, x, .36, z)), ...[.5, -.5].map(z => M(new THREE.BoxGeometry(.05, .14, .3), lueur('#fff3c4'), 1.95, .68, z))),
    camion: c => G(boite(4.2, 2.2, 2, c || '#eceef1', -.8, 1.7, 0, .06), boite(1.5, 1.7, 1.9, A, 2.15, 1.4, 0, .2), boite(.5, .7, 1.7, '#2a3440', 2.7, 1.75, 0, .1), ...[-2.2, -1.2, 2.1].flatMap(x => [roue(.46, .28, x, .46, .92), roue(.46, .28, x, .46, -.92)])),
    bus: c => G(boite(6, 2.2, 2, c || A, 0, 1.6, 0, .2), boite(5.4, .7, 2.04, '#26323e', 0, 2, 0, .08), ...[-1.9, 1.9].flatMap(x => [roue(.46, .28, x, .46, .92), roue(.46, .28, x, .46, -.92)])),
    train: c => G(...[-3.4, 0, 3.4].flatMap((x, i) => [boite(3.2, 1.7, 1.7, i === 2 ? A : c || '#dfe3e8', x, 1.35, 0, .25), boite(2.6, .55, 1.74, '#26323e', x, 1.65, 0, .06), roue(.34, .2, x - 1, .34, .7), roue(.34, .2, x + 1, .34, .7)]), boite(12, .08, 2, '#5d5148', 0, .02)),
    bateau: c => {
      const s = new THREE.Shape(); s.moveTo(-3, 1.1); s.lineTo(3.6, 1.1); s.quadraticCurveTo(2.9, 0, 2, -.1); s.lineTo(-2.5, -.1); s.closePath();
      return G(M(new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: .08, bevelThickness: .08 }), c || A, 0, 0, -.85), boite(2.6, .8, 1.3, '#f3f4f6', -.6, 1.6, 0, .08), boite(1.4, .6, 1.1, '#f3f4f6', -.7, 2.3, 0, .08), tube(.22, .26, .9, '#1d1e22', -.9, 3));
    },
    avion: c => G(tourne(M(new THREE.CapsuleGeometry(.62, 5, 12, 32), c || '#eef0f3'), 0, 0, Math.PI / 2), boite(1.3, .1, 7, A, .1, -.1, 0, .05), boite(.7, .08, 2.4, A, -2.8, .15, 0, .04), tourne(boite(.9, 1.4, .1, A, -2.9, .9, 0, .04), 0, 0, .35), ...[-1.7, 1.7].map(z => tourne(tube(.24, .24, .9, GRIS, .5, -.4, z), 0, 0, Math.PI / 2))),
    fusee: c => G(tour([[0, 4.3], [.32, 3.6], [.52, 2.8], [.55, 1.2], [.42, .5], [0, .5]], c || '#f1f2f4'), tour([[0, 4.32], [.33, 3.62], [.4, 3.35], [0, 3.35]], A), boule(.2, '#22384d', 0, 2.5, .43), ...[0, 1, 2].map(i => tourne(boite(.08, .9, .6, A, Math.sin(i * 2.09) * .6, .75, Math.cos(i * 2.09) * .6), 0, i * 2.09, 0))),
    sous_marin: c => G(tourne(M(new THREE.CapsuleGeometry(.85, 4.4, 14, 36), c || '#5b6672', 0, 1, 0, { roughness: .5, metalness: .3 }), 0, 0, Math.PI / 2), boite(1.1, .9, .7, c || '#5b6672', .2, 2.1, 0, .2), tube(.05, .05, .8, '#2a2d33', .4, 2.9), ...[1.6, .5, -.6].map(x => boule(.16, '#ffe9a8', x, 1.15, .8)), tourne(M(new THREE.TorusGeometry(.42, .07, 8, 24), OR, -3.15, 1, 0), 0, Math.PI / 2, 0)),
    velo: c => G(...[-.55, .55].map(x => M(new THREE.TorusGeometry(.36, .035, 10, 36), '#1d1e22', x, .38)), ...[[-.55, .38, .1, .85], [.1, .85, .45, .9], [.45, .9, .55, .38], [-.55, .38, -.05, .38], [-.05, .38, -.2, .95], [-.05, .38, .45, .85]].map(([a, b, x, y]) => barre(V(a, b), V(x, y), .025, c || A)), boite(.24, .05, .12, '#1d1e22', -.2, .98)),
    maison: c => G(boite(3, 2.2, 2.6, c || '#f0dfc4', 0, 1.1, 0, .02), tourne(M(new THREE.CylinderGeometry(.02, 2.35, 1.5, 4, 1), A, 0, 2.95), 0, Math.PI / 4, 0), boite(.6, 1.25, .06, BOIS, 0, .63, 1.31), ...[-1, 1].map(x => boite(.55, .55, .06, '#a9d3e8', x * .95, 1.3, 1.31))),
    immeuble: c => immeuble(3.2, 7.5, 3, c || '#c9b9a4', 4), tour: c => immeuble(2.4, 13, 2.4, c || '#8fa3b8', 9),
    usine: c => G(boite(4.6, 1.9, 2.4, c || '#b9a79a', 0, .95), ...[-1.4, 0, 1.4].map(x => tourne(boite(1.3, .1, 2.4, '#7c6b60', x, 2.15, 0), 0, 0, .5)), ...[-1.7, -.9].map(x => tube(.2, .28, 2.6, '#a3483a', x, 3, -.6))),
    pont: c => G(boite(9, .3, 1.8, c || GRIS, 0, 2), ...[-3, 3].map(x => boite(.35, 4.6, 2, A, x, 2.3)), ...[-1, 1].flatMap(z => [-4.4, -1.5, 0, 1.5, 4.4].map(x => barre(V(Math.sign(x || 1) * 3, 4.5, z * .9), V(x, 2.1, z * .9), .035, '#33363c')))),
    arbre: c => G(tube(.12, .17, 1.3, '#7a5236', 0, .65), touffe(.85, c || (dessine ? '#5fae57' : '#5b8a3c'), 0, 1.9, 0, 1), touffe(.55, c || (dessine ? '#6fbd62' : '#6f9c45'), .55, 1.55, .2, 2), touffe(.5, c || (dessine ? '#549d4e' : '#4e7a35'), -.55, 1.6, -.1, 3)),
    sapin: c => G(tube(.1, .14, .6, '#6b472f', 0, .3), ...[0, 1, 2].map(i => tube(.02, .85 - i * .2, .95, c || '#2f6b4d', 0, .95 + i * .55))),
    rocher: c => {
      const g = new THREE.IcosahedronGeometry(.9, 1), p = g.attributes.position, r = alea(5), v = new Map();
      for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(2)).join(); if (!v.has(k)) v.set(k, .78 + r() * .4); const q = v.get(k); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * .8, p.getZ(i) * q); }
      g.computeVertexNormals(); return G(M(g, mat(c || '#8d8c86', dessine ? {} : { flatShading: true }), 0, .6));
    },
    caisse: c => G(boite(.9, .9, .9, c || '#b98a56', 0, .45), ...[-.36, .36].map(y => boite(.96, .12, .96, '#96693c', 0, .45 + y, 0, .01))),
    coffre: () => G(boite(1.3, 1.2, 1, '#4d5560', 0, .6, 0, .05, METAL), M(new THREE.TorusGeometry(.2, .04, 10, 28), '#d5d9df', .15, .65, .53, METAL), boite(.1, .3, .06, '#d5d9df', -.4, .65, .52)),
    pieces: () => G(...[[0, 0, 7], [.55, .1, 4], [-.52, .18, 5], [.12, .5, 3]].flatMap(([x, z, n]) => Array.from({ length: n }, (_, i) => tube(.24, .24, .07, OR, x + Math.sin(i * 7) * .02, .04 + i * .078, z, METAL)))),
    lingots: () => G(...[[-.42, 0], [.42, 0], [0, 1]].map(([x, y]) => boite(.75, .26, .42, OR, x, .14 + y * .28, 0, .05, METAL))),
    billets: () => G(...[0, 1, 2, 3, 4].map(i => tourne(boite(1, .07, .48, i % 2 ? '#7fae86' : '#94c29a', 0, .05 + i * .08, 0, .01), 0, (i % 3 - 1) * .08, 0))),
    sac: c => G(boule(.52, c || BOIS, 0, .48, 0, TISSU), tube(.14, .24, .24, c || BOIS, 0, 1, 0, TISSU), tourne(M(new THREE.TorusGeometry(.15, .035, 8, 24), OR, 0, .94), Math.PI / 2)),
    livre: c => G(boite(.9, .16, 1.2, c || A, 0, .1, 0, .03), boite(.84, .11, 1.14, '#f7f2e6', .05, .1, 0, .01)),
    horloge: c => G(tourne(tube(.75, .75, .14, c || S.encre, 0, .8), Math.PI / 2), tourne(tube(.66, .66, .16, '#ffffff', 0, .8), Math.PI / 2), boite(.05, .46, .04, '#16181d', 0, 1.02, .1), tourne(boite(.05, .36, .04, A, .15, .72, .11), 0, 0, 1)),
    coeur: c => {
      const s = new THREE.Shape(); s.moveTo(0, .35); s.bezierCurveTo(0, .75, .75, .8, .75, .3); s.bezierCurveTo(.75, -.1, .3, -.4, 0, -.72); s.bezierCurveTo(-.3, -.4, -.75, -.1, -.75, .3); s.bezierCurveTo(-.75, .8, 0, .75, 0, .35);
      return G(M(new THREE.ExtrudeGeometry(s, { depth: .28, bevelEnabled: true, bevelSize: .14, bevelThickness: .16, bevelSegments: 8, curveSegments: 24 }), c || '#e23b4e', 0, .95, -.14, { roughness: .35 }));
    },
    cerveau: c => { const l = [], r = alea(3); for (let i = 0; i < 46; i++) { const a = i * 2.399, y = 1 - i / 45 * 1.5, q = Math.sqrt(Math.max(0, 1 - y * y)); l.push(boule(.17 + r() * .06, c || '#ee9fae', Math.cos(a) * q * .5 + Math.sign(Math.cos(a)) * .05, .75 + y * .42, Math.sin(a) * q * .66)); } return G(...l); },
    ampoule: () => G(boule(.42, new THREE.MeshStandardMaterial({ color: '#ffe27a', emissive: '#ffcf4a', emissiveIntensity: .9, roughness: .2 }), 0, 1.05), tube(.2, .16, .34, GRIS, 0, .56, 0, METAL), tube(.1, .05, .1, '#22252b', 0, .35)),
    lampe: c => G(tube(.22, .26, .05, '#22252b', 0, .03), tube(.03, .03, 1.5, '#22252b', 0, .78), tour([[.16, 1.75], [.34, 1.4], [.33, 1.38], [.15, 1.73]], c || A, { side: THREE.DoubleSide }), boule(.1, lueur('#fff0c0', 2), 0, 1.5)),
    bougie: () => G(tube(.13, .13, .6, '#f4ead0', 0, .3), M(new THREE.SphereGeometry(.07, 16, 12).scale(1, 2, 1), lueur('#ffc45a', 2), 0, .76)),
    drapeau: c => G(tube(.035, .035, 3, '#c9ccd2', 0, 1.5), M(new THREE.BoxGeometry(1.4, .85, .03), c || A, .73, 2.5)),
    panneau: (c, d) => G(tube(.05, .05, 1.5, '#6d727a', 0, .75), boite(1.9, 1, .08, c || A, 0, 1.85, 0, .06), M(new THREE.PlaneGeometry(1.8, .9), new THREE.MeshBasicMaterial({ map: ecrit(d?.texte || '!', S.surAccent || S.fond), transparent: true, toneMapped: false }), 0, 1.85, .05)),
    echelle: c => G(...[-.25, .25].map(x => boite(.06, 3.2, .06, c || BOIS, x, 1.6)), ...Array.from({ length: 8 }, (_, i) => boite(.5, .05, .05, c || BOIS, 0, .3 + i * .38))),
    engrenage: c => {
      const s = new THREE.Shape(), n = 12; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? .8 : .62; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const t = new THREE.Path(); t.absarc(0, 0, .22, 0, Math.PI * 2); s.holes.push(t); return G(M(new THREE.ExtrudeGeometry(s, { depth: .22, bevelSize: .02, bevelThickness: .02 }), c || GRIS, 0, .85, -.11, METAL));
    },
    bouteille: c => G(tour([[0, 0], [.24, .01], [.25, .1], [.25, .85], [.1, 1.2], [.09, 1.45], [0, 1.45]], c || '#3f8f6a', { roughness: .15 }), tube(.1, .1, .12, '#22252b', 0, 1.5)),
    verre: () => G(tour([[0, 0], [.2, 0], [.27, .7], [.25, .7], [.18, .05], [0, .05]], '#dff1f7', { transparent: true, opacity: .4, roughness: .05, side: THREE.DoubleSide }), tour([[0, .06], [.19, .06], [.24, .5], [0, .5]], '#4fb0e0', { transparent: true, opacity: .75, roughness: .1 })),
    ballon: () => G(boule(.4, '#ffffff', 0, .4), ...Array.from({ length: 12 }, (_, i) => { const a = i * 2.399, y = 1 - i / 11 * 2, q = Math.sqrt(Math.max(0, 1 - y * y)), p = V(Math.cos(a) * q, y, Math.sin(a) * q), d = M(new THREE.CircleGeometry(.12, 5), '#16181d'); d.position.copy(p).multiplyScalar(.402).add(V(0, .4)); d.lookAt(p.multiplyScalar(2).add(V(0, .4))); return d; })),
    trophee: () => G(boite(.55, .22, .55, '#33261c', 0, .11), tour([[0, .22], [.2, .24], [.07, .4], [.07, .62], [.34, .85], [.42, 1.35], [.38, 1.35], [.28, .9], [0, .75]], OR, METAL), ...[-1, 1].map(x => M(new THREE.TorusGeometry(.17, .035, 10, 24), OR, x * .44, 1.12, 0, METAL))),
    medicament: c => { const g = tourne(G(M(new THREE.CapsuleGeometry(.24, .7, 10, 24), '#ffffff'), M(new THREE.CylinderGeometry(.246, .246, .36, 28), c || A, 0, .18), boule(.247, c || A, 0, .36)), 0, 0, .7); g.position.y = .6; return G(g); },
    cadenas: () => G(boite(.8, .68, .3, OR, 0, .34, 0, .08, METAL), M(new THREE.TorusGeometry(.26, .06, 12, 28, Math.PI), '#c9ccd2', 0, .68, 0, METAL), tourne(tube(.08, .08, .04, '#22252b', 0, .36, .16), Math.PI / 2)),
    terre: () => G(boule(.9, '#3f86c9', 0, .95), ...[[.3, .5, .75, .42], [-.5, .2, .7, .36], [.1, -.5, .72, .3], [-.2, .75, .3, .3], [.75, 0, -.4, .4]].map(([x, y, z, r]) => { const c = M(new THREE.SphereGeometry(r, 20, 14), '#5fae57'); c.scale.set(1, 1, .3); c.position.set(x * .82, .95 + y * .82, z * .82); c.lookAt(x * 9, .95 + y * 9, z * 9); return c; })),
    fleche: c => { const s = new THREE.Shape([[-1, -.18], [.2, -.18], [.2, -.5], [1, 0], [.2, .5], [.2, .18], [-1, .18]].map(p => new THREE.Vector2(...p))); return G(M(new THREE.ExtrudeGeometry(s, { depth: .2, bevelSize: .03, bevelThickness: .03 }), c || A, 0, .9)); },
    mur: c => G(...Array.from({ length: 30 }, (_, n) => { const j = Math.floor(n / 5), i = n % 5; return boite(.5, .21, .28, (i + j) % 3 ? c || '#b75b45' : '#a54d39', (i - 2) * .53 + (j % 2 ? .13 : -.13), .12 + j * .24, 0, .02, { matiere: 'pierre', rep: 2 }); })),
    porte: c => G(boite(1.3, 2.4, .12, '#e9e2d5', 0, 1.2, -.04), boite(1, 2.1, .1, c || BOIS, 0, 1.05, .03), boule(.06, OR, .36, 1, .12)),
    feu: () => G(...[0, 1, 2].map(i => tourne(tube(.07, .07, .9, '#6b4427', 0, .1, 0), Math.PI / 2, 0, i * 1.05)), ...[[0, .55, .34, '#ff8a1f'], [.12, .42, .24, '#ffb52e'], [-.1, .4, .2, '#ffd85c']].map(([x, y, r, k]) => M(new THREE.SphereGeometry(r, 16, 12).scale(1, 1.7, 1), lueur(k, 1.4), x, y))),
    antenne: () => G(...[0, 1, 2].map(i => barre(V(Math.cos(i * 2.09) * .6, 0, Math.sin(i * 2.09) * .6), V(0, 3.4), .04, '#c0392b')), boule(.1, lueur('#ff4438', 2), 0, 3.5)),
  };
  if (!dessine) { const R = objetsReels(o, { touffe, V, OR }), sapin = T.sapin; Object.assign(T, R, { sapin: c => R.sapin(c) || sapin(c) }); }
  T.buisson = c => touffe(.55, c || '#5f8f3f', 0, .32, 0, 4);
  return T;
}
/** Ceux qui se montrent en l'air et tournent doucement. */
export const FLOTTANTS = new Set(['coeur', 'cerveau', 'ampoule', 'engrenage', 'terre', 'medicament', 'fleche', 'telephone', 'horloge', 'cadenas', 'avion']);

export const MOMENTS = {
  jour: { ciel: ['#6db9ea', '#cfdcec'], cle: '#ffe0b8', force: 4.4, amb: .55 },
  soir: { ciel: ['#3f4c86', '#ffb27a'], cle: '#ffb070', force: 2, amb: .42 },
  nuit: { ciel: ['#0a1230', '#2a3c70'], cle: '#8ea8ff', force: 1.3, amb: .22 },
};

/** Les décors. Chacun remplit `r` : { s (scène), ciel, maj (animations), y (hauteur du sol) }. */
export function decors(o) {
  const { S, M, G, boite, tube, boule, tourne, lueur, toile, plan, poser, immeuble, mat, dessine, OBJETS } = o, A = S.accent, B = S.second;
  const semer = (r, n, f, g = 1) => { const a = alea(g); for (let i = 0; i < n; i++) r.s.add(f(i, a)); };
  function relief(r, bas, haut, H0, neige) {
    const g = new THREE.PlaneGeometry(200, 90, 70, 36), p = g.attributes.position, c = new Float32Array(p.count * 3), a = alea(21), bosses = Array.from({ length: 16 }, () => [-95 + a() * 190, 6 + a() * 34, 9 + a() * 13, .5 + a() * .5]), C1 = new THREE.Color(bas), C2 = new THREE.Color('#7d7f86'), C3 = new THREE.Color(haut);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i); let h = 0; for (const [bx, by, br, bh] of bosses) h = Math.max(h, H0 * bh * Math.max(0, 1 - Math.hypot(x - bx, y - by) / br));
      h *= borne((y + 25) / 12); h += h > .2 ? (a() - .5) * 1.1 : 0; p.setZ(i, h); (h > H0 * .5 ? C3 : h > 1.2 ? C2.clone().lerp(C1, neige ? .8 : .25) : C1).toArray(c, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, dessine ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: o.rampe }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, envMapIntensity: .3 }));
    if (!dessine) matiere(m.material, 'herbe', { rep: .8 }); m.rotation.x = -Math.PI / 2; m.position.set(0, -.03, -14); m.receiveShadow = true; r.s.add(m, plan(240, 60, mat(bas, { matiere: neige ? 'crepi' : 'terre' }), -.05));
  }
  function flocons(r) {
    const n = 420, g = new THREE.BufferGeometry(), a = alea(2), l = new Float32Array(n * 3), b = Array.from({ length: n }, () => [-14 + a() * 28, a() * 9, -10 + a() * 11.5, .5 + a()]); g.setAttribute('position', new THREE.BufferAttribute(l, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: .075, transparent: true, depthWrite: false, map: toile(32, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); }) })); p.frustumCulled = false; r.s.add(p);
    r.maj.push((t, cx = 0) => { b.forEach(([x, y, z, v], i) => { l[i * 3] = cx + x + Math.sin(t * v + i) * .3; l[i * 3 + 1] = ((y - t * v * 1.1) % 9 + 9) % 9; l[i * 3 + 2] = z; }); g.attributes.position.needsUpdate = true; });
  }
  return {
    // Le fond du style reste visible : seules l'ombre et une flaque de lumière sont posées dessus.
    studio(r) {
      if (!dessine) { // un vrai studio : un fond de la couleur du style qui remonte en arrondi derrière le sujet
        const p = [[60, 0], [-5, 0]]; for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; p.push([-5 - Math.sin(a) * 4, 4 - Math.cos(a) * 4]); } p.push([-9, 60]);
        const n = p.length, g = new THREE.BufferGeometry(), v = [], ix = []; p.forEach(([z, y]) => v.push(-90, y, z, 90, y, z)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
        r.cyclo = new THREE.Mesh(g, mat(S.fond, { matiere: 'peinture', relief: .4, side: THREE.DoubleSide, envMapIntensity: .35 })); r.cyclo.receiveShadow = true; r.s.userData.halo = 0; r.flaque = new THREE.Group(); r.s.add(r.cyclo); r.s.background = new THREE.Color(S.fond); return;
      }
      r.s.add(plan(200, 200, new THREE.ShadowMaterial({ opacity: S.clair ? .26 : .5 })));
      const h = toile(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
      r.flaque = plan(1, 1, new THREE.MeshBasicMaterial({ map: h, color: S.clair ? '#ffffff' : S.doux, transparent: true, opacity: S.clair ? .55 : .95, depthWrite: false, toneMapped: false }), -.004); r.flaque.receiveShadow = false; r.s.add(r.flaque);
    },
    ville(r, mo) {
      const nuit = mo === 'nuit', cols = dessine ? ['#f28f6b', '#f4c95d', '#7cc5c0', '#e87ea1', '#8fa6e8', '#f2e2c4'] : ['#efd3a0', '#e3a98a', '#f2e4c8', '#a9bccb', '#d98f6d', '#e9dcc0'];
      r.s.add(plan(240, 120, mat(dessine ? '#8fbf6b' : '#a7aa9f', { matiere: 'dalles' }), -.03), plan(240, 7, mat('#6d7077', { matiere: 'asphalte' }), -.01), ...[-4.6, 4.6].map(z => boite(240, .16, 2.2, '#d2cabb', 0, .02, z, .02, { matiere: 'dalles', rep: 1.6 }))); for (let x = -80; x < 80; x += 5) r.s.add(poser(plan(2.2, .16, mat('#f3f3ee')), x, .004, 0));
      semer(r, 26, (i, a) => poser(immeuble(4 + a() * 3, 5 + a() * 11, 5, cols[i % cols.length], i + 1, nuit), -78 + i * 6.3, 0, -9.5 - a() * 2)); semer(r, 16, (i, a) => poser(OBJETS.arbre(), -76 + i * 10 + a() * 3, .1, -5, .9 + a() * .4), 7);
      semer(r, 12, i => poser(G(tube(.05, .07, 4.2, '#33373f', 0, 2.1), boite(.9, .08, .16, '#33373f', .4, 4.2), M(new THREE.BoxGeometry(.5, .06, .14), nuit ? lueur('#ffe2a0', 2.4) : mat('#f7f3e4'), .5, 4.14)), -72 + i * 13, .1, -3.8));
    },
    parc(r) {
      r.s.add(plan(240, 160, mat(dessine ? '#8ccf63' : '#86a850', { matiere: 'herbe' }), -.02), plan(240, 3.4, mat(dessine ? '#f0d79a' : '#d8c8a4', { matiere: 'terre' }), -.005)); semer(r, 46, (i, a) => poser(OBJETS[a() > .25 ? 'arbre' : 'sapin'](), -75 + a() * 150, 0, -6 - a() * 26, 1 + a() * 1.1), 11);
      semer(r, 26, (i, a) => poser(dessine ? boule(.4 + a() * .3, '#6cb84f') : OBJETS.buisson(), -70 + a() * 140, dessine ? .15 : 0, -3.4 - a() * 4, dessine ? 1 : .8 + a() * .6), 5); semer(r, 9, (i, a) => poser(M(new THREE.SphereGeometry(7 + a() * 6, 24, 12).scale(1.6, .55, 1), dessine ? '#7cc05a' : '#9dbd86'), -80 + i * 20, -1.4, -44 - a() * 10), 3);
    },
    interieur(r, mo) {
      const mur = dessine ? '#f2c9a0' : S.clair ? S.doux : '#5a5148', f = lueur(mo === 'nuit' ? '#31457e' : '#dff0fb', .9); r.ciel = [mur, mur];
      r.s.add(plan(16, 12, mat(BOIS, { roughness: .5 })), boite(16, 5, .2, mur, 0, 2.5, -4), tourne(boite(12, 5, .2, mur, -6.5, 2.5, 0), 0, Math.PI / 2, 0), boite(16, .22, .3, '#efe8dc', 0, .11, -3.88), plan(5, 3.4, mat(B, { matiere: 'tricot', rep: 1.6 }), .012), boite(2.6, 2, .1, '#efe8dc', 2.4, 2.7, -3.88), M(new THREE.PlaneGeometry(1.1, 1.76), f, 1.8, 2.7, -3.82), M(new THREE.PlaneGeometry(1.1, 1.76), f, 3, 2.7, -3.82), boite(1.5, 1.1, .08, '#2b2420', -2.4, 2.8, -3.88), M(new THREE.PlaneGeometry(1.3, .9), A, -2.4, 2.8, -3.83), poser(OBJETS.lampe(), -4.6, 0, -3));
      if (mo !== 'jour') { const l = new THREE.PointLight('#ffc987', 16, 14, 1.6); l.position.set(-4.4, 2.2, -2.2); r.s.add(l); }
    },
    mer(r) {
      const g = new THREE.PlaneGeometry(160, 120, 90, 70), e = new THREE.Mesh(g, dessine ? mat('#3f9fd0') : matiere(new THREE.MeshPhysicalMaterial({ color: '#17607f', roughness: .1, envMapIntensity: 1.5, clearcoat: .6 }), 'terre', { rep: .22, relief: 5 })), p = g.attributes.position, b = p.array.slice(); e.rotation.x = -Math.PI / 2; e.receiveShadow = true; r.s.add(e); r.y = t => Math.sin(t * 1.1) * .12;
      r.maj.push(t => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(b[i * 3] * .45 + t * 1.1) * .16 + Math.cos(b[i * 3 + 1] * .6 + t * .9) * .13); p.needsUpdate = true; g.computeVertexNormals(); });
    },
    montagne(r) { relief(r, dessine ? '#7fbf6a' : '#8a9a78', '#f5f7f8', 13); semer(r, 26, (i, a) => poser(OBJETS.sapin(), -36 + a() * 72, 0, -4 - a() * 14, 1.1 + a()), 4); },
    neige(r) { relief(r, '#eef3f7', '#ffffff', 9, 1); semer(r, 24, (i, a) => poser(OBJETS.sapin('#4d7a68'), -36 + a() * 72, 0, -3.5 - a() * 15, 1.1 + a()), 6); flocons(r); },
    desert(r) {
      r.s.add(plan(240, 160, mat(dessine ? '#f4c56a' : '#d9b37a', { matiere: 'terre' }), -.02)); semer(r, 12, (i, a) => poser(M(new THREE.SphereGeometry(8 + a() * 8, 28, 14).scale(1.7, .32, 1), dessine ? '#eeb552' : '#d1a868'), -80 + i * 14, -.8, -16 - a() * 26), 3);
      semer(r, 7, (i, a) => poser(G(tube(.16, .18, 1.9, '#5b8f5a', 0, .95), tourne(tube(.1, .1, .6, '#5b8f5a', .35, 1.05), 0, 0, 1.57), tube(.1, .1, .6, '#5b8f5a', .62, 1.32)), -30 + i * 9 + a() * 4, 0, -5 - a() * 9), 8);
    },
    espace(r) {
      r.ciel = ['#05060d', '#0d1226']; const g = new THREE.BufferGeometry(), a = alea(4), l = []; for (let i = 0; i < 900; i++) l.push(...V(a() - .5, a() - .5, a() - .5).normalize().multiplyScalar(60 + a() * 20).toArray());
      g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); const t = poser(OBJETS.terre(), 9, 2, -26, 9); r.s.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: .22, fog: false })), t); r.maj.push(x => { t.rotation.y = x * .05; }); r.y = x => .5 + Math.sin(x) * .1;
    },
  };
}
