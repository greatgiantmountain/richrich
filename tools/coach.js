// 가이드를 켜고 추천대로 실제로 눌러 한 국을 두면서, 말풍선과 강조가 맞는지 확인한다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
  const [W, H] = [+process.argv[2] || 1200, +process.argv[3] || 740], touch = W < 1000, p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: touch, reducedMotion: 'reduce', deviceScaleFactor: +process.argv[4] || .6 })).newPage(), t0 = Date.now(), shots = {}; p.on('pageerror', e => fail(e.stack)); p.on('console', m => m.type() === 'error' && fail(m.text()));
  await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(900); await p.click('#bCoach'); await p.screenshot({ path: `/tmp/g-${W}-home.png` }); await p.evaluate(() => { jagae.cfg.speed = .12; }); await p.click('#go4'); let n = 0;
  while (Date.now() - t0 < 62000) {
    const ok = await p.waitForFunction(() => jagae.pend || !document.getElementById('res').hidden, null, { timeout: 25000 }).catch(() => 0); if (!ok || await p.evaluate(() => !document.getElementById('res').hidden)) break;
    await p.waitForFunction(() => !jagae.pend || (jagae.pend.adv && jagae.round.pl[0].hand.every(i => !jagae.E[i].tw)), null, { timeout: 15000 }); await p.waitForTimeout(150);
    const s = await p.evaluate(() => { const P = jagae.pend, C = document.getElementById('coach'), r = C.getBoundingClientRect(), a = document.getElementById('auto').getBoundingClientRect(), m = document.getElementById('menu').getBoundingClientRect(), hit = q => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; if (!P) return null; const v = P.adv, rec = document.querySelector('#act .rec'), h = jagae.round.pl[0].hand, o = h.find(i => i !== v.id), e = i => jagae.stage.project(jagae.E[i].x, jagae.E[i].y, jagae.E[i].z); return { mode: P.mode, a: v.a, key: v.key, text: C.innerText, shown: C.offsetHeight > 0, over: C.scrollWidth > C.clientWidth || hit(a) || hit(m), rec: rec && rec.dataset.k, at: v.id != null && e(v.id), other: e(o), wh: r.height, n: h.length }; });
    if (!s) continue; n++; if (!s.shown) fail('말풍선 없음', s.a); if (s.over) fail('겹침', s.text); if (s.key && s.rec !== s.key) fail('버튼 강조', s.key, s.rec); const k = s.a === 'discard' && /리치했/.test(s.text) ? 'defend' : s.mode + s.a; if (!shots[k]) { shots[k] = s.text.replace(/\n+/g, ' | '); if (s.a === 'discard' && !touch) await p.mouse.move(s.other[0], s.other[1]); await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/g-${W}-${k}.png` }); }
    if (s.key) await p.click('#act .rec'); if (s.a === 'discard' || s.a === 'riichi') { if (s.a === 'riichi') await p.waitForTimeout(150); if (touch) { await p.touchscreen.tap(s.at[0], s.at[1]); await p.waitForTimeout(150); await p.touchscreen.tap(s.at[0], s.at[1]); } else await p.mouse.click(s.at[0], s.at[1]); }
    await p.waitForTimeout(60);
  }
  console.log(W, H, '추천을 따른 횟수', n, shots); if (n < 3) fail('너무 적음');
  await b.close(); process.exit(bad ? 1 : 0);
})();
