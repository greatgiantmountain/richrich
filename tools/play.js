// 실제 브라우저에서 자동으로 두어 보며 오류를 찾고 장면을 찍는다: node tools/play.js 이름 폭 높이 초
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const [, , tag, w, h, sec, theme, speed] = process.argv; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, reducedMotion: speed ? 'reduce' : 'no-preference' });
  p.on('console', m => m.type() === 'error' && console.log(tag, m.text())); p.on('pageerror', e => console.log(tag, 'ERR', e.stack));
  await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(1200); await p.screenshot({ path: `/tmp/${tag}-title.png` });
  await p.evaluate(s => { jagae.cfg.speed = s; }, +speed || 0.5); if (theme && theme !== '-') { await p.click('#bSet'); await p.click(`[data-v='"${theme}"']`); await p.click('#dSet .close'); }
  await p.click('#go4'); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/${tag}-mix.png` });
  const t0 = Date.now(); let n = 0, shots = {}, acts = 0, overs = 0;
  while (Date.now() - t0 < sec * 1000) {
    const s = await p.evaluate(() => { if (!document.getElementById('res').hidden) return 'res'; const P = jagae.pend; if (!P) return jagae.round ? 'wait' + jagae.round.left : 'x'; return P.mode; });
    const shot = async k => { if (!shots[k]) { shots[k] = 1; await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/${tag}-${k}.png` }); } };
    if (s === 'res') { if (!speed) await p.waitForTimeout(900); await shot('res'); if (await p.evaluate(() => !!document.getElementById('rA'))) { await shot('over'); overs++; } await p.evaluate(() => (document.getElementById('rN') || document.getElementById('rA')).click()); }
    else if (s === 'react') { await shot('react'); await p.evaluate(() => { const a = jagae.act(); (a[a.length - 1]).click(); }); acts++; }
    else if (s === 'riichi') { await shot('riichi'); await p.evaluate(() => jagae.done({ a: 'riichi', id: jagae.pend.o.riichi[0] })); }
    else if (s === 'turn') { n++; if (n === 2) await shot('turn'); if (n === 14) await shot('late'); await p.evaluate(() => { const P = jagae.pend, a = jagae.act(), t = a.map(x => x.textContent); if (t.includes('쯔모')) a[t.indexOf('쯔모')].click(); else if (t.includes('리치')) a[t.indexOf('리치')].click(); else jagae.done({ a: 'discard', id: RiichiAI.chooseDiscard(jagae.round, 0, P.o.discards, { guard: 1 }).id }); }); }
    await p.waitForTimeout(40);
  }
  console.log(tag, 'turns', n, 'reacts', acts, 'overs', overs, Object.keys(shots).join(), await p.evaluate(() => jagae.round && [jagae.round.g.kyoku, jagae.round.g.scores.join()].join(' '))); await b.close();
})();
