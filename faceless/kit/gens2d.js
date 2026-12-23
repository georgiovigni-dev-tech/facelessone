/**
 * Les PERSONNAGES dessinés des scènes à plat (scene2d.js). Pieds en (0, 0), environ 290 de haut.
 *
 *   personnage(d, look, pose, humeur, t) → SVG
 *
 * look : { genre: 'h' | 'f', age: 'enfant' | 'adulte' | 'vieux', peau, cheveux, coiffure, haut, bas, tenue, accessoire }
 * `d` porte la main du style : d.corps vaut 'plein' (habillé), 'contour' (silhouette au trait, sans visage),
 * 'blanc' (silhouette pleine) ou 'baton' (bonhomme au trait).
 */
const rad = Math.PI / 180;
const va = (x, y, a, l) => [x + Math.sin(a * rad) * l, y + Math.cos(a * rad) * l];

/** Angles depuis la verticale basse, [haut, bas] de chaque membre. pas : amplitude de la marche. */
export const GESTES = {
  debout: { g: [-14, -6], d: [14, 6] },
  marche: { pas: 27 }, court: { pas: 50, pench: 12 },
  joie: { g: [-146, -164], d: [146, 164], saut: 1 }, salut: { g: [-14, -6], d: [128, 172], agite: 1 },
  pense: { g: [-24, 52], d: [52, -158], tete: 5 }, triste: { g: [-9, 0], d: [9, 0], tete: 10, bas: 7 },
  montre: { g: [-14, -6], d: [94, 88] }, montre_haut: { g: [-14, -6], d: [138, 146] },
  pousse: { g: [58, 84], d: [74, 88], jg: [-32, -26], jd: [22, -10], pench: 16 },
  porte: { g: [-152, 168], d: [152, -168] }, tient: { g: [-26, 66], d: [26, -66] }, telephone: { g: [-14, -6], d: [75, -158], tete: 6 },
  hausse: { g: [-34, -118], d: [34, 118] }, bras_croises: { g: [-26, 82], d: [26, -82] }, peur: { g: [-40, 158], d: [40, -158], tremble: 1 },
  assis: { g: [-20, 38], d: [22, -38], assis: 1 }, dort: { g: [-8, 0], d: [8, 0], couche: 1 }, tombe: { g: [-120, -140], d: [100, 130], couche: 2 },
  epuise: { g: [4, 10], d: [16, 8], pench: 20, bas: 12, tete: 16 }, travaille: { g: [-30, 60], d: [34, -70], agite: 2 },
};
export const HUMEURS = ['neutre', 'sourire', 'rire', 'triste', 'pleure', 'colere', 'surprise', 'peur', 'pense', 'fatigue'];

function visage(d, h, t, cx, cy, vieux) {
  const ink = d.trait2 || '#1f2430', plat = !d.contour, clin = (t + .7) % 3.3 < .11 || h === 'fatigue', q = (c, w = 4) => `<path d="${c}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const g = h === 'surprise' || h === 'peur' ? 1.28 : 1, reg = h === 'pense' ? [3, -4] : h === 'triste' || h === 'pleure' ? [0, 3] : [Math.sin(t * .9) * 1.6, 0];
  const oeil = x => clin || h === 'rire' ? q(`M${cx + x - 7} ${cy + (h === 'rire' ? 1 : 0)}q7 ${h === 'rire' ? -9 : h === 'fatigue' ? 5 : 2} 14 0`) : plat
    ? `<ellipse cx="${cx + x}" cy="${cy}" rx="${8 * g}" ry="${9.5 * g}" fill="#fff"/><circle cx="${cx + x + reg[0]}" cy="${cy + reg[1]}" r="${4.4}" fill="${ink}"/>`
    : `<circle cx="${cx + x + reg[0]}" cy="${cy + reg[1]}" r="${4.6 * g}" fill="${ink}"/>`;
  const s = { colere: [-15, -9, -1], triste: [-10, -15, 1], pleure: [-10, -16, 1], peur: [-15, -20, 1], surprise: [-21, -21, 0], pense: [-14, -18, 0] }[h] || [-16, -17, 0];
  const sourcils = q(`M${cx - 21} ${cy + (s[2] < 0 ? s[1] - 8 : s[0])}L${cx - 6} ${cy + (s[2] < 0 ? s[1] + 2 : s[1])}`) + q(`M${cx + 21} ${cy + (s[2] < 0 ? s[1] - 8 : s[0])}L${cx + 6} ${cy + (s[2] < 0 ? s[1] + 2 : s[1])}`);
  const by = cy + 20, bouche = {
    sourire: q(`M${cx - 10} ${by - 3}q10 10 20 0`), rire: `<path d="M${cx - 12} ${by - 5}h24q-2 16 -12 16t-12 -16Z" fill="#8c2b2b"/><path d="M${cx - 10} ${by - 5}h20v4h-20Z" fill="#fff"/>`, triste: q(`M${cx - 9} ${by + 3}q9 -9 18 0`), pleure: q(`M${cx - 10} ${by + 4}q5 -9 10 -3t10 1`),
    colere: q(`M${cx - 10} ${by + 3}q10 -8 20 0`, 5), surprise: `<ellipse cx="${cx}" cy="${by + 1}" rx="6" ry="8" fill="#6d2323"/>`, peur: q(`M${cx - 11} ${by + 1}l5 -5l6 5l6 -5l5 5`), pense: q(`M${cx - 4} ${by}h12`), fatigue: q(`M${cx - 8} ${by + 1}h15`), neutre: q(`M${cx - 8} ${by}h16`),
  }[h] || q(`M${cx - 8} ${by}q8 6 16 0`);
  const larmes = h === 'pleure' ? [-13, 13].map((x, i) => { const y = ((t * 40 + i * 13) % 26); return `<path d="M${cx + x} ${cy + 9 + y}q5 8 0 11t0 -11Z" fill="#5aa9ea"/>`; }).join('') : h === 'peur' ? `<path d="M${cx + 28} ${cy - 16}q6 9 0 13t0 -13Z" fill="#5aa9ea"/>` : '';
  return oeil(-13) + oeil(13) + sourcils + bouche + larmes + (vieux ? q(`M${cx - 25} ${cy + 8}l5 3M${cx + 25} ${cy + 8}l-5 3`, 2.5) : '');
}

/** Cheveux : [derrière la tête, devant]. */
function coiffe(d, k, x, y) {
  const c = k.cheveux || 'noir', cap = d.P(`M${x - 36} ${y + 2}C${x - 42} ${y - 52} ${x + 42} ${y - 52} ${x + 36} ${y + 2}C${x + 31} ${y - 14} ${x + 14} ${y - 21} ${x} ${y - 19}C${x - 16} ${y - 21} ${x - 31} ${y - 14} ${x - 36} ${y + 2}Z`, c);
  switch (k.coiffure) {
    case 'chauve': return ['', k.age === 'vieux' ? d.C(x - 34, y + 3, 9, c) + d.C(x + 34, y + 3, 9, c) : ''];
    case 'afro': return [d.C(x, y - 14, 50, c), cap];
    case 'long': return [d.R(x - 42, y - 38, 84, 104, 36, c), cap];
    case 'queue': return [d.E(x + 42, y + 6, 15, 34, c), cap];
    case 'chignon': return [d.C(x, y - 46, 18, c), cap];
    case 'boucles': return ['', [-32, -17, 0, 17, 32].map((v, i) => d.C(x + v, y - 25 - (i % 2 ? 11 : i === 2 ? 14 : 0), 15, c)).join('')];
    case 'tresses': return [[-1, 1].map(s => [0, 1, 2, 3].map(i => d.C(x + s * 39, y + 6 + i * 16, 9, c)).join('')).join(''), cap];
    case 'foulard': return [d.C(x + 30, y - 38, 15, k.haut), d.P(`M${x - 38} ${y - 4}C${x - 44} ${y - 60} ${x + 44} ${y - 60} ${x + 38} ${y - 4}C${x + 20} ${y - 22} ${x - 20} ${y - 22} ${x - 38} ${y - 4}Z`, k.haut)];
    default: return ['', cap];
  }
}

function baton(d, k, p, h, t, o0) {
  // Un bâton se lit les membres écartés.
  const ec = (l, q) => Math.abs(l[0]) < q && !p.pas && !p.assis ? [l[0] < 0 ? -q : q, (l[0] < 0 ? -1 : 1) * Math.max(q - 5, Math.abs(l[1])) * (l[1] * l[0] < 0 ? -1 : 1)] : l, o = { ...o0, bg: ec(o0.bg, 32), bd: ec(o0.bd, 32), jg: ec(o0.jg, 19), jd: ec(o0.jd, 19) };
  const s = o.s, ink = d.trait2, w = 7, li = (c, l = w, col = ink) => `<path d="${c}" fill="none" stroke="${col}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"/>`, by = -112 + o.by, cy = -188 + o.by;
  const bras = (a, x) => { const m = va(x, cy + 10, a[0], 44), e = va(...m, a[1], 40); return `M${x} ${cy + 10}L${m.join(' ')}L${e.join(' ')}`; }, jambe = (a, x) => { const m = va(x, by, a[0], 55), e = va(...m, a[1], 55); return `M${x} ${by}L${m.join(' ')}L${e.join(' ')}`; };
  return li(`M0 ${by}L0 ${cy - 6}`) + li(bras(o.bg, 0) + bras(o.bd, 0) + jambe(o.jg, 0) + jambe(o.jd, 0)) + `<circle cx="${o.tx}" cy="${cy - 46}" r="40" fill="${d.clairTete || 'none'}" stroke="${ink}" stroke-width="${w}"/>`
    + li(`M-20 ${cy - 2}Q0 ${cy + 12} 20 ${cy - 2}M14 ${cy + 2}L${20 + s * 6} ${cy + 34}`, 10, d.col(k.haut)) + visage({ trait2: ink, contour: 1 }, h, t, o.tx, cy - 48);
}

export function personnage(d, k, pose, humeur, t) {
  const p = GESTES[pose] || GESTES.debout, vite = p.pas > 40 ? 11 : 6.6, s = p.pas ? Math.sin(t * vite) : 0, a = p.pas || 0, souffle = Math.sin(t * 2.1);
  const pl = (l, k1) => l.map((v, i) => v + (i ? k1 * .6 : k1)), ag = p.agite === 1 ? Math.sin(t * 10) * 16 : p.agite === 2 ? Math.sin(t * 9) * 14 : souffle * 1.6;
  const bras = p.pas ? [[-s * a, -s * a + (p.pas > 40 ? 75 : 24)], [s * a, s * a + (p.pas > 40 ? 75 : 24)]] : [pl(p.g, p.agite === 2 ? -ag : -souffle * 1.6), [p.d[0], p.d[1] + ag]];
  const assis = p.assis, o = {
    s, bg: bras[0], bd: bras[1], tx: (p.tete || 0) + (p.pench ? 9 : 0),
    jg: p.pas ? [s * a, s * a - Math.max(0, -s) * a * 1.5] : assis ? [58, 0] : p.jg || [-5, -2], jd: p.pas ? [-s * a, -s * a - Math.max(0, s) * a * 1.5] : assis ? [74, 2] : p.jd || [5, 2],
    by: (p.saut ? -Math.abs(Math.sin(t * 5)) * 24 : p.pas ? -Math.abs(Math.cos(t * vite)) * 6 : 0) + (assis ? 42 : 0),
  };
  const tremble = p.tremble ? Math.sin(t * 46) * 2 : 0, couche = p.couche, ech = k.age === 'enfant' ? .7 : k.age === 'vieux' ? .95 : 1;
  let r;
  if (d.corps === 'baton') r = baton(d, k, p, humeur, t, o);
  else {
    const nuit = d.corps === 'contour', blanc = d.corps === 'blanc', hip = -110 + o.by, ep = -192 + o.by + (p.bas || 0) * .5, tete = -238 + o.by + (p.bas || 0);
    const haut = blanc ? d.silhouette : k.haut, bas = blanc ? d.silhouette : k.bas, peau = blanc ? d.silhouette : nuit ? 'peau' : k.peau, robe = k.tenue === 'robe' && !p.pas;
    const jambe = (l, x) => { const m = va(x, hip, l[0], assis ? 46 : 53), e = va(...m, l[1], assis ? 64 : 51); return d.M([[x, hip], m, e], blanc ? 23 : 25, robe ? peau : bas) + (blanc ? d.E(e[0] + 6, e[1] + 3, 17, 9, haut) : d.P(`M${e[0] - 13} ${e[1] - 5}h22q15 3 16 14h-38Z`, k.age === 'enfant' ? 'rouge' : 'noir')); };
    const epx = k.genre === 'f' ? 24 : 28, membre = (l, x) => { const m = va(x, ep + 12, l[0], 43), e = va(...m, l[1], 41), manche = k.tenue === 'tshirt' || robe; return manche && !nuit && !blanc ? d.M([[x, ep + 12], m, e], 16, peau) + d.M([[x, ep + 12], va(x, ep + 12, l[0], 25)], 21, haut) + d.C(...e, 10, peau) : d.M([[x, ep + 12], m, e], blanc ? 18 : 20, haut) + d.C(...va(...e, l[1], 5), 10.5, peau); };
    const devant = l => { const e = va(...va(0, 0, l[0], 43), l[1], 41); return Math.abs(l[1]) > 40 && e[1] > -60; };
    const torse = robe
      ? d.P(`M${-epx - 3} ${ep + 6}Q${-epx} ${ep - 6} -12 ${ep - 8}H12Q${epx} ${ep - 6} ${epx + 3} ${ep + 6}L20 ${hip - 26}L42 ${hip + 44}Q0 ${hip + 56} -42 ${hip + 44}L-20 ${hip - 26}Z`, haut)
      : d.P(`M${-epx - 5} ${ep + 14}Q${-epx - 4} ${ep - 7} -13 ${ep - 8}H13Q${epx + 4} ${ep - 7} ${epx + 5} ${ep + 14}L${epx} ${hip + 9}Q0 ${hip + 16} ${-epx} ${hip + 9}Z`, haut);
    const details = nuit || blanc ? '' : ({
      sweat: d.L(`M-9 ${ep}V${ep + 24}M9 ${ep}V${ep + 24}`, 4, 'blanc') + d.L(`M-19 ${hip - 10}Q-15 ${hip - 34} -8 ${hip - 34}H8Q15 ${hip - 34} 19 ${hip - 10}`, 3.5, d.nuance(k.haut)),
      chemise: d.L(`M0 ${ep + 2}V${hip + 6}`, 3, d.nuance(k.haut)) + d.P(`M-13 ${ep - 9}L0 ${ep + 7}L-15 ${ep + 13}ZM13 ${ep - 9}L0 ${ep + 7}L15 ${ep + 13}Z`, 'blanc') + [20, 38, 56].map(y => d.C(5, ep + y, 2, 'blanc')).join(''),
      costume: d.P(`M-13 ${ep - 9}H13L0 ${ep + 44}Z`, 'blanc') + d.P(`M-5 ${ep - 3}H5L7 ${ep + 32}L0 ${ep + 42}L-7 ${ep + 32}Z`, 'rouge') + d.L(`M-14 ${ep - 8}L-2 ${ep + 46}V${hip + 6}M14 ${ep - 8}L2 ${ep + 46}`, 3.5, d.nuance(k.haut)),
      blouse: d.P(`M${-epx - 6} ${ep + 10}Q${-epx} ${ep - 8} -13 ${ep - 8}L-3 ${ep + 30}V${hip + 34}H${-epx - 5}ZM${epx + 6} ${ep + 10}Q${epx} ${ep - 8} 13 ${ep - 8}L3 ${ep + 30}V${hip + 34}H${epx + 5}Z`, 'blanc'),
      tablier: d.P(`M-17 ${ep + 16}H17V${ep + 40}H25V${hip + 30}H-25V${ep + 40}H-17Z`, 'blanc') + d.L(`M-17 ${ep + 16}L-12 ${ep - 7}M17 ${ep + 16}L12 ${ep - 7}`, 4, 'blanc'),
      uniforme: d.L(`M-24 ${hip - 6}H24`, 9, 'noir') + d.C(-13, ep + 22, 6, 'or') + d.L(`M0 ${ep}V${hip - 12}`, 3, d.nuance(k.haut)),
      tshirt: d.L(`M-13 ${ep - 7}Q0 ${ep + 6} 13 ${ep - 7}`, 4, d.nuance(k.haut)),
    }[k.tenue] || '');
    const tx = o.tx, [ch0, ch1] = nuit ? ['', d.P(`M${tx - 33} ${tete - 2}C${tx - 38} ${tete - 48} ${tx + 38} ${tete - 48} ${tx + 33} ${tete - 2}Q${tx} ${tete - 22} ${tx - 33} ${tete - 2}Z`, 'fer')] : blanc ? ['', ''] : coiffe(d, k, tx, tete);
    const acc = nuit || blanc ? '' : ({
      lunettes: `<g fill="none" stroke="${d.trait2 || '#1f2430'}" stroke-width="4"><circle cx="${tx - 13}" cy="${tete}" r="11"/><circle cx="${tx + 13}" cy="${tete}" r="11"/><path d="M${tx - 2} ${tete}h4"/></g>`,
      casquette: d.P(`M${tx - 36} ${tete - 14}C${tx - 36} ${tete - 54} ${tx + 36} ${tete - 54} ${tx + 36} ${tete - 14}Z`, k.haut) + d.R(tx + 4, tete - 20, 52, 9, 5, k.haut),
      chapeau: d.P(`M${tx - 28} ${tete - 20}L${tx - 22} ${tete - 58}H${tx + 22}L${tx + 28} ${tete - 20}Z`, 'bois') + d.R(tx - 52, tete - 26, 104, 11, 5, 'bois'),
      casque: d.P(`M${tx - 40} ${tete - 12}C${tx - 40} ${tete - 58} ${tx + 40} ${tete - 58} ${tx + 40} ${tete - 12}Z`, 'jaune') + d.R(tx - 46, tete - 18, 92, 9, 4, 'jaune'),
      toque: d.R(tx - 27, tete - 52, 54, 34, 4, 'blanc') + d.C(tx - 20, tete - 58, 19, 'blanc') + d.C(tx + 20, tete - 58, 19, 'blanc') + d.C(tx, tete - 66, 20, 'blanc'),
      couronne: d.P(`M${tx - 30} ${tete - 20}L${tx - 34} ${tete - 58}L${tx - 14} ${tete - 40}L${tx} ${tete - 66}L${tx + 14} ${tete - 40}L${tx + 34} ${tete - 58}L${tx + 30} ${tete - 20}Z`, 'or'),
      képi: d.P(`M${tx - 36} ${tete - 18}L${tx - 40} ${tete - 46}Q${tx} ${tete - 62} ${tx + 40} ${tete - 46}L${tx + 36} ${tete - 18}Z`, 'nuit') + d.R(tx - 38, tete - 22, 76, 9, 4, 'noir') + d.C(tx, tete - 36, 6, 'or'),
    }[k.accessoire] || '');
    const cape = k.tenue === 'cape' && !blanc ? d.P(`M-24 ${ep}H24L${52 + souffle * 5} ${hip + 74}Q0 ${hip + 88} ${-52 + souffle * 5} ${hip + 74}Z`, 'rouge') : '';
    const chaise = assis ? d.R(-32, hip + 4, 92, 13, 5, 'brun') + d.R(-36, hip - 82, 12, 100, 5, 'brun') + d.L(`M-28 ${hip + 16}V0M52 ${hip + 16}V0`, 10, 'brun') : '';
    const cou = d.R(tx * .6 - 9, tete + 22, 18, 26, 5, peau), t0 = blanc ? d.C(tx, tete + 2, 36, haut) : d.E(tx, tete, 33, 37, peau) + (nuit ? '' : d.C(tx - 33, tete + 4, 7, peau) + d.C(tx + 33, tete + 4, 7, peau));
    const av = [[o.bg, -epx], [o.bd, epx]], derriere = av.filter(([l]) => !devant(l)), avant = av.filter(([l]) => devant(l)), pas = p.pas || pose === 'pousse';
    r = cape + ch0 + chaise + (pas ? membre(o.bg, -epx + 6) : '') + jambe(o.jg, assis ? -8 : -12) + jambe(o.jd, assis ? -4 : 12) + (pas ? '' : derriere.map(([l, x]) => membre(l, x)).join('')) + cou + torse + details + (pas ? membre(o.bd, epx - 6) : '')
      + t0 + (nuit || blanc ? '' : visage(d, humeur, t, tx, tete + 3, k.age === 'vieux')) + ch1 + acc + (pas ? '' : avant.map(([l, x]) => membre(l, x)).join(''));
  }
  if (p.pench) r = `<g transform="rotate(${p.pench} 0 -100)">${r}</g>`;
  if (couche === 1) return `<g transform="scale(${ech})">${d.R(-176, -112, 14, 112, 4, 'brun')}${d.R(160, -74, 14, 74, 4, 'brun')}${d.R(-164, -52, 326, 30, 6, 'blanc')}${d.R(-152, -78, 84, 30, 13, 'creme')}<g transform="translate(146 -76) rotate(-90)">${r}</g>${d.P(`M-54 -92Q40 ${-128 - souffle * 4} 160 -88V-30H-54Z`, 'bleu')}</g>`;
  if (couche === 2) return `<g transform="scale(${ech}) translate(140 -26) rotate(-90)">${r}</g>`;
  return `<g transform="translate(${tremble} 0) scale(${ech})">${r}</g>`;
}
/** Où se trouve la main droite d'un geste (pour y poser un objet), et le sommet de la tête. */
export function reperes(k, pose) {
  const p = GESTES[pose] || GESTES.debout, e = k.age === 'enfant' ? .7 : k.age === 'vieux' ? .95 : 1, b = p.d || [20, 60], m = va(28, -180, b[0], 43), h = va(...m, b[1], 46), bas = p.assis ? 42 : 0;
  return { main: [h[0] * e, (h[1] + bas) * e], tete: (-300 + bas) * e, couche: p.couche };
}
