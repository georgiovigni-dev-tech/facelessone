/**
 * La SCÈNE DESSINÉE : des personnages, un lieu, des objets, une action. Une par phrase, comme les références.
 *
 *   { type: 'scene', lieu?, qui?: [{ pose, humeur, nom?, bulle?, look }], choses?: [{ objet | icone, nom?, ecrit?, nb?, effet? }],
 *     fleche?, texte?, sur?, moment? }
 *
 * La main du style (S.main) dessine la même scène autrement :
 *   plat     aplats sans contour (illustration)      encre   trait noir et couleurs douces, décor plein (énigme)
 *   feutre   la main trace au feutre de couleur       kraft   la main trace au marqueur, bonshommes bâton
 *   filaire  trait clair sur fond sombre, un accent   neon    tubes lumineux et reflet au sol
 * Un style de la bibliothèque prend ses propres couleurs (S.palette === 'style').
 */
import { OBJETS } from './objets2d.js';
import { HUMEURS, personnage, reperes } from './gens2d.js';

const NATURE = {
  rouge: '#e0483e', orange: '#f08a24', jaune: '#f7c548', or: '#f2b632', vert: '#2f9e6e', menthe: '#c3ecd0', foret: '#1f6f4d', bleu: '#3f7fd6', ciel: '#c4e2f6', violet: '#8a63c9', rose: '#f29db8', rosefonce: '#dd7396',
  brun: '#8a5a36', bois: '#c98f58', sable: '#e6cfa4', brique: '#b9583f', gris: '#b9c1cb', fer: '#5f6b7a', noir: '#232b38', nuit: '#1e2f55', blanc: '#ffffff', creme: '#fbf1dc', peau: '#a9714b',
};
const h2 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mel = (a, b, k) => { const x = h2(a), y = h2(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const lum = c => { const [r, g, b] = h2(c); return (.3 * r + .59 * g + .11 * b) / 255; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Quelle main pour ce style : écrite dans l'allure, sinon déduite de sa manière de dessiner. */
export const mainDuStyle = S => { if (S.main) return S.main; const m = ({ craie: 'craie', feutre: 'encre', crayon: 'encre', gravure: 'encre', aquarelle: 'plat', comic: 'encre', trame: 'encre', pixel: 'plat', neon: 'neon', hologramme: 'neon', plan: 'filaire', pellicule: 'filaire', instrument: 'filaire' })[S.maniere] || (S.lueur ? 'neon' : 'plat'); return m === 'neon' && lum(S.fond) > .4 ? 'encre' : m; };  // des tubes lumineux ne se voient que dans le noir

/** Les outils de dessin d'une main. `ton` : tout se fond dans cette couleur (décor discret). */
export function pinceau(S, main, { ton, fin, fond: arriere } = {}) {
  const sombre = lum(S.fond) < .4, propre = S.palette === 'style';
  // Un style de la bibliothèque garde sa palette : chaque couleur naturelle y trouve sa place.
  const role = { rouge: S.accent, orange: S.accent, rose: S.accent, rosefonce: mel(S.accent, S.encre, .25), brique: mel(S.accent, S.encre, .2), jaune: mel(S.accent, '#ffffff', .35), or: mel(S.accent, '#ffffff', .25), vert: S.second, bleu: S.second, violet: S.second, foret: mel(S.second, S.encre, .3), nuit: mel(S.second, S.encre, .4), menthe: mel(S.second, S.fond, .65), ciel: mel(S.second, S.fond, .7),
    brun: mel(S.encre, S.fond, .3), bois: mel(S.encre, S.fond, .5), sable: mel(S.encre, S.fond, .75), gris: mel(S.encre, S.fond, .6), fer: mel(S.encre, S.fond, .35), noir: sombre ? mel(S.fond, S.encre, .12) : S.encre, blanc: sombre ? mel(S.encre, S.fond, .06) : mel(S.fond, '#ffffff', .75), creme: mel(S.fond, S.encre, .1), peau: mel(S.accent, '#8a5a36', .55) };
  const brut = c => c?.[0] === '#' ? (arriere && propre ? mel(S.fond, S.encre, .04 + .14 * (1 - lum(c))) : c) : (propre && role[c]) || NATURE[c] || c || '#888888';
  const col = c => { const x = brut(c); return ton ? mel(S.fond, S.encre, ton * (1.25 - lum(x))) : main === 'encre' && !propre ? mel(x, '#f3e6cf', .14) : main === 'plat' && c === 'blanc' && !sombre ? mel(x, S.encre, .075) : x; };
  const d = { main, col, k: null, i: 0, tot: 1, nuance: c => mel(col(c), '#101522', .28), trait2: ton ? mel(S.fond, S.encre, ton * 1.5) : '#222a36', corps: 'plein', police: 'Titre' };
  const ENCRE = ton ? 'none' : fin ? mel(S.trace || (sombre && propre ? S.encre : '#2a2623'), S.fond, .38) : S.trace || (sombre && propre ? S.encre : '#2a2623');
  if (main === 'filaire') { d.corps = 'contour'; d.contour = 1; d.trait2 = S.encre; }
  if (main === 'neon') { d.corps = 'blanc'; d.silhouette = '#f1f3fa'; }
  if (main === 'kraft') { d.corps = 'baton'; d.trait2 = '#1b1611'; }
  if (main === 'feutre' || main === 'craie') { d.corps = 'baton'; d.trait2 = main === 'craie' ? S.encre : '#22304d'; }
  if (main === 'encre') { d.contour = 1; d.trait2 = ENCRE; }
  const vif = c => { const x = brut(c); return lum(x) < .5 ? mel(x, '#ffffff', .42) : x; };
  /** Remplissage et contour d'une forme fermée. */
  const forme = (c, e = 1) => {
    if (c === 'aucun') return ['none', 'none', 0];
    switch (main) {
      case 'encre': return [fin ? mel(col(c), S.fond, .22) : col(c), ENCRE, (fin ? 4 : 5.5) * e];
      case 'kraft': return [mel(col(c), '#d8bd90', .12), '#1b1611', 5.5 * e];
      case 'feutre': { const x = brut(c), clair = lum(x) > .86; return [clair ? '#ffffff' : mel(x, '#ffffff', .72), clair ? '#3a4660' : lum(x) > .72 ? mel(x, '#7a4a00', .35) : x, 6.5 * e]; }
      case 'craie': return [mel(S.fond, vif(c), .2), mel(vif(c), S.encre, .2), 6 * e];
      case 'filaire': return c === 'vert' || c === 'foret' ? [mel(S.second, S.fond, .12), S.encre, 3 * e] : c === 'rouge' || c === 'orange' ? [S.accent, S.accent, 2] : ['blanc', 'jaune', 'creme', 'or'].includes(c) ? [mel(S.fond, S.encre, .8), S.encre, 3 * e] : [mel(S.fond, S.encre, c === 'noir' ? .05 : .11), S.encre, 3.4 * e];
      case 'neon': { if (c === d.silhouette) return [c, S.fond, 3]; const x = vif(c); return [mel(S.fond, x, .24), x, 5 * e]; }
      default: return [col(c), 'none', 0];
    }
  };
  const trait = c => main === 'encre' || main === 'kraft' ? (['blanc', 'creme'].includes(c) ? col(c) : ['noir', 'gris'].includes(c) ? (c === 'gris' ? mel(col(c), ENCRE === 'none' ? S.encre : ENCRE, .3) : col(c)) : col(c)) : main === 'feutre' ? (lum(brut(c)) > .86 ? '#8b97ad' : lum(brut(c)) > .72 ? mel(brut(c), '#7a4a00', .35) : brut(c)) : main === 'craie' || main === 'neon' ? vif(c) : main === 'filaire' ? (c === 'rouge' || c === 'orange' ? S.accent : S.encre) : col(c);
  /** Avancement du tracé de la forme suivante : 1 = finie, 0 = pas commencée. */
  const avance = () => { if (d.k == null) return 1; const q = d.k * d.tot - d.i++; return q < 0 ? 0 : q > 1 ? 1 : q; };
  const poser = (balise, attrs, c, e) => {
    const q = avance(); if (q <= 0) return ''; const [f, s, w] = forme(c, e), t = q < 1; if (f !== 'none') d.vu = f;
    return `<${balise} ${attrs} fill="${f}"${t ? ` fill-opacity="${w ? 0 : q}" class="cours" pathLength="1" stroke-dasharray="1.01" stroke-dashoffset="${(1 - q).toFixed(3)}"` : ''} stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  };
  const n = v => +(+v).toFixed(1);
  d.R = (x, y, l, h, r, c) => poser('rect', `x="${n(x)}" y="${n(y)}" width="${n(l)}" height="${n(h)}" rx="${r}"`, c);
  d.C = (x, y, r, c) => poser('circle', `cx="${n(x)}" cy="${n(y)}" r="${n(r)}"`, c, r < 9 ? .4 : 1);
  d.E = (x, y, rx, ry, c) => poser('ellipse', `cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"`, c);
  d.P = (p, c) => poser('path', `d="${p}"`, c);
  d.L = (p, w, c) => { const q = avance(); return q <= 0 ? '' : `<path d="${p}" fill="none" stroke="${trait(c)}" stroke-width="${main === 'filaire' ? Math.max(3.4, w * .6) : main === 'neon' ? Math.max(4, w * .7) : w}" stroke-linecap="round" stroke-linejoin="round"${q < 1 ? ` class="cours" pathLength="1" stroke-dasharray="1.01" stroke-dashoffset="${(1 - q).toFixed(3)}"` : ''}/>`; };
  d.X = (x, y, s, t, c) => { const q = avance(); return q < .35 ? '' : `<text x="${n(x)}" y="${n(y)}" font-family="Titre" font-size="${n(t)}" text-anchor="middle" fill="${main === 'neon' ? mel(trait(c), '#ffffff', .55) : main === 'feutre' || main === 'craie' ? trait(c) : main === 'filaire' ? (lum(d.vu || S.fond) > .45 ? S.fond : S.encre) : col(c)}">${esc(s)}</text>`; };
  /** Un membre : une ligne brisée épaisse, avec son contour. */
  d.M = (pts, w, c) => { const p = 'M' + pts.map(v => v.map(n).join(' ')).join('L'), [f, s, e] = forme(c), l = (co, la) => `<path d="${p}" fill="none" stroke="${co}" stroke-width="${la}" stroke-linecap="round" stroke-linejoin="round"/>`; return (e ? l(s, w + e * 1.9) : '') + l(f, w); };
  return d;
}

/** Un objet de 200 × 200, mis à l'échelle ; k = avancement du tracé à la main (null = fini). */
export function objet(d, nom, x, base, taille, { ecrit, t = 0, k = null, ico, coul = 'orange', lift = 1 } = {}) {
  const f = OBJETS[nom]; let c;
  if (f) { if (k != null && k < 1) { d.k = 1; d.i = 0; d.tot = 1e9; f(d, ecrit, t, lift); d.tot = d.i; d.k = k; d.i = 0; } c = f(d, ecrit, t, lift); d.k = null; }
  else if (ico) { const co = d.main === 'filaire' ? d.col('#ffffff') : d.col(coul); c = `<g transform="scale(${200 / 24})" fill="none" stroke="${co}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ico}</g>`; } else return '';
  return `<g transform="translate(${(x - taille / 2).toFixed(1)} ${(base - taille).toFixed(1)}) scale(${(taille / 200).toFixed(3)})">${c}</g>`;
}

/* ---------- Les lieux : dessinés autour de x = 0, sol à y = 0, sur l × (h au-dessus, b au-dessous) ---------- */
const piece = (d, l, h, b, mur, sol) => d.R(-l / 2 - 20, -h, l + 40, h, 0, mur) + d.R(-l / 2 - 20, 0, l + 40, b, 0, sol) + d.R(-l / 2 - 20, -22, l + 40, 22, 0, 'creme');
const dehors = (d, l, h, b, nuit, sol) => `<rect x="${-l / 2 - 20}" y="${-h}" width="${l + 40}" height="${h}" fill="${d.ciel(nuit)}"/>` + d.R(-l / 2 - 20, 0, l + 40, b, 0, sol);
const ob = (d, n, x, y, t, o) => objet(d, n, x, y, t, o);
export const LIEUX = {
  maison: (d, l, h, b, t, n) => piece(d, l, h, b, '#f5e3c8', 'bois') + ob(d, 'fenetre', -l * .34, -420, 300) + ob(d, 'canape', l * .3, 0, 380) + d.R(l * .18, -720, 200, 150, 4, 'blanc') + d.P(`M${l * .18 + 20} -590l60 -70l40 40l30 -30l40 60Z`, 'vert') + d.L(`M0 ${-h}V-900`, 6, 'noir') + d.P('M-60 -850L-34 -905H34L60 -850Z', 'jaune') + ob(d, 'plante', -l * .42, 0, 230),
  chambre: (d, l, h, b, t, n) => piece(d, l, h, b, n ? '#4c5a86' : '#dfe6f4', 'bois') + d.R(l * .12, -900, 270, 300, 4, 'blanc') + d.R(l * .12 + 16, -884, 238, 268, 0, n ? 'nuit' : 'ciel') + (n ? ob(d, 'lune', l * .12 + 150, -690, 110) : ob(d, 'soleil', l * .12 + 150, -690, 120, { t })) + d.L(`M${l * .12 + 135} -890V-610`, 9, 'blanc') + d.R(-l * .44, -250, 170, 250, 6, 'brun') + ob(d, 'reveil', -l * .44 + 85, -250, 110) + ob(d, 'lampe', l * .43, 0, 420),
  cuisine: (d, l, h, b) => piece(d, l, h, b, '#e3f1ea', 'gris') + d.R(-l / 2 - 20, -860, l * .52, 250, 6, 'bois') + d.L(`M${-l * .26} -850V-620`, 5, 'brun') + d.R(-l / 2 - 20, -330, l + 40, 330, 0, 'bois') + d.R(-l / 2 - 20, -350, l + 40, 32, 0, 'creme') + [-.36, -.12, .12, .36].map(x => d.C(l * x, -230, 9, 'fer')).join('') + ob(d, 'fenetre', l * .24, -520, 280) + ob(d, 'fruit', l * .4, -346, 100),
  bureau: (d, l, h, b) => piece(d, l, h, b, '#e4ebf2', 'gris') + ob(d, 'fenetre', -l * .3, -470, 300) + d.R(l * .12, -820, 340, 26, 3, 'bois') + ob(d, 'livres', l * .2, -820, 130) + ob(d, 'plante', l * .38, -820, 130) + ob(d, 'horloge', l * .06, -900, 130) + ob(d, 'table', l * .3, 0, 420) + ob(d, 'ordinateur', l * .3, -218, 220),
  banque: (d, l, h, b, t, n, e) => piece(d, l, h, b, '#dbe7f3', '#c9ced8') + d.R(-l / 2 - 20, -1010, l + 40, 110, 0, 'nuit') + d.X(0, -932, e || 'BANQUE', 66, 'jaune') + [-.36, .02].map(x => d.R(l * x, -780, l * .3, 330, 6, 'ciel')).join('') + d.R(-l * .02, -230, l * .5, 230, 6, 'bois') + d.R(-l * .04, -250, l * .54, 28, 4, 'brun') + ob(d, 'plante', -l * .43, 0, 240),
  boutique: (d, l, h, b) => piece(d, l, h, b, '#f7e6cf', 'sable') + [-820, -610, -400].map((y, k) => d.R(-l * .46, y, l * .92, 22, 3, 'bois') + ['bouteille', 'carton', 'sac', 'cadeau', 'tasse', 'livre', 'pain'].slice(0, Math.round(l / 170)).map((o, i) => ob(d, ['bouteille', 'carton', 'sac', 'cadeau', 'tasse', 'livres', 'pain'][(i + k * 2) % 7], -l * .39 + i * 160, y, 116)).join('')).join('') + d.R(-l * .1, -210, l * .6, 210, 6, 'brun'),
  ecole: (d, l, h, b, t, n, e) => piece(d, l, h, b, '#efe7d2', 'bois') + d.R(-l * .36, -880, l * .72, 380, 8, 'bois') + d.R(-l * .36 + 22, -858, l * .72 - 44, 336, 3, 'foret') + d.X(0, -660, e || 'A  B  C', 90, 'blanc') + ob(d, 'horloge', l * .42, -760, 120) + ob(d, 'livres', -l * .42, 0, 170),
  hopital: (d, l, h, b) => piece(d, l, h, b, '#e2f2f2', '#c8dadb') + d.R(-l * .4, -830, 230, 230, 10, 'blanc') + d.L(`M${-l * .4 + 115} -780V-650M${-l * .4 + 50} -715H${-l * .4 + 180}`, 34, 'rouge') + ob(d, 'fenetre', l * .3, -480, 290) + d.L(`M${l * .43} 0V-560H${l * .37}`, 9, 'fer') + d.R(l * .345, -550, 60, 110, 12, 'ciel'),
  restaurant: (d, l, h, b) => piece(d, l, h, b, '#f6d9c4', 'brique') + [-.32, 0, .32].map(x => d.L(`M${l * x} ${-h}V-880`, 5, 'noir') + d.P(`M${l * x - 56} -830L${l * x - 30} -885H${l * x + 30}L${l * x + 56} -830Z`, 'rouge')).join('') + ob(d, 'fenetre', -l * .28, -450, 290) + d.R(l * .08, -760, 300, 220, 8, 'noir') + d.X(l * .08 + 150, -690, 'MENU', 50, 'jaune') + d.L(`M${l * .08 + 50} -650H${l * .08 + 250}M${l * .08 + 50} -610H${l * .08 + 220}M${l * .08 + 50} -574H${l * .08 + 236}`, 7, 'blanc') + ob(d, 'table', l * .32, 0, 330) + ob(d, 'assiette', l * .32, -160, 140),
  rue: (d, l, h, b, t, n) => dehors(d, l, h, b, n, '#a9adb5') + (n ? ob(d, 'lune', l * .3, -960, 140) : ob(d, 'nuage', -l * .28 + (t * 7) % 60, -960, 220) + ob(d, 'nuage', l * .3 - (t * 5) % 50, -1040, 170)) + [[-.42, 620, 'brique'], [-.2, 780, 'sable'], [.05, 640, 'creme'], [.27, 830, 'brique'], [.47, 680, 'sable']].map(([x, H, c]) => { const w = l * .23, X = l * x - w / 2; return d.R(X, -H, w, H, 0, c) + d.R(X - 8, -H - 16, w + 16, 22, 3, 'brun') + [0, 1, 2].map(j => [0, 1].map(i => d.R(X + w * (.16 + i * .42), -H + 60 + j * 150, w * .26, 84, 3, n ? (i + j) % 2 ? 'jaune' : 'nuit' : 'ciel')).join('')).join('') + d.R(X + w * .34, -150, w * .32, 150, 3, 'brun'); }).join('') + d.R(-l / 2 - 20, 0, l + 40, 40, 0, '#d5d7dc') + d.L(`M${-l / 2} ${b * .5}H${l / 2}`, 0.1, 'blanc') + Array.from({ length: 6 }, (_, i) => d.R(-l / 2 + i * l / 5.4, 130, l * .09, 14, 2, 'blanc')).join('') + ob(d, 'arbre', -l * .46, 6, 330),
  marche: (d, l, h, b, t, n) => dehors(d, l, h, b, n, '#d9a877') + ob(d, 'soleil', l * .33, -900, 170, { t }) + ob(d, 'arbre', -l * .4, -40, 460) + [-.33, .02, .37].map((x, i) => d.R(l * x - 160, -330, 12, 330, 0, 'brun') + d.R(l * x + 148, -330, 12, 330, 0, 'brun') + Array.from({ length: 6 }, (_, k) => d.P(`M${l * x - 170 + k * 57} -440H${l * x - 113 + k * 57}V-330Q${l * x - 142 + k * 57} -300 ${l * x - 170 + k * 57} -330Z`, k % 2 ? 'blanc' : ['rouge', 'vert', 'bleu'][i])).join('') + d.R(l * x - 165, -170, 330, 170, 4, 'bois') + [0, 1, 2, 3, 4].map(k => d.C(l * x - 126 + k * 63, -190, 29, ['orange', 'vert', 'jaune', 'rouge', 'orange'][(k + i) % 5])).join('')).join(''),
  campagne: (d, l, h, b, t, n) => dehors(d, l, h, b, n, '#8fc07a') + (n ? ob(d, 'lune', l * .3, -900, 150) : ob(d, 'soleil', l * .32, -880, 190, { t })) + ob(d, 'nuage', -l * .25 + (t * 8) % 60, -920, 230) + d.P(`M${-l / 2 - 20} 0V-300Q${-l * .28} -470 0 -290T${l / 2 + 20} -340V0Z`, 'vert') + d.P(`M${-l / 2 - 20} 0V-150Q${-l * .1} -290 ${l * .2} -140T${l / 2 + 20} -170V0Z`, 'foret') + ob(d, 'maison', l * .32, -60, 210) + ob(d, 'arbre', -l * .4, 10, 380) + ob(d, 'fleur', l * .43, 40, 110),
  plage: (d, l, h, b, t, n) => dehors(d, l, h, b, n, 'sable') + ob(d, 'soleil', -l * .28, -860, 190, { t }) + d.R(-l / 2 - 20, -330, l + 40, 330, 0, 'bleu') + [0, 1, 2].map(i => d.L(`M${-l / 2} ${-260 + i * 80}` + Array.from({ length: 9 }, () => `q${l / 36} ${-16 + Math.sin(t * 2 + i) * 6} ${l / 18} 0t${l / 18} 0`).join(''), 6, 'ciel')).join('') + ob(d, 'bateau', l * .25 + Math.sin(t * .5) * 14, -250, 200) + ob(d, 'parapluie', l * .38, 20, 360),
  route: (d, l, h, b, t, n) => dehors(d, l, h, b, n, '#8fc07a') + ob(d, 'nuage', l * .2 - (t * 9) % 60, -900, 230) + ob(d, 'montagne', -l * .26, 0, 460) + ob(d, 'montagne', l * .24, 0, 360) + d.R(-l / 2 - 20, -20, l + 40, 210, 0, 'fer') + Array.from({ length: 6 }, (_, i) => d.R(-l / 2 + ((i * l / 5 - t * 60) % (l + 200) + l + 200) % (l + 200) - 100, 76, l * .1, 15, 3, 'blanc')).join(''),
  usine: (d, l, h, b) => piece(d, l, h, b, '#d3d9e0', 'fer') + d.R(-l / 2, -930, l, 60, 0, 'gris') + ob(d, 'engrenage', -l * .3, -520, 330) + d.R(l * .02, -700, l * .4, 420, 10, 'gris') + [0, 1, 2].map(i => d.C(l * .1 + i * l * .11, -600, 26, ['rouge', 'jaune', 'vert'][i])).join('') + d.R(-l / 2, -160, l, 40, 6, 'noir') + [0, 1, 2, 3].map(i => ob(d, 'carton', -l * .38 + i * l * .26, -158, 130)).join(''),
};
LIEUX.salon = LIEUX.maison;
export const NOMS_LIEUX = [...Object.keys(LIEUX).filter(x => x !== 'salon'), 'vide'];

const MAIN_FEUTRE = (peau, ongle, manche) => `<g transform="translate(-6 -8)">
  <path d="M150 120C230 150 330 300 420 520L300 640C250 470 170 330 96 268Z" fill="${manche ? '#f3c79a' : peau}" stroke="${manche ? '#1b1611' : 'none'}" stroke-width="6"/>
  <path d="M6 8L18 40L40 26Z" fill="#20242c"/><path d="M14 36L36 22L150 176L122 194Z" fill="${manche ? '#ffffff' : '#3d5bb0'}" stroke="${manche ? '#1b1611' : '#26386f'}" stroke-width="${manche ? 6 : 2}"/>${manche ? '<path d="M96 146L118 130L150 176L122 194Z" fill="#1b1611"/>' : '<path d="M30 40L112 156" stroke="#ffffff66" stroke-width="7"/>'}
  <path d="M46 92C62 70 86 84 100 100C124 96 156 108 176 136C206 178 190 246 150 270C116 288 82 262 76 226C52 214 46 196 58 182C42 172 40 152 54 144C36 128 36 104 46 92Z" fill="${manche ? '#f3c79a' : peau}" stroke="${manche ? '#1b1611' : 'none'}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M54 144C72 150 88 160 96 172M58 182C74 186 86 194 92 204M76 226C88 226 98 230 104 238M46 92C62 100 86 118 104 136" fill="none" stroke="${manche ? '#1b1611' : '#00000055'}" stroke-width="5" stroke-linecap="round"/>
  <path d="M46 94C52 86 62 86 68 94L60 106C52 106 46 102 46 94Z" fill="${ongle}"/></g>`;

/** Les scènes dessinées, pour moteur-motion.js. */
export function scenesDessinees(o) {
  const { S, L, H, M, G, HAUT, ico, vertical, composer, instants, borne, mix, sortie, doux, ressort, nu, P } = o;
  const main = mainDuStyle(S), d = pinceau(S, main), loin = pinceau(S, main === 'plat' ? 'plat' : main, main === 'plat' && S.decor !== 'plein' ? { ton: S.decor === 'aucun' ? 0 : .12, fond: 1 } : { fin: main === 'encre', fond: 1 });
  for (const x of [d, loin]) x.ciel = n => main === 'filaire' ? S.fond : main === 'neon' ? '#070a14' : S.palette === 'style' || x !== d && main === 'plat' && S.decor !== 'plein' ? mel(S.fond, S.second, n ? .3 : .1) : n ? '#22305e' : '#cfe8f7';
  const u = Math.min(L, H) / 1080, W = L / u, haute = S.legende?.forme === 'phrase';
  const top = (vertical ? (haute ? .27 : main === 'filaire' ? .25 : .15) : .13) * H / u, SOL = (vertical ? S.legende?.sol ?? .71 : .8) * H / u, A = SOL - top;
  const trace = main === 'feutre' || main === 'kraft' || main === 'craie' && S.legende?.trace, aDecor = !trace && S.decor !== 'aucun' && main !== 'craie', auSol = ['encre', 'filaire', 'neon'].includes(main) || S.decor === 'plein' || S.decor === 'ton';
  const vives = ['orange', 'bleu', 'vert', 'violet', 'rouge'];

  /** Une étiquette : ruban, pastille ou texte nu, selon la main. */
  const etiquette = (txt, x, y, taille, c, rot = 0, max = W * .9) => {
    const cap = main === 'filaire' || main === 'neon' || main === 'encre', s = cap ? String(txt).toUpperCase() : String(txt), pol = main === 'filaire' ? 'Corps' : 'Titre';
    let t = taille; regle.font = `${t}px ${pol}`; let l = regle.measureText(s).width; if (l > max - 50) { t *= (max - 50) / l; l = max - 50; }
    const p = main === 'kraft' || main === 'feutre' || main === 'craie' ? null : t * .5, X = borne(x, l / 2 + 60, W - l / 2 - 60), coul = d.col(c);
    const encre = main === 'plat' ? (lum(coul) > .62 ? '#1b2230' : '#ffffff') : main === 'encre' ? (S.palette === 'style' ? S.encre : '#2a2623') : main === 'neon' ? mel(coul, '#ffffff', .4) : main === 'filaire' ? S.encre : lum(coul) > .7 && lum(S.fond) > .5 ? mel(coul, '#7a4a00', .4) : coul;
    const boite = !p ? '' : main === 'plat' ? `<rect x="${X - l / 2 - p}" y="${y - t * .92}" width="${l + p * 2}" height="${t * 1.42}" rx="${Math.min(t * .7, Math.max(6, S.rayon))}" fill="${coul}"/>`
      : main === 'encre' ? `<path d="M${X - l / 2 - p - t * .35} ${y - t * .28}L${X - l / 2 - p * .6} ${y - t * .95}H${X + l / 2 + p}V${y + t * .4}H${X - l / 2 - p * .6}Z" fill="${S.palette === 'style' ? mel(S.fond, '#ffffff', .6) : '#fffdf7'}" stroke="${d.trait2}" stroke-width="4" stroke-linejoin="round"/><circle cx="${X - l / 2 - p * .5}" cy="${y - t * .28}" r="5" fill="none" stroke="${d.trait2}" stroke-width="3"/>`
        : `<rect x="${X - l / 2 - p}" y="${y - t * .95}" width="${l + p * 2}" height="${t * 1.42}" rx="8" fill="${S.fond}cc" stroke="${main === 'neon' ? coul : S.encre}" stroke-width="3"/>`;
    return `<g transform="rotate(${rot} ${X} ${y})">${boite}<text x="${X}" y="${y}" font-family="${pol}" font-size="${t}" text-anchor="middle" fill="${encre}" ${main === 'filaire' ? 'letter-spacing=".08em"' : ''}>${esc(s)}</text></g>`;
  };
  const regle = document.createElement('canvas').getContext('2d');
  const bulle = (txt, x, y, k) => {
    const s = main === 'encre' ? String(txt).toUpperCase() : String(txt), t = 46; regle.font = `${t}px Titre`; const li = [[]]; for (const m of s.split(' ')) { if (regle.measureText([...li.at(-1), m].join(' ')).width > 400 && li.at(-1).length) li.push([]); li.at(-1).push(m); }
    const lg = li.map(m => m.join(' ')), l = Math.max(...lg.map(m => regle.measureText(m).width)) + 64, h = lg.length * 56 + 40, X = borne(x, l / 2 + 30, W - l / 2 - 30), Y = Math.max(y - h - 34, top - 40), [f, b, e] = main === 'filaire' || main === 'neon' ? [S.fond, S.encre, 4] : main === 'plat' ? ['#ffffff', 'none', 0] : [main === 'craie' ? S.fond : '#ffffff', d.trait2, 5];
    return `<g transform="translate(${x} ${Y + h}) scale(${k}) translate(${-x} ${-Y - h})">${main === 'plat' ? `<rect x="${X - l / 2}" y="${Y + 8}" width="${l}" height="${h}" rx="34" fill="#0002"/>` : ''}<path d="M${X - l / 2 + 34} ${Y}H${X + l / 2 - 34}Q${X + l / 2} ${Y} ${X + l / 2} ${Y + 34}V${Y + h - 34}Q${X + l / 2} ${Y + h} ${X + l / 2 - 34} ${Y + h}H${borne(x + 26, X - l / 2 + 60, X + l / 2 - 36)}L${x + 4} ${Y + h + 34}L${borne(x - 14, X - l / 2 + 36, X + l / 2 - 76)} ${Y + h}H${X - l / 2 + 34}Q${X - l / 2} ${Y + h} ${X - l / 2} ${Y + h - 34}V${Y + 34}Q${X - l / 2} ${Y} ${X - l / 2 + 34} ${Y}Z" fill="${f}" stroke="${b}" stroke-width="${e}" stroke-linejoin="round"/>${lg.map((m, i) => `<text x="${X}" y="${Y + 66 + i * 56}" font-family="Titre" font-size="${t}" text-anchor="middle" fill="${main === 'plat' ? '#1b2230' : main === 'neon' || main === 'filaire' ? S.encre : d.trait2}">${esc(m)}</text>`).join('')}</g>`;
  };

  /** La main dessine : on remplit la page, et le mot dit garde sa place au milieu (kraft). */
  function placerTrace(qui, choses, titre) {
    const hh = H / u, n = qui.length, m = choses.length, g = [], c = [], mot = S.legende?.forme === 'mot', y0 = hh * (titre ? .2 : .13), y1 = hh * (mot ? .55 : n ? .47 : .72), h = y1 - y0;
    const lignes = m <= 2 ? [m] : m === 3 ? [1, 2] : m === 4 ? [2, 2] : [3, m - 3], hl = h / lignes.length; let i = 0;
    lignes.forEach((k, r) => { const t = Math.min(W * .8 / k, hl * .74, m === 1 ? 600 : 440); for (let j = 0; j < k; j++, i++) c.push({ x: W / 2 + (j - (k - 1) / 2) * W * .86 / Math.max(k, 1.5), y: y0 + hl * (r + .5) + t * .42, t }); });
    const bas = hh * (mot ? .86 : .8), haut = hh * (mot ? .64 : m ? .52 : .2), e = Math.min((bas - haut) / 290, W * .9 / Math.max(n, 1.4) / 200);
    for (let j = 0; j < n; j++) g.push({ x: W / 2 + (j - (n - 1) / 2) * Math.min(W * .4, W * .88 / n), y: m ? bas : (bas + haut) / 2 + 145 * e, e });
    return { g, c };
  }
  /** Où va chaque personnage et chaque objet. */
  function placer(qui, choses, porte, titre) {
    if (trace && vertical) return placerTrace(qui, choses, titre);
    const n = qui.length, m = choses.length - (porte ? 1 : 0), base = main === 'plat' || trace ? SOL - A * .03 : SOL, dessus = top + (titre ? 120 : 0), Ah = base - dessus, g = [], c = [];
    if (!n) {
      const cols = m <= 2 && vertical ? m : m === 4 && vertical ? 2 : Math.min(m, vertical ? 3 : 4), rangs = Math.ceil(m / cols), larg = Math.min(W * .86 / cols, 700), tl = Math.min(larg * (m === 1 ? .84 : .82), (Ah / rangs) * (m === 1 ? .72 : .7), m === 1 ? 640 : 460);
      const hauteur = Ah / rangs; for (let i = 0; i < m; i++) { const r = Math.floor(i / cols), dans = Math.min(cols, m - r * cols), x = W / 2 + ((i % cols) - (dans - 1) / 2) * larg; c.push({ x, y: auSol && rangs === 1 ? base : dessus + hauteur * (r + .5) + tl * .42, t: tl }); }
      return { g, c };
    }
    const couche = qui.some(q => ['dort', 'tombe'].includes(q.pose)), haut1 = porte === 2, h1 = Math.min(haut1 ? Ah * .56 : Ah * (m ? (couche ? .56 : n === 1 ? .66 : .57) : (n === 1 ? .78 : n === 2 ? .68 : .55)), 330 * (W * .92 / n) / 190), e = h1 / 290, pas = Math.min(W * .34, W * .9 / n);
    const cote = n === 1 && m === 1 && vertical && !couche, coteH = !vertical && n <= 2 && m >= 1 && m <= 2;
    const cx = cote ? W * .29 : coteH ? W * .3 : W / 2;
    for (let i = 0; i < n; i++) g.push({ x: cx + (i - (n - 1) / 2) * (coteH ? Math.min(pas, W * .2) : pas), y: base, e });
    if (cote) c.push({ x: W * .72, y: auSol ? base : base - h1 * .12, t: Math.min(W * .44, h1 * .86) });
    else if (coteH) for (let i = 0; i < m; i++) c.push({ x: W * (.62 + i * .23), y: base, t: Math.min(W * .22, Ah * .62) });
    else if (n === 1 && m === 2 && vertical && !couche) for (let i = 0; i < 2; i++) c.push({ x: W * (i ? .81 : .19), y: base - h1 * .34, t: Math.min(W * .32, 340) });
    else { const libre = Ah - h1 * 1.03, tl = Math.min(W * .84 / Math.max(m, 1) * .84, libre * .84, 380); for (let i = 0; i < m; i++) c.push({ x: W / 2 + (i - (m - 1) / 2) * (W * .84 / Math.max(m, 1.6)), y: dessus + libre * .5 + tl * .5 - (m > 2 && i !== (m - 1) / 2 ? -18 : 18), t: Math.max(130, tl) }); }
    return { g, c };
  }

  return {
    scene: s => {
      const qui = (s.qui || []).map((q, i) => ({ pose: 'debout', humeur: 'neutre', ...q, look: { genre: 'h', age: 'adulte', peau: '#8d5a3b', cheveux: '#1d1a1f', coiffure: 'court', haut: ['vert', 'orange', 'violet', 'bleu'][i % 4], bas: 'nuit', tenue: 'sweat', ...(q.look || {}) } }));
      const choses = s.choses || [], porteur = qui.findIndex(q => q.pose === 'porte' || q.pose === 'tient' || q.pose === 'telephone' && choses[0]?.objet === 'telephone'), porte = porteur < 0 || !choses.length ? 0 : qui[porteur].pose === 'porte' ? 2 : 1, nuit = s.moment === 'nuit';
      const pl = placer(qui, choses, porte, s.texte && main !== 'filaire'), lieu = LIEUX[s.lieu], txt = s.texte ? String(s.texte).replace(/\*/g, '') : '';
      const FN = pinceau(S, main);
      return {
        dessinee: true,
        html: `<svg class="sd${o.MA?.filtre && S.palette === 'style' && main !== 'neon' ? ' bf' : ''}" width="${L}" height="${H}" viewBox="0 0 ${W} ${H / u}" style="position:absolute;left:${-M}px;top:${-HAUT}px;overflow:visible"><g class="fo"></g><g class="de"></g></svg>`
          + (main === 'filaire' && (s.sur || txt) ? `<div style="position:absolute;left:0;right:0;top:${-HAUT + H * .105}px;text-align:center">${s.sur ? `<div class="su" style="font:${Math.round(36 * G)}px Corps;letter-spacing:.14em;text-transform:uppercase;opacity:.6;margin-bottom:18px">${esc(s.sur)}</div>` : ''}${txt ? `<div class="gt ti" style="font-size:${composer(txt, { max: 124, min: 56, l: L - 2 * M, h: H * .1 }).taille}px;line-height:1.04">${esc(txt)}</div>` : ''}</div>` : ''),
        prepare(deb, fin) {
          const noms = choses.map(c => `${c.nom || ''} ${(c.objet || '').replace(/_/g, ' ')} ${c.ecrit || ''}`), dur = fin - deb;
          this.at = choses.length ? instants(choses, deb, fin, noms, .5, true).map((x, i) => borne(x, .05 + i * .22, Math.max(.1, dur * .72))) : [];
          if (!qui.length && this.at.length) this.at[0] = Math.min(this.at[0], .15); if (porte) this.at[0] = 0;
          if (trace) { let libre = 0; this.at = this.at.map(x => { const a = Math.max(x, libre); libre = a + Math.min(1, dur / (choses.length + 1)); return a; }); }
          this.bu = qui.map((q, i) => q.bulle ? borne(instants([q], deb, fin, [q.bulle], .5)[0], .35 + i * .3, Math.max(.4, dur * .7)) : 0);
          this.tx = txt ? borne(instants([s], deb, fin, [txt], .6)[0], .3, Math.max(.35, dur * .6)) : 0;
          this.sons = [...this.at.map(a => [a, trace ? 'gomme' : 'pop']), ...qui.flatMap((q, i) => q.bulle ? [[this.bu[i], 'pop']] : [])]; this.dur = dur;
          const r = this.racine, degr = `<defs><linearGradient id="haut" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="${S.fond}"/><stop offset="1" stop-color="${S.fond}" stop-opacity="0"/></linearGradient><radialGradient id="bords" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="${mel(S.fond, '#ffffff', .3)}"/><stop offset=".55" stop-color="${S.fond}" stop-opacity=".4"/><stop offset="1" stop-color="${mel(S.fond, '#000000', .34)}"/></radialGradient></defs>`;
          if (lieu && aDecor) { loin.k = null; r.querySelector('.fo').innerHTML = ''; this.decor = t => `<g transform="translate(${W / 2} ${SOL})" ${main === 'filaire' ? 'opacity=".34"' : main === 'neon' ? 'opacity=".3"' : ''}>${lieu(loin, W, SOL + 40, H / u - SOL + 40, t, nuit, s.enseigne)}</g>${main === 'filaire' && txt ? `${degr}<rect width="${W}" height="${H / u * .27}" fill="url(#haut)"/>` : ''}`; }
          else if (main === 'kraft') this.decor = () => `${degr}<rect width="${W}" height="${H / u}" fill="url(#bords)"/>`;
          else if (main === 'neon' || main === 'filaire') this.decor = () => `<path d="M0 ${SOL}H${W}" stroke="${S.encre}" stroke-width="2" opacity=".22"/>`;
          else if (main === 'plat' && S.decor !== 'aucun' && S.legende) this.decor = () => '';
        },
        anime(r, t, dur) {
          const T = t + (s.t || 0), av = k => k <= 0 ? 0 : ressort(k / .55);
          if (this.decor && (!this.fait || lieu)) { const n = Math.floor(t * 30); if (n !== this.nd) { this.nd = n; r.querySelector('.fo').innerHTML = this.decor(T); this.fait = 1; } }
          let gens = '', tenus = '', objets = '', devant = '', reflet = '', plume = null;
          // Les personnages : ils entrent, puis vivent.
          const G2 = qui.map((q, i) => {
            const p = pl.g[i], k = trace ? borne(t / .5) : sortie((t - i * .1) / .45), va2 = q.pose === 'marche' || q.pose === 'court', dx = va2 ? mix(-W * .16, W * .06, borne(t / dur)) : 0, c = personnage(d, q.look, q.pose, q.humeur, T + i * .7), rp = reperes(q.look, q.pose), miroir = i > 0 && i === qui.length - 1 && qui.length > 1 && ['montre', 'pousse', 'telephone', 'tient'].includes(q.pose) ? -1 : 1;
            const x = p.x + dx, gr = `<g transform="translate(${x.toFixed(1)} ${(p.y + (1 - k) * 60).toFixed(1)}) scale(${(p.e * miroir).toFixed(3)} ${p.e.toFixed(3)})" opacity="${borne(k * 2)}">${main === 'plat' || main === 'encre' ? `<ellipse cx="0" cy="4" rx="${rp.couche ? 180 : 62}" ry="10" fill="#0002"/>` : ''}${c}</g>`;
            gens += gr;
            if (q.nom) devant += `<g opacity="${borne((t - .3) / .2)}">${etiquette(q.nom, x, p.y + (main === 'encre' ? 74 : 70), 40, i % 2 ? 'orange' : 'bleu')}</g>`;
            if (q.bulle && t > this.bu[i]) devant += bulle(q.bulle, x + 20 * miroir, p.y + rp.tete * p.e - 4, av(t - this.bu[i]));
            return { x, p, rp, miroir };
          });
          choses.forEach((c, i) => {
            const v = t - this.at[i]; if (v <= 0) return;
            const tenu = porte && i === 0, pos = tenu ? (() => { const g = G2[porteur], haut = qui[porteur].pose === 'porte', e = g.p.e, tel = qui[porteur].pose === 'telephone', ta = haut ? 196 * e : tel ? 74 * e : 118 * e; if (tel) return { x: g.x + (g.rp.main[0] + 3) * e * g.miroir, y: g.p.y + g.rp.main[1] * e + ta * .28, t: ta }; return haut ? { x: g.x, y: g.p.y - 296 * e * (qui[porteur].look.age === 'enfant' ? .72 : 1), t: ta } : { x: g.x + g.rp.main[0] * e * g.miroir * .35, y: g.p.y + g.rp.main[1] * e + ta * .34, t: ta }; })() : pl.c[i - (porte && porteur >= 0 ? 1 : 0)];
            if (!pos) return;
            const k = trace ? 1 : av(v), nb = Math.min(12, Math.max(1, c.nb || 1)), cols = nb < 4 ? nb : Math.ceil(Math.sqrt(nb)), tl = pos.t / (nb > 1 ? Math.max(cols * .62, 1.25) : 1), pasX = pos.t / Math.max(cols, 1) * (nb < 4 ? 1.02 : 1), rangs = Math.ceil(nb / cols);
            const eff = c.effet, bas = Math.max(0, t - Math.max(this.at[i] + .7, dur * .45)), dy = eff === 'monte' ? -Math.min(150, bas * 130) : eff === 'baisse' ? Math.min(90, bas * 90) : (main === 'plat' && !tenu ? Math.sin(T * 1.8 + i) * 5 : 0), rot = eff === 'tremble' ? Math.sin(T * 34) * 4 : eff === 'tombe' ? Math.min(80, bas * 130) : 0, op = eff === 'disparait' ? 1 - borne(bas / .6) * .84 : 1;
            let g = ''; for (let j = 0; j < nb; j++) { const q = nb > 1 ? av(v - j * .07) : k; if (q <= 0) continue; const r2 = Math.floor(j / cols), dans = Math.min(cols, nb - r2 * cols), x = pos.x + ((j % cols) - (dans - 1) / 2) * pasX, y = pos.y - (rangs - 1 - r2) * tl * 1.04; g += `<g transform="translate(${x} ${y}) scale(${q.toFixed(3)}) translate(${-x} ${-y})">${objet(d, c.objet, x, y, tl, { ecrit: c.ecrit, t: T, k: trace ? borne(v / .95) : null, ico: c.icone && ico[c.icone], coul: vives[i % 5], lift: borne(v / 1.2) })}</g>`; }
            const cxx = pos.x, cy = pos.y - pos.t / 2, dessin = `<g transform="translate(0 ${dy}) rotate(${rot} ${cxx} ${cy})" opacity="${op}">${main === 'plat' && !tenu ? `<ellipse cx="${pos.x}" cy="${pos.y + 6}" rx="${pos.t * .36}" ry="9" fill="#0001"/>` : ''}${g}</g>`; if (tenu && qui[porteur].pose !== 'porte') tenus += dessin; else objets += dessin;
            if (eff === 'brille') objets += [0, 1, 2, 3, 4, 5, 6, 7].map(j => { const a = j * .785, q = .5 + .5 * Math.sin(T * 6 + j); return `<path d="M${cxx + Math.sin(a) * pos.t * .62} ${cy - Math.cos(a) * pos.t * .62}L${cxx + Math.sin(a) * pos.t * (.68 + q * .08)} ${cy - Math.cos(a) * pos.t * (.68 + q * .08)}" stroke="${d.col(main === 'filaire' ? S.accent : 'orange')}" stroke-width="9" stroke-linecap="round"/>`; }).join('');
            if (eff === 'barre') { const q = borne(bas / .35), b = pos.t * .46; if (q > 0) devant += `<path d="M${cxx - b} ${cy - b}L${cxx - b + 2 * b * Math.min(1, q * 2)} ${cy - b + 2 * b * Math.min(1, q * 2)}${q > .5 ? `M${cxx + b} ${cy - b}L${cxx + b - 2 * b * (q * 2 - 1)} ${cy - b + 2 * b * (q * 2 - 1)}` : ''}" stroke="${main === 'filaire' || S.palette === 'style' ? S.accent : '#d9342b'}" stroke-width="${pos.t * .075}" stroke-linecap="round" fill="none"/>`; }
            if ((eff === 'monte' || eff === 'baisse') && bas > 0) { const m = eff === 'monte' ? -1 : 1, x = Math.min(W - 60, cxx + pos.t * .58), l = Math.min(150, bas * 260); devant += `<path d="M${x} ${cy - m * 70}v${m * l}m-26 ${-m * 28}l26 ${m * 28}l26 ${-m * 28}" stroke="${main === 'filaire' ? S.accent : d.col(m < 0 ? 'vert' : 'rouge')}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`; }
            if (c.nom && !tenu) devant += `<g opacity="${borne((v - (trace ? .7 : .15)) / .2)}">${etiquette(c.nom, pos.x, pos.y + (trace ? 84 : auSol ? 72 : 78), trace ? 64 : pl.c.length > 2 ? 36 : 44, vives[(i + 1) % 5], 0, pl.c.length > 1 ? W * .94 / Math.min(pl.c.length, vertical ? 3 : 4) : W * .8)}</g>`;
          });
          // Une flèche d'un objet au suivant : l'argent part, une chose en devient une autre.
          if (s.fleche) for (let i = 1; i < pl.c.length; i++) { const a = pl.c[i - 1], b = pl.c[i], k = doux((t - this.at[i] + .25) / .4); if (k > 0 && Math.abs(a.y - b.y) < 60) { const x0 = a.x + a.t * .5, x1 = b.x - b.t * .5, y = a.y - a.t * .5, xk = mix(x0, x1, k); devant += `<path d="M${x0} ${y}H${xk}m-20 -18l20 18l-20 18" fill="none" stroke="${main === 'filaire' ? S.accent : d.trait2 && main !== 'neon' ? d.trait2 : S.encre}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`; } }
          if (txt && main !== 'filaire' && t > this.tx) { const k = av(t - this.tx); devant += `<g transform="translate(${W / 2} ${top + 56}) scale(${k}) translate(${-W / 2} ${-top - 56})">${etiquette(txt, W / 2, top + 62, trace ? 86 : 62, 'rouge', main === 'encre' ? -2 : main === 'plat' ? -2.5 : 0)}</g>`; }
          const corps = objets + gens + tenus;
          if (main === 'neon') { reflet = `<g transform="translate(0 ${2 * SOL}) scale(1 -1)" opacity=".13">${corps}</g><rect x="0" y="${SOL + 150}" width="${W}" height="${H / u - SOL}" fill="${S.fond}" opacity=".75"/>`; }
          const de = r.querySelector('.de'); de.innerHTML = main === 'neon' ? reflet + `<g filter="url(#lueur)">${corps}</g>${devant}` : corps + devant;
          if (trace) {  // la main suit la ligne qui se trace
            const c = de.querySelector('.cours'); let x = W * .86, y = SOL + 260;
            if (c) { try { const l = c.getTotalLength(), pt = c.getPointAtLength(l * (1 - (+c.getAttribute('stroke-dashoffset') || 0))), m = de.getScreenCTM().inverse().multiply(c.getScreenCTM()); x = pt.x * m.a + pt.y * m.c + m.e; y = pt.x * m.b + pt.y * m.d + m.f; } catch { /* forme sans longueur */ } }
            const fin = Math.max(0, ...this.at.map(a => a + .95)), part = c ? 0 : doux((t - fin) / .45); plume = [x + part * 500, y + part * 700];
            if (c || t < fin + .5 || this.at.some(a => t > a - .35 && t < a)) de.insertAdjacentHTML('beforeend', `<g transform="translate(${plume[0]} ${plume[1]}) scale(1.35)">${main === 'kraft' ? MAIN_FEUTRE('#f3c79a', '#ffe4c8', 1) : MAIN_FEUTRE('#6b432b', '#c99a7d', 0)}</g>`);
          }
          const su = r.querySelector('.su'), gt = r.querySelector('.gt'); if (su) su.style.opacity = .6 * borne(t / .3); if (gt) { const k = sortie((t - Math.min(this.tx, .5)) / .35); gt.style.opacity = k; gt.style.transform = `scale(${mix(1.12, 1, k)})`; }
        },
      };
    },
  };
}
export const LUEUR = '<svg width="0" height="0" style="position:absolute"><filter id="lueur" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>';
export { HUMEURS };
