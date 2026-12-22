// Etape 2 : capture la page animee image par image.
// usage: node tools/render.js <projets/nom> [test]
// La page est servie en http://127.0.0.1 (modules ES, Three.js, .glb, .hdr), depuis la racine du projet.
// Taille : window.SIZE=[largeur,hauteur] dans la page (defaut 1080x1920, vertical).
// Chargement asynchrone (modeles 3D) : la page met window.READY=false puis true quand tout est pret.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const FPS = 30;
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.css': 'text/css', '.wav': 'audio/wav' };

// Chromium : celui deja installe par Playwright (n'importe quelle version)
function findChrome() {
  const root = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  for (const d of fs.readdirSync(root).filter(n => /^chromium-\d+$/.test(n)).sort().reverse()) {
    const exe = path.join(root, d, 'chrome-win64', 'chrome.exe');
    if (fs.existsSync(exe)) return exe;
  }
  return undefined; // sinon: npx playwright install chromium
}

function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rep) => {
      const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rep.writeHead(404); return rep.end(); }
      rep.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rep);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const proj = path.resolve(process.argv[2]);
  const test = process.argv[3] === 'test';
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/` + path.relative(ROOT, path.join(proj, 'scene.html')).replace(/\\/g, '/');
  const b = await chromium.launch({ executablePath: findChrome(), args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  // Vraies vidéos d'une scène « extrait » : une adresse https, ou un fichier de ce projet (ex. foot/rushes/x.mp4).
  const X = await import('../faceless/kit/extraits.js');
  const finir = await X.servirExtraits(p, { ffmpeg: 'ffmpeg', dossier: path.join(proj, 'build', 'extraits'), local: n => { if (/^https?:/.test(n)) return null; const f = path.resolve(ROOT, n); return f.startsWith(ROOT) ? f : null; } });
  await p.goto(url);
  await p.waitForFunction(() => window.DUR && window.READY !== false, null, { timeout: 120000 });
  const size = await p.evaluate(() => window.SIZE || [1080, 1920]);
  await p.setViewportSize({ width: size[0], height: size[1] });
  await p.evaluate(() => window.onResize && window.onResize());
  const dur = await p.evaluate(() => window.DUR);
  // instants des changements de scene (bruitages de transition au mixage)
  const cuts = await p.evaluate(() => window.CUTS || []);
  fs.writeFileSync(path.join(proj, 'build', 'cuts.json'), JSON.stringify(cuts));
  const out = path.join(proj, 'build', test ? 'test' : 'frames');
  const DEB = +(process.env.DEBUT || 0), FINR = +(process.env.FIN || 1e9), partiel = !test && (process.env.DEBUT || process.env.FIN);   // DEBUT/FIN (s) : ne refaire qu'un passage
  if (fs.existsSync(out) && !partiel) for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f), { force: true });
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  if (test) { // une image toutes les 2 s pour controler le visuel (ou les instants de window.TEST_TIMES)
    const times = await p.evaluate(() => window.TEST_TIMES || null);
    const list = times || Array.from({ length: Math.ceil((dur - 0.5) / 2) }, (_, i) => 0.5 + i * 2);
    for (const t of list) {
      await p.evaluate(t => window.render(t), t);
      await p.screenshot({ path: path.join(out, `t${t.toFixed(1).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 85 });
    }
  } else {
    const n = Math.ceil(dur * FPS);
    for (let i = Math.max(0, Math.floor(DEB * FPS)); i < Math.min(n, Math.ceil(FINR * FPS)); i++) {
      await p.evaluate(t => window.render(t), i / FPS);
      await p.screenshot({ path: path.join(out, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
      if (i % 150 === 0) console.log(i + '/' + n, ((Date.now() - t0) / 1000 / Math.max(i, 1)).toFixed(2) + ' s/image');
    }
  }
  console.log('rendu', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  await b.close(); finir();
  srv.close();
})();
