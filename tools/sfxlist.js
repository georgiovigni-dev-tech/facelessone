// lit window.SFX et window.DUR d'une scène : node sfxlist.js <projets/nom>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const root = path.join(process.env.LOCALAPPDATA, 'ms-playwright'), d = fs.readdirSync(root).filter(n => /^chromium-\d+$/.test(n)).sort().reverse()[0];
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ executablePath: path.join(root, d, 'chrome-win64', 'chrome.exe') }), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/${process.argv[2]}/scene.html`); await p.waitForFunction(() => window.READY && window.SFX);
  const o = await p.evaluate(() => ({ dur: window.DUR, sfx: window.SFX, musique: window.MUSIQUE || null }));
  fs.writeFileSync(path.join(ROOT, process.argv[2], 'build', 'sfx.json'), JSON.stringify(o.sfx)); fs.writeFileSync(path.join(ROOT, process.argv[2], 'build', 'son.json'), JSON.stringify({ sfx: o.sfx, musique: o.musique })); fs.writeFileSync(path.join(ROOT, process.argv[2], 'build', 'duree.txt'), String(o.dur)); console.log(o.dur, o.sfx.length, 'bruitages');
  await b.close(); srv.close();
});
