/**
 * La MANIÈRE de dessiner d'un style : à la craie, au feutre, gravé, en papier découpé, en relief…
 * Les couleurs et les polices d'un style sont dans son allure ; ici, c'est la main qui dessine : elle
 * s'applique aux pictogrammes, aux personnages, aux cartes, aux barres et aux photos de toutes les scènes.
 *
 * Ajouter une manière = une entrée ici + son nom dans MANIERES (src/lib/montage-format.ts) ;
 * tools/allures_styles.py choisit celle de chaque style de la bibliothèque.
 *
 * filtre : filtre SVG des dessins. css : règles en plus. remplir : [couleur ou motif, opacité, décalage]
 * sous le trait des pictogrammes. socle(c, t, S) : ce qui se dessine derrière. trait : largeurs. plein : tête pleine.
 */
const TURB = (f, o, s, r = 'n') => `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${o}" seed="${s}" result="${r}"/>`;
const TREMBLE = (k, f = '.016', r = 'd') => TURB(f, 2, 3) + `<feDisplacementMap in="SourceGraphic" in2="n" scale="${k}" xChannelSelector="R" yChannelSelector="G" result="${r}"/>`;
const CONTOUR = (r, c, src = 'SourceGraphic', o = 'c') => `<feMorphology in="${src === 'SourceGraphic' ? 'SourceAlpha' : src}" operator="dilate" radius="${r}" result="m"/><feFlood flood-color="${c}"/><feComposite in2="m" operator="in" result="${o}"/>`;
const OMBRE = (x, y, f, c, src) => `<feGaussianBlur in="${src}" stdDeviation="${f}"/><feOffset dx="${x}" dy="${y}" result="o"/><feFlood flood-color="${c}"/><feComposite in2="o" operator="in" result="s"/>`;
const EMPILE = (...l) => `<feMerge>${l.map(x => `<feMergeNode in="${x}"/>`).join('')}</feMerge>`;
const MAIN = '255px 18px 225px 18px/18px 225px 18px 255px';

export const MANIERES = {
  craie: S => ({
    filtre: TREMBLE(9, '.03') + TURB('.45 .6', 2, 7, 'g') + '<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 3.2" result="t"/><feComposite in="d" in2="t" operator="in"/>',
    css: `.carte{background:none;border:6px solid ${S.encre}cc;border-radius:${MAIN};filter:url(#maniere)}.carte>*{filter:none}`, remplir: ['hachures', .5, 0], trait: { icone: 1.7, perso: 14 },
  }),
  feutre: S => ({
    filtre: TREMBLE(13), remplir: ['couleur', .2, .9], trait: { icone: 1.9, perso: 15 },
    css: `.carte{background:${S.fond};border:7px solid ${S.encre};border-radius:${MAIN};}`,
  }),
  crayon: S => ({
    filtre: TREMBLE(8, '.022') + TURB('.05 .9', 2, 5, 'g') + '<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.2 3.15" result="t"/><feComposite in="d" in2="t" operator="in"/>',
    remplir: ['hachures', .75, .3], trait: { icone: 1.5, perso: 14 }, css: `.carte{background:none;border:4px solid ${S.encre}aa;border-radius:${MAIN}}`,
  }),
  gravure: S => ({
    filtre: TREMBLE(7, '.05') + TURB('.004 .2', 2, 11, 'g') + '<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -12 8.4" result="t"/><feComposite in="d" in2="t" operator="in"/>',
    remplir: ['traits', .85, .5], trait: { icone: 2, perso: 17 }, plein: 1, photo: 'grayscale(1) contrast(1.5)',
    css: `.carte{background:none;border:4px solid ${S.encre};outline:3px solid ${S.encre};outline-offset:7px;border-radius:0}`,
  }),
  aquarelle: S => ({
    filtre: TREMBLE(20, '.012') + TURB('.011', 3, 21, 'g') + '<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2" result="t"/><feComposite in="d" in2="t" operator="in"/>',
    remplir: ['couleur', .38, .6], trait: { icone: 1.7, perso: 18 }, plein: 1,
    socle: (c, t) => `<ellipse cx="12" cy="12.6" rx="13.5" ry="11.5" fill="${c}" fill-opacity=".2" stroke="none"/>`,
    css: `.carte{background:${S.accent}24;border-radius:${MAIN};filter:url(#maniere)}`,
  }),
  decoupe: S => ({
    filtre: CONTOUR(11, S.clair ? '#ffffff' : S.encre) + `<feMerge result="p"><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge><feColorMatrix in="p" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="a"/>` + OMBRE(8, 14, 7, '#0008', 'a') + EMPILE('s', 'p'),
    remplir: ['couleur', .42, 0], trait: { icone: 2.4, perso: 20 }, plein: 1,
    css: `.carte{border-radius:6px;box-shadow:0 5px 0 #0002,0 18px 26px #0005;clip-path:none}.carte:nth-child(odd){rotate:-.7deg}.carte:nth-child(even){rotate:.6deg}`,
  }),
  relief: S => ({
    filtre: '<feGaussianBlur in="SourceAlpha" stdDeviation="8" result="b"/><feDiffuseLighting in="b" surfaceScale="9" diffuseConstant="1.05" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.12" k2=".1" result="e"/><feSpecularLighting in="b" surfaceScale="7" specularConstant=".75" specularExponent="24" lighting-color="#fff" result="z"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="z" in2="SourceAlpha" operator="in" result="z"/><feComposite in="e" in2="SourceAlpha" operator="in" result="e"/>' + OMBRE(12, 20, 12, '#0007', 'SourceAlpha') + EMPILE('s', 'e', 'z'),
    trait: { icone: 2.8, perso: 23 }, plein: 1,
    css: `.carte{border-radius:${Math.max(26, S.rayon || 0)}px;box-shadow:inset 0 7px 8px #fff5,inset 0 -9px 12px #0003,0 18px 30px #0004}`,
  }),
  verre: S => ({
    filtre: '<feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant="1" specularExponent="30" lighting-color="#fff" result="z"><feDistantLight azimuth="230" elevation="50"/></feSpecularLighting><feComposite in="z" in2="SourceAlpha" operator="in" result="z"/>' + EMPILE('SourceGraphic', 'z'),
    trait: { icone: 1.8 }, tuile: c => `background:linear-gradient(145deg,${S.encre}3a,${S.encre}10 45%,${c}2e);border:3px solid ${S.encre}40;border-radius:23%;box-shadow:inset 0 3px 0 #ffffff55,0 30px 60px #0005`,
    css: `.carte{background:linear-gradient(140deg,${S.encre}2e,${S.encre}10);border:3px solid ${S.encre}38;border-radius:${Math.max(30, S.rayon || 0)}px;box-shadow:inset 0 2px 0 #ffffff4d,0 24px 50px #0003}`,
  }),
  ecran: S => ({
    trait: { icone: 1.7 }, tuile: c => `background:linear-gradient(160deg,color-mix(in srgb,${c} 82%,#fff),${c} 60%,color-mix(in srgb,${c} 80%,#000));border-radius:23%;box-shadow:0 30px 60px ${c}55,inset 0 3px 0 #ffffff66`, surTuile: 1,
    css: `.carte{border:2px solid ${S.encre}22;box-shadow:0 22px 50px #0003}`,
  }),
  aplat: S => ({
    trait: { icone: 1.7, perso: 18 }, plein: 1, tuile: c => `background:${c};border-radius:50%`, surTuile: 1, css: '',
  }),
  comic: S => ({
    filtre: CONTOUR(8, S.clair ? S.encre : '#0b0b0f') + EMPILE('c', 'SourceGraphic'), remplir: ['trame', .9, .8], trait: { icone: 2.1, perso: 18 }, plein: 1,
    css: `.carte{border:8px solid ${S.clair ? S.encre : '#0b0b0f'};box-shadow:12px 12px 0 ${S.clair ? S.encre : '#0b0b0f'}}`,
  }),
  trame: S => ({
    filtre: `<feColorMatrix in="SourceAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .8 0"/><feOffset dx="13" dy="9" result="o"/><feFlood flood-color="${S.second}"/><feComposite in2="o" operator="in" result="s"/>` + EMPILE('s', 'SourceGraphic'),
    remplir: ['trame', .8, 1], trait: { icone: 2, perso: 16 }, plein: 1, photo: 'grayscale(1) contrast(1.4)', css: `.carte{border-radius:0;box-shadow:11px 9px 0 ${S.second}bb}`,
  }),
  pixel: S => ({
    filtre: '<feFlood x="5" y="5" width="2" height="2"/><feComposite width="12" height="12"/><feTile result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/><feMorphology operator="dilate" radius="6"/>',
    remplir: ['couleur', .3, 0], trait: { icone: 2.1, perso: 20 }, plein: 1,
    css: `.carte{border-radius:0;box-shadow:0 -10px 0 ${S.encre},0 10px 0 ${S.encre},-10px 0 0 ${S.encre},10px 0 0 ${S.encre}}`,
  }),
  neon: S => ({
    filtre: '<feMorphology in="SourceAlpha" operator="erode" radius="5" result="m"/><feGaussianBlur in="m" stdDeviation="2"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .9 0" result="w"/><feGaussianBlur in="SourceGraphic" stdDeviation="14" result="g1"/><feGaussianBlur in="SourceGraphic" stdDeviation="42" result="g2"/>' + EMPILE('g2', 'g1', 'g1', 'SourceGraphic', 'w'),
    trait: { icone: 1.6, perso: 14 }, css: `.carte{background:${S.fond}aa;border:5px solid ${S.accent};box-shadow:0 0 26px ${S.accent}99,inset 0 0 26px ${S.accent}44}`,
  }),
  hologramme: S => ({
    filtre: `<feColorMatrix values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .8 0"/><feOffset dx="-7" result="r"/><feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .8 0"/><feOffset dx="7" result="v"/><feGaussianBlur in="SourceGraphic" stdDeviation="16" result="g"/>` + EMPILE('g', 'r', 'v', 'SourceGraphic'),
    trait: { icone: 1.2, perso: 10 }, css: `.ic,.pe{-webkit-mask:repeating-linear-gradient(#000 0 7px,#0007 7px 11px)}.carte{background:repeating-linear-gradient(${S.accent}1f 0 4px,transparent 4px 9px);border:3px solid ${S.accent}88;border-radius:6px}`,
  }),
  plan: S => ({
    trait: { icone: .9, perso: 7 }, remplir: ['traits', .22, 0],
    socle: () => `<g stroke="${S.second}" stroke-width=".16" fill="none"><circle cx="12" cy="12" r="13.4" stroke-dasharray=".9 .5"/><path d="M-3 12H27M12 -3V27" stroke-dasharray="2 .5 .4 .5"/><path d="M0 26.4H24M0 25.6V27.2M24 25.6V27.2M.8 26L0 26.4L.8 26.8M23.2 26L24 26.4L23.2 26.8"/></g>`,
    css: `.carte{background:${S.fond}99;border:3px solid ${S.encre};border-radius:0;outline:2px dashed ${S.second}88;outline-offset:12px}`,
  }),
  silhouette: S => ({
    filtre: `<feMorphology in="SourceAlpha" operator="dilate" radius="3" result="m"/><feGaussianBlur in="m" stdDeviation="34" result="b"/><feFlood flood-color="${S.accent}"/><feComposite in2="b" operator="in" result="g"/>` + EMPILE('g', 'SourceGraphic'),
    remplir: ['couleur', .4, 0], trait: { icone: 2.3, perso: 21 }, plein: 1, css: '.carte{border-radius:4px}',
  }),
  pellicule: S => ({
    filtre: TREMBLE(4, '.04'), trait: { icone: 1.5, perso: 13 }, photo: 'grayscale(1) sepia(.35) contrast(1.15)', film: 1,
    css: `.carte{border:3px solid ${S.encre}88;border-radius:2px}`,
  }),
  instrument: S => ({
    trait: { icone: 1.3, perso: 11 }, photo: 'contrast(1.12) saturate(.6)',
    socle: () => `<path d="M-1.5 3V-1.5H3M21 -1.5H25.5V3M25.5 21V25.5H21M3 25.5H-1.5V21" stroke="${S.accent}" stroke-width=".5" fill="none"/><path d="${Array.from({ length: 25 }, (_, i) => `M${i} 25.5v${i % 5 ? -.5 : -1}`).join('')}" stroke="${S.encre}" stroke-opacity=".5" stroke-width=".14"/>`,
    css: `.carte{border-radius:0;border:2px solid ${S.encre}44;border-top:8px solid ${S.accent}}`,
  }),
};

/** Prépare la manière d'un style : à poser une fois dans la page, avant les scènes. */
export function preparerManiere(S) {
  const m = MANIERES[S.maniere]?.(S); if (!m) return null;
  S.traitIcone = m.trait?.icone ?? S.traitIcone; S.traitPerso = m.trait?.perso ?? S.traitPerso;
  const c = [S.accent, S.second, S.encre];
  const motif = { trame: x => `<pattern id="tr-X" width="1.1" height="1.1" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx=".55" cy=".55" r=".36" fill="${x}"/></pattern>`, traits: x => `<pattern id="tr-X" width="2" height=".62" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect width="2" height=".3" fill="${x}"/></pattern>`, hachures: x => `<pattern id="tr-X" width=".9" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width=".3" height="3" fill="${x}"/></pattern>` }[m.remplir?.[0]];
  m.defs = `<svg width="0" height="0" style="position:absolute"><defs>${m.filtre ? `<filter id="maniere" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">${m.filtre}</filter>` : ''}${motif ? c.map((x, i) => motif(x).replace('tr-X', `tr-${i}`)).join('') : ''}</defs></svg>`;
  m.feuille = `${m.filtre ? 'svg.ic,svg.pe,.bf{filter:url(#maniere)!important}' : ''}${m.plein ? '.pe circle{fill:currentColor}' : ''}${m.photo ? `.ph img{filter:${m.photo}}` : ''}${m.css}`;
  /** Ce qui va sous le trait d'un pictogramme : le socle, puis la couleur, la trame ou les hachures. */
  m.dessous = (col, traces, t) => {
    const [quoi, o, d] = m.remplir || [], i = Math.max(0, c.indexOf(col));
    return (m.socle ? `<g class="rem">${m.socle(col, t)}</g>` : '') + (quoi ? `<g class="rem" stroke="none" fill="${quoi === 'couleur' ? col : `url(#tr-${i})`}" fill-opacity="${o}" transform="translate(${d} ${d})">${traces.replace(/ class="tra" pathLength="1"/g, '')}</g>` : '');
  };
  /** Vieille pellicule : poussières, rayures et coins sombres, propres à chaque image. */
  if (m.film) m.voile = (x, L, H, t) => {
    const n = Math.floor(t * 12), al = k => { const v = Math.sin(n * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); };
    x.clearRect(0, 0, L, H); const g = x.createRadialGradient(L / 2, H / 2, Math.min(L, H) * .35, L / 2, H / 2, Math.max(L, H) * .66); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); x.fillStyle = g; x.fillRect(0, 0, L, H);
    x.fillStyle = `rgba(255,255,255,${.03 * al(1)})`; x.fillRect(0, 0, L, H); x.strokeStyle = '#ffffff4d'; x.lineWidth = 1; for (let i = 0; i < 3; i++) if (al(i + 2) > .45) { const a = al(i + 9) * L; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 5, H); x.stroke(); }
    for (let i = 0; i < 9; i++) { x.fillStyle = al(i + 60) > .5 ? '#fff8' : '#0008'; x.beginPath(); x.ellipse(al(i + 20) * L, al(i + 40) * H, 1 + al(i + 30) * 4, 1 + al(i + 50) * 3, al(i), 0, 7); x.fill(); }
  };
  return m;
}
