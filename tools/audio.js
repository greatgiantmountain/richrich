// 장치 샘플레이트마다 시안과 게임이 실제로 소리를 내는지 출력 신호로 확인한다
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  await Promise.all([44100, 48000, 96000].flatMap(rate => ['preview.html', 'index.html'].map(async page => {
    const p = await b.newPage({ viewport: { width: 1000, height: 800 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(rate => { const C = AudioContext; window.AudioContext = class extends C { constructor(o = {}) { super({ sampleRate: rate, ...o }); window.__c = this; const cn = AudioNode.prototype.connect, me = this; if (!window.__h) { window.__h = 1; AudioNode.prototype.connect = function (d, ...a) { if (d === me.destination && !(this instanceof AnalyserNode)) { const an = window.__an = me.createAnalyser(); an.fftSize = 32768; cn.call(an, d); return cn.call(this, an); } return cn.call(this, d, ...a); }; } } }; }, rate);
    await p.goto('file://' + require('path').resolve(page)); await p.waitForTimeout(1500);
    if (page === 'preview.html') await p.mouse.click(500, 200); else await p.click('#go4');
    let peak = 0; for (let i = 0; i < 12; i++) { await p.waitForTimeout(150); peak = Math.max(peak, await p.evaluate(() => { if (!window.__an) return 0; const d = new Float32Array(32768); __an.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); })); }
    const s = await p.evaluate(() => window.__c && __c.state + ' ' + __c.sampleRate); if (peak < 0.02 || errs.length) bad++; console.log(rate, page, s, 'peak', peak.toFixed(3), [...new Set(errs)].join(' | ')); await p.close();
  }))); await b.close(); process.exit(bad ? 1 : 0);
})();
