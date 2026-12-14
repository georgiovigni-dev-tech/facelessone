// node projets/branding/shot.js px py pz lx ly lz sortie.png
const { chromium } = require('E:/Travail/MontageCl/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path'); const ROOT = 'E:/Travail/MontageCl';
const a = process.argv.slice(2);
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/HP RYZEN 7/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe' });
  const p = await b.newPage({ viewport: { width: 2560, height: 1440 } }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/projets/branding/banner.html`);
  await p.waitForFunction(() => window.DUR && window.READY !== false);
  await p.evaluate(v => window.bannerShot(...v), a.slice(0, 6).map(Number));
  await p.screenshot({ path: a[6], type: 'png' }); await b.close(); srv.close(); console.log('OK', a[6]);
});
