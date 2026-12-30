// 튜토리얼을 처음부터 끝까지 실제로 눌러 본다: 문제의 정답과 오답, 연습 두 판, 저장된 게임이 그대로인지
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
  const A = +process.argv[2] || 0, Z = +process.argv[3] || 14; // 시작 단계와 끝 단계
  await Promise.all([[1200, 740, false], [390, 800, true], [800, 380, true]].filter(q => !process.argv[4] || +process.argv[4] === q[0]).map(async ([w, h, touch]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, reducedMotion: 'reduce', deviceScaleFactor: +process.argv[5] || .5 }), p = await c.newPage(); p.on('pageerror', e => fail(w, e.stack)); const shot = n => p.screenshot({ path: `/tmp/t-${w}-${n}.png` });
    await p.addInitScript(A => { if (localStorage.getItem('jagae.save')) return; localStorage.setItem('jagae.learn', A); localStorage.setItem('jagae.save', JSON.stringify({ kyoku: 2, honba: 1, kyotaku: 0, scores: [25000, 25000, 25000, 25000], length: 4 })); }, A);
    await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(900); await shot('home'); await p.evaluate(() => { jagae.cfg.speed = .35; }); await p.click('#bLearn');
    for (let i = A; i < Z; i++) {
      const t = await p.textContent('#tBody h2'); const over = await p.evaluate(() => { const e = document.getElementById('tBody'); return e.scrollWidth - e.clientWidth; }); if (over > 0) fail(w, t, '가로 넘침', over);
      if (await p.$('.ask')) { const n = await p.$$eval('#tBody button', l => l.length); for (let k = 0; k < n; k++) { await p.evaluate(k => document.querySelectorAll('#tBody button')[k].click(), k); if (await p.$('.fb.y')) break; } if (!await p.$('.fb.y')) fail(w, t, '정답 없음'); }
      await shot('s' + i);
      if (i === 11 || i === 12) {
        await p.click('#tN'); let k = 0;
        for (;;) {
          await p.waitForFunction(() => jagae.pend || !document.getElementById('res').hidden, null, { timeout: 40000 }); if (await p.evaluate(() => !document.getElementById('res').hidden)) break; await p.waitForTimeout(450); await shot(`p${i}-${k++}`); if (k > 7) { fail(w, '연습이 끝나지 않음'); break; }
          const hot = await p.$('#act button.hot'), pon = await p.evaluate(() => jagae.pend.mode === 'react' && !jagae.act().some(x => x.className === 'hot')); if (pon) { if (k === 2) { await p.click('#act button:first-child'); await p.waitForTimeout(200); } await p.click('#act button:nth-child(2)'); continue; } if (hot) { await hot.click(); if (await p.evaluate(() => !jagae.pend || jagae.pend.mode !== 'riichi')) continue; }
          const q = await p.evaluate(() => { const P = jagae.pend, id = P.only[P.only.length - 1], e = jagae.E[id], s = jagae.stage.project(e.x, e.y, e.z); return s; }); if (touch) { await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(200); await p.touchscreen.tap(q[0], q[1]); } else await p.mouse.click(q[0], q[1]); await p.waitForTimeout(150); if (await p.evaluate(() => jagae.pend && jagae.pend.mode !== 'react' && jagae.pend.only?.length)) fail(w, '버려지지 않음', i, k);
        }
        await p.waitForTimeout(700); await shot(`p${i}-win`); console.log(w, '연습', i - 10, (await p.$$eval('.yk li', l => l.map(x => x.textContent))).join(' '), await p.textContent('.pt')); await p.click('#rN'); await p.waitForSelector('#dTut[open]'); continue;
      }
      if (i < 13) await p.click('#tN');
    }
    if (Z < 14) return console.log(w, A, '~', Z, 'ok');
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('jagae.save')).kyoku); if (s !== 2) fail(w, '저장된 게임이 바뀜'); await p.click('#tX'); if (await p.evaluate(() => document.body.className.includes('learn'))) fail(w, 'learn 남음'); await p.click('#bLearn'); await p.click('#tN'); await p.waitForFunction(() => jagae.round, null, { timeout: 9000 }); if (!await p.evaluate(() => jagae.cfg.help && jagae.cfg.guide && !document.body.className.includes('learn'))) fail(w, '시작'); console.log(w, '끝까지 ok');
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
