/* 가상 사용자 10명이 사진 점수 계산기를 처음부터 끝까지 써 본다. node tools/people.js <사진 폴더> <찍을 폴더>
   Claude의 답(ans)은 미리 적어 둔 것이다. photo가 있는 사람의 답은 실제 사진을 Claude가 보고 적었다. */
const { chromium, devices } = require('playwright'), path = require('path'), fs = require('fs');
const [, , PH, OUT] = process.argv, U = t => t.split(' '), PAGE = process.env.PAGE || 'file://' + path.resolve(__dirname, '../photo/index.html');
const plain = { hand: U('2m 3m 4m 3p 4p 5p 6s 7s 8s 8p 8p 3s 4s 5s'), win: 13, melds: [], dora: ['7p'], ura: [], unsure: [], box: [.1, .3, .9, .7] };
const tap = (p, a, v) => p.click(`[data-a="${a}"][data-v="${v}"]`);
const P = [
  { n: '초보, 조건은 안 건드림', d: 'iPhone 13', photo: ['chinitsu.jpg'], ans: [{ hand: U('2p 3p 4p 3p 4p 5p 5p 6p 7p 7p 9p 9p 9p 8p'), win: 13, melds: [], dora: [], unsure: [], box: [.03, .45, 1, .72] }], want: '12,000점' },
  { n: '친, 국사무쌍', d: 'iPad Mini', photo: ['orphans.jpg'], ans: [{ hand: U('1p 9p 1m 9m 1s 9s 5z 1z 2z 3z 4z 7z 6z 5z'), win: null, melds: [], dora: [], unsure: [] }], async go(p) { await tap(p, 'set', 'seat,27'); }, want: '48,000점' },
  { n: '리치 쯔모 치또이쯔', d: 'Galaxy S9+', photo: ['chiitoi.jpg'], ans: [{ hand: U('6s 6s 5z 5z 2p 2p 2m 2m 4m 4m 1z 1z 2z 2z'), win: 13, melds: [], dora: [], unsure: [] }], async go(p) { await tap(p, 'set', 'tsumo,1'); await tap(p, 'set', 'riichi,1'); }, want: '6,400점' },
  { n: '손패와 도라 사진 두 장, 안깡, 가로 화면', d: 'iPhone 13 landscape', photo: ['ankan.jpg', 'dora.jpg'], ans: [{ hand: U('5s 5s 5s 9p 9p 9p 1m 1m 1m 4p 4p'), win: null, melds: [{ type: 'ankan', tiles: U('1z 1z 1z 1z') }], dora: ['2p'], unsure: [] }], async go(p) { await tap(p, 'set', 'seat,27'); }, want: '48,000점' },
  { n: '깡이 손패에 섞여 읽힘', d: 'Pixel 7', photo: ['kan.jpg'], ans: [{ hand: U('5s 5s 5s 1z 1z 1z 1z 9p 9p 9p 1m 1m 1m 4p 4p'), win: null, melds: [], dora: [], unsure: [] }], want: '8,000점' },
  { n: '한 장을 잘못 읽어 눌러 고침, 작은 화면', d: 'iPhone SE', ans: [{ ...plain, hand: U('2m 3m 4m 3p 4p 5p 9s 7s 8s 8p 8p 3s 4s 5s'), unsure: [6] }], async go(p) { await tap(p, 'sel', 'hand,6'); await p.locator('#keys [data-v="23"]').click(); await tap(p, 'set', 'riichi,1'); }, want: '8,000점' },
  { n: '키보드만 씀', d: 'Desktop Chrome', ans: [{ ...plain, hand: U('2m 3m 4m 3p 4p 5p 6s 7s 8s 9p 8p 3s 4s 5s') }], async go(p) {
      const to = async s => { for (let i = 0; i < 90; i++) { if (await p.evaluate(s => document.activeElement.matches(s), s)) return p.keyboard.press('Enter'); await p.keyboard.press('Tab'); } throw Error('탭으로 못 감 ' + s); };
      await to('[data-v="hand,9"]'); await to('#keys [data-v="16"]'); const f = await p.evaluate(() => document.activeElement.tagName); if (f === 'BODY') p.note('패를 고친 뒤 키보드 위치를 잃음'); await to('[data-v="riichi,1"]'); }, want: '8,000점' },
  { n: 'Claude 허용 안 함, 직접 입력', d: 'Galaxy S9+', fail: 'not_granted', ans: [plain], async go(p) { await p.click('#bClear'); for (const v of [1, 2, 3, 11, 12, 13, 23, 24, 25, 16, 16, 20, 21, 22]) await p.locator(`#keys [data-v="${v}"]`).click(); await tap(p, 'set', 'riichi,1'); }, want: '3,900점' },
  { n: '고수, 본장·공탁·일발·뒷도라, 이어서 다음 판', d: 'iPad Mini', ans: [{ ...plain, ura: ['1z'] }, { ...plain, dora: [] }], async go(p) {
      await tap(p, 'set', 'riichi,1'); await tap(p, 'flag', 'ip'); await tap(p, 'step', 'honba,1'); await tap(p, 'step', 'honba,1'); await tap(p, 'step', 'sticks,1'); await p.see('13,600점');
      await p.setInputFiles('#fPick', p.file); await p.done(2); const f = await p.evaluate(() => [...document.querySelectorAll('#cond [aria-pressed=true]')].map(b => b.textContent).join()); if (/일발|,리치/.test(f)) p.note('지난 판의 리치가 남음'); if (await p.locator('output').nth(1).innerText() !== '0' && !/공탁 1개는 아까/.test(await p.innerText('#status'))) p.note('지난 판에서 가져간 공탁이 다음 판에도 남음'); await tap(p, 'set', 'tsumo,1'); }, want: null },
  { n: '급한 사람: 사진 아닌 파일, 멈춤, 다시 고르기, 새로고침', d: 'Pixel 7', ans: [plain, plain], async go(p) {
      await p.setInputFiles('#fPick', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no') }); await p.waitForFunction(() => /열 수 없/.test(document.querySelector('#status').textContent)); await p.setInputFiles('#fPick', []); await p.setInputFiles('#fPick', p.file); await p.click('#bStop'); await p.setInputFiles('#fPick', p.file); await p.done(3); await tap(p, 'set', 'riichi,1'); await p.see('8,000점');
      await p.reload(); await p.waitForSelector('#hand .t'); if (/예시/.test(await p.innerText('#hTitle'))) p.note('새로고침하면 읽은 패가 사라짐'); }, want: null }
];
async function person(b, u, i) {
  const notes = [], { defaultBrowserType, ...dev } = devices[u.d], c = await b.newContext(dev), p = await c.newPage(), errs = []; p.note = t => notes.push(t);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.setDefaultTimeout(8000);
  await p.addInitScript(({ ans, fail }) => { window.n = 0; const f = async () => {}; f.limits = async () => ({ images: { maxCount: 4 } }); f.json = async (q, o) => { const k = n++; window.sent = o.images.length; await new Promise(r => setTimeout(r, 250)); if (o.signal.aborted) throw { code: 'cancelled' }; if (fail) throw { code: fail }; return ans[Math.min(k, ans.length - 1)]; }; window.claude = { use: async () => f }; }, u);
  const bar = () => p.innerText('#bar'); p.file = path.join(PH, 'dora.jpg');
  p.done = k => p.waitForFunction(k => n >= k && !document.querySelector('.busy'), k); p.see = async w => { const t = await bar(); if (!t.includes(w)) notes.push(`기대 ${w}, 화면 ${t.replace(/\s+/g, ' ')}`); };
  try {
    await p.goto(PAGE); await p.waitForSelector('#hand .t'); const mob = dev.isMobile;
    await p.setInputFiles('#fPick', (u.photo || ['dora.jpg']).map(f => path.join(PH, f))); await p.done(1); if ((u.photo || []).length > 1 && await p.evaluate(() => sent) !== u.photo.length) p.note('사진이 모두 가지 않음');
    await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${i + 1}a.png` });
    const m = await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('#bar').top; return { hand: r('#hand').top + 40 < b && r('#hand').top > -40, cond: Math.round((r('#cond').top - r('#hand').bottom) / innerHeight * 10) / 10 }; });
    if (!m.hand && !u.fail) p.note('읽은 패가 첫 화면에 안 보여 내려야 함'); if (mob && m.cond > .6) p.note(`조건까지 화면 ${m.cond}개만큼 내려야 함`);
    const small = await p.evaluate(() => [...document.querySelectorAll('button,.btn')].filter(b => b.offsetParent && !b.disabled).map(b => b.getBoundingClientRect()).filter(r => r.width < 30 || r.height < 36).length); if (small) p.note(`누르기 작은 버튼 ${small}개`);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) p.note('가로로 넘침');
    if (u.go) await u.go(p); if (u.want) await p.see(u.want); await p.screenshot({ path: `${OUT}/${i + 1}b.png` }); u.end = (await bar()).replace(/\s+/g, ' ');
  } catch (e) { notes.push('막힘: ' + e.message.split('\n')[0]); }
  if (errs.length) notes.push('오류 ' + errs.join()); await c.close(); return `${i + 1}. ${u.n} (${u.d}) → ${u.end || '-'}\n${notes.map(x => '   ! ' + x).join('\n')}`;
}
(async () => { const b = await chromium.launch(); const r = await Promise.all(P.map((u, i) => person(b, u, i))); console.log(r.join('\n')); await b.close(); if (r.some(x => x.includes('!'))) process.exitCode = 1; })();
