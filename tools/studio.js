// Studio : plusieurs chaînes (formats/chaines.json), chacune avec ses formats, projets, vidéos terminées, lots de références et extraits vidéo.
// Lancer : node tools/studio.js   (ou double-clic sur studio.bat) puis http://localhost:4321
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { exec } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const PORT = 4321;
const YOUT = path.join(ROOT, 'yout');
const FORMATS = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'formats/formats.json'), 'utf8'));
// chaînes : chacune a ses formats, ses projets, ses vidéos et son dossier de références (yout/ pour Docs Et Faits, foot/ pour Football)
const CHAINES = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'formats/chaines.json'), 'utf8'));
const DEF = 'docs-et-faits';
const chOf = p => p.chaine || (FORMATS()[p.format] || {}).chaine || DEF;
const okCh = c => (c && CHAINES()[c]) ? c : DEF;
const refDir = c => path.join(ROOT, CHAINES()[okCh(c)].references);
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const safeName = s => path.basename(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 180);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.txt': 'text/plain', '.md': 'text/plain' };
const kind = n => (MIME[path.extname(n).toLowerCase()] || 'autre/').split('/')[0];
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };

function listProjects(ch) {
  const dir = path.join(ROOT, 'projets'), out = [];
  for (const n of fs.readdirSync(dir)) {
    const f = path.join(dir, n, 'projet.json'); if (!fs.existsSync(f)) continue;
    const p = JSON.parse(fs.readFileSync(f, 'utf8'));
    p.chaine = chOf(p); if (ch && p.chaine !== ch) continue;
    p.auto = { audio: fs.existsSync(path.join(ROOT, 'audio', n + '.mp3')), sortie: fs.existsSync(path.join(ROOT, 'sorties', n + '.mp4')),
      extraits: filesIn(path.join(refDir(p.chaine), 'rushes', n)).length };   // vidéos réelles déposées pour ce projet (foot/rushes/<dossier>/)
    p.rendu = renduInfo(n);
    const vj = path.join(dir, n, 'voix.json'); p.voix = fs.existsSync(vj) ? JSON.parse(fs.readFileSync(vj, 'utf8')) : (p.auto.audio ? { fichier: 'audio/' + n + '.mp3' } : null);
    out.push(p);
  }
  return out.sort((a, b) => (b.cree || '').localeCompare(a.cree || ''));
}
// rendu en cours : images déjà capturées dans projets/<n>/build/frames (affiché en direct dans le studio)
function renduInfo(n) {
  const fr = path.join(ROOT, 'projets', n, 'build', 'frames'), tl = path.join(ROOT, 'projets', n, 'build', 'timeline.js');
  if (!fs.existsSync(fr) || !fs.existsSync(tl)) return null;
  const m = fs.readFileSync(tl, 'utf8').slice(0, 200).match(/"duration":\s*([\d.]+)/); if (!m) return null;
  const fait = fs.readdirSync(fr).length, total = Math.ceil(parseFloat(m[1]) * 30);
  return { fait, total, img: fait > 2 ? `/apercu/${n}/f${String(fait - 2).padStart(5, '0')}.jpg` : null };
}
function filesIn(d, rel = '') {
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(n => fs.statSync(path.join(d, n)).isFile() && !n.endsWith('.part'))
    .map(n => { const s = fs.statSync(path.join(d, n)); return { nom: n, chemin: (rel ? rel + '/' : '') + n, taille: s.size, date: s.mtime.toISOString(), type: kind(n) }; })
    .sort((a, b) => b.date.localeCompare(a.date));
}
function listSorties(ch) {
  const projets = Object.fromEntries(listProjects().map(p => [p.dossier, p]));
  return filesIn(path.join(ROOT, 'sorties')).filter(f => f.type === 'video')
    .map(f => { const k = f.nom.replace(/\.mp4$/i, ''), p = projets[k];
      const ex = p ? null : Object.entries(FORMATS()).find(([, fo]) => fo.exemple === f.nom);   // vidéo d'exemple d'une catégorie
      return { ...f, chaine: p ? p.chaine : ex ? (ex[1].chaine || DEF) : DEF, projet: p ? { titre: p.titre, format: p.format } : null, exemple: ex ? ex[0] : null }; })
    .filter(f => !ch || f.chaine === ch);
}
function listLots(ch) {
  const LOTS = path.join(refDir(ch), 'lots');
  if (!fs.existsSync(LOTS)) return [];
  return fs.readdirSync(LOTS).filter(n => fs.statSync(path.join(LOTS, n)).isDirectory()).map(id => {
    const d = path.join(LOTS, id), m = path.join(d, 'lot.json');
    const meta = fs.existsSync(m) ? JSON.parse(fs.readFileSync(m, 'utf8')) : { id };
    return { ...meta, id, dossier: CHAINES()[okCh(ch)].references + '/lots/' + id, fichiers: filesIn(d, 'lots/' + id).filter(f => !['lot.json', 'DEMANDE.md'].includes(f.nom)) };
  }).sort((a, b) => (b.cree || '').localeCompare(a.cree || ''));
}
const saveProject = p => { fs.mkdirSync(path.join(ROOT, 'projets', p.dossier), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'projets', p.dossier, 'projet.json'), JSON.stringify(p, null, 2)); };
const body = req => new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(d ? JSON.parse(d) : {})); });
const send = (res, code, data, type = 'application/json') => {
  if (res.headersSent) return;   // déjà répondu : ne jamais faire planter le studio
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' }); res.end(type === 'application/json' ? JSON.stringify(data) : data); };
function serveFile(req, res, f) {
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, {});
  const size = fs.statSync(f).size, type = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', r = req.headers.range;
  if (r) { const [a, b] = r.replace('bytes=', '').split('-'); const s = +a, e = b ? Math.min(+b, size - 1) : size - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${s}-${e}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - s + 1, 'Content-Type': type });
    return fs.createReadStream(f, { start: s, end: e }).pipe(res); }
  res.writeHead(200, { 'Content-Length': size, 'Content-Type': type, 'Accept-Ranges': 'bytes' }); fs.createReadStream(f).pipe(res);
}
function upload(req, res, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = dest + '.part', w = fs.createWriteStream(tmp);
  req.pipe(w); w.on('finish', () => { fs.renameSync(tmp, dest); send(res, 200, { ok: true, fichier: path.relative(ROOT, dest) }); });
  w.on('error', e => send(res, 500, { erreur: e.message }));
}
// ---------- doublons : empreinte SHA-256 de chaque fichier de référence (tous les lots d'une chaîne) ----------
// Le même fichier envoyé deux fois (même avec un autre nom) n'est jamais gardé deux fois.
const empreintes = {};   // chaîne -> { hash: chemin relatif }
function indexEmpreintes(ch) {
  if (empreintes[ch]) return empreintes[ch];
  const idx = {}, LOTS = path.join(refDir(ch), 'lots');
  if (fs.existsSync(LOTS)) for (const lot of fs.readdirSync(LOTS)) { const d = path.join(LOTS, lot); if (!fs.statSync(d).isDirectory()) continue;
    for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (!fs.statSync(f).isFile() || n.endsWith('.part') || ['lot.json', 'DEMANDE.md'].includes(n)) continue;
      const h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (!idx[h]) idx[h] = path.relative(ROOT, f); } }
  return empreintes[ch] = idx;
}
function uploadRef(req, res, dest, ch) {   // comme upload(), mais refuse les doublons
  const idx = indexEmpreintes(ch); fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = dest + '.part', w = fs.createWriteStream(tmp), h = crypto.createHash('sha256');
  req.on('data', c => h.update(c)); req.pipe(w);
  w.on('finish', () => {
    const e = h.digest('hex'), deja = idx[e];
    if (deja && fs.existsSync(path.join(ROOT, deja))) { fs.rmSync(tmp, { force: true }); return send(res, 200, { ok: true, doublon: true, deja }); }
    let f = dest, i = 2; while (fs.existsSync(f)) f = dest.replace(/(\.[^.]+)?$/, m => ` (${i++})` + m);   // même nom mais contenu différent : on garde les deux
    fs.renameSync(tmp, f); idx[e] = path.relative(ROOT, f); send(res, 200, { ok: true, fichier: idx[e] });
  });
  w.on('error', e => send(res, 500, { erreur: e.message }));
}
// ---------- voix off d'un projet ----------
// Tout format accepté (mp3, wav, m4a, ogg…). Rangement fixe pour ne jamais se perdre :
//   original            → audio/originaux/<projet>-<date>.<ext>
//   voix utilisée       → audio/<projet>.mp3 (toujours un vrai MP3, 44,1 kHz)
//   voix remplacée      → audio/anciennes/<projet>-<date>.mp3
//   fiche               → projets/<projet>/voix.json (nom d'origine, durée, date)
function recevoirVoix(req, res, d, nom) {
  const pj = path.join(ROOT, 'projets', d); if (!fs.existsSync(path.join(pj, 'projet.json'))) return send(res, 404, { erreur: 'projet inconnu' });
  const A = path.join(ROOT, 'audio'), ext = (path.extname(nom) || '.mp3').toLowerCase(), st = stamp() + String(new Date().getSeconds()).padStart(2, '0');
  for (const s of ['originaux', 'anciennes']) fs.mkdirSync(path.join(A, s), { recursive: true });
  const orig = path.join(A, 'originaux', `${d}-${st}${ext}`), tmp = orig + '.part', w = fs.createWriteStream(tmp);
  req.pipe(w);
  w.on('finish', () => {
    fs.renameSync(tmp, orig);
    const dest = path.join(A, d + '.mp3');
    if (fs.existsSync(dest)) fs.renameSync(dest, path.join(A, 'anciennes', `${d}-${st}.mp3`));
    exec(`ffmpeg -v error -y -i "${orig}" -vn -ar 44100 -ac 2 -b:a 192k "${dest}"`, err => {
      if (err) return send(res, 500, { erreur: 'fichier audio illisible : ' + err.message.split(String.fromCharCode(10))[0] });
      exec(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${dest}"`, (e2, out) => {
        const info = { fichier: `audio/${d}.mp3`, original: path.relative(ROOT, orig).split(path.sep).join('/'), nom, duree: Math.round(parseFloat(out) * 10) / 10 || null, recu: new Date().toISOString() };
        fs.writeFileSync(path.join(pj, 'voix.json'), JSON.stringify(info, null, 2)); send(res, 200, info);
      });
    });
  });
  w.on('error', e => send(res, 500, { erreur: e.message }));
}
const inside = (base, rel) => { const f = path.resolve(base, rel); return f.startsWith(base + path.sep) ? f : null; };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x'), P = decodeURIComponent(u.pathname);
    if (P === '/') return send(res, 200, fs.readFileSync(path.join(ROOT, 'tools/studio.html'), 'utf8'), 'text/html');
    if (P.startsWith('/assets/')) return serveFile(req, res, path.join(ROOT, 'tools/studio-assets', path.basename(P)));
    const rf = P.match(/^\/ref\/([a-z0-9-]+)\/(.+)$/);
    if (rf) { const f = inside(refDir(rf[1]), rf[2]); return f ? serveFile(req, res, f) : send(res, 403, {}); }
    if (P.startsWith('/yout/')) { const f = inside(YOUT, P.slice(6)); return f ? serveFile(req, res, f) : send(res, 403, {}); }
    if (P.startsWith('/sorties/')) return serveFile(req, res, path.join(ROOT, 'sorties', path.basename(P)));
    const ap = P.match(/^\/apercu\/([a-z0-9-]+)\/(f\d+\.jpg)$/);
    if (ap) return serveFile(req, res, path.join(ROOT, 'projets', ap[1], 'build', 'frames', ap[2]));
    const CH = u.searchParams.get('chaine') ? okCh(u.searchParams.get('chaine')) : null;
    if (P === '/api/chaines') { const C = CHAINES(); for (const k in C) C[k].nb = { projets: listProjects(k).length, videos: listSorties(k).length, lots: listLots(k).length }; return send(res, 200, C); }
    if (P === '/api/formats') { const F = FORMATS(); if (CH) for (const k in F) if ((F[k].chaine || DEF) !== CH) delete F[k]; return send(res, 200, F); }
    if (P === '/api/prompts') {   // prompts ChatGPT par catégorie (formats/prompts.json), filtrés sur la chaîne
      const f = path.join(ROOT, 'formats/prompts.json'), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}, F = FORMATS();
      for (const k in all) if (CH && (F[k] || {}).chaine !== CH) delete all[k];
      return send(res, 200, all);
    }
    if (P === '/api/yout') return send(res, 200, filesIn(YOUT));
    if (P === '/api/sorties') return send(res, 200, listSorties(CH));
    if (P === '/api/lots' && req.method === 'GET') return send(res, 200, listLots(CH));
    if (P === '/api/lots' && req.method === 'POST') {   // nouveau lot : dossier yout/lots/<date>-<nom>/ + DEMANDE.md
      const b = await body(req), ch = okCh(b.chaine), id = stamp() + '-' + (slug(b.nom || 'analyse') || 'analyse');
      const d = path.join(refDir(ch), 'lots', id); fs.mkdirSync(d, { recursive: true });
      const meta = { id, chaine: ch, nom: b.nom || 'Analyse', demande: b.demande || '', cree: new Date().toISOString(), nb: b.nb || 0, dossier: CHAINES()[ch].references + '/lots/' + id };
      fs.writeFileSync(path.join(d, 'lot.json'), JSON.stringify(meta, null, 2));
      fs.writeFileSync(path.join(d, 'DEMANDE.md'), `# Demande d'analyse : ${meta.nom}\n\nChaîne : ${CHAINES()[ch].nom}\nDate : ${meta.cree}\n\n${meta.demande || '(pas de consigne : analyser les fichiers du lot)'}\n`);
      return send(res, 200, meta);
    }
    const fl = P.match(/^\/api\/lots\/([A-Za-z0-9_-]+)\/fin$/);   // fin d'envoi : nombre réel de fichiers gardés, lot vide (que des doublons) supprimé
    if (fl && req.method === 'POST') {
      const d = path.join(refDir(CH), 'lots', safeName(fl[1])), m = path.join(d, 'lot.json');
      if (!fs.existsSync(m)) return send(res, 404, {});
      const n = filesIn(d).filter(f => !['lot.json', 'DEMANDE.md'].includes(f.nom)).length;
      if (!n) { fs.rmSync(d, { recursive: true, force: true }); return send(res, 200, { nb: 0, supprime: true }); }
      const meta = JSON.parse(fs.readFileSync(m, 'utf8')); meta.nb = n; fs.writeFileSync(m, JSON.stringify(meta, null, 2)); return send(res, 200, { nb: n });
    }
    if (P === '/api/upload' && req.method === 'POST') {
      const lot = u.searchParams.get('lot'), ref = refDir(CH), base = lot ? path.join(ref, 'lots', safeName(lot)) : ref;
      return uploadRef(req, res, path.join(base, safeName(u.searchParams.get('nom') || 'fichier')), okCh(CH));
    }
    if (P === '/api/projets' && req.method === 'GET') return send(res, 200, listProjects(CH));
    if (P === '/api/projets' && req.method === 'POST') {
      const b = await body(req), F = FORMATS()[b.format];
      if (!F || !b.titre) return send(res, 400, { erreur: 'format ou titre manquant' });
      let d = slug(b.dossier || b.titre), i = 2; while (fs.existsSync(path.join(ROOT, 'projets', d))) d = slug(b.dossier || b.titre) + '-' + i++;
      const p = { dossier: d, titre: b.titre, chaine: F.chaine || DEF, format: b.format, reglages: b.reglages || {}, notes: b.notes || '', cree: new Date().toISOString(), etapes: {} };
      F.etapes.forEach(e => p.etapes[e.id] = false); saveProject(p); return send(res, 200, p);
    }
    let m = P.match(/^\/api\/projets\/([a-z0-9-]+)$/);
    if (m && req.method === 'PUT') {
      const f = path.join(ROOT, 'projets', m[1], 'projet.json'); if (!fs.existsSync(f)) return send(res, 404, {});
      const p = Object.assign(JSON.parse(fs.readFileSync(f, 'utf8')), await body(req)); delete p.auto; saveProject(p); return send(res, 200, p);
    }
    m = P.match(/^\/api\/projets\/([a-z0-9-]+)\/extraits$/);
    if (m && req.method === 'POST') {
      const f = path.join(ROOT, 'projets', m[1], 'projet.json'); if (!fs.existsSync(f)) return send(res, 404, {});
      const ch = chOf(JSON.parse(fs.readFileSync(f, 'utf8')));
      return upload(req, res, path.join(refDir(ch), 'rushes', m[1], safeName(u.searchParams.get('nom') || 'extrait.mp4')));
    }
    const cg = P.match(/^\/api\/projets\/([a-z0-9-]+)\/chatgpt$/);   // réponse de ChatGPT (script A, images B, vérification C) → projets/<d>/CHATGPT.md
    if (cg && req.method === 'POST') { const pj = path.join(ROOT, 'projets', cg[1]); if (!fs.existsSync(pj)) return send(res, 404, {}); let d = ''; req.on('data', c => d += c); req.on('end', () => { fs.writeFileSync(path.join(pj, 'CHATGPT.md'), d); send(res, 200, { fichier: `projets/${cg[1]}/CHATGPT.md` }); }); return; }
    m = P.match(/^\/api\/projets\/([a-z0-9-]+)\/voix$/);
    if (m && req.method === 'POST') return recevoirVoix(req, res, m[1], u.searchParams.get('nom') || 'voix.mp3');
    if (P.startsWith('/audio/')) return serveFile(req, res, path.join(ROOT, 'audio', path.basename(P)));
    m = P.match(/^\/regles\/(.+\.md)$/);
    if (m) { const f = path.join(ROOT, 'formats', path.basename(m[1])); return fs.existsSync(f) ? send(res, 200, fs.readFileSync(f, 'utf8'), 'text/plain') : send(res, 404, {}); }
    send(res, 404, { erreur: 'introuvable' });
  } catch (e) { send(res, 500, { erreur: e.message }); }
}).listen(PORT, () => {
  console.log('Studio Docs Et Faits : http://localhost:' + PORT + '  (Ctrl+C pour arrêter)');
  if (!process.argv.includes('--no-open')) exec('start http://localhost:' + PORT);
});
