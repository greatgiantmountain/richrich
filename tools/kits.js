// 시안 페이지의 모든 소리와 장면을 눌러 보고, 장면 전체의 크기·날카로움·부딪힌 횟수를 지금 소리와 비교한다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }); let bad = 0;
  await Promise.all([[1100, 900, 1], [390, 844, 2]].map(async ([w, h, d]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); p.on('pageerror', e => { bad++; console.log('ERR', e.stack); }); await p.goto('file://' + require('path').resolve('sounds.html')); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `/tmp/kits-${w}.png`, fullPage: true });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) { bad++; console.log(w, 'overflow', over); }
    if (w < 1000) return; await p.click('[data-t="4"]');
    await p.evaluate(() => { const c = lab.snd.ctx, a = window.an = c.createAnalyser(); a.fftSize = 32768; lab.snd.master.connect(a); });
    for (const sc of ['turn', 'flow', 'mix', 'call', 'riichi', 'win', 'yaku']) { await p.click(`[data-sc="${sc}"]`); for (const k of ['felt', 'wood', 'drop', 'hush', 'now']) { await p.click(`[data-kit="${k}"]`); if (sc !== 'turn') continue; await p.waitForTimeout(900); const pk = await p.evaluate(() => { const d = new Float32Array(32768); an.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); }); if (pk < .01) bad++; console.log(k, '실제 출력 peak', pk.toFixed(3)); } }
    await p.click('#stop');
    console.log(await p.evaluate(() => { const S = lab.snd, play = S.play, out = []; for (const sc of ['mix', 'turn', 'flow']) for (const k of ['now', 'felt', 'wood', 'drop', 'hush']) {
      S.kit = lab.KITS[k]; if (k === 'now') S.kit = null; S.last = {}; let n = 0; const o = new Float32Array(44100 * 26); S.play = (nm, a, { vol = 1, delay = 0, bus = 'hit' } = {}) => { n++; const d = S.get(nm, a).getChannelData(0), s = delay * 44100 | 0, g = vol * (bus === 'hit' ? .7 : .565) * 1.25; for (let i = 0; i < d.length && s + i < o.length; i++) o[s + i] += d[i] * g; };
      const end = lab.SC[sc][1](0), N = Math.min(o.length, end * 44100 | 0); let e = 0, h = 0; for (let i = 1; i < N; i++) { e += o[i] ** 2; h += (o[i] - o[i - 1]) ** 2; } out.push(`${sc} ${k} 소리 ${n}개 크기 ${Math.sqrt(e / N).toFixed(4)} 날카로움 ${Math.sqrt(h / N).toFixed(4)}`); lab.stop(); } S.play = play; return out.join('\n'); }));
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
