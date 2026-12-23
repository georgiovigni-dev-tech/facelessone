/**
 * Les scènes 3D du moteur commun, chargées seulement si le plan en contient. Même contrat que les
 * autres scènes : d → { html, prepare(deb, fin), anime(racine, loc, duree) }. Un seul rendu WebGL
 * sert à toutes ; chaque scène recopie son image dans sa propre toile.
 *
 * Ajouter une scène 3D = une entrée ici + son nom dans src/lib/plan-3d.ts et CATALOGUE (moteur-motion.js).
 */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { alea, borne, chargerCiel, chargerModeles, creerMonde, GESTES, THREE, V } from './monde3d.js';

const RAD = Math.PI / 180;

export async function scenes3d(o) {
  const { S, L, H, M, LU, HU, HAUT, BAS, G, P, vertical, ico, scenes, titre, monter, esc, nu, nombre, decimales, mix, sortie, doux, ressort } = o;
  const instants = (i, a, b, t, m) => o.instants(i, a, b, t, m, true);  // un nom que la voix ne dit pas s'affiche tôt
  const W = L + 80, K = H + 80, asp = W / K, rendu = P.rendu3d || 'argile';

  /* ---------- Ce qu'il faut charger ---------- */
  const persos = scenes.flatMap(s => [...(s.type === 'scene3d' ? s.acteurs || [] : []), ...(s.type === 'coupe3d' ? (s.parties || []).filter(p => p.geste) : [])]);
  const foot = scenes.some(s => s.type === 'foot3d'), foule = scenes.some(s => s.type === 'scene3d' && s.foule);
  const croq = rendu === 'croquis', corps = croq ? persos : persos.filter(p => p.rayons_x);   // les mannequins ne servent plus qu'aux rayons X et au croquis
  const gestes = [...corps.map(p => GESTES[p.geste] ? p.geste : 'debout'), ...(foot && croq ? ['debout', 'court', 'sprint', 'garde', 'danse'] : []), ...(foule && croq ? ['debout', 'marche'] : [])];
  const [modeles, PAYS, bat, hdr] = await Promise.all([
    gestes.length ? chargerModeles(gestes, corps.some(p => p.femme)) : null,
    scenes.some(s => s.type === 'carte3d') ? fetch('/assets/geo/pays.json').then(r => r.json()) : null,
    scenes.some(s => s.type === 'duel3d') ? import('./baton.js') : null,
    croq ? null : chargerCiel(),
  ]);
  const W3 = creerMonde({ hdr, S, L: W, H: K, rendu, modeles, icones: ico, echelle: P.echelle3d || window.ECHELLE_3D || 1 });
  const { M: MM, G: GG, boite, tube, boule, tour, tourne, barre, poser, plan, mat, lueur, toile, objet, mannequin, acteur, cadrer, projeter } = W3;

  /* ---------- L'image et ce qui s'écrit dessus ---------- */
  const image = d => !!d && d !== 'studio';
  const ombre = 'text-shadow:0 0 22px #000a,0 3px 10px #0009;color:#fff;';
  /** Une scène plein cadre : la toile, la couche des étiquettes, le titre en haut. */
  const cadreHtml = (d, img, extra = '') => `<div style="position:absolute;left:${-M - 40}px;top:${-HAUT - 40}px;width:${W}px;height:${K}px;overflow:hidden"><canvas width="${Math.round(W * W3.echelle)}" height="${Math.round(K * W3.echelle)}" style="position:absolute;left:0;top:0;width:100%;height:100%"></canvas><div class="etq" style="position:absolute;inset:0"></div>${extra}</div>${d.texte ? `<div class="t3" style="position:absolute;left:0;right:0;top:${vertical ? 10 : -HAUT * .35}px;${img ? ombre : ''}">${titre(d.texte, { max: vertical ? 104 : 88, h: HU * (vertical ? .2 : .24), align: 'center' })}</div>` : ''}${mesuresHtml(d)}`;
  /** Des chiffres posés en bas de l'image (allure, pouls, prix…), qui se comptent. */
  const mesuresHtml = d => d.type === 'scene3d' && d.donnees?.length ? `<div class="mes" style="position:absolute;left:0;right:0;bottom:${vertical ? 40 : 10}px;display:flex;gap:26px;justify-content:center;flex-wrap:wrap">${d.donnees.map(x => `<div class="me" style="background:${S.fond};color:${S.encre};border-radius:${Math.min(S.rayon, 30)}px;padding:20px 34px;text-align:center;box-shadow:0 12px 34px #0004;min-width:${LU * .28}px"><div class="ti ac" style="font-size:${Math.round(80 * G)}px;white-space:nowrap"></div><div style="font-size:${Math.round(38 * G)}px;line-height:1.15;margin-top:4px">${esc(x.nom)}</div></div>`).join('')}</div>` : '';
  const majMesures = (r, d, at, l) => r.querySelectorAll('.me').forEach((n, i) => { const x = d.donnees[i], u = l - at[i], k = sortie(u / .9); n.style.opacity = borne(u / .15); n.style.transform = `translateY(${(1 - sortie(u / .5)) * 60}px)`; n.firstElementChild.textContent = nombre(x.valeur * k, decimales(x.valeur)) + (d.unite || x.unite ? '\u202f' + (x.unite || d.unite) : ''); });

  /** Les étiquettes : un nom, un trait, un point ; elles suivent leur sujet et ne se recouvrent pas. */
  function etiquettes(r, liste, haut) {
    const c = r.querySelector('.etq'), T = Math.round((vertical ? 44 : 38) * G);
    c.innerHTML = `<svg width="${W}" height="${K}" style="position:absolute;left:0;top:0">${liste.map(() => `<line stroke="${S.encre}" stroke-width="4"/><circle r="10" fill="${S.accent}" stroke="#fff" stroke-width="3"/>`).join('')}</svg>` + liste.map(e => `<div style="position:absolute;left:0;top:0;max-width:${LU * .62}px;background:${S.fond};color:${S.encre};padding:12px 26px;border-radius:${Math.min(S.rayon, 22)}px;box-shadow:0 10px 26px #0005;text-align:center"><div style="font:${T}px/1.1 Titre,sans-serif;white-space:nowrap">${esc(e.nom)}</div>${e.sous ? `<div class="so" style="font:${Math.round(T * .78)}px/1.2 Corps,sans-serif;margin-top:2px">${esc(e.sous)}</div>` : ''}</div>`).join('');
    const bo = [...c.querySelectorAll(':scope > div')], li = c.querySelectorAll('line'), ci = c.querySelectorAll('circle'), dim = bo.map(b => [b.offsetWidth, b.offsetHeight]), t3 = r.querySelector('.t3'), rr = r.getBoundingClientRect(), bas = t3 && rr.height ? (t3.getBoundingClientRect().bottom - rr.top) * (r.offsetHeight / rr.height) + 26 : 0, HMIN = Math.max(bas, haut ?? 40 + HAUT * (vertical ? .75 : .4));   // jamais sur le titre
    return (l, points, at) => {
      const pris = [];
      liste.forEach((e, i) => {
        const k = sortie((l - at[i]) / .5), [px, py, dev] = projeter(points[i]), x = px * W, y = py * K, [w, h] = dim[i], vu = dev && k > 0 && px > -.05 && px < 1.05 && py > -.05 && py < 1.05;
        for (const n of [bo[i], li[i], ci[i]]) n.style.opacity = vu ? borne((l - at[i]) / .15) : 0; if (!vu) return;
        let bx = borne(x - w / 2, 40 + M * .4, W - 40 - M * .4 - w), by = Math.max(HMIN, y - h - (vertical ? 74 : 54));
        for (let n = 0; n < 4; n++) { const q = pris.find(z => bx < z[0] + z[2] + 10 && bx + w + 10 > z[0] && by < z[1] + z[3] + 10 && by + h + 10 > z[1]); if (!q) break; by = q[1] - h - 14 >= HMIN ? q[1] - h - 14 : q[1] + q[3] + 14; }
        pris.push([bx, by, w, h]); bo[i].style.transform = `translate(${bx}px,${by}px) scale(${mix(.6, 1, ressort((l - at[i]) / .6))})`;
        li[i].setAttribute('x1', x); li[i].setAttribute('y1', y); li[i].setAttribute('x2', borne(x, bx + 20, bx + w - 20)); li[i].setAttribute('y2', y > by + h ? by + h : by); li[i].style.opacity *= by + h < y || by > y ? 1 : 0; ci[i].setAttribute('cx', x); ci[i].setAttribute('cy', y);
      });
    };
  }
  const fond = (r, monde) => { const c = r.querySelector('canvas'); if (monde.ciel) c.style.background = `linear-gradient(${monde.ciel[0]},${monde.ciel[1]} 62%)`; return c.getContext('2d'); };
  /** Où commence et où finit la caméra, selon le cadre demandé. p va de 0 à 1 pendant la scène. */
  const CADRES = {
    large: p => ({ az: mix(-16, -6, p), el: 9, m: 1.3 }), moyen: p => ({ az: mix(12, 4, p), el: 6, m: mix(1.14, 1.04, p) }), gros: p => ({ az: mix(20, 10, p), el: 3, m: 1.05, buste: 1 }),
    orbite: p => ({ az: mix(-48, 42, p), el: 12, m: 1.24 }), plongee: p => ({ az: mix(-22, -8, p), el: 46, m: 1.25 }), contre_plongee: p => ({ az: mix(26, 14, p), el: -7, m: 1.16 }),
    travelling: p => ({ az: 0, el: 7, m: 1.12, dx: mix(-.22, .22, p) }), avance: p => ({ az: mix(-14, 0, p), el: 8, m: mix(1.65, 1, doux(p)) }), recule: p => ({ az: mix(6, -8, p), el: 9, m: mix(1, 1.6, doux(p)) }), suit: p => ({ az: mix(30, 16, p), el: 7, m: 1.15 }),
  };
  const AU_SOL = new Set(['table', 'chaise', 'lit', 'bureau', 'caisse', 'rocher', 'sac', 'feu', 'velo', 'mur']);
  const GROS = new Set(['voiture', 'camion', 'bus', 'train', 'bateau', 'avion', 'fusee', 'sous_marin', 'maison', 'immeuble', 'tour', 'usine', 'pont', 'arbre', 'antenne', 'tente']);

  const TYPES = {
    /* Un plan 3D : des personnages qui font un geste, des objets, un décor, une caméra. */
    scene3d: d => ({
      html: cadreHtml(d, image(d.decor)), surImage: image(d.decor),
      prepare(deb, fin) {
        const dur = fin - deb, r = this.m = W3.scene(d.decor, d.moment), it = this.it = [], ligne = [], A = d.acteurs || [], O = d.objets || [];
        const act = A.map((a, i) => ({ d: a, o: acteur({ ...a, geste: GESTES[a.geste] ? a.geste : 'debout', ...(a.geste === 'dort' && !a.vers ? { vers: 'droite' } : {}) }), perso: 1 })), obj = O.map(x => ({ d: x, o: objet(x) }));
        // Un petit objet à côté d'une personne se verrait à peine : on le monte sur un socle.
        for (const b of obj) if (A.length && b.o.h < 1 && !GROS.has(b.d.type) && !AU_SOL.has(b.d.type)) { const s = image(d.decor) ? boite(.7, .85, .7, '#b98a56', 0, .425) : tube(.42, .42, .85, S.doux, 0, .425); b.o.g.children.forEach(c => { c.position.y += .85; }); const k = borne(.7 / b.o.h, 1, 1.7); b.o.g.children[0].scale.multiplyScalar(k); b.socle = 1; const f = b.o.maj; b.o.maj = t => { f(t); b.o.g.children[0].position.y = Math.max(b.o.g.children[0].position.y, 0) + (b.o.g.children[0].position.y < .85 ? .85 : 0); }; b.o.g.add(s); b.o.h = b.o.h * k + .85; b.o.l = Math.max(b.o.l * k, .84); }
        const derriere = obj.filter(b => A.length && GROS.has(b.d.type)), assis = act.some(a => /assis/.test(a.d.geste)), devant = obj.filter(b => assis && /^(table|bureau)$/.test(b.d.type)), rang = obj.filter(b => !derriere.includes(b) && !devant.includes(b));
        for (let i = 0; i < Math.max(act.length, rang.length); i++) { if (act[i]) ligne.push(act[i]); if (rang[i]) ligne.push(rang[i]); }
        const ec = vertical ? .32 : .6, lt = ligne.reduce((s, b) => s + b.o.l + ec, -ec); let x = -lt / 2, prof = 0;
        for (const b of ligne) { b.x = x + b.o.l / 2; b.z = 0; x += b.o.l + ec; prof = Math.max(prof, b.o.p); }
        for (let i = 1; i < ligne.length; i++) for (let k = 0; k < i; k++) {
          const a = ligne[k], b = ligne[i], v = (b.o.va || 0) - (a.o.va || 0), min = (a.o.l + b.o.l) / 2, d0 = b.x - a.x;
          if (v && Math.min(d0 - Math.abs(v) * (dur / 2 + .3)) < min && Math.abs(a.z - b.z) < .9) { b.z = a.z - (a.o.p + b.o.p) / 2 - .35; k = -1; }
        }
        for (const b of devant) { b.x = 0; b.z = .85; b.o.g.rotation.y = Math.PI; } let bx = 0; for (const b of derriere) { b.x = bx; b.z = -b.o.p / 2 - 1.3; bx += b.o.l + 1; } for (const b of derriere) b.x -= (bx - (derriere.at(-1).o.l + 1)) / 2;
        // Un avion seul à l'image vole ; posé dans l'herbe, il raconterait autre chose.
        const vol = this.vol = !A.length && O.every(x => x.type === 'avion') && d.decor && d.decor !== 'studio' ? 4.2 : 0;
        it.push(...ligne, ...devant, ...derriere); for (const b of it) { b.va = b.o.va || 0; b.o.g.position.set(b.x, 0, b.z); r.s.add(b.o.g); }
        const mv = it.filter(b => b.va); this.va = mv.length ? mv.reduce((s, b) => s + b.va, 0) / mv.length : 0; this.fixe = ligne.some(b => !b.va); this.dur = dur;
        // Des passants, loin derrière, jamais dans le cadre du sujet.
        if (d.foule) { const al = alea(17), n = Math.min(d.foule, 10), recul = 2.6 + Math.max(prof / 2, ...derriere.map(b => 1.3 + b.o.p)); for (let i = 0; i < n; i++) { const g = i % 3 ? 'marche' : 'debout', p = acteur({ geste: g, vers: i % 2 ? 'droite' : 'gauche', couleur: ['#7d8794', '#a58f78', '#5f7a86', '#8c6f7d'][i % 4] }); const b = { d: {}, o: p, va: (p.va || 0) * .7, x: -7 + 14 * (i + al() * .4) / n, z: -recul - (g === 'debout' ? 2 : i % 2 ? 0 : 1), fd: 1 }; p.g.position.set(b.x, 0, b.z); r.s.add(p.g); it.push(b); } }
        const hb = Math.max(...ligne.map(b => b.o.h), derriere.length ? Math.min(4.2, Math.max(...derriere.map(b => b.o.h)) * .8) : 0, .5), lb = Math.max(lt, derriere.length ? Math.min(vertical ? 5.6 : 10, derriere.reduce((s, b) => s + b.o.l + .6, 0) * (vertical ? .8 : 1)) : 0);
        this.boite = { l: Math.max(lb, act.length ? 1.5 : lb * 1.25), h: hb * (act.length ? 1.08 : 1.2), y: hb / 2 + vol, prof };
        const noms = it.filter(b => b.d.nom); this.noms = noms; this.at = instants(noms.map(b => b.d), deb, fin, noms.map(b => b.d.nom), .4); this.am = instants(d.donnees || [], deb, fin, (d.donnees || []).map(x => `${x.nom} ${Math.trunc(x.valeur)}`), .5);
        this.ctx = fond(this.racine, r); this.etq = etiquettes(this.racine, noms.map(b => b.d), d.texte ? 40 + HAUT + HU * .16 : undefined);
      },
      anime(r, l, dur) {
        const p = borne(l / (dur + .5)), sol = this.m.y || 0, vx = this.va * (l - dur / 2); r.querySelector('.t3') && monter(r.querySelector('.t3'), l, .15);
        for (const b of this.it) { b.o.g.position.x = b.x + b.va * (l - dur / 2); b.o.g.position.y = this.vol ? this.vol + Math.sin(l * 1.3) * .12 : typeof sol === 'function' ? sol(l) : 0; b.o.maj(l + 3, l); }
        this.m.maj.forEach(f => f(l + 2, vx)); const q = (CADRES[d.cadre] || CADRES[this.va && !this.fixe ? 'suit' : 'large'])(p), B = this.boite, sujet = this.it[0], cx = this.va ? (this.fixe ? vx * .5 : vx) : 0;
        const nom = this.noms.length, dec = (d.texte ? -.05 : 0) + (!vertical && nom ? -.055 : P.sous_titres === false && !d.donnees ? 0 : .035) + (d.donnees ? .06 : 0);
        const c = q.buste && sujet?.perso ? { c: V(sujet.o.g.position.x, sujet.o.h * .8, sujet.z), l: .95, h: sujet.o.h * .52 } : { c: V(cx + (q.dx || 0) * B.l, B.y, 0), l: B.l, h: B.h };
        this.m.eclaire(V(c.c.x, .8 + this.vol, 0), Math.max(2.4, B.l * .8, B.h * .8)); cadrer(c, q.az, q.el, q.m * (nom ? (vertical ? 1.1 : q.buste ? 1.2 : 1.24) : 1), dec);
        W3.rendre(this.m.s, this.ctx); this.etq(l, this.noms.map(b => b.o.g.position.clone().add(V(0, b.o.h * (b.perso ? 1.02 : 1) + .06, 0))), this.at); majMesures(r, d, this.am, l);
      },
    }),

    /* Une vue en coupe : des pièces ouvertes, la caméra entre dans chacune quand la voix la nomme. */
    coupe3d: d => {
      const genre = d.genre || 'immeuble', debout = /immeuble|sous_sol/.test(genre), mer = /sous_marin|bateau/.test(genre);
      return {
        html: cadreHtml(d, true), surImage: true,
        prepare(deb, fin) {
          const pt = d.parties, n = pt.length, w = 4, h = 2.7, p = 2.6, co = debout && !vertical && n > 3 ? 2 : debout ? 1 : Math.max(...[0, 1, -1].map(e => pt.filter(x => Math.sign(x.etage || 0) === e).length)), li = debout ? Math.ceil(n / co) : 1, g = GG(), rang = {};
          const r = this.m = W3.scene(genre === 'sous_sol' || mer || genre === 'avion' ? s => { s.ciel = genre === 'sous_marin' ? ['#1b6d9c', '#062a44'] : ['#6db9ea', '#e4f3fb']; } : 'ville', d.moment || 'jour'); r.s.fog = null;
          const coque = { sous_marin: '#5b6672', avion: '#dbe1e8', train: '#dfe3e8', bateau: S.accent, immeuble: '#c9b9a4', sous_sol: '#7a5a40' }[genre] || '#c9b9a4', murs = [S.doux, '#e9dcc6', '#cfdcdf', '#e6cfc4', '#d6dcc4', '#d9d0e2'];
          const Y0 = genre === 'immeuble' ? 0 : genre === 'sous_sol' ? -li * (h + .25) - .5 : mer || genre === 'avion' ? 1.4 : .9;
          // Véhicule à étages : 1 = au-dessus du plafond, -1 = sous le plancher (pièces plus basses).
          const et = x => debout ? 0 : Math.sign(x.etage || 0), hb = 1.95, nb = e => pt.filter(x => et(x) === e).length, bas = nb(-1) ? hb + .25 : 0, haut = nb(1) ? hb + .25 : 0;
          this.salles = pt.map((x, i) => {
            const e = et(x), c = debout ? i % co : (rang[e] = (rang[e] ?? -1) + 1), l = Math.floor(i / co), X = (c - (co - 1) / 2) * (w + .2), hp = e ? hb : h, Y = Y0 + (debout ? (li - 1 - l) * (h + .25) : e < 0 ? 0 : bas + (e ? h + .25 : 0)); return piece(x, i, X, Y, hp);
          });
          function piece(x, i, X, Y, h) {
            const s = GG(boite(w, .12, p, '#8a6a4c', 0, .06, 0, .01), boite(w, h, .12, murs[i % murs.length], 0, h / 2, -p / 2, .01), boite(.12, h, p, murs[i % murs.length], -w / 2, h / 2, 0, .01), boite(.12, h, p, murs[i % murs.length], w / 2, h / 2, 0, .01), boite(w, .12, p, coque, 0, h, 0, .01));
            const lum = new THREE.PointLight('#ffe2b0', 9, 6, 1.5); lum.position.set(0, h - .4, .4); s.add(lum); s.position.set(X, Y, 0); g.add(s); const a = x.geste && acteur({ ...x, geste: GESTES[x.geste] ? x.geste : 'debout', ...(x.geste === 'dort' ? { vers: 'droite' } : {}) }), ob = x.objet && objet(typeof x.objet === 'string' ? { type: x.objet } : x.objet);
            if (a) { a.g.position.set(ob ? -.85 : 0, .12, .1); s.add(a.g); } if (ob) { const k = Math.min(1, 1.9 / ob.h, 2 / ob.l); ob.g.scale.setScalar(k); ob.g.position.set(a ? .95 : 0, .12, -.25); s.add(ob.g); }
            return { x: X, y: Y, h, a, ob, l: vertical && !(a && ob) ? 2.5 : w };
          }
          const LT = co * (w + .2), HT = li * (h + .25) + bas + haut, hc = HT - .25;
          if (!debout) for (const [e, y, k] of [[-1, Y0, hb], [0, Y0 + bas, h], [1, Y0 + bas + h + .25, hb]]) if (nb(e) || !e) for (let c = nb(e); c < co; c++) { const X = (c - (co - 1) / 2) * (w + .2); g.add(boite(w + .2, k + .25, p, coque, X, y + k / 2, 0, .02)); if (e >= 0) for (let q = 0; q < 4; q++) g.add(boite(.42, .56, .06, '#27415c', X + (q - 1.5) * .92, y + k / 2 + .1, p / 2 + .01, .16)); else g.add(boite(w + .2, .3, .05, S.accent, X, y + k * .7, p / 2 + .01, .01)); }
          if (genre === 'immeuble') g.add(boite(LT + .5, .3, p + .4, coque, 0, HT + .12), ...[-1, 1].map(s => boite(.25, HT + .1, p + .2, coque, s * (LT / 2 + .1), HT / 2)));
          else if (genre === 'sous_sol') { g.add(boite(60, .5, 8, '#6fa356', 0, -.25, -2.2, .02), boite(60, HT + 6, 1, '#6b4c34', 0, -HT / 2 - 3.5, -p / 2 - .7, .02), ...[-1, 1].map(s => boite(28, HT + 6, p + .2, '#7a5a40', s * (LT / 2 + 14.1), -HT / 2 - 3.5, 0, .02)), boite(LT + .2, 5, p + .2, '#7a5a40', 0, Y0 - 2.55, 0, .02), poser(W3.OBJETS.maison(), LT * .2, 0, -1.4, .9), poser(W3.OBJETS.arbre(), -LT / 2 - 1.6, 0, -1.2, 1.3)); }
          else {
            const Yc = Y0 + hc / 2; g.add(boite(LT + .3, .22, p + .3, coque, 0, Y0 - .08), boite(LT + .3, .22, p + .3, coque, 0, Y0 + hc + .1));
            const nez = (s, l, c) => { const m = MM(new THREE.SphereGeometry(hc / 2 + .2, 24, 20, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), c || coque, s * (LT / 2 + .05), Yc); m.scale.x = l * h / hc; m.scale.z = Math.min(1, h / hc * 1.1); return GG(m, boite(.16, hc + .42, p + .3, c || coque, s * (LT / 2 + .1), Yc)); };
            if (genre === 'sous_marin') g.add(nez(-1, 1.3), nez(1, 1.1), boite(2.2, 1.3, 1.2, coque, 0, Y0 + hc + .8, 0, .3), tube(.07, .07, 1.2, '#2a2d33', .4, Y0 + hc + 2), tourne(MM(new THREE.TorusGeometry(.8, .12, 10, 28), '#e8b330', LT / 2 + 2, Yc), 0, Math.PI / 2, 0));
            if (genre === 'avion') g.add(nez(1, 1.5), nez(-1, 2.6), boite(2.6, .16, 9, '#c9cfd6', 0, Y0 + bas - .1, -5.2, .05), tourne(boite(1.6, 3, .2, S.accent, -LT / 2 - 2, Y0 + hc + 1.1, 0, .05), 0, 0, .35));
            if (genre === 'train') g.add(boite(60, .1, 3, '#5d5148', 0, .05), ...pt.flatMap((_, i) => [-1.2, 1.2].map(s => { const q = tourne(tube(.42, .42, .25, '#33373f'), Math.PI / 2); q.position.set((i - (n - 1) / 2) * (w + .2) + s, .45, p / 2 - .2); return q; })));
            if (genre === 'bateau') g.add(tourne(MM(new THREE.CylinderGeometry(LT / 2 + 1.6, LT / 2 - .6, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .24), coque, 0, Y0 - 1.05), 0), tube(.45, .5, 1.8, '#1d1e22', -.8, Y0 + hc + 1.1));
          }
          if (genre === 'bateau') r.s.add(plan(200, 80, mat('#2c7fa8'), .35)); if (genre === 'avion') { const al = alea(3); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const b = boule(1.2 + al(), '#ffffff', -22 + i * 5.5 + j * 1.3, -2 - al() * 3, -9 - al() * 6); b.castShadow = false; r.s.add(b); } }
          r.s.add(g); this.g = g; this.tout = { c: V(0, Y0 + HT / 2 + (genre === 'sous_sol' ? .9 : .3), 0), l: LT + (debout ? 1 : 4), h: HT + (genre === 'sous_sol' ? 4 : 1.6) }; if (!debout) this.tout = { c: V(0, Y0 + hc / 2 + .3, 0), l: Math.min(LT + 4, vertical ? (bas || haut ? 13.5 : 9) : 99), h: hc + 2 };
          this.at = instants(pt, deb, fin, pt.map(x => x.nom), .9); this.at[0] = Math.max(this.at[0], .7); this.ctx = fond(this.racine, r); this.etq = etiquettes(this.racine, pt, d.texte ? 40 + HAUT + HU * .16 : undefined); this.dim = { w, h };
        },
        anime(r, l, dur) {
          r.querySelector('.t3') && monter(r.querySelector('.t3'), l, .15); if (mer || genre === 'avion') this.g.position.y = Math.sin(l * 1.1) * .1; let c = { ...this.tout, c: this.tout.c.clone() }, m = mix(1.16, 1.02, borne(l / this.at[0])), az = -9; for (let i = 0; i < this.at.length; i++) { const k = doux((l - this.at[i] + .45) / .95), s = this.salles[i]; if (k <= 0) continue; c = { c: c.c.clone().lerp(V(s.x, s.y + s.h / 2, 0), k), l: mix(c.l, s.l, k), h: mix(c.h, s.h, k) }; az = mix(az, i % 2 ? 7 : -7, k); m = mix(m, 1.16, k); }
          const fi = doux((l - dur + 1.1) / 1); if (fi > 0 && dur - this.at.at(-1) > 2.6) c = { c: c.c.lerp(this.tout.c, fi), l: mix(c.l, this.tout.l, fi), h: mix(c.h, this.tout.h, fi) };
          for (const s of this.salles) { s.a?.maj(l + 2, l); s.ob?.maj(l); } this.m.maj.forEach(f => f(l, 0)); this.m.eclaire(c.c.clone(), Math.max(4, c.l * .7)); cadrer(c, az, genre === 'sous_sol' ? 2 : 5, m, .03); W3.rendre(this.m.s, this.ctx);
          this.etq(l, this.salles.map(s => V(s.x, s.y + s.h - .25, 1.2)), this.at.map((a, i) => a + (i ? .15 : 0)));
        },
        sons: null,
      };
    },

    /* Deux ou trois couloirs : le même travail, chacun sa méthode, des compteurs qui montent. */
    duel3d: d => {
      const C = d.couloirs, n = C.length, zl = vertical ? W : Math.floor(W / n), zh = vertical ? Math.floor(K / n) : K, sombre = !S.clair, T = Math.round((vertical ? 62 : 54) * G);
      const max = Math.max(...C.map(c => c.valeur ?? 100)) || 1, zone = i => vertical ? [0, i * zh] : [i * zl, 0];
      const extra = C.map((c, i) => { const [x, y] = zone(i), hy = vertical ? (i ? 34 : HAUT * .75) : HAUT * .7; return `<div style="position:absolute;left:${x}px;top:${y}px;width:${zl}px;height:${zh}px;${i ? `border-${vertical ? 'top' : 'left'}:8px solid ${S.encre}` : ''}"><div style="position:absolute;left:${40 + M * .6}px;right:${40 + M * .6}px;top:${hy}px;display:flex;justify-content:space-between;align-items:baseline;gap:24px"><div class="ti" style="font-size:${T}px">${esc(c.nom)}</div><div class="cpt ti ac" style="font-size:${Math.round(T * 1.35)}px;white-space:nowrap;font-variant-numeric:tabular-nums"></div></div></div>`; }).join('') + (d.texte ? `<div class="fi" style="position:absolute;left:0;top:0;width:100%;height:100%;background:${S.fond}f0;display:grid;place-items:center;opacity:0"><div style="width:${LU}px">${titre(d.texte, { max: 170, h: HU * .5, align: 'center' })}</div></div>` : '');
      return {
        html: cadreHtml({ type: 'duel3d' }, false, extra), plein: true,
        prepare(deb, fin) {
          this.dur = fin - deb; this.ctx = this.racine.querySelector('canvas').getContext('2d'); const corps1 = new THREE.MeshStandardMaterial({ color: sombre ? '#f2f2ef' : '#141416', roughness: .3, metalness: .1 }), tete1 = new THREE.MeshStandardMaterial({ color: sombre ? S.accent : '#ececea', roughness: .3 });
          this.c = C.map((c) => {
            const m = W3.scene('studio'), b = croq ? bat.baton() : W3.batonBloc({ haut: c.methode === 'malin' ? S.accent : c.methode === 'force' ? '#8d99a8' : '#b9a58c' }, this.n = (this.n ?? -1) + 1); if (croq) b.root.traverse(x => { if (x.isMesh && x.material.side !== THREE.BackSide) x.material = x.geometry.type === 'SphereGeometry' && x.geometry.parameters.radius === .3 ? tete1 : corps1; }); m.s.add(b.root);
            const neutre = sombre ? '#6b717d' : '#8f908c', fort = S.accent, o = {}, g = GG(); m.s.add(g);
            if (d.tache === 'escalier') { for (let i = 0; i < 14; i++) g.add(boite(.62, .3 * (i + 1), 1.6, neutre, -3.7 + i * .6, .15 * (i + 1), 0, .02)); g.add(poser(W3.OBJETS.drapeau(fort), 4.5, 4.2, 0, .7)); if (c.methode === 'malin') { o.nacelle = GG(boite(1.3, .14, 1.4, fort), ...[-.6, .6].map(x => tube(.03, .03, 1.1, fort, x, .55, -.6))); g.add(o.nacelle); } }
            else if (d.tache === 'briques') { o.br = Array.from({ length: 40 }, (_, i) => { const q = boite(.62, .28, .4, i % 3 ? '#b75b45' : fort, 1 + (i % 4) * .65 + (Math.floor(i / 4) % 2 ? .16 : -.16), .15 + Math.floor(i / 4) * .3, 0, .02); g.add(q); return q; }); o.main = boite(.62, .28, .4, fort, 0, 0, 0, .02); g.add(o.main); }
            else if (d.tache === 'marteau') { o.roc = poser(W3.OBJETS.rocher(neutre), 1.5, 0, 0, 1.35); o.or = GG(...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4; return boule(.13, '#e8b330', 1.5 + Math.cos(a) * (.5 + i * .035), .13 + (i % 4) * .16, Math.sin(a) * .5 + .3, { metalness: .8, roughness: .25 }); })); o.outil = GG(tube(.035, .035, 1, '#9b6a43', 0, -.35), boite(.42, .2, .2, c.methode === 'malin' ? fort : '#5b5d63', 0, -.85)); b.main.add(o.outil); g.add(o.roc, o.or); }
            else if (d.tache === 'court') { g.add(boite(11, .04, 1.7, neutre, 0, .02), ...Array.from({ length: 10 }, (_, i) => boite(.5, .05, .08, S.fond, -5 + i * 1.1, .03, 0, .01)), poser(W3.OBJETS.drapeau(fort), 3.8, 0, -.7, .8)); if (c.methode === 'malin') { o.velo = poser(W3.OBJETS.velo(fort), 0, 0, 0, 1.5); g.add(o.velo); } }
            else { o.cube = c.methode === 'malin' ? GG(boite(1.25, 1.25, 1.25, neutre, 0, .95), boite(1.5, .1, 1.3, fort, 0, .28), ...[-.55, .55].flatMap(x => [-.5, .5].map(z => { const q = tourne(tube(.17, .17, .12, '#22252b'), Math.PI / 2); q.position.set(x, .17, z); return q; }))) : GG(boite(1.25, 1.25, 1.25, neutre, 0, .63)); g.add(o.cube, boite(.08, 2.2, 1.6, fort, 4, 1.1)); }
            return { m, b, o, c };
          });
        },
        anime(r, l, dur) {
          const PO = bat.POSES, q = r.querySelectorAll('.cpt'), fu = d.texte ? borne((l - dur + 2.1) / .35) : 0, u = borne(l / Math.max(1, dur - (d.texte ? 2.4 : .3))), ph = l * 1.25;
          this.c.forEach(({ m, b, o, c }, i) => {
            const part = (c.valeur ?? 100) / max, me = c.methode || 'force', k = part * (me === 'attend' ? doux((u - .72) / .28) : me === 'abandonne' ? Math.min(u, .45) / .45 : me === 'malin' ? sortie(u * 1.05) : u), actif = me === 'attend' ? u > .72 : me === 'abandonne' ? u < .45 : k < part * .995;
            q[i].textContent = nombre((c.valeur ?? 100) * k / part, decimales(c.valeur ?? 100)) + (d.unite ? '\u202f' + d.unite : ''); const pas = Math.sin(ph * (me === 'malin' ? 9 : 5)), marche = { pench: .1, epG: pas * .7, epD: -pas * .7, coG: .6, coD: .6, haG: -pas * .6, haD: pas * .6, geG: Math.max(0, pas) * .9, geD: Math.max(0, -pas) * .9 }, assis = { ...PO.assis, tete: me === 'abandonne' ? -.45 : 0 };
            let x = 0, y = 0, po, cible = V(0, 1.35, 0), lz = 8.8, hz = 3.6;
            if (d.tache === 'escalier') { const e = k * 13, a = Math.floor(e), f = e - a; x = -3.7 + e * .6; y = .3 * (a + 1 + (f > .55 ? doux((f - .55) / .45) : 0)); if (o.nacelle) { y = .3 * (e + 1) + .5; o.nacelle.position.set(x, y - .07, 0); po = PO.debout; } else po = actif ? { ...marche, pench: .22 } : { ...assis, assis: .3 }; cible = V(.5, 3.3, 0); hz = 8.6; lz = 11; }
            else if (d.tache === 'briques') { const nb = Math.floor(k * 40), cy = (ph * (me === 'malin' ? 1.7 : .8)) % 1; o.br.forEach((e, j) => { e.visible = j < nb; }); x = -.6; po = actif ? bat.cles([[0, PO.ramasse], [.4, PO.porte], [.75, PO.pose], [1, PO.ramasse]], cy) : assis; o.main.visible = actif && cy < .75; const hm = cy < .4 ? mix(.3, 1.3, cy / .4) : 1.3; o.main.position.set(x + .75, hm, .1); cible = V(.8, 1.5, 0); lz = 6; hz = 3.8; }
            else if (d.tache === 'marteau') { const cy = (ph * (me === 'malin' ? 1.6 : .9)) % 1, h = cy < .6 ? doux(cy / .6) : 1 - Math.pow((cy - .6) / .4, 2); x = .15; po = actif ? { pench: mix(.45, -.1, h), epG: mix(.9, 2.6, h), epD: mix(.9, 2.7, h), coG: .3, coD: .3, haG: .25, haD: -.3, geG: .2, geD: .1 } : assis; o.roc.scale.setScalar(1.35 * mix(1, .25, k)); o.or.children.forEach((e, j) => { e.visible = j < k * 26; }); o.outil.visible = actif; cible = V(.8, 1.4, 0); lz = 5.6; hz = 3.4; }
            else if (d.tache === 'court') { x = mix(-3.6, 3.4, k); if (o.velo) { o.velo.position.x = x; po = { ...PO.assis, assis: 1.45, pench: .35, epG: 1.15, epD: 1.15, coG: .1, coD: .1, haG: 1 + Math.sin(ph * 9) * .35, haD: 1 - Math.sin(ph * 9) * .35, geG: 1.2, geD: 1.2 }; x -= .28; } else po = actif ? { ...marche, pench: .25, coG: 1.3, coD: 1.3 } : assis; }
            else { x = mix(-3.5, 2.1, k); o.cube.position.x = me === 'attend' && !actif ? x + .2 : x + 1.35; if (me === 'attend' && !actif) { po = { ...PO.telephone, assis: 1.33 }; } else po = actif ? { ...marche, pench: me === 'malin' ? .2 : .5, epG: 1.35, epD: 1.45, coG: .15, coD: .15 } : k >= part * .99 && part > .98 ? PO.victoire : assis; }
            if (!actif && me !== 'abandonne' && me !== 'attend' && k >= part * .99) po = PO.victoire; if (po === assis && d.tache !== 'escalier') { po = { ...assis, assis: .3, haG: 1.75, haD: 1.7, geG: 1.9, geD: 1.85 }; }
            if (b.pose) b.pose(po, po === PO.victoire ? 'rire' : me === 'abandonne' && !actif ? 'triste' : me === 'attend' && !actif || me === 'malin' ? 'sourire' : 'effort', l); else bat.pose(b, po); b.root.position.set(x, y, 0); m.eclaire(V(cible.x, .6, 0), lz * .55); cadrer({ c: cible, l: lz, h: hz }, mix(-10, -2, u), 8, 1.04, vertical ? -.06 : .02, zl / zh); const e = W3.echelle, [zx, zy] = zone(i); W3.rendre(m.s, this.ctx, [zx, zy, zl, zh].map(v => Math.round(v * e)));
          });
          const f = r.querySelector('.fi'); if (f) { f.style.opacity = fu; monter(f, l - dur + 2, .1); }
        },
      };
    },

    /* Un produit filmé comme un bijou : lumière d'atelier, l'objet tourne, deux à quatre mots. */
    produit3d: d => {
      const nom = d.objet || 'flacon', seul = !!d.marque && !d.texte;
      return {
        html: cadreHtml({ type: 'produit3d' }, false) + (seul ? '' : d.texte ? `<div style="position:absolute;${vertical ? `left:0;right:0;top:10px` : `left:0;top:0;bottom:0;width:${LU * .44}px;display:flex;flex-direction:column;justify-content:center`}">${titre(d.texte, { max: vertical ? 150 : 130, l: vertical ? LU : LU * .44, h: HU * .5, align: vertical ? 'center' : 'left' })}${d.sous ? `<div class="pa" style="font-size:${Math.round(44 * G)}px;line-height:1.3;margin-top:24px;${vertical ? 'text-align:center' : ''}">${esc(d.sous)}</div>` : ''}</div>` : '') + (seul ? `<div class="lo ti" style="position:absolute;left:0;right:0;top:${HU * .4}px;text-align:center;font-size:${Math.round(170 * G)}px">${esc(d.marque)}</div>` : ''), plein: true,
        prepare() {
          this.ctx = this.racine.querySelector('canvas').getContext('2d'); if (seul) return; const r = this.m = W3.scene('studio'), c = d.couleur || S.accent; r.s.environmentIntensity = S.clair ? 1 : .35; r.cle.intensity *= S.clair ? .8 : .5;
          const rim = new THREE.SpotLight('#ffffff', S.clair ? 10 : 90, 14, .5, .7); rim.position.set(-3.2, 3.4, -3); const rim2 = new THREE.SpotLight(S.second, S.clair ? 6 : 60, 14, .5, .8); rim2.position.set(3.6, 1.6, -2.4); r.s.add(rim, rim.target, rim2, rim2.target); rim.target.position.y = rim2.target.position.y = 1;
          const un = () => (PRODUITS[nom] || (() => objet({ type: nom, couleur: d.couleur }).g))(c, d.marque), g = GG(un()), b = new THREE.Box3().setFromObject(g), t = b.getSize(V()), k = 2 / Math.max(t.x, t.y, t.z); g.children[0].scale.multiplyScalar(k); g.children[0].position.set(0, -((b.min.y + b.max.y) / 2) * k, 0); this.o = g; r.s.add(g); this.h = t.y * k;
          if (d.vue === 'nuee') { this.nuee = Array.from({ length: 9 }, (_, i) => { const q = GG(un()); q.children[0].scale.multiplyScalar(k * .5); const a = alea(i + 5); q.userData = [(a() - .5) * 7, .6 + a() * 3, -1.5 - a() * 3.5, a() * 6]; r.s.add(q); return q; }); }
          if (!S.clair) { const s = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshStandardMaterial({ color: S.doux, roughness: .22, metalness: .5 })); s.rotation.x = -Math.PI / 2; s.receiveShadow = true; r.s.add(s); r.flaque.visible = false; }
        },
        anime(r, l, dur) {
          monter(r, l, .25); const pa = r.querySelector('.pa'); if (pa) pa.style.opacity = sortie((l - .7) / .5); if (seul) { const n = r.querySelector('.lo'); n.style.opacity = borne(l / .4); n.style.letterSpacing = `${mix(.24, .02, sortie(l / 1.4))}em`; return; }
          const p = borne(l / dur), v = d.vue || 'tourne', fl = S.clair ? .25 + Math.sin(l * 1.3) * .06 : .02, y = this.h / 2 + fl; this.o.position.y = y; this.o.rotation.set(v === 'penche' ? .25 : 0, v === 'gros' ? mix(-.5, .3, p) : mix(-.9, 1.1, doux(p * .9 + .05)), v === 'penche' ? mix(-.35, .2, p) : S.clair ? Math.sin(l * .9) * .05 : 0);
          this.nuee?.forEach((q, i) => { const [x, h, z, a] = q.userData; q.position.set(x, h + Math.sin(l * .9 + i) * .15, z); q.rotation.set(a + l * .25, a + l * .3, 0); });
          this.m.eclaire(V(0, y, 0), 2); const dx = !vertical && d.texte ? -1.25 : 0, z = v === 'gros' ? mix(.5, .62, p) : v === 'dessus' ? 1.05 : mix(1.5, 1.22, doux(p)); cadrer({ c: V(dx, y + (v === 'gros' ? this.h * .16 : 0), 0), l: vertical ? 2.1 : 2.4, h: 2.2 }, v === 'gros' ? 12 : 0, v === 'dessus' ? mix(68, 46, p) : 7, z, vertical && d.texte ? -.06 : 0); W3.rendre(this.m.s, this.ctx);
        },
      };
    },

    /* Un podium ou des barres en relief : chaque colonne monte quand la voix la nomme. */
    podium3d: d => {
      const D = d.donnees, n = D.length, dec = Math.max(...D.map(x => decimales(x.valeur)));
      return {
        html: cadreHtml(d, false), surImage: true,
        prepare(deb, fin) {
          const r = this.m = W3.scene('studio'), max = Math.max(...D.map(x => x.valeur)) || 1, tri = [...D.keys()].sort((a, b) => D[b].valeur - D[a].valeur), ordre = n === 3 ? [tri[1], tri[0], tri[2]] : [...D.keys()], w = vertical ? Math.min(1.25, 4.6 / n) : 1.35, HM = vertical ? 3.6 : 3;
          this.c = D.map((x, i) => { const p = ordre.indexOf(i), h = Math.max(.25, x.valeur / max * HM), g = GG(boite(w * .86, 1, w * .86, i === tri[0] ? S.accent : i === tri[1] || n > 3 ? S.second : S.encre, 0, .5, 0, .05)); g.position.x = (p - (n - 1) / 2) * w * 1.12; r.s.add(g); return { g, h, x }; });
          if (n === 3) { this.co = poser(W3.OBJETS.trophee(), 0, 0, 0, .62); r.s.add(this.co); this.un = tri[0]; }
          this.at = instants(D, deb, fin, D.map(x => x.nom), .4); this.ctx = fond(this.racine, r); this.l = n * w * 1.12; this.hm = HM + (n === 3 ? .9 : 0); this.etq = etiquettes(this.racine, D.map(x => ({ nom: x.nom, sous: '\u00a0'.repeat(String(Math.round(x.valeur)).length + (d.unite || '').length + 4) })), d.texte ? 40 + HAUT + HU * .16 : undefined);
        },
        anime(r, l, dur) {
          r.querySelector('.t3') && monter(r.querySelector('.t3'), l, .1); const so = r.querySelectorAll('.so'); this.c.forEach((c, i) => { const k = ressort((l - this.at[i]) / 1), h = Math.max(.02, c.h * Math.max(0, k)); c.g.scale.y = h; c.g.visible = l > this.at[i]; so[i].textContent = nombre(c.x.valeur * sortie((l - this.at[i]) / 1), dec) + (d.unite ? '\u202f' + d.unite : ''); c.y = h; });
          if (this.co) { const c = this.c[this.un], u = l - this.at[this.un] - .5; this.co.visible = u > 0; this.co.scale.setScalar(.62 * Math.max(.01, ressort(u / .7))); this.co.position.set(c.g.position.x, c.y, 0); this.co.rotation.y = l * .9; }
          const p = borne(l / dur); this.m.eclaire(V(0, 1, 0), this.l * .7); cadrer({ c: V(0, this.hm / 2, 0), l: this.l, h: this.hm }, mix(-26, 14, doux(p)), 13, vertical ? 1.22 : d.texte ? 1.72 : 1.4, vertical ? (d.texte ? -.05 : .03) : d.texte ? -.1 : -.03); W3.rendre(this.m.s, this.ctx); this.etq(l, this.c.map((c, i) => V(c.g.position.x, c.y + (this.co && i === this.un ? 1 : .05), 0)), this.at);
        },
      };
    },

    foot3d: d => footballeurs(d), carte3d: d => carte(d),
  };

  /* ---------- Produits : une forme soignée par objet ---------- */
  const verre = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .06, metalness: 0, clearcoat: 1, transparent: true, opacity: .82, envMapIntensity: 1.3 }), laque = (c, m = 0) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .26, metalness: m, clearcoat: .8, clearcoatRoughness: .15, envMapIntensity: 1 }), metal = c => new THREE.MeshStandardMaterial({ color: c, roughness: .2, metalness: .95, envMapIntensity: 1.2 });
  const etiq = (t, l, h, z, y = 0, c = '#fff', cyl) => { if (!t) return null; const m = new THREE.MeshBasicMaterial({ map: W3.ecrit(t, c, null, 1024, Math.round(1024 * h / l)), transparent: true, toneMapped: false }), g = cyl ? new THREE.CylinderGeometry(z, z, h, 40, 1, true, -l / z / 2, l / z) : new THREE.PlaneGeometry(l, h), q = new THREE.Mesh(g, m); q.position.set(0, y, cyl ? 0 : z); return q; };
  const lisible = c => new THREE.Color(c).getHSL({}).l > .55 ? '#16171b' : '#ffffff';
  const PRODUITS = {
    flacon: (c, t) => GG(boite(1.3, 1.5, .5, verre(c), 0, .75, 0, .12), boite(1.14, 1.2, .36, laque(c), 0, .66, 0, .1), tube(.2, .2, .2, metal('#e5c06a'), 0, 1.6), boite(.52, .5, .42, laque('#16171b'), 0, 1.92, 0, .06), etiq(t, 1, .4, .262, .72, lisible(c))),
    canette: (c, t) => GG(tour([[0, 0], [.42, 0], [.5, .1], [.5, 1.62], [.42, 1.78], [.42, 1.82], [0, 1.8]], laque(c, .4)), tube(.4, .4, .03, metal('#d5d9df'), 0, 1.81), etiq(t, .9, .5, .505, .95, lisible(c), 1)),
    montre: c => GG(tourne(tube(.72, .72, .22, metal('#c9ccd2'), 0, 1), Math.PI / 2), tourne(tube(.62, .62, .235, laque('#0f1115'), 0, 1), Math.PI / 2), ...Array.from({ length: 12 }, (_, i) => { const q = boite(.035, i % 3 ? .08 : .15, .02, '#f4f4f2', Math.sin(i * 30 * RAD) * .52, 1 + Math.cos(i * 30 * RAD) * .52, .125, .005); q.rotation.z = -i * 30 * RAD; return q; }), tourne(boite(.045, .42, .02, '#ffffff', .12, 1.17, .135), 0, 0, -.6), tourne(boite(.045, .3, .02, c, -.12, 1.08, .14), 0, 0, .95), ...[-1, 1].map(s => boite(.62, .95, .12, laque(c), 0, 1 + s * 1.1, -.03, .05)), tourne(tube(.07, .07, .12, metal('#c9ccd2'), .78, 1), 0, 0, Math.PI / 2)),
    ecouteurs: c => GG(boite(1.3, .85, .5, laque(c), 0, .43, 0, .24), boite(1.32, .02, .51, '#00000055', 0, .56, 0, .005), ...[-1, 1].map(s => { const g = GG(boule(.2, laque('#ffffff'), 0, 0), tourne(M_capsule(.075, .42, '#ffffff'), 0, 0, s * .12), boule(.1, laque('#22252b'), -s * .13, .06, .1)); g.children[1].position.y = -.28; g.position.set(s * .38, 1.36, .05); return g; })),
    casque: c => GG(MM(new THREE.TorusGeometry(.8, .09, 14, 60, Math.PI), laque(c), 0, 1), ...[-1, 1].flatMap(s => [tourne(tube(.42, .42, .26, laque(c), s * .84, .86), 0, 0, Math.PI / 2), tourne(tube(.4, .34, .16, laque('#1b1d22'), s * .66, .86), 0, 0, s * Math.PI / 2), tourne(tube(.3, .3, .28, metal('#c9ccd2'), s * .85, .86), 0, 0, Math.PI / 2)])),
    tasse: (c, t) => GG(tour([[0, .03], [.4, .03], [.46, .1], [.5, 1], [.45, 1], [.41, .12], [0, .1]], laque(c)), tube(.44, .44, .02, '#4a2c1a', 0, .86), MM(new THREE.TorusGeometry(.26, .06, 12, 32, Math.PI * 1.1).rotateZ(-Math.PI * .55), laque(c), .5, .55), etiq(t, .8, .34, .5, .52, lisible(c), 1)),
    souris: c => { const g = MM(new THREE.SphereGeometry(.6, 40, 28), laque(c), 0, .3); g.scale.set(.72, .5, 1.15); return GG(g, boite(.07, .12, .24, laque('#22252b'), 0, .56, .32, .03), boite(.01, .02, .6, '#0006', 0, .585, .3, .002)); },
    tube: (c, t) => GG(tour([[0, .3], [.3, .3], [.34, .42], [.4, 1.7], [0, 1.95]], laque(c)), tube(.26, .28, .3, laque('#f4f4f2'), 0, .15), etiq(t, .56, .3, .385, 1.05, lisible(c), 1)),
    pot: (c, t) => GG(tube(.6, .56, .62, verre(c), 0, .31), tube(.62, .62, .3, laque('#f4f4f2'), 0, .78), tube(.63, .63, .05, metal('#e5c06a'), 0, .64), etiq(t, .8, .3, .6, .32, lisible(c), 1)),
    boite: (c, t) => GG(boite(1.2, 1.2, 1.2, laque(c), 0, .6, 0, .04), boite(1.24, .28, 1.24, laque(c), 0, 1.24, 0, .04), boite(.2, 1.42, 1.26, laque('#ffffff'), 0, .7, 0, .02), etiq(t, .9, .3, .632, .5, lisible(c))),
    chaussure: c => { const s = new THREE.Shape(); s.moveTo(-1, .2); s.lineTo(-1, 1); s.quadraticCurveTo(-.75, 1.1, -.45, 1); s.quadraticCurveTo(-.2, .72, .25, .62); s.quadraticCurveTo(.95, .52, 1.02, .2); s.closePath(); return GG(MM(new THREE.ExtrudeGeometry(s, { depth: .46, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 8, curveSegments: 20 }), laque(c), 0, 0, -.23), boite(2.3, .22, .74, laque('#f4f4f2'), 0, .1, 0, .1), ...[0, 1, 2, 3].map(i => tourne(boite(.05, .04, .4, '#ffffff', -.36 + i * .15, 1.03 - i * .085, 0, .01), 0, 0, -.5)), ...[-1, 1].map(z => tourne(boite(.7, .09, .02, '#ffffff', .05, .5, z * .36, .01), 0, 0, .35))); },
  };
  function M_capsule(r, l, c) { return MM(new THREE.CapsuleGeometry(r, l, 8, 20), laque(c)); }

  /* ---------- Football : un terrain aux vraies dimensions (105 × 68 m), l'attaque va vers la droite ---------- */
  function terrain(r) {
    const cr = W3.croquis, dess = cr, e = 16, vert = cr ? ['#ffffff', '#ffffff'] : ['#5f9c3c', '#4f8a33'], tr = cr ? '#111111' : '#ffffff';
    const t = toile(117 * e, 80 * e, x => {
      for (let i = 0; i < 20; i++) { x.fillStyle = vert[i % 2]; x.fillRect((6 + i * 5.25 - (i ? 0 : 6)) * e, 0, (i === 19 ? 12 : i ? 5.3 : 11.3) * e, 80 * e); }
      x.translate(6 * e, 6 * e); x.strokeStyle = tr; x.lineWidth = .14 * e; const R = (a, b, l, h) => x.strokeRect(a * e, b * e, l * e, h * e), C = (a, b, q, d1 = 0, f = 7) => { x.beginPath(); x.arc(a * e, b * e, q * e, d1, f); x.stroke(); };
      R(0, 0, 105, 68); R(0, 13.85, 16.5, 40.3); R(88.5, 13.85, 16.5, 40.3); R(0, 24.85, 5.5, 18.3); R(99.5, 24.85, 5.5, 18.3); x.beginPath(); x.moveTo(52.5 * e, 0); x.lineTo(52.5 * e, 68 * e); x.stroke(); C(52.5, 34, 9.15); C(11, 34, 9.15, -.93, .93); C(94, 34, 9.15, Math.PI - .93, Math.PI + .93); x.fillStyle = tr; for (const a of [11, 52.5, 94]) { x.beginPath(); x.arc(a * e, 34 * e, .25 * e, 0, 7); x.fill(); }
    });
    r.s.add(plan(117, 80, dess ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) : W3.pelouse(t))); if (dess) { const o2 = plan(117, 80, new THREE.ShadowMaterial({ opacity: .28 }), .01); r.s.add(o2); }
    r.s.add(plan(400, 400, dess ? new THREE.MeshBasicMaterial({ color: cr ? '#ffffff' : '#5b8f3a', toneMapped: false }) : mat('#3f7f40'), -.05));
    for (const s of [-1, 1]) { const g = GG(...[-3.66, 3.66].map(z => tube(.06, .06, 2.44, '#ffffff', 0, 1.22, z)), tourne(tube(.06, .06, 7.44, '#ffffff', 0, 2.44), Math.PI / 2)), p = []; for (let z = -3.66; z <= 3.67; z += .366) p.push(0, 2.44, z, 2, 2, z, 2, 2, z, 2, 0, z); for (let y = 0; y <= 2.01; y += .33) p.push(2, y, -3.66, 2, y, 3.66); for (const z of [-3.66, 3.66]) for (let i = 0; i < 6; i++) p.push(i * .4, 0, z, i * .4, 2.2, z, 0, i * .4, z, 2, i * .4, z); const q = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: cr ? '#999' : '#ffffff', transparent: true, opacity: .55 })); g.add(q); g.position.x = s * 52.5; g.scale.x = s; r.s.add(g); }
    if (!dess) {
      // Tribunes : des gradins en béton, des spectateurs un par un, des panneaux au bord du terrain, des projecteurs.
      const al = alea(6), hab = [S.accent, S.second, '#f1ede2', '#3d4a5e', '#c9a13b', '#8c2f3a'], pe = ['#eda98a', '#8a5534', '#e2a276', '#5f3b28'], d_ = new THREE.Object3D(), co = new THREE.Color();
      for (const [l, x, z, ry] of [[118, 0, -42, 0], [84, 64, 0, -Math.PI / 2], [84, -64, 0, Math.PI / 2]]) {
        const g = GG(), rg = 11, pl = Math.floor(l / .72), n = rg * pl, tr_ = new THREE.InstancedMesh(new RoundedBoxGeometry(.5, .62, .34, 2, .08), mat('#ffffff', { matiere: 'tissu' }), n), te = new THREE.InstancedMesh(new RoundedBoxGeometry(.4, .38, .38, 2, .1), mat('#ffffff', { matiere: null, roughness: .7 }), n), ch = new THREE.InstancedMesh(new RoundedBoxGeometry(.44, .16, .42, 2, .06), mat('#ffffff', { matiere: null, roughness: .8 }), n);
        for (let j = 0, i = 0; j < rg; j++) { g.add(boite(l, .6, 1, '#b9b4aa', 0, 1 + j * .6, -j, .02, { matiere: 'crepi' })); for (let k = 0; k < pl; k++, i++) { const X = (k - pl / 2) * .72 + (al() - .5) * .14, Y = 1.62 + j * .6 + (al() < .25 ? .16 : 0), vide = al() < .06 ? 0 : 1; const m = (q, y, c) => { d_.position.set(X, Y + y, -j - .05); d_.rotation.y = (al() - .5) * .4; d_.scale.setScalar(vide || .001); d_.updateMatrix(); q.setMatrixAt(i, d_.matrix); q.setColorAt(i, co.set(c)); }; m(tr_, 0, hab[Math.floor(al() * al() * 6)]); m(te, .5, pe[Math.floor(al() * 4)]); m(ch, .7, ['#241710', '#5a3620', '#15110f', '#c98b3a'][Math.floor(al() * 4)]); } }
        g.add(tr_, te, ch, boite(l, 1.3, .2, '#d9d4c8', 0, .65, .6, .02, { matiere: 'crepi' })); for (let k = 0; k < l / 7; k++) g.add(boite(6.9, .95, .12, [S.accent, '#f4f1e8', S.second][k % 3], (k - l / 14 + .5) * 7, .5, 4.2, .02, { matiere: null, roughness: .5 }));
        g.position.set(x, 0, z); g.rotation.y = ry; r.s.add(g);
      }
      for (const [x, z] of [[-60, -48], [60, -48]]) r.s.add(tube(.4, .6, 26, '#8d939c', x, 13, z, { metalness: .6, roughness: .4 }), boite(7, 4, .5, '#3a3f47', x, 27, z, .1), ...Array.from({ length: 12 }, (_, i) => boite(1.2, .9, .2, lueur('#fff8e6', 1.6), x - 2.5 + (i % 4) * 1.65, 25.7 + Math.floor(i / 4) * 1.25, z + .35, .1)));
    }
  }
  const lire = (p, t) => { if (t <= p[0][0]) return p[0].slice(1); for (let i = 0; i < p.length - 1; i++) if (t < p[i + 1][0]) { const [a, b] = [p[i], p[i + 1]], k = (t - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => mix(v, b[j + 1] ?? v, k)); } return p.at(-1).slice(1); };

  function footballeurs(d) {
    const nu3 = rendu === 'toon' || W3.croquis, E = d.equipes || [{}, {}], c1 = E[0]?.couleur || S.accent, c2 = E[1]?.couleur || (S.second === c1 ? '#ffffff' : S.second), but = d.actions?.at(-1)?.issue === 'but' || d.actions?.at(-1)?.geste === 'tir' && !d.actions.at(-1).issue;
    const bandeau = E[0]?.nom && !nu3 ? `<div class="sco ti" style="position:absolute;left:50%;top:${40 + (vertical ? HAUT * .62 : 34)}px;transform:translateX(-50%);display:flex;align-items:stretch;font-size:${Math.round((vertical ? 46 : 40) * G)}px;white-space:nowrap;border-radius:${Math.min(S.rayon, 18)}px;overflow:hidden;box-shadow:0 10px 30px #0006;color:#15161a;background:#fff"><i style="width:14px;background:${c1}"></i><span style="padding:14px 24px">${esc(E[0].nom)}</span>${d.score ? `<span class="pts" style="padding:14px 24px;background:#15161a;color:#fff"></span>` : ''}<span style="padding:14px 24px">${esc(E[1]?.nom || '')}</span><i style="width:14px;background:${c2}"></i>${d.minute ? `<span style="padding:14px 20px;background:${S.accent};color:${S.surAccent || S.fond}">${d.minute}′</span>` : ''}</div>` : '';
    return {
      html: cadreHtml({ ...d, type: 'foot3d' }, true, bandeau), surImage: !W3.croquis, plein: nu3,
      prepare(deb, fin) {
        const dur = fin - deb, r = this.m = W3.scene(q => { q.ciel = croq ? ['#ffffff', '#ffffff'] : ['#3d6fa8', '#cfe2f1']; terrain(q); }, 'jour'); r.s.fog = null;
        const peaux = ['#8d5a3b', '#c68b5e', '#5e3b28', '#e7b48a', '#a9714a'], tenue = (e, i, g) => { const c = g ? (e ? '#f2c230' : '#22c1a5') : e ? c2 : c1, b = E[e]?.short || (g ? '#22252b' : '#ffffff'), p = peaux[(i * 3 + e) % 5]; if (W3.croquis) { const k = e ? '#8f8f8f' : '#ffffff'; return { tete: '#ffffff', mains: '#ffffff', avant: '#ffffff', torse: k, bras: k, bassin: '#ffffff', cuisse: '#ffffff', mollet: k, pied: '#222222' }; } return { tete: p, mains: g ? '#f4f4f2' : p, avant: p, torse: c, bras: c, bassin: b, cuisse: b, mollet: c, pied: '#1b1c20' }; };
        const J = this.j = [], ajoute = (e, piste, o = {}) => { const te = tenue(e, J.length, o.gardien), m = croq ? mannequin({ geste: 'debout', tenue: te }) : W3.footballeurBloc({ maillot: te.torse, short: te.bassin, peau: te.tete, gardien: o.gardien, num: o.gardien ? 1 : [9, 10, 7, 4, 5, 8, 3, 11, 6, 2][J.length % 10] }, J.length), court = croq && m.clip('sprint'), jog = croq && m.clip('court'), j = { m, e, piste, ...o, court, jog }; m.g.traverse(x => { if (x.isMesh) x.castShadow = true; }); r.s.add(m.g); J.push(j); return j; };
        const suivre = (x, y) => t => [x(t), y(t)]; let bal;
        if (d.releve) { const rb = d.releve.ballon; bal = t => { const [x, y, h = 0] = lire(rb, t); return [x, y, h]; }; for (const q of d.releve.joueurs) ajoute(q.e === 1 ? 1 : 0, t => lire(q.p, t), { nom: q.nom, gardien: q.gardien }); this.t1 = 1e9; }
        else {
          // L'action : chacun reçoit le ballon à sa place, puis le donne au suivant ; la dernière touche finit au but.
          const A = d.actions, n = A.length, cible = i => A[i + 1] ? [A[i + 1].x, A[i + 1].y, 0] : A[i].geste === 'tir' ? A[i].issue === 'dehors' ? [107, 34 + (A[i].y > 34 ? -5.6 : 5.6), 1.6] : A[i].issue === 'arret' ? [103.6, 34 + (A[i].y > 34 ? -1.7 : 1.7), 1] : [106.2, 34 + (A[i].y > 34 ? -2.6 : 2.6), 1.5] : [Math.min(103, A[i].x + 9), A[i].y, 0];
          const VIT = { passe: 15, centre: 17, tir: 25, dribble: 6.5, course: 7 }, seg = A.map((a, i) => { const c = cible(i), l = Math.hypot(c[0] - a.x, c[1] - a.y); return { a, c, l, d: Math.max(.35, l / (VIT[a.geste] || 15)), tc: /dribble|course/.test(a.geste) ? 0 : .32 }; }), tot = seg.reduce((s, q) => s + q.d + q.tc, 0), f = borne((dur - 1.3) / tot, .5, 1.7);
          let t = .25; for (const q of seg) { q.t0 = t; q.td = t + q.tc * f; q.t1 = q.td + q.d * f; t = q.t1; } this.t1 = t; const seg_ = t => seg.find(q => t < q.t1) || seg.at(-1);
          bal = t => { const q = seg_(t), g = q.a.geste, porte = /dribble|course/.test(g), k = borne((t - q.td) / (q.t1 - q.td)); if (t > this.t1) { const u = t - this.t1, z = g === 'tir' && q.a.issue !== 'arret' ? Math.min(.5, u * 1.2) : 0; return [q.c[0] + z, q.c[1], Math.max(.11, q.c[2] - 4.5 * u * u)]; } const x = mix(q.a.x, q.c[0], k), y = mix(q.a.y, q.c[1], k); return [x + (porte ? .7 + Math.sin(t * 9) * .15 : t < q.td ? .45 : 0), y, .11 + (porte ? 0 : g === 'centre' ? Math.sin(k * Math.PI) * Math.min(7, q.l * .22) : g === 'tir' ? q.c[2] * k * (2 - k) + Math.sin(k * Math.PI) * .3 : Math.sin(k * Math.PI) * .12)]; };
          const vus = new Map(); A.forEach((a, i) => { const c = a.nom ? nu(a.nom) : 'j' + i; if (!vus.has(c)) vus.set(c, []); vus.get(c).push(i); });
          for (const [, l] of vus) { const i0 = l[0], pi = t => { const cours = l.find(i => t >= seg[i].t0 && t <= seg[i].t1 && /dribble|course/.test(A[i].geste)); if (cours != null) { const b = bal(t); return [b[0] - .7, b[1]]; } const av = l.filter(i => t >= seg[i].t0).at(-1); if (av == null) { const q = seg[i0], u = q.t0 - t; return [A[i0].x - Math.min(11, u * 5.2), A[i0].y + Math.min(2, u * .8) * (A[i0].y > 34 ? 1 : -1)]; } const q = seg[av], porte = /dribble|course/.test(A[av].geste), x0 = porte ? q.c[0] : A[av].x, y0 = porte ? q.c[1] : A[av].y, ap = l.find(i => seg[i].t0 > t); if (ap != null) { const k = borne((t - (porte ? q.t1 : q.td)) / (seg[ap].t0 - (porte ? q.t1 : q.td))); return [mix(x0, A[ap].x, k), mix(y0, A[ap].y, k)]; } const u = Math.max(0, t - (porte ? q.t1 : q.td) - .25), fin2 = av === n - 1 && t > this.t1; return [Math.min(101, x0 + 4.5 * (1 - Math.exp(-u * .8))), y0 + (fin2 ? (t - this.t1) * 3.6 * (y0 > 34 ? 1 : -1) : 0)]; }; ajoute(0, pi, { nom: A[i0].nom, frappe: l.filter(i => !/dribble|course/.test(A[i].geste)).map(i => seg[i].td) }); }
          const att = [...J]; for (const [i, j] of att.slice(-3).entries()) { const p = j.piste; ajoute(1, suivre(t => Math.min(102, p(t - .3)[0] + 3.7 + i * .5), t => { const y = p(t - .3)[1]; return y + (34 - y) * .13 + (i % 2 ? 1.4 : -1.4); })); }
          ajoute(1, suivre(t => mix(91, 98, borne(t / this.t1)), t => 30 + 5 * Math.sin(t * .4))); if (att.length < 4) ajoute(0, suivre(t => mix(A[0].x - 6, 93, borne(t / this.t1)), () => (A.at(-1).y > 34 ? 24 : 45)));
          const s = seg.at(-1), y1 = s.c[1], tir = s.a.geste === 'tir'; ajoute(1, t => { const k = tir ? doux((t - s.td - .1) / (s.t1 - s.td + .15)) : 0, b = bal(t); return [103.7, 34 + borne((b[1] - 34) * .12, -1.2, 1.2) * (1 - k) + (y1 - 34) * .62 * k]; }, { gardien: 1, plonge: tir ? [s.td + .1, s.t1, Math.sign(y1 - 34)] : null });
        }
        this.bal = bal; this.ballon = W3.OBJETS.ballon(); this.ballon.scale.setScalar(.36); r.s.add(this.ballon); const noms = J.filter(j => j.nom && !nu3); this.noms = noms;
        this.at = noms.map(j => { const i = d.actions ? d.actions.findIndex(a => a.nom === j.nom) : -1; return i >= 0 ? Math.max(.2, this.t1 * i / d.actions.length - .1) : .4; }); this.ctx = fond(this.racine, r); this.etq = etiquettes(this.racine, noms, 40 + HAUT * .62 + (d.texte ? HU * .22 : 110)); this.but = but && this.t1 < 1e8; if (this.but) this.sons = [[this.t1, 'foule']]; 
      },
      anime(r, l) {
        r.querySelector('.t3') && monter(r.querySelector('.t3'), l, .15); const t = l, bal = this.bal; let [bx, by, bh] = bal(t);
        for (const j of this.j) {
          const [x, y] = j.piste(t), [x0, y0] = j.piste(t - .08), [x1, y1] = j.piste(t + .08), vx = (x1 - x0) / .16, vy = (y1 - y0) / .16, v = Math.hypot(vx, vy), g = j.m.g; g.position.set(x - 52.5, 0, y - 34); const cap = v > .7 && !j.gardien ? Math.atan2(vx, vy) : Math.atan2(bx - x, by - y); j.cap = cap; g.rotation.set(0, cap, 0);
          if (j.m.bloc) {
            const f = j.frappe?.find(q => Math.abs(t - q) < .34), k = j.plonge ? doux((t - j.plonge[0]) / (j.plonge[1] - j.plonge[0])) : 0;
            if (k > 0) { const s = j.plonge[2], re = borne((t - j.plonge[1]) / .5); g.rotation.set(0, -Math.PI / 2, 0); g.rotateZ(-s * 1.3 * k); g.position.y = Math.sin(k * Math.PI * .6) * .6 * (1 - re) + .3 * k; }
            j.m.jouer(t, { v, tir: f == null ? null : (t - f) / .34, plonge: k > .05, joie: this.but && !j.e && !j.gardien && t > this.t1 + .15 }); continue;
          }
          const kc = borne((v - 3.6) / 2.4), kj = borne(v / 1.6) * (1 - kc); j.m.libre = () => { j.m.ac.weight = Math.max(0, 1 - kc - kj); j.jog.weight = kj; j.court.weight = kc; j.m.ac.time = (t + j.m.g.id * .13) % j.m.ac.getClip().duration; j.jog.time = (t * 1.05 + j.m.g.id * .21) % j.jog.getClip().duration; j.court.time = (t + j.m.g.id * .17) % j.court.getClip().duration; };
          const fr = j.frappe?.find(f => Math.abs(t - f) < .34); j.m.apres = fr == null ? null : () => { const u = (t - fr) / .34, a = u < 0 ? -Math.sin((u + 1) * Math.PI) * .8 : Math.sin(borne(u) * Math.PI) * 1.25, q = new THREE.Quaternion().setFromAxisAngle(V(Math.cos(cap), 0, -Math.sin(cap)), -a), os = j.m.os.thigh_r, pq = new THREE.Quaternion(); g.updateWorldMatrix(true, true); os.parent.getWorldQuaternion(pq); os.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq)); };
          if (j.plonge) { const [a, b, s] = j.plonge, k = doux((t - a) / (b - a)), re = borne((t - b) / .5); g.rotation.set(0, Math.atan2(-1, 0), 0); g.rotateZ(s * 1.25 * k); g.position.y = Math.sin(k * Math.PI * .6) * .55 * (1 - re) + .12 * k; }
          j.m.maj(t + 2, l);
        }
        this.ballon.position.set(bx - 52.5, bh - .11 + .02, by - 34); this.ballon.rotation.set(0, 0, -bx * 2.6);
        // La caméra suit le ballon, avec un peu de retard, comme un cadreur.
        let mx = 0, my = 0; for (let i = -4; i <= 4; i++) { const b = bal(Math.max(0, t + i * .14)); mx += b[0] / 9; my += b[1] / 9; } const cam = d.camera || 'tv', p = borne(l / 6), lim = v => borne(v, 8, 97); 
        const c = { tv: [{ c: V(lim(mx) - 52.5 + (vertical ? 1 : 3), 1.2, (my - 34) * .85), l: vertical ? 7.6 : 15, h: vertical ? 7 : 7.5 }, mix(-6, 6, p), vertical ? 15 : 19], derriere: [{ c: V(lim(mx) - 52.5 + 4, 1.4, (my - 34) * .8), l: vertical ? 9 : 17, h: 7 }, -90 + (my > 34 ? 12 : -12), 15], but: [{ c: V(Math.min(46, mx - 52.5 + 3), 1.4, (my - 34) * .6), l: vertical ? 11 : 20, h: 7 }, 74, 13], haut: [{ c: V(lim(mx) - 52.5, 0, (my - 34) * .8), l: vertical ? 24 : 44, h: 26 }, 0, 74] }[cam];
        this.m.cle.intensity = croq ? 2 : 4.2; this.m.eclaire(V(c[0].c.x, 0, c[0].c.z), Math.max(14, c[0].l * .8)); cadrer(c[0], c[1], c[2], 1.05, .02); W3.rendre(this.m.s, this.ctx); this.etq(l, this.noms.map(j => j.m.g.position.clone().add(V(0, 1.95, 0))), this.at);
        const s = r.querySelector('.pts'); if (s) { const [a, b] = d.score, marque = this.but && t < this.t1; s.textContent = `${marque ? Math.max(0, a - 1) : a} – ${b}`; }
      },
    };
  }

  /* ---------- Carte : les pays nommés se lèvent, les villes s'allument, le trajet avance ---------- */
  function carte(d) {
    const E = .2, X = lon => lon * E, Z = lat => -Math.log(Math.tan(Math.PI / 4 + borne(lat, -80, 80) * RAD / 2)) / RAD * E;
    return {
      html: cadreHtml(d, false), surImage: true,
      prepare(deb, fin) {
        const r = this.m = W3.scene('studio'); r.flaque.visible = false; const voulus = (d.pays || []).map(p => ({ ...p, f: PAYS.find(q => nu(q.n) === nu(p.nom)) })), villes = d.villes || [], pts = [];
        const forme = a => { const s = new THREE.Shape(); for (let i = 0; i < a.length; i += 2) s[i ? 'lineTo' : 'moveTo'](X(a[i] / 100), -Z(a[i + 1] / 100)); return s; }, boiteDe = a => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 2) { const x = X(a[i] / 100), z = Z(a[i + 1] / 100); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, x1, z0, z1]; };
        for (const v of voulus) if (v.f) { v.b = boiteDe(v.f.p.reduce((a, b) => b.length > a.length ? b : a)); pts.push([v.b[0], v.b[2]], [v.b[1], v.b[3]]); } for (const v of villes) pts.push([X(v.lon), Z(v.lat)]); if (!pts.length) pts.push([X(-20), Z(38)], [X(50), Z(-35)]);
        const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], l = Math.max(b[1] - b[0], 1.6), h = Math.max(b[3] - b[2], 1.6), c = V((b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2), ray = Math.max(l, h) * 2.6 + 5; this.b = { c, l, h }; this.k = Math.max(l, h);
        const terre = new THREE.Color(S.doux).lerp(new THREE.Color(S.encre), S.clair ? .2 : .3).getStyle(), mt = mat(terre, { roughness: .95 }), li = new THREE.LineBasicMaterial({ color: S.fond });
        for (const f of PAYS) { if (voulus.some(v => v.f === f)) continue; for (const a of f.p) { const [x0, x1, z0, z1] = boiteDe(a); if (x1 < c.x - ray || x0 > c.x + ray || z1 < c.z - ray || z0 > c.z + ray) continue; const s = forme(a), m = new THREE.Mesh(new THREE.ShapeGeometry(s), mt); m.rotation.x = -Math.PI / 2; m.position.y = .01; m.receiveShadow = true; const e = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints()), li); e.position.z = .004; m.add(e); r.s.add(m); } }
        const ep = Math.max(.12, this.k * .06); this.p = voulus.filter(v => v.f).map((v, i) => { const g = new THREE.Group(); for (const a of v.f.p) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(forme(a), { depth: 1, bevelEnabled: false }), [mat(v.couleur || [S.accent, S.second][i % 2]), mat(new THREE.Color(v.couleur || [S.accent, S.second][i % 2]).multiplyScalar(.7).getStyle())]); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; const e = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(forme(a).getPoints()), li); e.position.z = 1.01; m.add(e); g.add(m); } r.s.add(g); return { g, v, ep, c: V((v.b[0] + v.b[1]) / 2, 0, (v.b[2] + v.b[3]) / 2) }; });
        const t = this.k * .018 + .02; this.v = villes.map(v => { const g = GG(tube(t * .25, t * .25, t * 5, S.encre, 0, t * 2.5), boule(t, S.accent, 0, t * 5)); g.position.set(X(v.lon), .02, Z(v.lat)); r.s.add(g); return { g, v }; });
        if (d.trajet && villes.length > 1) { const cb = new THREE.CurvePath(); for (let i = 0; i < villes.length - 1; i++) { const a = this.v[i].g.position.clone(), e = this.v[i + 1].g.position.clone(), m = a.clone().lerp(e, .5); m.y = a.distanceTo(e) * .32 + ep; a.y = e.y = ep; cb.add(new THREE.QuadraticBezierCurve3(a, m, e)); } this.cb = cb; const pl = cb.getSpacedPoints(160), q = this.tj = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pl), 320, t * .42, 8), lueur(S.accent, .4)); q.castShadow = true; r.s.add(q); this.bi = boule(t * 1.25, S.encre); r.s.add(this.bi); }
        this.noms = [...this.p.map(p => ({ ...p.v, sous: p.v.valeur != null ? nombre(p.v.valeur, decimales(p.v.valeur)) + (d.unite ? '\u202f' + d.unite : '') : undefined })), ...villes]; this.at = [...instants(this.p, deb, fin, this.p.map(p => p.v.nom), .3), ...instants(villes, deb, fin, villes.map(v => v.nom), .5)]; this.ctx = fond(this.racine, r); this.etq = etiquettes(this.racine, this.noms, d.texte ? 40 + HAUT + HU * .16 : undefined); this.ep = ep;
      },
      anime(r, l, dur) {
        r.querySelector('.t3') && monter(r.querySelector('.t3'), l, .1); this.p.forEach((p, i) => { p.y = Math.max(.02, p.ep * ressort((l - this.at[i]) / .9)); p.g.scale.y = p.y; }); const n = this.p.length; this.v.forEach((v, i) => { const u = l - this.at[n + i], sur = this.p.find(p => { const b = p.v.b, q = v.g.position; return q.x > b[0] && q.x < b[1] && q.z > b[2] && q.z < b[3]; }); v.g.scale.setScalar(Math.max(.001, ressort(u / .6))); v.g.position.y = sur ? sur.y : .02; });
        if (this.cb) { const k = doux((l - .5) / Math.max(1.2, dur - 1.3)); this.tj.geometry.setDrawRange(0, Math.floor(k * 320) * 8 * 6); this.bi.position.copy(this.cb.getPointAt(borne(k, .001, .999))); }
        const p = borne(l / dur), { c, l: w, h } = this.b; this.m.eclaire(V(c.x, 0, c.z), this.k * 1.1 + 1); cadrer({ c, l: w, h: h * .86 }, mix(-10, 8, doux(p)), 56, mix(1.55, 1.25, doux(p)) * (d.texte ? 1.12 : 1), d.texte ? -.09 : .02); W3.rendre(this.m.s, this.ctx);
        this.etq(l, [...this.p.map(p => V(p.c.x, p.y, p.c.z)), ...this.v.map(v => v.g.position.clone().add(V(0, (this.k * .018 + .02) * 5.6, 0)))], this.at);
      },
    };
  }
  void BAS; void barre; void asp;
  return TYPES;
}
