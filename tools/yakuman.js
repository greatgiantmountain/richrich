// 정해 둔 패산으로 역만 화료 연출을 찍는다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: .5 }); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(800);
  await p.evaluate(() => { const h = [0, 1, 2, 44, 45, 46, 89, 90, 91, 124, 125, 126, 112, 113], slot = [0, 1, 2, 3, 16, 17, 18, 19, 32, 33, 34, 35, 48, 52], rest = [...Array(136).keys()].filter(i => !h.includes(i)).sort((a, b) => (a * 47) % 137 - (b * 47) % 137), w = []; slot.forEach((s, i) => { w[s] = h[i]; }); for (let i = 0; i < 136; i++) if (w[i] == null) w[i] = rest.pop(); jagae.start(4, undefined, { nextWall: w }); });
  await p.waitForFunction(() => jagae.pend, null, { timeout: 60000 }); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/y0.png' });
  await p.evaluate(() => jagae.act().find(x => x.textContent === '쯔모').click()); await p.waitForTimeout(650); await p.screenshot({ path: '/tmp/y1.png' });
  await p.waitForFunction(() => [...document.querySelectorAll('#splash b')].some(x => x.textContent.includes('역만')), null, { timeout: 60000 }); await p.waitForTimeout(120); await p.screenshot({ path: '/tmp/y2.png' });
  await p.waitForFunction(() => !document.getElementById('res').hidden, null, { timeout: 60000 }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/y3.png' }); await p.click('#rN'); await p.waitForTimeout(1200); await p.screenshot({ path: '/tmp/y4.png' }); await p.click('#rH'); await p.waitForTimeout(300);
  for (const [b2, d] of [['bBook', 'dBook'], ['bGuide', 'dGuide'], ['bSet', 'dSet']]) { await p.click('#' + b2); await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/${d}.png` }); if (d === 'dBook') await p.click('[data-t="32"]'); await p.click(`#${d} .close`); }
  await p.evaluate(() => { localStorage.setItem('jagae.save', JSON.stringify({ kyoku: 2, honba: 1, kyotaku: 1, scores: [30000, 24000, 20000, 25000], length: 4 })); }); await p.reload(); await p.waitForTimeout(900); console.log(await p.textContent('#goOn')); await p.click('#goOn'); await p.waitForFunction(() => jagae.round && jagae.round.showDora, null, { timeout: 60000 }); console.log(await p.evaluate(() => [jagae.round.g.kyoku, jagae.round.honba, jagae.round.g.scores.join()].join(' '))); await b.close();
})();
