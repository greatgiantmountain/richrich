// node tools/shot.js page out.png width height [theme-button-index]
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => { const [, , page, out, w, h, k] = process.argv; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => m.text().includes('GL Driver')||console.log(m.text())); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + require('path').resolve(page)); await p.waitForTimeout(1500); if (k) { await p.click(`#art button:nth-child(${k})`); await p.waitForTimeout(900); } await p.screenshot({ path: out }); await b.close(); })();
