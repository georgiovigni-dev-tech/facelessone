/**
 * Moteur MOTION DESIGN : une vidéo décrite en données (une ligne par scène), dessinée en code.
 * L'agent choisit la scène et écrit les textes ; mise en page, rythme, transitions et calage sur
 * la voix sont faits ici. window.rendre(t) ne dépend que de t (à attendre s'il y a une vraie vidéo).
 *
 *   lancer({ largeur, hauteur, duree, style, scenes: [{ t, type, ... }], mots: [[mot, debut, fin]],
 *            sous_titres: 'bas' | 'centre' | false, progression: true })
 *
 * `style` = un nom de STYLES, ou une ALLURE en données : { base: 'papier', fond: '#fff', accent: … }.
 * Un nouveau format ou un nouveau style n'est donc jamais du code : seulement une allure.
 */
import { preparerManiere } from './manieres.js';
import { LUEUR, scenesDessinees } from './scene2d.js';
import { chargerDessins, hypno, scenesPlus } from './scenes-motion.js';

/* ---------- Styles : une palette, deux polices, un fond, une matière de trait ---------- */
const F = (n, g) => `https://cdn.jsdelivr.net/npm/@fontsource/${n}/files/${n}-latin-${g}-normal.woff2`;
export const STYLES = {
  'papier':     { nom: 'Papier',            fond: '#f3ecdf', encre: '#1d1b18', accent: '#e4572e', second: '#2f6f6a', doux: '#e3d8c4', titre: ['bricolage-grotesque', 800], corps: ['bricolage-grotesque', 500], motif: 'grain', rayon: 26, trait: 7 },
  'suisse':     { nom: 'Affiche suisse',    fond: '#ffffff', encre: '#111111', accent: '#e30613', second: '#111111', doux: '#ececec', titre: ['inter', 900], corps: ['inter', 500], motif: 'grille', rayon: 0, trait: 10, serre: -.045 },
  'nuit':       { nom: 'Présentation nuit', fond: '#0b0d12', encre: '#f5f6f8', accent: '#6ea8ff', second: '#ffb86b', doux: '#1b2030', titre: ['manrope', 800], corps: ['manrope', 500], motif: 'halo', rayon: 34, trait: 6 },
  'tableau':    { nom: 'Tableau noir',      fond: '#23382f', encre: '#f4f1e6', accent: '#ffd45e', second: '#ff9d8a', doux: '#2f493e', titre: ['patrick-hand', 400], corps: ['patrick-hand', 400], motif: 'craie', maniere: 'craie', rayon: 18, trait: 7, grand: 1.18 },
  'neon':       { nom: 'Néon',              fond: '#0a0614', encre: '#ffffff', accent: '#ff3d9a', second: '#29e6ff', doux: '#1d1233', titre: ['outfit', 800], corps: ['outfit', 400], motif: 'neon', maniere: 'neon', rayon: 40, trait: 7, lueur: true },
  'editorial':  { nom: 'Magazine',          fond: '#f7f3ee', encre: '#231a16', accent: '#9c2f22', second: '#c79a4b', doux: '#e9dfd3', titre: ['playfair-display', 800], corps: ['source-serif-4', 400], motif: 'filets', maniere: 'gravure', rayon: 4, trait: 4 },
  'plan':       { nom: 'Plan technique',    fond: '#113c78', encre: '#eaf3ff', accent: '#ffe066', second: '#8fd0ff', doux: '#1b4d92', titre: ['space-grotesk', 700], corps: ['space-grotesk', 400], motif: 'quadrillage', maniere: 'plan', rayon: 0, trait: 4 },
  'pop':        { nom: 'Pop',               fond: '#ffd23f', encre: '#16130a', accent: '#ff3b5c', second: '#3a4bff', doux: '#ffc21a', titre: ['archivo-black', 400], corps: ['archivo', 600], motif: 'points', maniere: 'comic', rayon: 30, trait: 10, ombre: true },
};

/** Ce que l'agent peut demander : le serveur en tire les listes et les contrôles. */
export const CATALOGUE = {
  scenes: ['titre', 'mot', 'chiffre', 'liste', 'etapes', 'comparaison', 'barres', 'courbe', 'anneau', 'schema', 'frise', 'citation', 'fin',
    'scene', 'dessin', 'photo', 'calcul', 'sms', 'post', 'quiz', 'choix', 'rang', 'recit', 'extrait',
    'scene3d', 'coupe3d', 'duel3d', 'produit3d', 'podium3d', 'foot3d', 'carte3d'],
  styles: Object.keys(STYLES), transitions: ['volet', 'glisse', 'zoom', 'rideau', 'coupe'],
};

/* ---------- Outils ---------- */
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const sortie = k => 1 - Math.pow(1 - borne(k), 4);
const entree = k => Math.pow(borne(k), 3);
const doux = k => { k = borne(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const ressort = k => { k = borne(k); return k === 1 ? 1 : 1 - Math.exp(-6.2 * k) * Math.cos(9 * k); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nu = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const clarte = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contraste = (a, b) => { const [x, y] = [clarte(a), clarte(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const nombre = (v, dec) => { const [e, d] = Math.abs(v).toFixed(dec).split('.'); return (v < 0 ? '−' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + (d ? ',' + d : ''); };
const decimales = v => (String(v).split('.')[1] || '').length;
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const SVG = (l, h, c) => `<svg width="${l}" height="${h}" viewBox="0 0 ${l} ${h}" style="overflow:visible;display:block">${c}</svg>`;

export async function lancer(P) {
  window.READY = false;
  const L = P.largeur || 1080, H = P.hauteur || 1920, al = typeof P.style === 'object' && P.style ? P.style : { base: P.style }, S = { ...(STYLES[al.base] || STYLES.papier), ...al }, vertical = H >= L;
  S.surTotal ??= contraste(S.accent, S.encre) >= 3 ? S.accent : S.fond; S.clair = clarte(S.fond) > .35;
  const M = Math.round(Math.min(L, H) * .085), LU = L - 2 * M;            // marge et largeur utile
  const LG = P.sous_titres === false ? null : S.legende, enHaut = LG?.forme === 'phrase' && vertical;  // légende : la phrase dite, écrite autrement que des sous-titres du bas
  const HAUT = enHaut ? H * .265 : vertical ? H * .13 : H * .11, BAS = enHaut ? H * .15 : vertical ? H * .21 : H * .2;  // zones couvertes par l'interface des téléphones et les sous-titres
  const HU = H - HAUT - BAS, G = S.grand || 1;
  window.SIZE = [L, H]; window.DUR = P.duree; window.MUSIQUE = P.musique || 'douce';  // la piste est fabriquée au montage (son.js)
  const MA = preparerManiere(S), surCouleur = c => contraste(c, S.fond) >= contraste(c, S.encre) ? S.fond : S.encre;
  const dessins = chargerDessins(P.scenes), centre = P.sous_titres === 'centre';

  const polices = [['Titre', ...S.titre], ['Corps', ...S.corps]]; if (Array.isArray(LG?.police)) polices.push(['Leg', ...LG.police]);
  await Promise.all(polices.map(async ([nom, f, g]) => {
    try { const p = await new FontFace(nom, `url(${F(f, g)})`).load(); document.fonts.add(p); } catch (e) { console.warn('police', f, e.message); }
  }));

  document.head.append(el(`<style>
    *{box-sizing:border-box;margin:0;padding:0} html,body{width:${L}px;height:${H}px;overflow:hidden;background:${S.fond}}
    body{color:${S.encre};font-family:Corps,sans-serif;-webkit-font-smoothing:antialiased;position:relative}
    .sc{position:absolute;inset:0;overflow:hidden;background:${S.motif === 'hypno' ? 'transparent' : S.fond};will-change:transform}
    .z{position:absolute;left:${M}px;top:${HAUT}px;width:${LU}px;height:${HU}px;display:flex;flex-direction:column;justify-content:center;transform-origin:50% 45%}
    .ti{font-family:Titre,sans-serif;line-height:1.02;letter-spacing:${S.serre ?? -.02}em;text-wrap:balance}
    .li{display:block;overflow:hidden;padding:.06em 0 .14em;margin-bottom:-.12em}.li>span{display:inline-block;white-space:pre}
    .ac{${S.surligne ? `background:${S.surligne};color:${S.surSurligne || S.encre};padding:0 .12em;margin:0 -.06em;border-radius:.08em` : `color:${S.accent}`}} .nb.ac,.gu.ac{background:none;color:${S.accent}} .m{
      display:inline-block;white-space:pre}
    .carte{background:${S.doux};border-radius:${S.rayon}px;${S.ombre ? `box-shadow:12px 12px 0 ${S.encre};border:6px solid ${S.encre};` : ''}}
    .cap{position:absolute;left:${M}px;right:${M}px;${centre ? 'top:50%;transform:translateY(-50%)' : `bottom:${vertical ? H * .115 : H * .08}px`};text-align:center;font:${centre ? `${Math.round(128 * G)}px/1.12 Titre` : `${Math.round(66 * G)}px/1.25 Corps`},sans-serif;color:${centre ? '#fff' : S.encre};${centre ? '-webkit-text-stroke:22px #000;paint-order:stroke fill;' : ''}}
    .chap{position:absolute;left:${M}px;right:${M}px;top:${HAUT - 78}px;font:${Math.round(40 * G)}px/1 Corps,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:${S.accent}}
    .sour{position:absolute;left:${M}px;right:${M}px;bottom:${Math.max(BAS - 62, P.sous_titres === false || centre ? 0 : (vertical ? H * .115 : H * .08) + 66 * G * 1.25 + 14)}px;font:${Math.round(32 * G)}px/1.2 Corps,sans-serif;opacity:.75}
    .tamp{position:absolute;right:${M}px;bottom:${BAS + 20}px;padding:10px 40px;border:14px solid ${S.tampon || S.accent};color:${S.tampon || S.accent};background:${S.fond}e6;border-radius:16px;font:${Math.round(120 * G)}px/1.1 Titre,sans-serif;white-space:nowrap}
    .leg{position:absolute;left:${M}px;right:${M}px;text-align:center;z-index:805;text-wrap:balance}.leg span{display:inline-block;white-space:pre}
    .cap.img{color:#fff;-webkit-text-stroke:${Math.round(13 * G)}px #000c;paint-order:stroke fill}.cap.img span{-webkit-text-stroke:0}.cap.img span:not([style*=back]){-webkit-text-stroke:${Math.round(13 * G)}px #000c}
    .cap span{padding:0 .13em;margin:0 -.13em;border-radius:.2em;display:inline-block}
    ${S.entree === 'rebond' ? '.li{overflow:visible}' : ''} ${S.capitales ? '.ti{text-transform:uppercase}' : ''}
    ${MA?.feuille || ''}
    ${S.lueur ? `.ti,.lum{text-shadow:0 0 26px ${S.accent}aa,0 0 70px ${S.accent}55} svg .lum{filter:drop-shadow(0 0 14px ${S.accent})}` : ''}
  </style>`));
  if (MA) document.body.append(el(MA.defs)); document.body.append(el(LUEUR));

  /* ---------- Fond : une matière propre au style, qui dérive lentement ---------- */
  const motifs = {
    grain: () => `<svg width="100%" height="100%" style="position:absolute;inset:0;opacity:.3;mix-blend-mode:multiply;z-index:950"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .24 0 0 0 0 .16 0 0 0 .9 -.25"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`,
    craie: () => `<svg width="100%" height="100%" style="position:absolute;inset:0;opacity:.2;z-index:950"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.1 -.45"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`,
    grille: () => `<div style="position:absolute;inset:0;background:linear-gradient(90deg,${S.doux} 2px,transparent 2px) ${M}px 0/${LU / 4}px 100%"></div>`,
    quadrillage: () => `<div class="der" style="position:absolute;inset:-120px;background:linear-gradient(${S.second}2b 2px,transparent 2px) 0 0/120px 120px,linear-gradient(90deg,${S.second}2b 2px,transparent 2px) 0 0/120px 120px,linear-gradient(${S.second}14 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,${S.second}14 1px,transparent 1px) 0 0/24px 24px"></div>`,
    points: () => `<div class="der" style="position:absolute;inset:-120px;background:radial-gradient(${S.encre}1f 7px,transparent 8px) 0 0/44px 44px;-webkit-mask:linear-gradient(200deg,#000,transparent 55%)"></div>`,
    halo: () => `<div class="der" style="position:absolute;inset:-300px;background:radial-gradient(circle at 30% 28%,${S.accent}30,transparent 42%),radial-gradient(circle at 78% 82%,${S.second}1f,transparent 40%)"></div>`,
    neon: () => `<div class="der" style="position:absolute;inset:-300px;background:radial-gradient(circle at 72% 24%,${S.accent}38,transparent 40%),radial-gradient(circle at 20% 80%,${S.second}2e,transparent 42%)"></div>`,
    uni: () => '',
    cercle: () => `<div class="der" style="position:absolute;left:${L / 2 - Math.min(L, H) * .56}px;top:${H * .46 - Math.min(L, H) * .56}px;width:${Math.min(L, H) * 1.12}px;height:${Math.min(L, H) * 1.12}px;border-radius:50%;background:${S.doux}"></div>`,
    trame: () => `<div class="der" style="position:absolute;inset:-120px;background:radial-gradient(${S.encre}26 5px,transparent 6px) 0 0/24px 24px;-webkit-mask:linear-gradient(20deg,#000,transparent 60%)"></div>`,
    lignes: () => `<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,${S.encre}12 0 2px,transparent 2px 7px),radial-gradient(circle at 50% 45%,${S.accent}22,transparent 65%)"></div>`,
    relief: () => `<svg class="der" width="${L + 240}" height="${H + 240}" viewBox="0 0 ${L + 240} ${H + 240}" style="position:absolute;left:-120px;top:-120px">${[[.25, .3], [.82, .7]].map(([x, y], j) => Array.from({ length: 9 }, (_, i) => { const R = 90 + i * 95; return `<path d="M${Array.from({ length: 48 }, (_, k) => { const a = k / 48 * 2 * Math.PI, q = R * (1 + .16 * Math.sin(a * 3 + i * .5 + j) + .09 * Math.sin(a * 5 - i * .3)); return `${((L + 240) * x + Math.cos(a) * q).toFixed(0)} ${((H + 240) * y + Math.sin(a) * q).toFixed(0)}`; }).join('L')}Z" fill="none" stroke="${S.trace || S.encre}" stroke-opacity="${i % 3 ? .1 : .2}" stroke-width="3"/>`; }).join('')).join('')}</svg>`,
    ondes: () => `<svg class="der" width="${L + 240}" height="${H + 240}" style="position:absolute;left:-120px;top:-120px">${Array.from({ length: 7 }, (_, i) => { const y = (H + 240) * (i + .5) / 7; return `<path d="M0 ${y} C${L * .4} ${y - 190} ${L * .7} ${y + 190} ${L + 240} ${y - 40}" fill="none" stroke="${S.encre}" stroke-opacity=".09" stroke-width="3"/>`; }).join('')}</svg>`,
    etoiles: () => `<svg class="der" width="${L + 240}" height="${H + 240}" style="position:absolute;left:-120px;top:-120px">${Array.from({ length: 150 }, (_, i) => `<circle cx="${(i * 7919) % (L + 240)}" cy="${(i * 104729) % (H + 240)}" r="${1.5 + (i % 5) * .8}" fill="${i % 9 ? S.encre : S.accent}" opacity="${.25 + (i % 4) * .17}"/>`).join('')}</svg>`,
    hypno: () => '',
    filets: () => `<div style="position:absolute;left:${M}px;right:${M}px;top:${HAUT * .72}px;border-top:3px solid ${S.encre}"></div><div style="position:absolute;left:${M}px;right:${M}px;top:${HAUT * .72 + 9}px;border-top:1px solid ${S.encre}"></div>`,
  };

  /* ---------- Texte ---------- */
  const mesure = el(`<div style="position:absolute;visibility:hidden;left:0;top:0;width:${LU}px"></div>`); document.body.append(mesure);
  /** Plus grande taille qui tient dans la boîte ; renvoie les lignes telles que le navigateur les coupe. */
  function composer(texte, { max = 170, min = 34, l = LU, h = HU * .5, police = 'Titre', serre, inter = 1.06, num } = {}) {
    const mots = String(texte ?? '').trim().replace(/ +([?!:;»])/g, '\u00a0$1').replace(/« +/g, '«\u00a0').split(/[ \n\t]+/); let taille = Math.round(max * G), lignes = [];
    for (; taille >= min; taille -= 3) {
      mesure.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${l}px;font:${taille}px/${inter} ${police},sans-serif;letter-spacing:${serre ?? (police === 'Titre' ? S.serre ?? -.02 : 0)}em;text-wrap:balance${S.capitales && police === 'Titre' ? ';text-transform:uppercase' : ''}${num ? ';font-variant-numeric:tabular-nums' : ''}`;
      mesure.innerHTML = mots.map(m => `<span style="display:inline-block">${esc(m.replace(/\*/g, ''))}</span>`).join(' ');
      if (mesure.scrollWidth > l + 1 || mesure.scrollHeight > h) continue;
      break;
    }
    let y = null;
    [...mesure.children].forEach((s, i) => { if (y === null || Math.abs(s.offsetTop - y) > 4) { lignes.push([]); y = s.offsetTop; } lignes.at(-1).push(mots[i]); });
    return { taille: Math.max(taille, min), lignes };
  }
  /** Un titre en lignes masquées, prêtes à monter. Un mot entre *astérisques* prend la couleur d'accent. */
  function titre(texte, o = {}) {
    let fort = false; const c = composer(texte, o);
    const html = c.lignes.map(l => `<span class="li" style="text-align:${o.align || 'left'}"><span class="mo">${l.map(m => {
      const debut = m.startsWith('*'), fin = /\*[\s.,!?…:;»]*$/.test(m); if (debut) fort = true;
      const r = `<span class="${fort ? 'ac' : ''}">${esc(m.replace(/\*/g, ''))}</span>`; if (fin) fort = false; return r;
    }).join(' ')}</span></span>`).join('');
    return `<div class="ti" style="font-size:${c.taille}px;${o.css || ''}">${html}</div>`;
  }
  const ENTREES = {
    // Machine à écrire : lettre après lettre. À la main : le trait avance sans à-coups.
    machine: (m, loc, i, l) => { const n = [...l].slice(0, i).reduce((a, x) => a + x.textContent.length, 0), c = m.textContent.length, k = borne((loc * 34 - n) / c); m.style.clipPath = `inset(-20% ${100 - Math.floor(k * c) / c * 100}% -20% 0)`; },
    main: (m, loc, i, l) => { const n = [...l].slice(0, i).reduce((a, x) => a + x.textContent.length, 0), c = m.textContent.length; m.style.clipPath = `inset(-20% ${100 - borne((loc * 26 - n) / c) * 104}% -20% -5%)`; },
    rebond: (m, loc, i) => { const u = (loc - i * .12) / .7; m.style.opacity = borne(u * 6); m.style.transform = `scale(${mix(.3, 1, ressort(u))})`; m.style.transformOrigin = '20% 80%'; },
  };
  const monter = (r, loc, d = 0, pas = .07) => ENTREES[S.entree] ? r.querySelectorAll('.mo').forEach((m, i, l) => ENTREES[S.entree](m, loc - d, i, l)) : r.querySelectorAll('.mo').forEach((m, i) => { const k = sortie((loc - d - i * pas) / .6); m.style.transform = `translateY(${(1 - k) * 115}%) rotate(${(1 - k) * 3}deg)`; });
  const para = (texte, taille = 50, css = '') => `<div class="pa" style="font-size:${Math.round(taille * G)}px;line-height:1.3;${css}">${esc(texte)}</div>`;
  const paraitre = (n, loc, d, dy = 34) => { if (!n) return; const k = sortie((loc - d) / .55); n.style.opacity = k; n.style.transform = `translateY(${(1 - k) * dy}px)`; };

  /* ---------- Calage : un élément apparaît quand la voix le dit ---------- */
  // La transcription coupe parfois un mot en deux (« C » « 'est », « 60 » « 000 », « rien » « ? ») : on le recolle.
  const mots = []; for (const [m, d, f] of P.mots || []) { const av = mots.at(-1); if (av && (/^['’\-?!.,;:%…]/.test(m) || /['’]$/.test(av[0]) || (/^\d{3}\D?$/.test(m) && /^[\d\u202f]+$/.test(av[0])))) { av[0] += (/^\d/.test(m) ? '\u202f' : /^[?!;:%]/.test(m) ? '\u00a0' : '') + m; av[2] = f; } else mots.push([m, d, f]); }
  const VIDES = new Set('avec dans pour plus tout tous toute sans mais elle vous nous leur cette etre fait faire comme quand'.split(' '));
  // La voix dit « quinze », l'écran montre « 15 » : on reconnaît les deux.
  const LETTRES = Object.fromEntries('deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ').map((x, i) => [i + 2, x]).concat([[20, 'vingt'], [30, 'trente'], [40, 'quarante'], [50, 'cinquante'], [60, 'soixante'], [100, 'cent'], [1000, 'mille']]));
  function instants(items, debut, fin, textes, marge = .5, vite = false) {
    const n = items.length, utile = Math.max(.4, fin - debut - 1.1), trouve = []; let depuis = debut;
    const chercher = i => {
      const cles = String(textes[i] ?? '').split(/[\s’'\-]+/).map(nu).filter(m => (m.length > 3 && !VIDES.has(m)) || /^\d+$/.test(m)).flatMap(m => LETTRES[m] ? [m, LETTRES[m]] : [m]);
      return mots.find(m => m[1] >= depuis - .05 && m[1] < fin && cles.some(c => { const x = nu(String(m[0]).replace(/^(?:[a-z]|qu)['’]/i, '')); return x === c || (c.length > 4 && x.length > 4 && x.slice(0, 5) === c.slice(0, 5)); }));
    };
    for (let i = 0; i < n; i++) {
      if (items[i]?.a != null) { trouve.push(items[i].a); continue; }
      let w = chercher(i); const apres = w && i + 1 < n && chercher(i + 1); if (apres && apres[1] < w[1]) w = null;  // le suivant est dit avant : celui-ci ne doit pas le retarder
      if (w) { trouve.push(w[1] - debut - .12); depuis = w[2]; } else trouve.push(null);
    }
    // Ce que la voix ne dit pas se répartit entre ses voisins, toujours dans l'ordre.
    for (let i = 0; i < n; i++) if (trouve[i] == null) { let j = i; while (j < n && trouve[j] == null) j++; const a = i ? trouve[i - 1] : marge - .3, b = j < n ? trouve[j] : Math.max(a + .3, vite ? Math.min(utile, a + (j - i) * .8) : utile); trouve[i] = a + (b - a) / (j - i + (j < n ? 1 : 0)); }
    return trouve.map((x, i) => Math.max(i * .16, x));
  }

  /* ---------- Les scènes : construire(d) → { html, anime(racine, loc, duree) } ---------- */
  const enTete = (d, h = .2) => d.titre ? titre(d.titre, { max: vertical ? 104 : 92, h: HU * h, css: `margin-bottom:${vertical ? 64 : 34}px;` }) : '';
  const TYPES = {
    titre: d => ({
      html: `${d.sur ? `<div class="sur" style="font:${Math.round(58 * G)}px Corps;color:${S.accent};margin-bottom:26px">${esc(d.sur)}</div>` : ''}${titre(d.texte, { max: 215, h: HU * .5 })}
        <div class="tr" style="height:${S.trait + 5}px;width:${LU * .34}px;background:${S.accent};margin:44px 0 0;transform-origin:0 50%;border-radius:${S.rayon ? 99 : 0}px"></div>${d.sous ? para(d.sous, 54, 'margin-top:40px;max-width:92%') : ''}`,
      anime(r, l) { monter(r, l, .08); paraitre(r.querySelector('.sur'), l, 0); r.querySelector('.tr').style.transform = `scaleX(${sortie((l - .45) / .7)})`; paraitre(r.querySelector('.pa'), l, .65); },
    }),
    mot: d => {
      const m = String(d.texte).trim().split(/[ \n\t]+/), c = composer(d.texte, { max: 330, h: HU * .8, inter: .98 });
      return { html: `<div class="ti" style="font-size:${c.taille}px;line-height:.98;text-align:center">${c.lignes.map(l => `<div>${l.map(x => `<span class="m ${/\*/.test(x) ? 'ac' : ''}">${esc(x.replace(/\*/g, ''))}</span>`).join(' ')}</div>`).join('')}</div>`,
        prepare(deb, fin) { this.at = instants(m, deb, fin, m, .05); },
        anime(r, l) { r.querySelectorAll('.m').forEach((n, i) => { const k = (l - Math.min(this.at[i], .1 + i * .32)) / .5; n.style.opacity = borne(k * 4); n.style.transform = `scale(${mix(1.25, 1, ressort(k))}) rotate(${(1 - sortie(k)) * (i % 2 ? 7 : -7)}deg)`; }); } };
    },
    chiffre: d => {
      const dec = decimales(d.valeur), long = (d.unite || '').length > 2, uni = d.unite ? '\u00a0' + (long ? `<span style="font-size:.45em;letter-spacing:0">${esc(d.unite)}</span>` : esc(d.unite)) : '', plein = `${d.avant || ''}${nombre(+d.valeur, dec)}${d.unite ? '\u00a0' + (long ? d.unite.slice(0, Math.ceil(d.unite.length * .5)) : d.unite) : ''}`, c = composer(plein.replace(/ /g, '\u00a0'), { max: 480, h: HU * .5, l: LU * .95, num: true });
      return { html: `${d.sur ? para(d.sur, 58, 'margin-bottom:6px') : ''}<div class="ti ac lum nb" style="font-size:${c.taille}px;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums"></div>
          <div style="height:${S.trait * 2}px;background:${S.doux};margin:46px 0 40px;border-radius:${S.rayon ? 99 : 0}px;overflow:hidden"><div class="ba" style="height:100%;background:${S.accent};transform-origin:0 50%"></div></div>${d.texte ? titre(d.texte, { max: 88, h: HU * .26 }) : ''}`,
        prepare(deb, fin) { this.at = Math.min(borne(instants([d], deb, fin, [`${Math.trunc(d.valeur)} ${d.dit || ''}`], .3)[0], .1, 9), Math.max(.2, fin - deb - 1.6)); },
        anime(r, l) { const e = sortie((l - .1) / Math.max(.9, this.at + .45)), k = e > .998 ? 1 : e, n = r.querySelector('.nb'), de = +(d.de || 0); n.innerHTML = `${esc(d.avant || '')}${nombre(mix(de, +d.valeur, k), dec)}${uni}`;
          const p = borne((l - this.at - .3) / .35); n.style.transform = `scale(${mix(.86, 1, sortie(l / .6)) + Math.sin(p * Math.PI) * .06})`; n.style.transformOrigin = '0 60%'; n.style.opacity = borne(l / .15); r.querySelector('.ba').style.transform = `scaleX(${k})`; paraitre(r.querySelector('.pa'), l, 0); monter(r, l, .35); } };
    },
    liste: d => {
      const n = d.points.length, h = Math.min(190, (HU * (d.titre ? .72 : .95)) / n), pt = d.points.map(x => typeof x === 'string' ? { t: x } : x);
      return { html: enTete(d) + pt.map((x) => { const c = composer(x.t, { max: 64, min: 32, l: LU - 190, h: h - 34, police: 'Corps', inter: 1.16 });
          return `<div class="it carte" style="display:flex;align-items:center;gap:34px;min-height:${h - 26}px;margin-bottom:26px;padding:16px 36px"><svg width="70" height="70" viewBox="0 0 70 70" style="flex:none"><circle cx="35" cy="35" r="32" fill="${S.accent}"/><path d="M20 36 L31 47 L51 25" fill="none" stroke="${S.fond}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg><div style="font-size:${c.taille}px;line-height:1.16">${esc(x.t)}</div></div>`; }).join(''),
        prepare(deb, fin) { this.at = instants(pt, deb, fin, pt.map(x => x.t)); },
        anime(r, l) { monter(r, l); r.querySelectorAll('.it').forEach((c, i) => { const u = l - this.at[i], k = sortie(u / .55); c.style.opacity = borne(u / .15); c.style.transform = `translateX(${(1 - k) * -LU * .35}px) scale(${mix(.94, 1, ressort(u / .7))})`; c.querySelector('path').style.strokeDashoffset = 1 - doux((u - .25) / .4); }); } };
    },
    etapes: d => {
      const e = d.etapes.map(x => typeof x === 'string' ? { t: x } : x), n = e.length, h = Math.min(300, HU * (d.titre ? .74 : .95) / n), R = Math.min(66, h * .3);
      return { html: enTete(d) + `<div style="position:relative;height:${h * n}px"><svg width="${R * 2}" height="${h * n}" style="position:absolute;left:0;top:0;overflow:visible"><line x1="${R}" x2="${R}" y1="${h / 2}" y2="${h * (n - .5)}" stroke="${S.doux}" stroke-width="${S.trait}"/><line class="fil" x1="${R}" x2="${R}" y1="${h / 2}" y2="${h / 2}" stroke="${S.accent}" stroke-width="${S.trait}"/></svg>${e.map((x, i) => { const c = composer(x.t, { max: 80, min: 34, l: LU - R * 2 - 50, h: h * (x.sous ? .5 : .82) });
          return `<div class="it" style="position:absolute;left:0;top:${h * i}px;height:${h}px;display:flex;align-items:center;gap:46px"><div class="ro ti" style="flex:none;width:${R * 2}px;height:${R * 2}px;border-radius:${S.rayon ? 50 : 0}%;background:${S.doux};display:grid;place-items:center;font-size:${R}px">${i + 1}</div><div class="tx"><div class="ti" style="font-size:${c.taille}px;line-height:1.06">${esc(x.t)}</div>${x.sous ? `<div style="font-size:${Math.round(42 * G)}px;line-height:1.25;margin-top:12px;opacity:.75">${esc(x.sous)}</div>` : ''}</div></div>`; }).join('')}</div>`,
        prepare(deb, fin) { this.at = instants(e, deb, fin, e.map(x => x.t)); },
        anime(r, l) { monter(r, l); const A = this.at; let y = 0; for (let i = 1; i < n; i++) y += doux((l - A[i] + .4) / .4); r.querySelector('.fil').setAttribute('y2', h / 2 + y * h);
          r.querySelectorAll('.it').forEach((c, i) => { const u = l - A[i], on = u > 0, ro = c.querySelector('.ro'); ro.style.background = on ? S.accent : S.doux; ro.style.color = on ? S.fond : S.encre; ro.style.transform = `scale(${on ? mix(.7, 1, ressort(u / .7)) : mix(0, .8, sortie((l - .1 - i * .07) / .4))})`;
            const k = sortie(u / .5), x = c.querySelector('.tx'); x.style.opacity = k; x.style.transform = `translateX(${(1 - k) * 70}px)`; }); } };
    },
    comparaison: d => {
      const c2 = [d.gauche, d.droite], hc = vertical ? HU * (d.titre ? .37 : .46) : HU * (d.titre ? .66 : .9), lc = vertical ? LU : (LU - 60) / 2;
      return { html: enTete(d, .16) + `<div style="display:flex;flex-direction:${vertical ? 'column' : 'row'};gap:${vertical ? 34 : 60}px;position:relative">${c2.map((x, i) => { const col = i ? S.accent : S.second, a = composer(x.titre, { max: 74, l: lc - 100, h: hc * .3 }), v = x.valeur != null ? composer(String(x.valeur).replace(/ /g, '\u00a0'), { max: 200, l: lc - 100, h: hc * .5 }) : null;
          return `<div class="co carte" style="width:${lc}px;height:${hc}px;padding:44px 50px;display:flex;flex-direction:column;justify-content:center;border-left:${S.trait * 2.4}px solid ${col}"><div class="ti" style="font-size:${a.taille}px">${esc(x.titre)}</div>${v ? `<div class="ti lum" style="font-size:${v.taille}px;line-height:1.05;color:${col};white-space:nowrap">${esc(x.valeur)}</div>` : ''}${x.texte ? `<div style="font-size:${Math.round((v ? 46 : 66) * G)}px;line-height:1.2;margin-top:16px">${esc(x.texte)}</div>` : ''}</div>`; }).join('')}<div class="vs ti" style="position:absolute;left:50%;top:50%;width:118px;height:118px;margin:-59px;border-radius:50%;background:${S.encre};color:${S.fond};display:grid;place-items:center;font-size:44px">VS</div></div>`,
        prepare(deb, fin) { this.at = instants(c2, deb, fin, c2.map(x => `${x.titre} ${x.valeur ?? ''}`), .4); this.at[0] = Math.min(this.at[0], .9); this.at[1] = Math.max(this.at[0] + .3, this.at[1]); },
        anime(r, l) { monter(r, l); r.querySelectorAll('.co').forEach((c, i) => { const u = l - this.at[i], k = sortie(u / .65); c.style.opacity = borne(u / .12); const att = !i && vertical ? (1 - doux((l - this.at[1] + .25) / .45)) * (hc + 34) / 2 : 0; c.style.transform = `translate(${(1 - k) * (i ? 1 : -1) * LU * .7}px,${att}px) rotate(${(1 - k) * (i ? 4 : -4)}deg)`; }); const u = l - this.at[1] - .25; const v = r.querySelector('.vs'); v.style.transform = `scale(${u > 0 ? ressort(u / .7) : 0}) rotate(${(1 - sortie(u / .5)) * -90}deg)`; } };
    },
    barres: d => {
      const n = d.donnees.length, max = Math.max(...d.donnees.map(x => Math.abs(x.valeur))) || 1, h = Math.min(230, HU * (d.titre ? .72 : .92) / n), dec = Math.max(...d.donnees.map(x => decimales(x.valeur)));
      return { html: enTete(d) + d.donnees.map((x) => `<div class="it" style="height:${h}px;display:flex;flex-direction:column;justify-content:center"><div style="display:flex;justify-content:space-between;align-items:baseline;font-size:${Math.round(Math.min(54, h * .27) * G)}px;margin-bottom:12px"><span>${esc(x.nom)}</span><span class="ti va" style="font-size:1.2em"></span></div><div class="bf" style="height:${h * .3}px;background:${S.doux};border-radius:${Math.min(S.rayon, h * .15)}px;overflow:hidden"><div class="ba" style="height:100%;width:100%;transform-origin:0 50%;background:${x.fort || (Math.abs(x.valeur) === max && !d.donnees.some(y => y.fort)) ? S.accent : S.second}"></div></div></div>`).join(''),
        prepare(deb, fin) { this.at = instants(d.donnees, deb, fin, d.donnees.map(x => x.nom)); },
        anime(r, l) { monter(r, l); r.querySelectorAll('.it').forEach((c, i) => { const x = d.donnees[i], u = l - this.at[i], k = sortie(u / .8); c.style.opacity = borne(u / .2); c.querySelector('.ba').style.transform = `scaleX(${k * Math.abs(x.valeur) / max})`; c.querySelector('.va').textContent = nombre(x.valeur * k, dec) + (d.unite ? '\u202f' + d.unite : ''); }); } };
    },
    courbe: d => {
      const h = HU * (d.titre ? .52 : .66), v = d.points.map(Number), mn = Math.min(0, ...v), mx = Math.max(...v), X = i => i / (v.length - 1) * LU, Y = y => h - (y - mn) / (mx - mn || 1) * h * .92;
      const ch = v.map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
      return { html: enTete(d) + SVG(LU, h, `<defs><linearGradient id="dg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${S.accent}" stop-opacity=".42"/><stop offset="1" stop-color="${S.accent}" stop-opacity="0"/></linearGradient></defs>
          ${[0, .25, .5, .75, 1].map(k => `<line class="gr" x1="0" x2="${LU}" y1="${h * k}" y2="${h * k}" stroke="${S.encre}" stroke-opacity="${k === 1 ? .8 : .16}" stroke-width="${k === 1 ? 5 : 2}"/>`).join('')}
          <clipPath id="CLIP"><rect class="cl" x="0" y="-300" width="0" height="${h + 400}"/></clipPath><path d="${ch} L${LU} ${h} L0 ${h} Z" fill="url(#dg)" clip-path="url(#CLIP)"/><path class="lum" d="${ch}" fill="none" stroke="${S.accent}" stroke-width="${S.trait * 1.9}" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#CLIP)"/>
          <circle class="po" r="22" fill="${S.accent}" stroke="${S.fond}" stroke-width="8"/>`) + `<div style="display:flex;justify-content:space-between;font-size:${Math.round(42 * G)}px;margin-top:26px"><span>${esc(d.debut || '')}</span><span>${esc(d.fin || '')}</span></div>${d.etiquette ? `<div class="et ti" style="position:absolute;font-size:${Math.round(96 * G)}px;color:${S.accent};white-space:nowrap">${esc(d.etiquette)}</div>` : ''}`,
        prepare(deb, fin) { const u = fin - deb; this.d = borne(u - 1.4, .9, 3.4); },
        anime(r, l) { monter(r, l); const k = doux((l - .35) / this.d), i = k * (v.length - 1), a = Math.floor(i), y = mix(v[a], v[Math.min(a + 1, v.length - 1)], i - a); r.querySelector('.cl').setAttribute('width', Math.max(0, k * LU)); const p = r.querySelector('.po'); p.setAttribute('cx', k * LU); p.setAttribute('cy', Y(y)); p.setAttribute('r', 22 * borne(l / .4) + Math.sin(l * 6) * 2);
          r.querySelectorAll('.gr').forEach((g, j) => g.setAttribute('x2', LU * sortie((l - j * .05) / .6)));
          const e = r.querySelector('.et'); if (e) { const s = r.querySelector('svg'), q = (l - .35 - this.d * .86) / .6; e.style.top = `${s.offsetTop || s.parentNode.offsetHeight / 2 - h / 2}px`; e.style.right = '64px'; e.style.transform = `scale(${q > 0 ? ressort(q) : 0})`; e.style.transformOrigin = '100% 50%'; } } };
    },
    anneau: d => {
      const D = Math.min(LU, HU * .6), R = D / 2 - 50, C = 2 * Math.PI * R, v = borne(+d.valeur / 100);
      return { html: enTete(d) + `<div style="position:relative;width:${D}px;height:${D}px;margin:0 auto">${SVG(D, D, `<circle cx="${D / 2}" cy="${D / 2}" r="${R}" fill="none" stroke="${S.doux}" stroke-width="72"/><circle class="an lum" cx="${D / 2}" cy="${D / 2}" r="${R}" fill="none" stroke="${S.accent}" stroke-width="72" stroke-linecap="${S.rayon ? 'round' : 'butt'}" stroke-dasharray="${C}" transform="rotate(-90 ${D / 2} ${D / 2})"/>`)}<div class="nb ti" style="position:absolute;inset:0;display:grid;place-items:center;font-size:${D * .24}px"></div></div>${d.texte ? titre(d.texte, { max: 76, h: HU * .2, align: 'center', css: 'margin-top:50px;' }) : ''}`,
        anime(r, l, dur) { const k = doux((l - .2) / Math.min(1.8, dur * .6)); r.querySelector('.an').style.strokeDashoffset = C * (1 - v * k); r.querySelector('.an').style.opacity = k > .002 ? 1 : 0; r.querySelector('.nb').textContent = nombre(d.valeur * k, decimales(d.valeur)) + '\u202f%'; monter(r, l, .2); } };
    },
    schema: d => {
      const n = d.noeuds.length, W = LU, T = Math.min(HU * (d.titre ? .74 : .95), vertical ? LU * 1.35 : HU), cx = W / 2, cy = T / 2, rx = W / 2 - 135, ry = T / 2 - 92, pos = d.noeuds.map((_, i) => { const a = -Math.PI / 2 + (i + (n === 2 ? .5 : 0)) * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
      const N = d.noeuds.map(x => typeof x === 'string' ? { t: x } : x), boite = (x, y, l, h, t, cl, css, max) => { const c = composer(t, { max, min: 28, l: l - 40, h: h - 30 }); return `<div class="${cl} ti" style="position:absolute;left:${x - l / 2}px;top:${y - h / 2}px;width:${l}px;height:${h}px;display:grid;place-items:center;text-align:center;font-size:${c.taille}px;line-height:1.05;padding:0 20px;${css}">${esc(t)}</div>`; };
      return { html: enTete(d) + `<div style="position:relative;height:${T}px"><svg width="${W}" height="${T}" style="position:absolute;overflow:visible">${pos.map(([x, y]) => `<line class="ln" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${S.encre}" stroke-width="${S.trait}" pathLength="1" stroke-dasharray="1"/><circle class="im" r="13" fill="${S.accent}"/>`).join('')}</svg>${N.map((x, i) => boite(pos[i][0], pos[i][1], 270, 170, x.t, 'no carte', '', 52)).join('')}${boite(cx, cy, 270, 230, d.centre, 'ce', `background:${S.accent};color:${S.surAccent || S.fond};border-radius:${S.rayon ? 44 : 0}px;`, 72)}</div>`,
        prepare(deb, fin) { this.at = instants(N, deb, fin, N.map(x => x.t), .6); },
        anime(r, l) { monter(r, l); r.querySelector('.ce').style.transform = `scale(${ressort((l - .1) / .8)})`; const ln = r.querySelectorAll('.ln'), im = r.querySelectorAll('.im'); r.querySelectorAll('.no').forEach((c, i) => { const u = l - this.at[i]; ln[i].style.strokeDashoffset = 1 - doux((u + .25) / .4); ln[i].style.opacity = u > -.25 ? 1 : 0; c.style.transform = `scale(${u > 0 ? ressort(u / .7) : 0})`; const k = ((l * .7 + i * .37) % 1); im[i].setAttribute('cx', mix(cx, pos[i][0], k)); im[i].setAttribute('cy', mix(cy, pos[i][1], k)); im[i].style.opacity = u > .5 ? Math.sin(k * Math.PI) : 0; }); } };
    },
    frise: d => {
      const n = d.dates.length;
      if (!vertical && n > 1 && n < 6) {  // en largeur, le temps avance de gauche à droite
        const w = LU / n, y0 = d.titre ? 60 : HU * .2;
        return { html: enTete(d) + `<div style="position:relative;height:${HU * (d.titre ? .7 : .9)}px"><div class="fil" style="position:absolute;left:17px;top:${y0 + 17 - S.trait / 2}px;width:${w * (n - 1)}px;height:${S.trait}px;background:${S.accent};transform-origin:0 50%"></div>${d.dates.map((x, i) => `<div class="it" style="position:absolute;left:${i * w}px;top:${y0}px;width:${w - 40}px"><i style="display:block;width:34px;height:34px;border-radius:50%;background:${S.accent};border:8px solid ${S.fond};box-shadow:0 0 0 ${S.trait}px ${S.accent}"></i><div class="ti ac" style="font-size:${Math.round(Math.min(92, w * .19) * G)}px;line-height:1;margin-top:46px;white-space:nowrap">${esc(x.date)}</div><div style="margin-top:22px;line-height:1.2;font-size:${composer(x.texte, { max: 54, min: 30, l: w - 50, h: HU * .32, police: 'Corps', inter: 1.2 }).taille}px">${esc(x.texte)}</div></div>`).join('')}</div>`,
          prepare(deb, fin) { this.at = instants(d.dates, deb, fin, d.dates.map(x => `${x.date} ${x.texte}`)); },
          anime(r, l) { monter(r, l); let y = 0; for (let i = 1; i < n; i++) y += doux((l - this.at[i] + .45) / .45); r.querySelector('.fil').style.transform = `scaleX(${y / (n - 1)})`; r.querySelectorAll('.it').forEach((c, i) => { const k = sortie((l - this.at[i]) / .55); c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 50}px)`; }); } };
      }
      const h = Math.min(320, HU * (d.titre ? .76 : .95) / n);
      return { html: enTete(d) + `<div style="position:relative">${`<div class="fil" style="position:absolute;left:12px;top:${h * .3}px;width:${S.trait}px;height:${h * (n - 1)}px;background:${S.accent};transform-origin:50% 0"></div>`}${d.dates.map(x => { const c = composer(x.texte, { max: 54, min: 30, l: LU - 90, h: h * .42, police: 'Corps', inter: 1.2 }); return `<div class="it" style="position:relative;height:${h}px;padding-left:84px"><i style="position:absolute;left:${-4 + S.trait / 2}px;top:${h * .3 - 16}px;width:34px;height:34px;border-radius:50%;background:${S.accent};border:8px solid ${S.fond};box-shadow:0 0 0 ${S.trait}px ${S.accent}"></i><div class="ti ac" style="font-size:${Math.round(Math.min(104, h * .36) * G)}px">${esc(x.date)}</div><div style="font-size:${c.taille}px;line-height:1.2;margin-top:8px">${esc(x.texte)}</div></div>`; }).join('')}</div>`,
        prepare(deb, fin) { this.at = instants(d.dates, deb, fin, d.dates.map(x => `${x.date} ${x.texte}`)); },
        anime(r, l) { monter(r, l); let y = 0; for (let i = 1; i < n; i++) y += doux((l - this.at[i] + .45) / .45); r.querySelector('.fil').style.transform = `scaleY(${n > 1 ? y / (n - 1) : 0})`; r.querySelectorAll('.it').forEach((c, i) => { const u = l - this.at[i], k = sortie(u / .55); c.style.opacity = k; c.style.transform = `translateX(${(1 - k) * 60}px)`; }); } };
    },
    citation: d => ({
      html: `<div class="gu ti ac" style="font-size:${340 * G}px;line-height:.7;height:${265 * G}px">«</div>${titre(d.texte, { max: 118, h: HU * .56 })}${d.auteur ? para('— ' + d.auteur, 50, 'margin-top:50px') : ''}`,
      anime(r, l) { const g = r.querySelector('.gu'); g.style.transform = `scale(${ressort(l / .8)})`; g.style.transformOrigin = '0 50%'; monter(r, l, .2, .1); paraitre(r.querySelector('.pa'), l, .9); },
    }),
    fin: d => ({
      html: `<svg class="on" width="${LU}" height="${LU}" style="position:absolute;left:0;top:${HU / 2 - LU / 2}px;overflow:visible">${[0, 1, 2].map(() => `<circle cx="${LU / 2}" cy="${LU / 2}" r="1" fill="none" stroke="${S.accent}" stroke-width="${S.trait}"/>`).join('')}</svg>${titre(d.texte, { max: 180, h: HU * .5, align: 'center', css: 'position:relative;' })}${d.sous ? `<div class="bo ti" style="position:relative;align-self:center;margin-top:60px;padding:28px 56px;background:${S.accent};color:${S.surAccent || S.fond};font-size:${Math.round(58 * G)}px;border-radius:${S.rayon ? 99 : 0}px;text-align:center">${esc(d.sous)}</div>` : ''}`,
      anime(r, l) { r.querySelectorAll('.on circle').forEach((c, i) => { const k = ((l * .42 + i / 3) % 1); c.setAttribute('r', mix(LU * .54, LU * .98, k)); c.style.opacity = (1 - k) * .5 * borne(l / .5); }); monter(r, l, .1); const b = r.querySelector('.bo'); if (b) b.style.transform = `scale(${l > .7 ? ressort((l - .7) / .7) * (1 + Math.sin(l * 5) * .012) : 0})`; },
    }),
  };

  /* ---------- Montage ---------- */
  const { ico, img } = await dessins;
  const outils = { S, MA, surCouleur, L, H, M, LU, HU, HAUT, BAS, G, P, vertical, ico, img, scenes: P.scenes, mots, titre, monter, composer, enTete, para, paraitre, instants, esc, nu, nombre, decimales, borne, mix, sortie, doux, ressort };
  Object.assign(TYPES, scenesPlus(outils), scenesDessinees(outils));
  // La 3D (three.js, mannequins) ne se charge que si une scène s'en sert.
  if (P.scenes.some(s => /3d$/.test(s.type))) Object.assign(TYPES, await (await import('./scenes-3d.js')).scenes3d(outils));
  const scenes = P.scenes.filter(s => TYPES[s.type]).sort((a, b) => a.t - b.t);
  const SUITE = S.transitions?.length ? S.transitions : ['volet', 'glisse', 'zoom', 'rideau'];
  const fondVivant = S.motif === 'hypno' ? hypno(L, H, S) : null; if (fondVivant) document.body.prepend(fondVivant);
  const dessus = ['grain', 'craie'].includes(S.motif); if (dessus) document.body.append(el(motifs[S.motif]()));
  const voile = MA?.voile && el(`<canvas width="${L / 2}" height="${H / 2}" style="position:absolute;inset:0;width:100%;height:100%;z-index:790"></canvas>`); if (voile) document.body.append(voile);
  /** Une grande forme discrète derrière la scène : elle remplit le cadre et donne de la profondeur. */
  const forme = (d, i) => {
    if (S.formes === false || d.type === 'rang' || !['grain', 'craie', 'grille', 'points'].includes(S.motif)) return '';
    const T = Math.round(Math.min(L, H) * [1.05, .8, 1.2][i % 3]), x = [L * .98, L * .06, L * .85][i % 3], y = [H * .84, H * .9, H * .1][i % 3];
    return `<div class="fo" style="position:absolute;left:${x - T / 2}px;top:${y - T / 2}px;width:${T}px;height:${T}px;${S.rayon ? 'border-radius:50%;' : ''}${i % 3 === 1 ? `border:${T * .13}px solid ${S.doux}` : `background:${S.doux}`};opacity:.75"></div>`;
  };
  const S_ = scenes.map((d, i) => {
    const deb = d.t, fin = scenes[i + 1]?.t ?? P.duree, sc = TYPES[d.type](d), meme = scenes[i - 1]?.type === 'rang' && d.type === 'rang';
    const r = el(`<div class="sc" style="visibility:hidden;z-index:${i}">${dessus ? '' : (motifs[S.motif] || motifs.uni)()}${forme(d, i)}${d.chapitre ? `<div class="chap">${esc(d.chapitre)}</div>` : ''}<div class="z">${sc.html.replaceAll('CLIP', 'clip' + i).replaceAll('"dg"', `"dg${i}"`).replaceAll('#dg)', `#dg${i})`)}</div>${d.source && !sc.plein ? `<div class="sour">Source : ${esc(d.source)}</div>` : ''}${d.tampon ? `<div class="tamp">${esc(d.tampon)}</div>` : ''}</div>`);
    document.body.append(r); sc.racine = r.querySelector('.z'); sc.prepare?.(deb, fin);
    const ta = r.querySelector('.tamp'), atT = ta ? borne(instants([{}], deb, fin, [d.tampon], .3)[0], .5, Math.max(.5, fin - deb - 1)) : 0;
    return { r, z: r.querySelector('.z'), der: r.querySelector('.der'), fo: r.querySelector('.fo'), sc, deb, fin, ta, atT, tr: i ? d.transition || (meme ? 'coupe' : SUITE[(i - 1) % SUITE.length]) : 'coupe' };
  });
  const volet = el(`<div style="position:absolute;top:-5%;left:0;width:100%;height:110%;background:${S.accent};z-index:900;visibility:hidden"></div>`);
  const cap = el(`<div class="cap" style="z-index:800"></div>`); const barre = P.progression ? el(`<div style="position:absolute;left:0;top:0;height:${vertical ? 16 : 10}px;width:100%;background:${S.accent};transform-origin:0 50%;z-index:801"></div>`) : ''; document.body.append(volet, cap, barre);
  window.CUTS = S_.slice(1).map(s => s.deb);

  // Sous-titres par groupes de quelques mots, coupés aux phrases et aux silences.
  const regle = document.createElement('canvas').getContext('2d'); regle.font = `${Math.round(66 * G)}px Corps`;
  const parLigne = Math.max(12, Math.min(26, Math.floor(LU * .92 / (regle.measureText('une phrase de tous les jours').width / 28))));  // une seule ligne, même avec une police large
  const phrases = []; for (const m of P.sous_titres === false ? [] : mots) { const g = phrases.at(-1), av = g?.at(-1); if (!g || /[.!?…]$/.test(av[0]) || m[1] - av[2] > .45) phrases.push([m]); else g.push(m); }
  const groupes = phrases.flatMap(p => {
    const car = p.map(x => x[0]).join(' ').length, n = Math.min(p.length, Math.ceil(car / (centre ? 13 : parLigne))), parts = []; let vu = 0;
    for (const m of p) { const i = Math.min(n - 1, Math.floor((vu + m[0].length / 2) / (car / n))); (parts[i] ||= []).push(m); vu += m[0].length + 1; }
    return parts.filter(Boolean);
  });

  // Bruitages : un souffle à chaque transition, un son discret quand un élément apparaît.
  const SONS = { liste: 'tic', etapes: 'pop', comparaison: 'pop', barres: 'tic', schema: 'pop', frise: 'tic', calcul: 'tic', dessin: 'pop', podium3d: 'pop', carte3d: 'pop' };
  window.SFX = S_.flatMap((s, i) => {
    const type = scenes[i].type, o = i && s.tr !== 'coupe' ? [[s.deb - .22, 'whoosh']] : [], av = s.tr === 'coupe' ? 0 : .25;
    if (s.sc.sons) for (const [a, n] of s.sc.sons) o.push([s.deb - av + a, n]); if (s.ta) o.push([s.deb - av + s.atT, 'tampon']);
    if (SONS[type]) for (const a of s.sc.at) o.push([s.deb - av + a, SONS[type]]);
    if (type === 'chiffre') o.push([s.deb - av + s.sc.at + .3, 'ding']); if (type === 'mot') o.push([s.deb + .05, 'tampon']);
    if (type === 'courbe' && scenes[i].etiquette) o.push([s.deb - av + .35 + s.sc.d * .86, 'ding']); if (type === 'fin') o.push([s.deb + .1, 'succes']);
    return o;
  }).filter(x => x[0] >= 0 && x[0] < P.duree).map(([t, n]) => [+t.toFixed(3), n]).sort((a, b) => a[0] - b[0]);

  /* La légende : la phrase dite, posée en haut, un mot à la fois, en capitales ou dans une pastille. */
  const leg = LG && el('<div class="leg"></div>'); if (leg) document.body.append(leg);
  const parGroupe = !LG ? 0 : { phrase: 40, mot: 1, capitales: 15, pastille: 22 }[LG.forme] || 22, tousMots = [];
  if (LG) for (const p of phrases) { const car = p.map(x => x[0]).join(' ').length, n = Math.min(p.length, LG.forme === 'mot' ? p.length : Math.ceil(car / parGroupe)), parts = []; let vu = 0; for (const m of p) { const i = Math.min(n - 1, LG.forme === 'mot' ? parts.length : Math.floor((vu + m[0].length / 2) / (car / n))); (parts[i] ||= []).push(m); vu += m[0].length + 1; } tousMots.push(...parts.filter(Boolean)); }
  /** Les mots qui comptent dans un groupe : un chiffre, sinon le plus long qui a du sens. */
  const forts = g => { const n = g.map(m => nu(m[0]).replace(/^(?:[ldjnmtsc]|qu)(?=[aeiouyh])/, '')), c = g.map((m, i) => /\d/.test(m[0]) ? 99 : VIDES.has(n[i]) || n[i].length < 4 ? 0 : n[i].length + i * .2), l = c.map((v, i) => [v, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, g.length > 5 ? 2 : 1).map(x => x[1]); return new Set(l); };
  const FORTS = tousMots.map(forts), teintes = LG?.couleurs?.length ? LG.couleurs : [S.accent]; let rang = 0; const debutCouleur = FORTS.map(f => { const x = rang; rang += f.size; return x; });
  /** Une police très large (machine, pixels) est écrite plus petit : la phrase tient toujours sur deux lignes. */
  let serreL = 0; const etroit = () => { if (!serreL) { const c = document.createElement('canvas').getContext('2d'); c.font = `100px ${Array.isArray(LG.police) ? 'Leg' : LG.police || 'Titre'}`; serreL = Math.min(1, 62 / (c.measureText('un mot moyen de la phrase').width / 25)); } return serreL; };
  function legende(t, cache) {
    if (!leg) return; const i = tousMots.findIndex((x, k) => t >= x[0][1] - .05 && t < Math.min(x.at(-1)[2] + (LG.forme === 'phrase' ? .9 : .3), tousMots[k + 1]?.[0][1] - .05 || 1e9));
    leg.style.visibility = i < 0 || cache ? 'hidden' : 'visible'; if (i < 0 || cache) return;
    const g = tousMots[i], f = LG.forme, T = Math.round((LG.taille || { phrase: 64, mot: 92, capitales: 66, pastille: 50 }[f]) * Math.min(G, 1.15) * etroit()); let c = debutCouleur[i];
    leg.style.cssText = `visibility:visible;top:${H * (LG.y || { phrase: .118, mot: .6, capitales: .745, pastille: .745 }[f])}px;font:${T}px/${f === 'phrase' ? 1.28 : 1.2} ${Array.isArray(LG.police) ? 'Leg' : LG.police || 'Titre'},sans-serif;${LG.serre ? `letter-spacing:${LG.serre}em;` : ''}${f === 'capitales' || LG.capitales ? 'text-transform:uppercase;' : ''}color:${LG.encre || S.encre}`;
    const mot = (m, k) => {
      const dit = t >= m[1] - .05, ici = dit && t < (g[k + 1]?.[1] ?? m[2] + .3) - .05, fort = FORTS[i].has(k), col = fort ? teintes[c++ % teintes.length] : '', a = sortie((t - m[1] + .08) / .22);
      const st = f === 'phrase' ? `opacity:${dit ? a : 0};transform:translateY(${(1 - a) * 16}px);${fort ? LG.surligne ? `background:linear-gradient(transparent 12%,${LG.surligne} 12% 92%,transparent 92%);` : `color:${col};` : ''}`
        : f === 'mot' ? `color:${LG.vif || '#ffe14a'};-webkit-text-stroke:${Math.round(T * .17)}px #16120c;paint-order:stroke fill;transform:scale(${mix(.8, 1, ressort((t - m[1] + .05) / .4))})`
        : f === 'capitales' ? `color:${ici ? LG.vif || '#f6c343' : '#fff'};-webkit-text-stroke:${Math.round(T * .19)}px ${LG.contour || '#2a2623'};paint-order:stroke fill`
        : `color:${ici ? LG.vif || '#ffd23f' : '#fff'};opacity:${dit ? 1 : .45}`;
      return `<span style="${st}">${esc(m[0])}</span>`;
    };
    const corps = g.map(mot).join(' '); leg.innerHTML = f === 'pastille' ? `<div style="display:inline-block;background:${LG.fond || '#1c2433'};padding:14px 34px;border-radius:${LG.rayon ?? 18}px">${corps}</div>` : corps;
  }

  const DT = .5;  // durée d'une transition, posée AVANT le début de la scène : la voix n'attend jamais
  function rendre(t) {
    if (voile) MA.voile(voile.getContext('2d'), L / 2, H / 2, t);
    const attente = [];  // une vraie vidéo arrive image par image : le rendu l'attend
    volet.style.visibility = 'hidden';
    S_.forEach((s, i) => {
      const suiv = S_[i + 1], av = s.tr === 'coupe' ? 0 : DT * .5, vu = t >= s.deb - av - 1e-6 && t < s.fin + (suiv && suiv.tr !== 'coupe' ? DT * .5 : 0) + (suiv ? 0 : 1);
      s.r.style.visibility = vu ? 'visible' : 'hidden'; if (!vu) return;
      const loc = t - s.deb + av, dur = s.fin - s.deb, k = av ? borne(loc / DT) : 1; let tf = '', clip = '', op = 1;
      if (k < 1) {
        const e = doux(k);
        if (s.tr === 'glisse') tf = `translateY(${(1 - e) * H}px)`;
        else if (s.tr === 'zoom') clip = `circle(${e * 76}% at 50% 46%)`;
        else if (s.tr === 'rideau') clip = `inset(0 ${(1 - e) * 50}% 0 ${(1 - e) * 50}%)`;
        else { op = k > .5 ? 1 : 0; volet.style.visibility = 'visible'; volet.style.transform = `translateX(${mix(-108, 108, doux(k))}%) skewX(-6deg)`; }
      }
      if (suiv && suiv.tr === 'glisse') { const q = doux((t - suiv.deb + DT * .5) / DT); if (q > 0) tf = `translateY(${-q * H * .35}px)`; }
      s.r.style.transform = tf; s.r.style.clipPath = clip; s.r.style.opacity = op;
      const p = borne(loc / (dur + DT)), pr2 = s.sc.dessinee && S.decor !== 'aucun' && S.main !== 'feutre' && S.main !== 'kraft' ? .09 : .035; s.z.style.transform = `scale(${i % 2 && pr2 > .05 ? mix(1 + pr2, 1, p) : mix(1, 1 + pr2, p)}) translateY(${mix(8, -8, p)}px)`;  // la caméra avance toujours un peu
      if (s.der) s.der.style.transform = `translate(${Math.sin(t * .22) * 60}px,${Math.cos(t * .18) * 60}px)`;
      if (s.fo) s.fo.style.transform = `translate(${Math.sin(t * .5 + i) * 22}px,${mix(46, -46, p)}px) scale(${mix(.55, 1, ressort(loc / 1.1))}) rotate(${S.rayon ? 0 : mix(12, 24, p)}deg)`;
      const pr = s.sc.anime(s.z, loc, dur); if (pr?.then) attente.push(pr);
      if (s.ta) { const u = loc - s.atT; s.ta.style.opacity = u > 0 ? 1 : 0; s.ta.style.transform = `rotate(-9deg) scale(${mix(2.6, 1, sortie(u / .28))})`; }
    });
    fondVivant?.dessine(t); if (barre) barre.style.transform = `scaleX(${borne(t / P.duree)})`;
    const ici = Math.max(0, S_.findLastIndex(s => t >= s.deb - .1)), sansTexte = S_[ici]?.sc.plein || S_[ici]?.sc.muet || (centre && scenes[ici]?.type !== 'recit');  // la scène porte déjà le texte
    if (leg) { legende(t, S_[ici]?.sc.plein || S_[ici]?.sc.muet); if (attente.length) return Promise.all(attente).then(() => {}); return; }
    const g = groupes.find((x, i) => t >= x[0][1] - .05 && t < Math.min(x.at(-1)[2] + .35, groupes[i + 1]?.[0][1] - .05 || 1e9));
    cap.classList.toggle('img', !centre && !!S_[ici]?.sc.surImage);  // sur une image, le texte est blanc et cerné
    cap.innerHTML = g && !sansTexte ? g.map((m, i) => `<span style="${t >= m[1] - .03 && t < (g[i + 1] ? g[i + 1][1] - .03 : m[2] + .1) ? centre ? `color:${S.accent}` : `background:${S.accent};color:${S.surAccent || S.fond}` : ''}">${esc(m[0])}</span>`).join(' ') : '';
    if (attente.length) return Promise.all(attente).then(() => {});
  }
  mesure.remove(); await rendre(0);
  window.rendre = rendre; window.render = rendre; window.READY = true;
}
