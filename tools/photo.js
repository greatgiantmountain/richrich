/* 사진 점수 계산기를 눌러 보기. Claude의 답은 흉내 낸다. node tools/photo.js [찍을 폴더] [사진 파일] */
const { chromium } = require('playwright'), assert = require('assert'), path = require('path'), out = process.argv[2] || '/tmp', shot = process.argv[3];
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['phone', 375, 800], ['small', 320, 640], ['pane', 720, 900], ['wide', 1280, 900]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript(() => {
      window.calls = []; const f = async () => {}; f.limits = async () => ({ images: { maxCount: 4 } });
      f.json = async (q, o) => { calls.push({ n: o.images.length, tier: o.modelTier, size: o.images.map(i => i.size) }); await new Promise(r => setTimeout(r, 300)); if (o.signal.aborted) throw { code: 'cancelled' }; if (window.fail) throw { code: window.fail };
        return { hand: ['2m', '3m', '4m', '7p', '8p', '9p', '5s', '5s', '6s', '7s', '8s'], win: 8, unsure: [5], melds: [{ type: 'pon', tiles: ['6z', '6z', '6z'] }], dora: ['4s'], box: [.1, .3, .9, .7] }; };
      window.claude = { use: async () => f };
    });
    await p.goto('file://' + path.resolve(__dirname, '../photo/index.html')); await p.waitForSelector('#hand .t');
    const bar = () => p.locator('#bar').innerText();
    assert.match(await bar(), /12,000점/); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w, name + ' 가로 넘침');
    await p.screenshot({ path: `${out}/${name}-1.png`, fullPage: true });
    if (shot) {
      await p.setInputFiles('#fPick', shot); await p.waitForSelector('#bAgain:visible'); assert.match(await bar(), /3판 30부[\s\S]*3,900점/);
      await p.screenshot({ path: `${out}/${name}-2.png`, fullPage: true });
      await p.click('#bAgain'); await p.waitForFunction(() => calls.length === 2); await p.waitForSelector('#bAgain:visible');
      const c = await p.evaluate(() => calls); assert.deepEqual(c.map(x => [x.n, x.tier]), [[1, 'default'], [3, 'complex']]);
      await p.evaluate(() => { fail = 'rate_limited'; }); await p.click('#bAgain'); await p.waitForSelector('#bAgain:visible'); assert.match(await p.innerText('#status'), /한도/); assert.match(await bar(), /3,900점/);
      await p.evaluate(() => { fail = null; }); await p.click('#bAgain'); await p.click('#bStop'); await p.waitForSelector('#bAgain:visible'); assert.match(await p.innerText('#status'), /멈췄/);
    }
    // 고치기: 비우고 직접 넣어 깡으로 묶기
    await p.click('#bClear'); const key = async t => { for (const x of t) await p.click(`#keys [data-v="${x}"]`); };
    await key([0, 0, 0, 0, 10, 11, 12, 19, 20, 21, 33, 33, 25, 25, 25]); assert.match(await bar(), /깡/);
    await p.click('#hand [data-v="hand,0"]'); await p.click('[data-a=tie][data-v=kan]'); await p.click('#hand .m'); await p.click('[data-a=ankan]'); await p.click('[data-a=off]');
    await p.click('[data-v="tsumo,1"]'); await p.click('[data-v="riichi,1"]'); await p.click('[data-v=rin]'); assert.match(await bar(), /3판 60부/);
    await p.screenshot({ path: `${out}/${name}-3.png`, fullPage: true });
    await p.click('#hand [data-v="hand,1"]'); await key([13]); assert.match(await bar(), /모양/); await p.click('#bUndo'); assert.match(await bar(), /3판 60부/);
    assert.deepEqual(errs, []); console.log(name, 'ok'); await p.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
