// Contrôle rapide : charge la scène, liste les erreurs et phrases introuvables, capture des images.
// usage: node projets/coree-du-nord/check.js [t1 t2 ...]   (sans temps : milieu de chaque plan)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.jpg': 'image/jpeg', '.png': 'image/png' };
function findChrome() { const root = path.join(process.env.LOCALAPPDATA, 'ms-playwright'); for (const d of fs.readdirSync(root).filter(n => /^chromium-\d+$/.test(n)).sort().reverse()) { const exe = path.join(root, d, 'chrome-win64', 'chrome.exe'); if (fs.existsSync(exe)) return exe; } }
(async () => {
  const srv = await new Promise(res => { const s = http.createServer((req, rep) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rep.writeHead(404); return rep.end(); } rep.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rep); }).listen(0, '127.0.0.1', () => res(s)); });
  const b = await chromium.launch({ executablePath: findChrome(), args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 200)); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/projets/coree-du-nord/scene.html`);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 180000 });
  const info = await p.evaluate(() => ({ missing: window.MISSING, shots: window.SH.map(s => [s.id, +s.t.toFixed(1), +s.e.toFixed(1)]), dur: window.DUR }));
  console.log('introuvables:', JSON.stringify(info.missing)); console.log('durée', info.dur.toFixed(1));
  console.log(info.shots.map(s => s.join(' ')).join(' | '));
  const out = path.join(__dirname, 'build', 'check'); fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f));
  let times = process.argv.slice(2).map(Number);
  if (process.argv[2] === 'shots') times = await p.evaluate(() => window.TEST_TIMES);
  if (process.argv[2] === 'ids') { const ids = process.argv.slice(3); times = await p.evaluate(ids => window.SH.filter(s => ids.includes(s.id)).flatMap(s => [s.t + (s.e - s.t) * .15, s.t + (s.e - s.t) * .7]), ids); }
  const t0 = Date.now();
  for (const t of times) { await p.evaluate(t => window.render(t), t); await p.screenshot({ path: path.join(out, `t${t.toFixed(1).padStart(6, '0')}.jpg`), type: 'jpeg', quality: 80 }); }
  console.log(times.length, 'images', ((Date.now() - t0) / 1000 / Math.max(1, times.length)).toFixed(2), 's/image');
  await b.close(); srv.close();
})();
