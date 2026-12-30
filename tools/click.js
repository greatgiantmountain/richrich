// 실제 마우스와 터치로 손패를 골라 버릴 수 있는지 확인한다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  await Promise.all([[1200, 720, false], [400, 800, true], [800, 380, true]].map(async ([w, h, touch]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, reducedMotion: 'reduce', deviceScaleFactor: .5 }), p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('ERR', e.stack); });
    await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(700); await p.evaluate(() => { jagae.cfg.speed = .1; jagae.start(4); });
    for (let k = 0; k < 3; k++) {
      await p.waitForFunction(() => jagae.pend && jagae.pend.mode !== 'riichi', null, { timeout: 25000 }); if (await p.evaluate(() => jagae.pend.mode === 'react' && (jagae.done({ a: 'pass' }), true))) { k--; continue; }
      await p.waitForFunction(() => jagae.round.pl[0].hand.every(i => !jagae.E[i].tw), null, { timeout: 15000 }); await p.waitForTimeout(200); const i = [1, 8, 13][k], q = await p.evaluate(i => { const P = jagae.round.pl[0], h = P.hand.filter(x => x !== P.drawn); if (P.drawn != null) h.push(P.drawn); const e = jagae.E[h[i]], s = jagae.stage.project(e.x, e.y, e.z); return { id: h[i], x: s[0], y: s[1] }; }, i);
      if (touch) { await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(250); if (k === 0) await p.screenshot({ path: `/tmp/click-${w}.png` }); await p.touchscreen.tap(q.x, q.y); } else { await p.mouse.move(q.x, q.y); await p.waitForTimeout(300); if (k === 0) await p.screenshot({ path: `/tmp/click-${w}.png` }); await p.mouse.click(q.x, q.y); }
      await p.waitForTimeout(150); const ok = await p.evaluate(id => jagae.round.pl[0].river.some(d => d.id === id), q.id); if (!ok) bad++; console.log(w, touch ? 'touch' : 'mouse', 'tile', i, ok ? 'ok' : 'FAIL');
    } await c.close();
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
