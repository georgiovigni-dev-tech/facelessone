// son.js : musique de fond et bruitages, entièrement fabriqués par calcul (aucun morceau existant, donc libres).
// Un seul fichier pour tout le monde : le serveur (assemblage), la machine de secours et ce PC (tools/son.mjs).
//
//   fabriquerMusique('douce') → { pcm: Int16Array stéréo, duree }   une boucle qui se répète sans couture
//   fabriquerBruitages([[1.2, 'pop'], …], duree) → Int16Array mono
//   enWav(pcm, canaux) → Uint8Array
//   melange({ voix, musique, bruitages, duree }) → le filtre ffmpeg (entrées dans cet ordre), sortie [son]

export const SR = 44100;
export const SONS = ['pop', 'tic', 'ding', 'whoosh', 'gomme', 'tampon', 'eau', 'verre', 'succes', 'cloche', 'foule', 'frappe', 'sifflet', 'tictac'];
export const MUSIQUES = {
  douce: 'calme, lo-fi (par défaut)',
  espoir: 'piano clair, qui monte',
  energie: 'rythmée, sport ou motivation',
  tension: 'grave, mystère ou suspense',
  claire: 'légère, tutoriel ou marque',
  aucune: 'pas de musique',
};

const TAU = 2 * Math.PI;
const hasard = g => () => { g |= 0; g = g + 0x6d2b79f5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hz = m => 440 * 2 ** ((m - 69) / 12);

/* ---------- Bruitages ---------- */

const son = (d, f) => { const n = Math.floor(SR * d), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = f(i / SR, i); return s; };
/** Filtre passe-bande simple (biquad), appliqué à un tableau. */
function bande(x, lo, hi) {
  const f0 = Math.sqrt(lo * hi), w = TAU * f0 / SR, q = f0 / (hi - lo), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, max = 1e-9;
  for (let i = 0; i < x.length; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; max = Math.max(max, Math.abs(v)); }
  for (let i = 0; i < y.length; i++) y[i] /= max;
  return y;
}
const bruit = (d, g = 11) => { const r = hasard(g); return son(d, () => r() * 2 - 1); };
const cloche = (f, d = .7) => (t => { let s = 0; for (const [m, a] of [[1, 1], [2.01, .45], [3.02, .22], [4.2, .1]]) s += a * Math.sin(TAU * f * m * t) * Math.exp(-t * (4 + 3 * m)); return t < d ? s * Math.min(1, t / .004) : 0; });

/** @type {Record<string, () => Float32Array>} */
const FABRIQUE = {
  pop: () => son(.11, t => .8 * Math.sin(TAU * (520 * t + 450 * t * t / .11)) * Math.exp(-t * 38) * Math.min(1, t / .003)),
  tic: () => son(.05, t => .45 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 90)),
  ding: () => { const c = cloche(1318.5, .6); return son(.6, t => .55 * c(t)); },
  whoosh: () => { const d = .42, n = bande(bruit(d), 300, 3200); return n.map((v, i) => .35 * v * Math.sin(Math.PI * i / n.length) ** 2); },
  gomme: () => { const d = .9, n = bande(bruit(d), 900, 5000); return n.map((v, i) => { const t = i / SR; return .3 * v * (.55 + .45 * Math.sin(TAU * 16 * t)) ** 2 * Math.min(1, t / .05) * Math.min(1, (d - t) / .1); }); },
  tampon: () => { const n = bande(bruit(.35), 800, 6000); return n.map((v, i) => { const t = i / SR; return .9 * Math.sin(TAU * (95 - 40 * t) * t) * Math.exp(-t * 14) + .25 * v * Math.exp(-t * 60); }); },
  eau: () => { const d = 1.6, n = bande(bruit(d), 200, 1800), r = hasard(5), s = n.map((v, i) => { const t = i / SR; return .22 * v * (.7 + .3 * Math.sin(TAU * 7 * t)); });
    for (let k = 0; k < 22; k++) { const a = Math.floor(r() * (d - .06) * SR), f0 = 380 + r() * 520; for (let i = 0; i < .05 * SR; i++) { const t = i / SR; s[a + i] += .12 * Math.sin(TAU * (f0 * t + 700 * t * t)) * Math.exp(-t * 70); } }
    return s.map((v, i) => v * Math.min(1, i / SR / .08) * Math.min(1, (d - i / SR) / .2)); },
  verre: () => { const a = cloche(2480, .45), b = cloche(3720, .45); return son(.45, t => .4 * (a(t) + .6 * b(t))); },
  succes: () => { const l = [1046.5, 1318.5, 1568, 2093].map((f, k) => [cloche(f, .9), k * .11, k < 3 ? .5 : .65]); return son(1.4, t => l.reduce((s, [c, d, a]) => s + (t >= d ? a * c(t - d) : 0), 0)); },
  cloche: () => { const a = cloche(880, 1), b = cloche(1760, 1); return son(1, t => .5 * (a(t) + .6 * b(t))); },
  // Foot : la foule qui monte, la frappe, le sifflet de l'arbitre.
  foule: () => { const d = 3.4, a = bande(bruit(d, 3), 350, 1100), b = bande(bruit(d, 8), 900, 2600); return a.map((v, i) => { const t = i / SR; return (.5 * v + .22 * b[i]) * Math.min(1, t / .35) * Math.min(1, (d - t) / 1.8) * (.85 + .15 * Math.sin(TAU * 3.1 * t)); }); },
  frappe: () => { const n = bande(bruit(.22), 500, 2400); return n.map((v, i) => { const t = i / SR; return Math.sin(TAU * (150 - 180 * t) * t) * Math.exp(-t * 26) + .4 * v * Math.exp(-t * 70); }); },
  sifflet: () => son(.55, t => .32 * Math.sin(TAU * 2350 * t + 5 * Math.sin(TAU * 38 * t)) * Math.min(1, t / .02) * Math.min(1, (.55 - t) / .06)),
  tictac: () => son(.5, t => .4 * (Math.sin(TAU * 1500 * t) * Math.exp(-t * 80) + (t > .25 ? Math.sin(TAU * 1100 * (t - .25)) * Math.exp(-(t - .25) * 80) : 0))),
};

/** La liste vient d'une page : on ne garde que ce qui est lisible. */
/** @returns {any[]} */
export const lireBruitages = (/** @type {any} */ brut, /** @type {number} */ duree) => (Array.isArray(brut) ? brut : []).filter(x => Array.isArray(x) && Number.isFinite(+x[0]) && +x[0] >= 0 && +x[0] < duree && FABRIQUE[x[1]]).slice(0, 2000).map(x => [+x[0], x[1]]);

/** @param {any[]} liste @param {number} duree */
export function fabriquerBruitages(liste, duree) {
  const n = Math.floor(SR * (duree + 1.5)), out = new Float32Array(n), faits = {};
  for (const [t, nom] of lireBruitages(liste, duree)) { const s = faits[nom] ||= FABRIQUE[nom](), d = Math.floor(t * SR), f = Math.min(n, d + s.length); for (let i = d; i < f; i++) out[i] += s[i - d]; }
  return entiers(out, .9);
}

function entiers(x, niveau) { let max = 1e-9; for (const v of x) max = Math.max(max, Math.abs(v)); const k = niveau / max * 32767, y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * k; return y; }

/* ---------- Musique : une boucle de 8 mesures, écrite « en rond » pour ne jamais s'entendre recommencer ---------- */

/** @type {Record<string, any>} */
const MORCEAUX = {
  douce:   { bpm: 92,  accords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 64]], nappe: .05, basse: .16, piano: .035, vides: .3, kick: .32, caisse: .06, charley: .03, doux: .35, graine: 7 },
  espoir:  { bpm: 84,  accords: [[60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 65]], nappe: .06, basse: .12, piano: .07, vides: .1, kick: .12, caisse: 0, charley: .012, doux: .5, graine: 21 },
  energie: { bpm: 122, accords: [[57, 60, 64, 69], [53, 57, 60, 65], [60, 64, 67, 72], [55, 59, 62, 67]], nappe: .03, basse: .2, piano: .03, vides: .15, kick: .5, caisse: .14, charley: .06, doux: .7, carre: 1, tous: 1, graine: 33 },
  tension: { bpm: 72,  accords: [[45, 52, 57, 60], [45, 52, 56, 59], [41, 48, 53, 57], [44, 50, 53, 59]], nappe: .09, basse: .24, piano: .02, vides: .7, coeur: .5, kick: 0, caisse: 0, charley: 0, doux: .22, graine: 5 },
  claire:  { bpm: 108, accords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], nappe: .022, basse: .11, piano: .085, vides: .25, kick: .2, caisse: .03, charley: .025, doux: .6, pince: 1, graine: 12 },
};

/** @param {string} nom */
export function fabriquerMusique(nom) {
  const m = MORCEAUX[nom] || MORCEAUX.douce, temps = 60 / m.bpm, mesure = 4 * temps, n = Math.round(SR * mesure * 8), mix = new Float32Array(n), r = hasard(m.graine);
  /** Pose une note ; ce qui dépasse la fin revient au début : la boucle est parfaite. */
  const poser = (debut, d, f) => { const i0 = Math.round(debut * SR), l = Math.floor(d * SR); for (let i = 0; i < l; i++) mix[(i0 + i) % n] += f(i / SR); };
  const env = (t, a, dec) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - a) / dec);
  for (let b = 0; b < 8; b++) {
    const t0 = b * mesure, acc = m.accords[b % 4], d = mesure + 1.2;
    for (const note of acc) { const f = hz(note + 12); poser(t0, d, t => m.nappe * (Math.sin(TAU * f * t) + .5 * Math.sin(TAU * f * 1.003 * t + 1) + .15 * Math.sin(2 * TAU * f * t)) * env(t, .35, 2.2) * Math.min(1, (d - t) / .4)); }
    const fb = hz(Math.min(...acc) - (acc[0] > 50 ? 12 : 0));
    const pas = m.carre ? temps / 2 : mesure;
    for (let k = 0; k < Math.round(mesure / pas); k++) poser(t0 + k * pas, Math.min(pas, mesure) * .98, t => m.basse * (Math.sin(TAU * fb * t) + (m.carre ? .35 * Math.sin(2 * TAU * fb * t) + .2 * Math.sin(3 * TAU * fb * t) : 0)) * env(t, .012, m.carre ? .18 : 1.4) * Math.min(1, (pas * .98 - t) / .02));
    [0, 2, 1, 3, 2, 1, 3, 2].forEach((j, k) => { if (r() < m.vides) return; const f = hz(acc[j] + (b >= 4 && k % 4 === 0 ? 36 : 24)); poser(t0 + k * temps / 2, 1.2, t => m.piano * (Math.sin(TAU * f * t) + (m.pince ? .6 * Math.sin(4 * TAU * f * t) * Math.exp(-t * 18) : .3 * Math.sin(2 * TAU * f * t))) * env(t, .005, m.pince ? .16 : .35) * Math.min(1, (1.2 - t) / .1)); });
  }
  for (let k = 0; k < 32; k++) {
    const s = k * temps;
    if (m.kick && (m.tous || k % 2 === 0)) poser(s, .35, t => m.kick * Math.sin(TAU * (48 * t + 3 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 9));
    if (m.coeur && k % 4 === 0) for (const x of [0, .28]) poser(s + x, .4, t => m.coeur * (x ? .7 : 1) * Math.sin(TAU * (42 * t + 1.6 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 11));
    if (m.caisse && k % 2 === 1) poser(s, .22, t => m.caisse * (r() * 2 - 1) * Math.exp(-t * 18));
    if (m.charley) for (const x of [0, .5]) { let av = 0; poser(s + x * temps, .06, t => { const v = r() * 2 - 1, h = v - av; av = v; return m.charley * .6 * h * Math.exp(-t * 60); }); }
  }
  // Adouci, en deux tours pour que le début entende la fin.
  let acc = 0; const y = new Float32Array(n); for (let tour = 0; tour < 2; tour++) for (let i = 0; i < n; i++) { acc += m.doux * (mix[i] - acc); y[i] = acc; }
  const mono = entiers(y, .8), pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[i * 2] = mono[i]; pcm[i * 2 + 1] = mono[(i - 40 + n) % n]; }
  return { pcm, duree: n / SR };
}

/** @param {Int16Array} pcm @param {number} canaux */
export function enWav(pcm, canaux) {
  const t = new Uint8Array(44 + pcm.byteLength), v = new DataView(t.buffer), mot = (o, s) => [...s].forEach((c, i) => { t[o + i] = c.charCodeAt(0); });
  mot(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); mot(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, canaux, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * canaux * 2, true); v.setUint16(32, canaux * 2, true); v.setUint16(34, 16, true); mot(36, 'data'); v.setUint32(40, pcm.byteLength, true);
  t.set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength), 44); return t;
}

/**
 * Le mélange final. Numéros des entrées ffmpeg (ou null) ; la musique est une boucle : l'ouvrir avec « -stream_loop -1 ».
 * Avec une voix, la musique reste loin derrière et s'efface encore quand on parle.
 */
export function melange(/** @type {{ voix?: number|null, musique?: number|null, bruitages?: number|null, duree: number }} */ { voix = null, musique = null, bruitages = null, duree }) {
  const st = 'aformat=sample_rates=44100:channel_layouts=stereo', f = [], pistes = [], fondu = `afade=t=in:d=0.8,afade=t=out:st=${Math.max(0, duree - 1.4).toFixed(2)}:d=1.4`;
  if (voix != null) { f.push(`[${voix}:a]${st},acompressor=threshold=-20dB:ratio=3:attack=5:release=120${musique != null ? ',asplit=2[v][cle]' : '[v]'}`); pistes.push('[v]'); }
  if (musique != null) {
    f.push(`[${musique}:a]${st},atrim=0:${duree},${fondu},volume=${voix != null ? .17 : .6}[m0]`);
    if (voix != null) f.push(`[cle]apad,atrim=0:${duree}[cle2];[m0][cle2]sidechaincompress=threshold=0.05:ratio=3:attack=30:release=500[m]`); else f.push('[m0]anull[m]');
    pistes.push('[m]');
  }
  if (bruitages != null) { f.push(`[${bruitages}:a]${st},volume=${voix != null ? .34 : .5}[s]`); pistes.push('[s]'); }
  if (!pistes.length) return null;
  f.push(`${pistes.join('')}amix=inputs=${pistes.length}:normalize=0:duration=longest,apad,atrim=0:${duree},loudnorm=I=-14:TP=-1.5:LRA=7,aresample=44100[son]`);
  return f.join(';');
}
