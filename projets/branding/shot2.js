const { chromium } = require('E:/Travail/MontageCl/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: 'C:/Users/HP RYZEN 7/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 2560, height: 1440 } });
  await p.goto('file:///E:/Travail/MontageCl/projets/branding/banner2.html'); await p.waitForTimeout(800);
  await p.screenshot({ path: 'E:/Travail/MontageCl/projets/branding/banniere_youtube.png' }); await b.close();
})();
