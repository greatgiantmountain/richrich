// 후반 장면(울기, 깡, 리치, 긴 버림패)을 만들어 여러 화면 크기로 찍는다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([[1280, 760, 1], [1280, 760, 4], [400, 800, 1], [400, 800, 3]].map(async ([w, h, n]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); p.on('pageerror', e => console.log('ERR', e.stack)); await p.goto('file://' + require('path').resolve('index.html')); await p.waitForTimeout(500);
    await p.evaluate(() => { jagae.cfg.speed = .05; jagae.start(4); }); await p.waitForFunction(() => jagae.pend, null, { timeout: 40000 });
    await p.evaluate(n => {
      const r = jagae.round, pool = r.live.slice(r.pos), take = k => pool.splice(0, k); const T = {}; pool.forEach(i => (T[i >> 2] ??= []).push(i)); const kan = Object.values(T).filter(l => l.length >= 3);
      const meld = (p, t) => { const l = kan.shift(); l.forEach(i => { const j = pool.indexOf(i); if (j >= 0) pool.splice(j, 1); }); const m = l.slice(0, t === 'pon' ? 3 : 4); r.pl[p].melds.push({ type: m.length < 4 ? 'pon' : t, tiles: m, from: (p + 1 + r.pl[p].melds.length % 3) % 4, called: t === 'ankan' ? undefined : m[1], added: t === 'kakan' && m.length > 3 ? m[3] : undefined }); r.pl[p].hand = r.pl[p].hand.slice(0, 13 - 3 * r.pl[p].melds.length + (p ? 0 : 1)); };
      for (let i = 0; i < n; i++) meld(0, i % 2 ? 'pon' : 'kakan'); r.pl[0].drawn = r.pl[0].hand[r.pl[0].hand.length - 1]; meld(1, 'pon'); meld(2, 'pon'); meld(3, 'pon'); if (kan.length > 1) meld(3, 'pon');
      [15, 14, 13, 14].forEach((k, p) => take(Math.min(k, pool.length)).forEach((id, i) => r.pl[p].river.push({ id, riichi: p === 2 && i === 7, taken: false }))); r.pl[2].open = n === 4; r.g.kyotaku = 1; r.honba = 2; jagae.sync({ snap: true }); jagae.board();
    }, n); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/scene-${w}-${n}.png` });
  })); await b.close();
})();
