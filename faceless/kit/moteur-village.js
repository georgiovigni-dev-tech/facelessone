// moteur-village : monte une vidéo « Histoire en blocs » à partir d'un PLAN DE MONTAGE (données),
// sans que l'agent écrive de code. Remplace moteur-blocs.js avec le même contrat : lancer(PLAN).
//
// PLAN = {
//   largeur, hauteur, duree, univers, ambiance, neige, musique,
//   personnages: { id: { nom, peau, cheveux, coiffure, haut, bas, tenue, haut2, chapeau, … } },
//   plans: [{ t, decor, cadre, sujet, action, expression, parle, autres:[{qui, action, expression}], foule,
//             objet:{type, texte, couleur}, enseigne, ambiance, titre, incrust:[{style, t, sous, a, jusqua, qui}], fondu }],
//   mots: [[mot, debut, fin, jaune?]], pieces: { slug: { type, url } },
// }
// La grammaire des plans vient de la référence 13224c07 : un changement d'image toutes les 2 s environ,
// foule vivante, gros plans de visage, bulles sombres à contour coloré, un mot blanc à la fois.
// Un plan trop long est coupé en deux cadres tout seul : l'agent n'a rien à écrire pour ça.
import { THREE, V, M, B, AMB, UNI, TEINTES, HORIZON, clamp, lerp, lisse, ressort, alea, habitant, peindreCiel } from './village.js';
import { DECORS, OBJETS, LOIN } from './village-decors.js';
import { UNIVERS, choisirUnivers } from './village-univers.js';

const FONTES = [700, 800, 900].map(p => [p, new URL(`../../assets/fonts/poppins-${p}.woff2`, import.meta.url).href]);
const ROUGE = '#ff3b3b', VERT = '#46e07a', JAUNE = '#ffd21f', ROSE = '#ff8fb8', BLANC = '#f4f6ff', BLEU = '#7cc4ff', QUESTION = '#ffd21e';
const sauf = (x, d) => (x == null ? d : x);

// ---------- cadres : caméra autour du sujet (0,0,0), haut de 5,3 ----------
const CADRES = {
  large:          { de: [-.6, 6.6, 18], a: [.4, 6.2, 15.8], vise: [0, 4.6, -4], fov: 48 },
  decor:          { de: [-2, 14, 35], a: [0, 12, 28.5], vise: [0, 4.8, -8], fov: 46 },
  moyen:          { de: [1.7, 5.3, 13.4], a: [1.1, 5.1, 11.8], vise: [0, 3.9, 0], fov: 40 },
  gros:           { de: [.9, 5, 8.4], a: [.5, 4.9, 7.4], vise: [0, 4.05, 0], fov: 36, pres: 1 },
  visage:         { de: [.4, 4.7, 6], a: [.2, 4.7, 5.4], vise: [0, 4.35, 0], fov: 34, pres: 1 },
  plongee:        { de: [.6, 14.5, 12], a: [0, 13.4, 10.6], vise: [0, 2.4, -1], fov: 44 },
  contre_plongee: { de: [1.8, 1.3, 9.4], a: [1.2, 1.6, 8.2], vise: [0, 4.4, 0], fov: 46, pres: 1 },
  travelling:     { de: [-6, 5.2, 13.6], a: [5, 5.2, 13.6], vise: [-1.2, 3.9, 0], viseA: [1, 3.9, 0], fov: 42 },
  zoom:           { de: [.7, 5.6, 17], a: [.2, 4.9, 6.8], vise: [0, 4.1, 0], fov: 40 },
  objet:          { de: [3, 4.6, 14.6], a: [2.4, 4.3, 12.8], vise: [1.7, 2.9, .5], fov: 40 },
  groupe:         { de: [-.6, 6, 19], a: [.2, 5.8, 17], vise: [0, 4.2, -2], fov: 42 },
  duo:            { de: [-.6, 5.6, 20.4], a: [.2, 5.3, 18.6], vise: [0, 4.1, 0], fov: 42 },
  foule:          { de: [-.5, 9.6, 12.5], a: [.3, 8.8, 10.6], vise: [0, 3.4, -7], fov: 46 },
  epaule:         { de: [.3, 6, 11.6], a: [.1, 5.9, 10.8], vise: [-.1, 4.1, 0], fov: 38 },
};
/** Le second cadre d'un plan trop long : on se rapproche, ou on change d'angle. */
const SUITE = { large: 'gros', decor: 'moyen', moyen: 'visage', gros: 'contre_plongee', visage: 'moyen', plongee: 'gros', contre_plongee: 'visage', groupe: 'gros', duo: 'gros', foule: 'gros', objet: 'moyen', epaule: 'gros' };
const COUPE = 3.3;

// ---------- visages : [yeux, bouche, sourcils, gouttes] ----------
const VISAGES = {
  neutre: ['ouverts', 'droite', 0, 0], sourire: ['ouverts', 'sourire', 0, 0], joie: ['rieurs', 'rire', 0, 0], rire: ['rieurs', 'rire', 0, 0], triste: ['ouverts', 'triste', -1, 0],
  pleure: ['serres', 'crie', -1, 2], peur: ['surpris', 'vague', -1, 1], surprise: ['surpris', 'o', 0, 0], colere: ['ouverts', 'fache', 1, 0], retient: ['surpris', 'droite', -1, 1],
  dort: ['dort', 'droite', 0, 0], serieux: ['ouverts', 'droite', 1, 0], fier: ['ouverts', 'malin', 1, 0], amour: ['coeur', 'rire', 0, 0], gene: ['ouverts', 'vague', -1, 1],
};

// ---------- gestes : p = personnage, u = temps depuis le début du plan, t = temps du film ----------
const bras = (p, gx, gz, dx, dz) => { p.bg.rotation.set(gx, 0, gz); p.bd.rotation.set(dx, 0, dz); };
const pas = (p, t, f, a, b) => { const v = Math.sin(t * f); p.jg.rotation.x = v * a; p.jd.rotation.x = -v * a; p.bg.rotation.x = -v * b; p.bd.rotation.x = v * b; p.g.position.y += Math.abs(Math.cos(t * f)) * .14; };
const GESTES = {
  repos: (p, u, t) => { bras(p, Math.sin(t * 1.9) * .05, -.07 - Math.sin(t * 2.3) * .02, -Math.sin(t * 1.9) * .05, .07 + Math.sin(t * 2.3) * .02); p.tete.rotation.y = Math.sin(t * .9) * .09; },
  marche: (p, u, t) => { pas(p, t, 8.5, .5, .42); p.tete.rotation.z = Math.sin(t * 8.5) * .03; },
  court: (p, u, t) => { pas(p, t, 14, .95, .9); p.g.rotation.x = .16; p.bg.rotation.x -= .5; p.bd.rotation.x -= .5; },
  danse: (p, u, t) => { const v = Math.sin(t * 7); bras(p, -1.6 - v * 1.1, -.25, -1.6 + v * 1.1, .25); p.g.rotation.y += v * .35; p.g.rotation.z = Math.sin(t * 7 + .6) * .09; p.g.position.y += Math.abs(Math.cos(t * 7)) * .4; p.tete.rotation.z = -v * .12; },
  bras_leves: (p, u, t) => { const k = ressort(u, .05, .35), v = Math.sin(t * 9) * .12; bras(p, -2.95 * k, -.18 + v, -2.95 * k, .18 + v); p.g.position.y += Math.abs(Math.sin(t * 7)) * .28 * k; p.tete.rotation.x = -.14 * k; },
  rire: (p, u, t) => { const v = Math.sin(t * 17); bras(p, -.72, .48 + v * .03, -.72, -.48 - v * .03); p.tete.rotation.set(-.16 + v * .05, 0, Math.sin(t * 3) * .07); p.g.position.y += Math.abs(v) * .06; p.g.rotation.x = -.05 + v * .015; },
  porte: (p, u, t) => { bras(p, -1.25, .22, -1.25, -.22); p.tete.rotation.x = .08; p.g.rotation.z = Math.sin(t * 2.4) * .015; },
  montre: (p, u) => { const k = ressort(u, .1, .32); bras(p, 0, -.07, -(p.bas ? .95 : 1.62) * k, .42 * k); p.tete.rotation.y = .32 * k; p.g.rotation.y += .12 * k; },
  salut: (p, u, t) => { const k = ressort(u, .05, .3); bras(p, 0, -.07, -2.75 * k, .2 + Math.sin(t * 13) * .26 * k); p.tete.rotation.z = -.07 * k; },
  assis: (p, u, t) => { p.g.position.y -= .62; p.jg.rotation.x = p.jd.rotation.x = -1.5; bras(p, -.8, .16, -.8, -.16); p.tete.rotation.y = Math.sin(t * 1.1) * .12; },
  a_genoux: (p, u, t) => { p.g.position.y -= 1.55; p.jg.rotation.x = p.jd.rotation.x = 1.5; bras(p, -1.5, .5, -1.5, -.5); p.tete.rotation.x = -.18 + Math.sin(t * 2) * .03; },
  saute: (p, u, t) => { const v = Math.abs(Math.sin(t * 5.5)); p.g.position.y += v * 1.5; bras(p, -2.4 * v - .3, -.2, -2.4 * v - .3, .2); p.jg.rotation.x = v * .4; p.jd.rotation.x = -v * .25; },
  tremble: (p, u, t) => { p.g.position.x += Math.sin(t * 58) * .045; bras(p, -1.15, .5, -1.15, -.5); p.tete.rotation.z = Math.sin(t * 46) * .025; },
  parle: (p, u, t) => { const a = Math.sin(t * 5.2), b = Math.sin(t * 3.7 + 1); bras(p, -.55 - Math.max(0, a) * .75, .12, -.55 - Math.max(0, b) * .85, -.12); p.tete.rotation.set(Math.sin(t * 7) * .05, b * .12, a * .03); },
  applaudit: (p, u, t) => { const v = Math.abs(Math.sin(t * 13)) * .3; bras(p, -1.4, .62 - v, -1.4, -.62 + v); p.tete.rotation.x = -.05; },
  reflechit: (p, u, t) => { bras(p, -1.05, .72, -1.72, -.34); p.tete.rotation.set(-.08, .2, .1 + Math.sin(t * 2) * .02); },
  croise: p => { bras(p, -1.12, .82, -1.3, -.82); p.tete.rotation.x = -.04; },
  ventre: (p, u, t) => { const f = Math.sin(t * 11) * .12; bras(p, -.62 + f, .5, -.62 - f, -.5); p.tete.rotation.set(.1, 0, Math.sin(t * 5) * .06); },
  tombe: (p, u) => { const k = clamp((u - .15) / .4), r = k * k; p.g.rotation.x = -1.5 * r; p.g.position.y += .52 * r; bras(p, -2.6 * r, -.4 * r, -2.6 * r, .4 * r); p.jg.rotation.x = -.35 * r; },
  dort: (p, u, t) => { bras(p, 0, -.05, 0, .05); p.tete.rotation.set(.3 + Math.sin(t * 2.2) * .07, 0, .26); p.g.rotation.z = Math.sin(t * 1.1) * .012; },
};

// ---------- foule : [geste, visage] ----------
const FOULES = {
  calme: ['repos', 'sourire'], serieuse: ['repos', 'serieux'], rit: ['rire', 'rire'], choquee: ['repos', 'surprise'], peur: ['tremble', 'peur'], applaudit: ['bras_leves', 'joie'],
  triste: ['repos', 'triste'], colere: ['repos', 'colere'], passants: ['marche', 'neutre'], dort: ['dort', 'dort'],
};
const PEAUX = ['#ffdcb8', '#e8b184', '#8f5530', '#ffd9b0', '#7a4526', '#f2c69a'], HAUTS = ['#e02a35', '#1f78e8', '#ffb21e', '#1fa046', '#8a3fd0', '#ff6a10', '#16a08a', '#f5f0e6', '#c22a86', '#2a3347'];
const COIFFES = ['court', 'boules', 'epis', 'long', 'afro', 'chignon', 'court', 'chauve', 'mamie'], POILS = ['#17110f', '#6a3218', '#e6b23a', '#c9793a', '#cfd6e2', '#2a1a14'], MOTIFS = [null, 'carreaux', null, 'rayures', 'capuche', 'fleurs', 'costume', null, 'salopette', 'etoile'];
const passant = i => habitant({ haut: (UNI.tenues || HAUTS)[i * 7 % 10], motif: (UNI.motifs || MOTIFS)[i * 3 % 10], haut2: '#fff4dc', bas: ['#1d3a94', '#39405a', '#5a3a26', '#22335e'][i % 4], chauss: ['#6a3a22', '#fff', '#111'][i % 3], peau: (UNI.peaux || PEAUX)[i * 5 % 6], coiffure: (UNI.coiffes || COIFFES)[i * 4 % 9], poil: (UNI.poils || POILS)[(i * 2 + 1) % 6], chapeau: (AMB.neige ? ['bonnet', null, 'bonnet', 'beret', null, 'bonnet', null, 'bonnet', null, 'bonnet', null] : [null, null, 'beret', null, null, 'paille', null, 'casquette', null, null, UNI.chaud ? 'paille' : 'bonnet'])[i % 11], chapC: ['#2f6fe8', '#ff6a1c', '#22a347'][i % 3], barbe: i % 7 === 3 && ['court', 'chauve', 'afro', 'iroquois'].includes((UNI.coiffes || COIFFES)[i * 4 % 9]) ? 1 : 0, lunettes: i % 6 === 4 ? 1 : 0, graine: i + 60 });

// ---------- du plan de l'agent vers nos personnages ----------
const num = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
const COIFFURES = { boucles: 'boules' };
const bleute = h => /^#[0-9a-f]{6}$/i.test(h || '') && parseInt(h.slice(5), 16) > parseInt(h.slice(1, 3), 16) + 40;
/** Le premier personnage : sa famille lui ressemble. */
let HEROS = { n: 0, d: {} };
function creer(id, d = {}) {
  const n = num(id), p = habitant({
    fin: 1, graine: n % 40 + 1, iris: ['#4a8f2f', '#2f6fc8', '#8a5a2a'][n % 3], peau: d.peau || (d.famille && HEROS.d.peau) || (UNI.peaux || PEAUX)[(d.famille ? HEROS.n : n) % 6], poil: d.cheveux || (d.famille && HEROS.d.cheveux) || (UNI.poils || POILS)[(d.famille ? HEROS.n : n) % 4], coiffure: COIFFURES[d.coiffure] || d.coiffure || (UNI.coiffes || COIFFES)[n % 7],
    haut: d.haut || HAUTS[n % 10], haut2: d.motif || d.haut2 || (d.cravate ?? '#fff4dc'), motif: d.tenue && d.tenue !== 'uni' ? d.tenue : d.cravate ? 'costume' : d.motif ? 'rayures' : d.tenue ? null : ['capuche', null, 'rayures', 'carreaux'][n % 4],
    ...(d.cravate && (!d.tenue || d.tenue === 'costume') ? { haut2: d.cravate } : {}), manches: d.manches, bas: d.bas || (d.tenue === 'costume' ? '#262b3d' : bleute(d.haut) && d.tenue !== 'police' ? '#5a3a26' : ['#1d3a94', '#39405a', '#22335e'][n % 3]), chauss: d.chaussures || ['#6a3a22', '#fff', '#111'][n % 3],
    chapeau: d.chapeau, chapC: d.chapeauCouleur || (d.chapeau === 'haut-de-forme' ? '#1d1f2b' : bleute(d.haut) ? '#ffb21e' : '#2f6fe8'), lunettes: d.lunettes, barbe: d.barbe, moustache: d.moustache, joues: d.joues ?? ((d.taille || 1) < .85), rides: d.rides,
  });
  p.nom = d.nom || id; p.taille = d.taille || 1; p.id = id; p.n = n; return p;
}

export async function lancer(PLAN) {
  window.READY = false; choisirUnivers(PLAN.univers); { const [k, d] = Object.entries(PLAN.personnages || {})[0] || ['heros', {}]; HEROS = { n: num(k), d }; } const NEIGE = !!(PLAN.neige || UNI.neige), ETIQ = UNI.st || {};
  const L = PLAN.largeur || 1080, H = PLAN.hauteur || 1920, DUREE = PLAN.duree || 10, U = L < H ? L / 1080 : H / 1080;
  const st = document.createElement('style'); st.textContent = 'html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}' + FONTES.map(([p, u]) => `@font-face{font-family:Poppins;font-weight:${p};src:url(${u})}`).join(''); document.head.appendChild(st);
  await Promise.all(FONTES.map(([p]) => document.fonts.load(`${p} 40px Poppins`).catch(() => {})));
  const ecranC = document.createElement('canvas'); ecranC.width = L; ecranC.height = H; document.body.append(ecranC); const X = ecranC.getContext('2d');
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(window.ECHELLE_3D || 1); R.setSize(L, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0, 0);
  const cam = new THREE.PerspectiveCamera(40, L / H, .1, 500);

  // Pièces de la bibliothèque partagée : écrites pour l'ancien kit (personnage haut de 3,1), agrandies ici.
  // Une pièce cassée ne casse pas la vidéo : elle est notée dans ERREURS_PIECES.
  const erreurs = window.ERREURS_PIECES = [], modules = {}, liste = Object.entries(PLAN.pieces || {}); let K = null;
  if (liste.length) { K = await import('./bloc.js'); await Promise.all(liste.map(async ([slug, p]) => { try { modules[slug] = { type: p.type, f: (await import(p.url)).default }; } catch (e) { erreurs.push(`${slug} : ${e.message}`); } })); }
  const pieceDe = (slug, type, o) => { const m = modules[slug]; if (!m || m.type !== type) return null; try { const g = m.f({ K, THREE }, o || {}); if (g?.isObject3D) { g.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); const G = new THREE.Group(); g.scale.multiplyScalar(1.7); G.add(g); return G; } erreurs.push(`${slug} : ne renvoie pas un objet 3D`); } catch (e) { erreurs.push(`${slug} : ${e.message}`); } return null; };

  // ---------- les plans, puis leur découpe automatique ----------
  const plans = [...PLAN.plans].sort((a, b) => a.t - b.t); if (plans[0]) plans[0] = { ...plans[0], t: 0 };
  const MOTS = PLAN.mots || [], CUTS = [];
  plans.forEach((p, i) => {
    const fin = plans[i + 1]?.t ?? DUREE, d = fin - p.t; let cadre = CADRES[p.cadre] ? p.cadre : 'moyen'; CUTS.push({ t: p.t, p, cadre, debut: p.t, fin });
    if (d <= COUPE || cadre === 'zoom' || cadre === 'travelling' || !p.sujet) return;
    const n = Math.max(2, Math.ceil(d / COUPE));
    for (let k = 1; k < n; k++) { const v = p.t + d * k / n, m = MOTS.map(w => w[1]).filter(x => Math.abs(x - v) < .6).sort((a, b) => Math.abs(a - v) - Math.abs(b - v))[0] ?? v; cadre = SUITE[cadre]; CUTS.at(-1).fin = m; CUTS.push({ t: m, p, cadre, debut: p.t, fin }); }
  });

  // ---------- décors, personnages, objets : construits au premier plan qui les montre ----------
  const ambianceDe = p => { const a = UNI.toujours || p.ambiance || PLAN.ambiance || 'jour'; return a === 'jour' ? UNI.ambiance || a : a; }, mondes = new Map(), persos = {}, gens = [], objets = new Map();
  const mondeDe = p => {
    const a = ambianceDe(p), nom = DECORS[p.decor] || modules[p.decor]?.type === 'decor' ? p.decor : 'rue', cle = [nom, p.enseigne || '', a, p.rideau ? 'r' : '', p.couleur || ''].join('|'); let m = mondes.get(cle);
    if (!m) {
      AMB.nuit = a === 'nuit'; AMB.soir = a === 'soir'; AMB.neige = NEIGE; AMB.nom = a; const o = { enseigne: p.enseigne, ambiance: a, rideau: p.rideau, couleur: p.couleur, texte_horloge: p.texte_horloge };
      if (DECORS[nom]) m = DECORS[nom](o); else { m = DECORS.place({}); m.s.children.filter(c => !c.isLight && !c.layers.isEnabled(LOIN) && c.position.z < -2 && !(c.geometry?.type === 'PlaneGeometry')).forEach(c => m.s.remove(c)); const g = pieceDe(nom, 'decor', o); if (g) m.s.add(g); }
      m.ambiance = a; m.nom = nom; if (UNI.vues?.[nom]) m.vues = { ...m.vues, ...UNI.vues[nom] }; if (p.rideau) { m.comptoir = false; m.autres = null; } mondes.set(cle, m);
    }
    return m;
  };
  const persoDe = id => (persos[id] ||= PLAN.personnages?.[id] ? creer(id, PLAN.personnages[id]) : null);
  const gensDe = i => (gens[i] ||= Object.assign(passant(i + 1 + (UNI.decale || 0)), { taille: 1, n: i * 13 }));
  const objetDe = p => { if (!p.objet?.type) return null; const cle = JSON.stringify(p.objet); if (!objets.has(cle)) objets.set(cle, OBJETS[p.objet.type] ? OBJETS[p.objet.type](p.objet) : pieceDe(p.objet.type, 'objet', p.objet)); return objets.get(cle); };

  const motA = t => { let m = null; for (const w of MOTS) { if (w[1] <= t) m = w; else break; } return m; };
  // Sous-titres : « l' » se colle au mot suivant, la ponctuation s'enlève, « 10 » et « 000 » se rejoignent.
  const ST = []; for (const [m, a, f, j] of MOTS) { const w = String(m).trim().replace(/^[«"(]+|[.,;:»")…]+$/g, ''), p = ST.at(-1); if (!w) continue; if (p && (/^['’]/.test(w) || /['’]$/.test(p.m) || (/^\d{3}$/.test(w) && /\d$/.test(p.m)) || /^[?!]+$/.test(w))) { p.m += /^\d{3}$/.test(w) || /^[?!]/.test(w) ? ' ' + w : w; p.f = f; p.j ||= j; } else ST.push({ m: w, a, f, j }); }

  // un personnage assis a toujours un siège sous lui
  // Dans un salon, on s'assoit sur le canapé, pas sur un tabouret.
  const divan = p => (p.divan ||= (() => { const g = new THREE.Group(), r = M(UNI.canape || '#e0267a', { roughness: .95 }); g.add(B(5.2, 1.3, 2.5, r, 0, .82, -.1, .2), B(5.2, 2.6, .8, r, 0, 2, -1.45, .25), B(.8, 2.1, 2.6, r, -2.6, 1.25, -.1, .25), B(.8, 2.1, 2.6, r, 2.6, 1.25, -.1, .25), B(1.3, 1.1, .4, M('#ffd21f'), -1.7, 2.1, -.7, .16)); g.userData.acteur = 1; return g; })());
  const siege = p => (p.siege ||= (() => { const g = new THREE.Group(), b = M('#a8602e', { roughness: .7 }); g.add(B(2.3, .24, 1.5, b, 0, 1.36, -.1)); for (const x of [-.9, .9]) for (const z of [-.65, .45]) g.add(B(.22, 1.3, .22, b, x, .65, z)); g.userData.acteur = 1; return g; })());
  function poser(p, scene, x, y, z, ry, action, visage, u, t, parle) {
    if (p.g.parent !== scene) scene.add(p.g); p.g.visible = true; p.g.position.set(x, y, z); p.g.rotation.set(0, ry, 0); p.g.scale.setScalar(p.taille); p.jg.rotation.set(0, 0, 0); p.jd.rotation.set(0, 0, 0); p.tete.rotation.set(0, 0, 0);
    (GESTES[action] || GESTES.repos)(p, u, t + p.n * .37); if (p.taille !== 1) p.g.position.y = y + (p.g.position.y - y) * p.taille;
    if (action === 'assis') { const g = scene.userData.salon ? divan(p) : siege(p); if (g.parent !== scene) scene.add(g); g.visible = true; g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(p.taille); }
    let [yeux, bouche, sc, gt] = VISAGES[visage] || VISAGES.neutre;
    if (yeux === 'ouverts' && (t + p.n * .53) % 3.3 < .1) yeux = 'dort';
    if (parle) bouche = Math.sin(t * 21) > .1 ? (visage === 'colere' ? 'crie' : 'rire') : Math.sin(t * 13) > 0 ? 'o' : bouche;
    p.humeur(yeux, bouche, sc, gt);
  }

  // ---------- habillage : bulles, tampon, compte à rebours, sous-titres ----------
  const police = (s, p = 900) => { X.font = `${p} ${s}px Poppins`; X.textAlign = 'center'; X.textBaseline = 'middle'; };
  const couper = (t, max) => { const m = t.split(/\s+/), l = ['']; for (const w of m) { if (l.at(-1) && X.measureText(l.at(-1) + ' ' + w).width > max) l.push(w); else l[l.length - 1] = (l.at(-1) + ' ' + w).trim(); } return l; };
  const teinte = t => (/^\s*(non|stop|interdit|jamais|perdu|raté|faux|erreur)\b|^\s*[-−–]\s?\d/i.test(t) ? ROUGE : /^\s*(oui|bonjour|merci|gagné|bravo|ok|salut|vrai)\b|^\s*\+\s?\d/i.test(t) ? VERT : /[♥❤]|aime|amour/i.test(t) ? ROSE : /^\s*(z{2,}|\.{2,}|chut)/i.test(t) ? BLEU : /[?]/.test(t) ? QUESTION : BLANC);
  let places = [];
  function pastille(k, t, lignes, coul, x, y, s, petit) {
    if (k <= 0) return; police(s); const larg = Math.max(...lignes.map(l => X.measureText(l).width)) + s * 1.1, ps = s * .46; let h = s * (1.1 * lignes.length + .45), l = larg; if (petit) { police(ps, 800); l = Math.max(l, X.measureText(petit).width + s); h += ps * 1.25; }
    x = clamp(x, l / 2 + 34 * U, L - l / 2 - 34 * U); y = clamp(y, h / 2 + H * .075, H * .54); for (const [a, b, c, d] of places) if (Math.abs(a - x) < (c + l) / 2 && Math.abs(b - y) < (d + h) / 2 + 12 * U) y = b - (d + h) / 2 - 16 * U; y = Math.max(y, h / 2 + 60 * U); places.push([x, y, l, h]);
    X.save(); X.translate(x, y); X.scale(k, k); X.rotate(Math.sin(t * 9) * .012); const clair = UNI.bulle && coul !== JAUNE; if (clair && coul !== ROUGE) coul = '#14141a'; X.fillStyle = clair ? '#fffdf6' : 'rgba(8,10,20,.86)'; X.strokeStyle = coul; X.lineWidth = s * .075; X.beginPath(); X.roundRect(-l / 2, -h / 2, l, h, Math.min(h / 2, s * .8)); X.fill(); X.stroke(); if (clair) { X.fillStyle = '#fffdf6'; X.beginPath(); X.moveTo(-s * .26, h / 2 - s * .05); X.lineTo(0, h / 2 + s * .42); X.lineTo(s * .26, h / 2 - s * .05); X.fill(); X.beginPath(); X.moveTo(-s * .26, h / 2); X.lineTo(0, h / 2 + s * .42); X.lineTo(s * .26, h / 2); X.stroke(); } X.fillStyle = coul; police(s);
    const y0 = -h / 2 + s * .78; lignes.forEach((m, i) => X.fillText(m, 0, y0 + i * s * 1.1)); if (petit) { police(ps, 800); X.fillStyle = clair ? '#14141a' : '#fff'; X.fillText(petit, 0, h / 2 - ps * .95); } X.restore();
  }
  const contour = (t, s, coul, ep) => { X.lineJoin = 'round'; X.strokeStyle = '#0c0c10'; X.lineWidth = ep; X.strokeText(t, 0, 0); X.fillStyle = coul; X.fillText(t, 0, 0); };
  const tete = (p, haut = 1.75) => { const v = V(0, 4.12 + haut, 0); p.g.updateMatrixWorld(); v.applyMatrix4(p.g.matrixWorld).project(cam); return [(v.x + 1) / 2 * L, (1 - v.y) / 2 * H]; };
  function habillage(P, u, d, t) {
    places = []; const S = persos[P.sujet];
    if (P.titre) { X.save(); X.translate(46 * U, 150 * U); const k = ressort(u, 0, .3); X.scale(k, k); X.font = `900 ${40 * U}px Poppins`; X.textBaseline = 'middle'; X.textAlign = 'left'; const l = X.measureText(P.titre).width; X.fillStyle = JAUNE; X.beginPath(); X.roundRect(0, -36 * U, l + 48 * U, 72 * U, 18 * U); X.fill(); X.fillStyle = '#14100a'; X.fillText(P.titre, 24 * U, 3 * U); X.restore(); }
    for (const it of P.incrust || []) {
      const a0 = sauf(it.a, .3), a1 = Math.min(sauf(it.jusqua, d), d), T = String(it.t || ''), k = ressort(u, a0, .28); if (u < a0 || u > a1) continue;
      const q = persos[it.qui], cible = q?.g.visible && q.vu ? q : S?.vu ? S : null, [x, y] = cible ? tete(cible) : [L / 2, H * .24];
      if (it.style === 'tampon') { X.save(); X.translate(L / 2, H * .22); X.rotate(-.18); const z = lerp(2.4, 1, lisse(u, a0, a0 + .16)); X.scale(z, z); X.globalAlpha = lisse(u, a0, a0 + .08); let s = 150 * U; police(s); s *= Math.min(1, L * .74 / X.measureText(T).width); police(s); const l = X.measureText(T).width + s * .7, h = s * (it.sous ? 1.95 : 1.4); X.fillStyle = 'rgba(255,250,240,.93)'; X.strokeStyle = '#dc2430'; X.lineWidth = s * .1; X.beginPath(); X.roundRect(-l / 2, -h / 2, l, h, s * .2); X.fill(); X.stroke(); X.fillStyle = '#dc2430'; X.fillText(T, 0, (it.sous ? -s * .26 : 0) + s * .05); if (it.sous) { police(s * .42, 800); X.fillText(it.sous, 0, s * .58); } X.restore(); }
      else if (it.style === 'onomat' || it.style === 'gros') { const g = it.style === 'gros'; X.save(); X.translate(L / 2, H * (g ? .2 : .24)); X.rotate(g ? 0 : -.1 + Math.sin(t * 22) * .012); X.scale(k, k); let s = (g ? 118 : 150) * U; police(s); const ls = couper(T, L * .86); s *= Math.min(1, L * .88 / Math.max(...ls.map(m => X.measureText(m).width))); police(s); ls.forEach((m, i) => { X.save(); X.translate(0, (i - (ls.length - 1) / 2) * s * 1.08); contour(m, s, g ? '#fff' : JAUNE, s * .2); X.restore(); }); if (it.sous) { X.translate(0, (ls.length / 2 + .35) * s); police(s * .5); contour(it.sous, s * .5, JAUNE, s * .12); } X.restore(); }
      else if (it.style === 'chrono') { const de = sauf(it.de, 10), ar = sauf(it.a_valeur, 0), v = lerp(de, ar, clamp((u - a0) / Math.max(.1, a1 - a0))), s = Math.floor(v), c = Math.floor((v - s) * 100), z = n => String(n).padStart(2, '0'); pastille(k, 0, [`${z(Math.floor(s / 60))}:${z(s % 60)}.${z(c)}`], ROUGE, L / 2, H * .13, 100 * U); }
      else { let s = (it.style === 'nom' ? 84 : T.length > 22 ? 62 : 88) * U; police(s); const ls = couper(it.style === 'nom' ? T.toUpperCase() : T, L * .72); s *= Math.min(1, L * .78 / Math.max(...ls.map(m => X.measureText(m).width))); const h = s * (1.1 * ls.length + .45) + (it.sous ? s * .58 : 0); pastille(k, t, ls, it.style === 'nom' ? JAUNE : teinte(T), x, y - h * .55, s, it.sous); }
    }
  }
// Sous-titres du monde : un mot à la fois (blanc ou citron), ou une courte phrase dont le mot dit s'allume.
  const PHRASES = []; if (ETIQ.phrase) for (const s of ST) { const p = PHRASES.at(-1); if (p && s.a - p.at(-1).f < .4 && !p.fin && p.reduce((n, w) => n + w.m.length + 1, 0) + s.m.length <= 19) p.push(s); else PHRASES.push([s]); PHRASES.at(-1).fin = /[.!?…]$/.test((MOTS.find(w => w[1] === s.a) || [''])[0]); }
  const ombrer = s => { X.lineJoin = 'round'; X.strokeStyle = '#0c0c10'; X.lineWidth = s * (ETIQ.ep || .24); X.shadowColor = 'rgba(0,0,0,.5)'; X.shadowBlur = 16 * U; X.shadowOffsetY = 5 * U; };
  function sousTitre(t) {
    const Y1 = H * (ETIQ.y || .615), P9 = ETIQ.p || 800;
    if (ETIQ.phrase) { const g = PHRASES.findLast(p => p[0].a <= t + .02); if (!g || t > g.at(-1).f + .35) return; X.save(); let s = 62 * U; police(s, P9); const l = g.map(w => w.m).join(' '); s *= Math.min(1, L * .9 / X.measureText(l).width); police(s, P9); X.textAlign = 'left'; const e = X.measureText(' ').width, W = g.map(w => X.measureText(w.m).width), T = W.reduce((a, b) => a + b, 0) + e * (g.length - 1); let x = L / 2 - T / 2; const dit = g.findLastIndex(w => w.a <= t + .02); g.forEach((w, i) => { ombrer(s); X.strokeText(w.m, x, Y1); X.shadowColor = 'transparent'; X.fillStyle = i === dit || w.j ? ETIQ.phrase : ETIQ.coul; X.fillText(w.m, x, Y1); x += W[i] + e; }); X.restore(); return; }
    const m = ST.findLast(s => s.a <= t + .02); if (!m || t > m.f + .35) return; const k = .86 + .14 * ressort(t, m.a, .16); X.save(); X.translate(L / 2, Y1); X.scale(k, k); let s = 78 * U; police(s, P9); s *= Math.min(1, L * .88 / X.measureText(m.m).width); police(s, P9); ombrer(s); if (ETIQ.doux) X.lineWidth = s * .1; X.strokeText(m.m, 0, 0); X.shadowColor = 'transparent'; X.fillStyle = m.j && ETIQ.coul !== '#dcff1f' ? JAUNE : ETIQ.coul || '#fff'; X.fillText(m.m, 0, 0); X.restore();
  }

  // ---------- image : ciel peint, lointain flou, premier plan net, étalonnage ----------
  function dessine(m, C, t) {
    X.filter = 'none'; const tan = Math.tan(cam.fov * Math.PI / 360), dir = V(0, 0, -1).applyQuaternion(cam.quaternion), pente = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), hor = H / 2 + Math.tan(pente) / tan * H / 2;
    if (m.ciel === false) { X.fillStyle = '#e8b866'; X.fillRect(0, 0, L, H); }
    else {
      const c = peindreCiel(m.ambiance), e = clamp(46 / cam.fov, .85, 1.35) * Math.max(L / 1080, H / 1920), y = hor - HORIZON * e, x = L / 2 - (c.width * .52 + Math.atan2(-dir.x, -dir.z) * -520) * e + Math.sin(t * .05) * 60;
      X.fillStyle = (UNI.teintes?.[m.ambiance] || TEINTES[m.ambiance] || TEINTES.jour).d[0][1]; X.fillRect(0, 0, L, H); X.drawImage(c, clamp(x, L - c.width * e, 0), y, c.width * e, c.height * e);
      cam.layers.set(LOIN); R.render(m.s, cam); X.filter = `blur(${(C.pres ? 6 : cam.fov < 41 ? 3.5 : 1.6) * U}px)`; X.drawImage(R.domElement, 0, 0, L, H); X.filter = 'none';
    }
    cam.layers.set(0); R.render(m.s, cam); X.drawImage(R.domElement, 0, 0, L, H);
  }
  const tmp = document.createElement('canvas'); tmp.width = L; tmp.height = H; const Y = tmp.getContext('2d');
  function finition(m) { Y.filter = UNI.fin || 'saturate(1.16) contrast(1.06)'; Y.drawImage(ecranC, 0, 0); X.drawImage(tmp, 0, 0); const c = m.chaud ? '60,20,0' : '0,10,50', g = X.createRadialGradient(L / 2, H * .47, H * .36, L / 2, H * .5, H * .68); g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},.34)`); X.fillStyle = g; X.fillRect(0, 0, L, H); }
  const flocons = (() => { const r = alea(3); return Array.from({ length: 150 }, () => [r(), r(), .3 + r() * r(), r() * 6]); })();
  const neige = t => { X.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, z, a] of flocons) { X.globalAlpha = .5 + z * .5; X.beginPath(); X.arc(((x + Math.sin(t * .8 + a) * .02) % 1) * L, ((y + t * (.09 + z * .2)) % 1) * H * 1.04 - H * .02, (3 + z * 12) * U, 0, 7); X.fill(); } X.globalAlpha = 1; };

  const gouttes = (() => { const r = alea(8); return Array.from({ length: 170 }, () => [r(), r(), .35 + r() * r()]); })();
  const pluie = t => { X.strokeStyle = '#e4ecfa'; X.lineCap = 'round'; for (const [x, y, z] of gouttes) { const Y0 = ((y + t * (1.5 + z)) % 1.15 - .1) * H, X0 = ((x - t * .04) % 1 + 1) % 1 * L; X.globalAlpha = .16 + z * .32; X.lineWidth = (1 + z * 2.6) * U; X.beginPath(); X.moveTo(X0, Y0); X.lineTo(X0 - 5 * U, Y0 + (34 + z * 80) * U); X.stroke(); } X.globalAlpha = 1; };

  function rendre(t) {
    const iC = Math.max(0, CUTS.findLastIndex(c => t >= c.t - 1e-4)), C0 = CUTS[iC], P = C0.p, u = t - C0.debut, d = C0.fin === undefined ? DUREE - C0.debut : 0, finPlan = plans[plans.indexOf(P) + 1]?.t ?? DUREE, dP = finPlan - C0.debut, k = clamp((t - C0.t) / Math.max(.01, C0.fin - C0.t)); void d;
    let cadre = C0.cadre, C; const m = mondeDe(cadre === 'foule' && P.decor === 'estrade' ? { ...P, decor: 'place', enseigne: undefined } : P); C = { ...CADRES[cadre], ...(m.vues?.[cadre] || {}) };
    for (const c of [...m.s.children]) if (c.userData.acteur) c.visible = false;
    for (const p of [...Object.values(persos), ...gens]) if (p) { p.g.userData.acteur = 1; p.g.visible = false; p.vu = false; if (p.siege) p.siege.visible = false; }
    for (const o of objets.values()) if (o) { o.userData.acteur = 1; o.visible = false; }
    const mot = motA(t), voix = !!mot && t < mot[2] + .06, S = persoDe(P.sujet), autres = (P.autres || []).slice(0, 4).map(a => ({ ...a, p: persoDe(a.qui) })).filter(a => a.p && a.p !== S);
    const face = ['duo', 'epaule'].includes(cadre) && autres.length && !m.comptoir, seulFoule = cadre === 'foule' && P.foule && P.foule !== 'vide', decale = num(P.decor || '') % 7;

    // sujet
    let sx = 0, sz = 0, sy = 0; const act = P.action || (P.parle ? 'parle' : 'repos');
    if (S) S.bas = !!P.objet && P.objet.type !== 'horloge';
    if (S && !seulFoule) {
      if (act === 'marche' || act === 'court') sz = lerp(act === 'court' ? -11 : -5, 0, clamp(u / Math.max(.6, dP) * 1.1)) * (m.ciel === false || m.comptoir ? .25 : 1); if (cadre === 'duo' && face) sx = -2; if (cadre === 'epaule' && face) sx = -.95;
      const arrive = (act === 'marche' || act === 'court') && u / dP > .91, regard = face ? (cadre === 'duo' ? .62 : .3) : m.comptoir && autres.length && cadre === 'duo' ? 2.6 : 0;
      if (cadre === 'duo' && m.comptoir && autres.length) { sx = 1.5; sz = .4; }
      poser(S, m.s, sx, sy, sz, regard, arrive ? 'repos' : act, P.expression || (P.parle ? 'sourire' : 'neutre'), u, t, P.parle && voix); S.vu = true; if (regard > 1) S.tete.rotation.y = -.75;
    }
    // objet : tenu à deux mains, ou posé à côté
    const o = objetDe(P);
    if (o && !seulFoule) { if (o.parent !== m.s) m.s.add(o); o.visible = true; o.rotation.set(0, 0, 0); const pop = .01 + .99 * ressort(u, .12, .32), T = S?.taille || 1;
      if (act === 'porte' && S) { const b = o.userData.h ||= new THREE.Box3().setFromObject(o).getSize(V(0, 0, 0)), s = Math.min(1, (C.pres ? 1.9 : 2.5) / Math.max(b.x, b.y), P.objet.texte ? 1 : 1.6 / b.y) * T; o.scale.setScalar(s * pop); o.position.set(sx, sy + 3.05 * T - b.y * s * .32, sz + 2.35 * T); o.rotation.y = Math.sin(t * 2.2) * .06; }
      else if (P.objet.type === 'pupitre' && S) { o.scale.setScalar(1); o.position.set(sx, 0, sz + 1.9); }
      else if (P.objet.type === 'panneau' && S && !m.objet) { const l = Math.min(1, L / H / .5625), e = lerp(.82, 1, l) * .94; o.visible = !C.pres; o.scale.setScalar(e * pop); o.position.set(sx + .25, 2.7 * T, sz - 1.7); o.rotation.y = -.04; }
      else if (S) { const [x, y, z] = m.objet || [3.1, 0, .7]; o.scale.setScalar(pop * (m.objet ? .5 : cadre === 'objet' ? 1 : .92)); o.position.set(x, y, z); o.rotation.y = -.28; }
      else { o.scale.setScalar(pop * 1.15); o.position.set(0, 0, 0); o.rotation.y = Math.sin(t * .8) * .15; } if (o.userData.aiguilles) { const h = /^(\d{1,2})\D(\d{2})$/.exec(P.texte_horloge || ''), q = Math.PI / 30; o.userData.aiguilles[0].rotation.z = h ? -(h[1] % 12 * 60 + +h[2]) / 12 * q : -t * .5; o.userData.aiguilles[1].rotation.z = h ? -h[2] * q + Math.sin(t * 9) * .012 : -t * 6; } }
    // seconds rôles : tournés vers le sujet ; hors champ quand un gros plan les couperait
    const PA = m.autres || [[-3.5, -1.3], [3.6, -1.5], [-6.3, -2.4], [6.4, -2.6]];
    if (!seulFoule) autres.forEach((a, i) => { let [x, z, ry] = PA[i] || PA[0]; if (m.comptoir && cadre !== 'duo' && i === 0) x = -2.3; if (cadre === 'duo' && face && i === 0) { x = 2; z = 0; ry = -.62; } if (cadre === 'epaule' && face && i === 0) { x = 1.2; z = 4; ry = Math.PI + .3; } if (C.pres && !m.comptoir && Math.abs(x) < 5) x *= 1.02;
      if (o && !P.sujet) x *= 1.2; else if (o && act !== 'porte' && P.objet.type !== 'pupitre' && !m.objet && x > 2 && x < 5 && !face) { x = 5.4; z = -1.6; }
      poser(a.p, m.s, x, 0, z, ry ?? Math.atan2(-x, 5.5), a.action || 'repos', a.expression || 'neutre', u, t + i * .31, a.parle && voix); a.p.vu = true; });
    // foule : celle demandée ; à défaut, des passants animent les plans d'ensemble en extérieur
    const vivant = !P.foule && ['large', 'decor', 'travelling', 'groupe'].includes(cadre) && ['rue', 'place', 'parc', 'mairie', 'entree'].includes(m.nom), nomF = P.foule === 'vide' ? null : P.foule || (vivant ? 'passants' : null), ef = FOULES[nomF];
    if (ef && !(m.public && !['large', 'decor', 'groupe', 'plongee'].includes(cadre))) {
      const pl = m.foule || []; pl.forEach(([x, z], i) => { const f = gensDe(i + decale); if (vivant && i % 2) return; let ry = Math.atan2(-x, 16) * .8, zz = z, y = m.solFoule || 0;
        if (nomF === 'passants') { const v = i % 6 === 4 ? 1.5 : -1.5, B0 = m.nom === 'rue' ? 22 : 15; x = Math.sign(x || 1) * Math.max(4.6, Math.abs(x) * 1.05) * (i % 3 === 0 ? 1.35 : 1.1); zz = -((((-z + t * v) % B0) + B0) % B0) - 4.5; ry = v > 0 ? Math.PI : 0; if (m.nom === 'mairie' || m.nom === 'entree') zz = Math.max(zz, m.nom === 'mairie' ? -4 : -5); }
        if (m.public) ry = Math.PI + Math.atan2(x, 20); if (cadre === 'foule') ry *= .6;
        const alt = nomF === 'choquee' ? ['surprise', 'peur', 'surprise'][i % 3] : nomF === 'calme' ? ['sourire', 'neutre', 'joie'][i % 3] : ef[1];
        poser(f, m.s, x, y, zz, ry, nomF === 'choquee' && i % 3 === 1 ? 'tremble' : nomF === 'applaudit' && i % 2 ? 'applaudit' : nomF === 'colere' && i % 3 === 0 ? 'croise' : ef[0], alt, u, t, false); f.vu = true; });
    }

    // caméra : elle bouge doucement, jamais fixe ; elle descend pour un enfant
    if (P.objet?.type === 'panneau' && act !== 'porte' && S && !C.pres && !m.objet && ['moyen', 'objet', 'zoom'].includes(cadre)) { C = { ...CADRES.moyen, de: [1, 5.8, 15], a: [.6, 5.6, 13.6], vise: [.1, 5, 0] }; }
    if (C.pres && (act === 'saute' || act === 'bras_leves')) { C.de = [C.de[0], C.de[1], C.de[2] + 3.4]; C.a = [C.a[0], C.a[1], C.a[2] + 3.4]; C.vise = [0, 4.9, 0]; }
    const T = S && !seulFoule ? S.taille : 1, f = C.pres ? T : lerp(1, T, .45), kk = lisse(k, -.15, 1.15), sc = (v, i) => (i === 2 ? v * lerp(1, T, C.pres ? .8 : .2) : i === 1 ? v * f : v), suit = C.pres || cadre === 'moyen' ? sz : 0, dx = C.pres ? sx : 0;
    const de = C.de.map((v, i) => lerp(sc(v, i), sc(C.a[i], i), kk)), vi = (C.viseA ? C.vise.map((v, i) => lerp(v, C.viseA[i], kk)) : [...C.vise]); if (cadre !== 'decor') vi[1] *= f; if (act === 'assis' || act === 'a_genoux') { if (C.pres) { vi[1] -= 1 * T; de[1] -= .8 * T; } } if (act === 'tombe' && C.pres) { vi[1] = 2 * T; de[2] += 3; }
    cam.fov = C.fov * (L > H ? .62 : 1); cam.position.set(de[0] + dx, de[1] + Math.sin(t * 1.3) * .03, de[2] + suit); cam.lookAt(vi[0] + dx, vi[1], vi[2] + suit); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (m.s.userData.aiguilles) { m.s.userData.aiguilles[0].rotation.z = -.9 - t * .02; m.s.userData.aiguilles[1].rotation.z = 1.2 - t * .2; }

    dessine(m, C, t); finition(m); if (m.ciel !== false) { if (NEIGE) neige(t); if (UNI.meteo === 'pluie') pluie(t); }
    habillage(P, u, dP, t); sousTitre(t);
    const pf = plans.find(p => p.fondu && Math.abs(t - p.t) < .3); if (pf) { X.fillStyle = `rgba(0,0,0,${1 - Math.abs(t - pf.t) / .3})`; X.fillRect(0, 0, L, H); }
  }

  // Son : un souffle au changement de décor, un bruit par bulle, par geste marquant et par réaction de la foule.
  const BRUIT = { nom: 'pop', tampon: 'tampon', onomat: 'tampon', chrono: 'tictac', bulle: 'pop', gros: 'ding' }, GESTE = { saute: 'pop', tombe: 'tampon', montre: 'pop', salut: 'pop', court: 'whoosh', bras_leves: 'ding' };
  window.DUR = DUREE; window.SIZE = [L, H]; window.CUTS = CUTS.map(c => c.t); window.MUSIQUE = PLAN.musique || 'espoir';
  window.SFX = plans.flatMap((p, i) => { const av = plans[i - 1]; return [...(i ? [[p.t - (p.decor !== av.decor ? .15 : 0), p.decor !== av.decor ? 'whoosh' : 'tic']] : []), ...(p.foule === 'applaudit' && av?.foule !== 'applaudit' ? [[p.t, 'foule']] : []), ...(GESTE[p.action] && p.action !== av?.action ? [[p.t + .1, GESTE[p.action]]] : []), ...(p.incrust || []).map(x => [p.t + sauf(x.a, .3), /\d/.test(x.t || '') && x.style === 'bulle' ? 'ding' : BRUIT[x.style] || 'pop'])]; }).filter(x => x[0] >= 0 && x[0] < DUREE).sort((a, b) => a[0] - b[0]);
  window.rendre = rendre; window.render = rendre; window.READY = true;
}

/** Ce que le moteur sait faire : le serveur en tire les listes données à l'agent (CATALOGUE_BLOCS). */
export const CATALOGUE = {
  univers: Object.fromEntries(Object.entries(UNIVERS).map(([k, u]) => [k, u.nom])), decors: Object.keys(DECORS), objets: Object.keys(OBJETS), cadres: Object.keys(CADRES), ambiances: ['jour', 'soir', 'nuit'], foules: [...Object.keys(FOULES), 'vide'],
  expressions: Object.keys(VISAGES), actions: Object.keys(GESTES), incrustations: ['nom', 'tampon', 'onomat', 'chrono', 'bulle', 'gros'],
  tenues: ['uni', 'carreaux', 'rayures', 'fleurs', 'etoile', 'echarpe', 'salopette', 'police', 'costume', 'veste', 'capuche', 'tablier'],
  coiffures: ['court', 'boucles', 'chignon', 'chauve', 'long', 'couettes', 'afro', 'epis', 'mamie'], chapeaux: ['casquette', 'haut-de-forme', 'bonnet', 'beret', 'paille', 'toque', 'kepi', 'couronne'],
};
