/* 아트·사운드 시안 페이지 */
{
const $ = i => document.getElementById(i), cv = $('c'), cfg = { hit: 80, tone: 75, music: 45, mat: 0, set: 0 }, snd = new Sound(cfg);
const st = new Stage(cv), K = StageKind, T = []; let mx = 0, my = 0, hov = -1, u = 40, parts = [], shake = 0;
for (let i = 0; i < 36; i++) T.push({ i, cell: i < 34 ? i : 37, x: 0, y: 0, lift: 0, v: 0, j: (Math.sin(i * 91.7) * 0.5) * 0.035, hl: 0 });
function layout() {
  const r = cv.getBoundingClientRect(); st.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  u = Math.min((r.width - 24) / 9.9, (r.height - 46) / 6.3); st.setInlay(drawInlay(r.width, r.height, null));
  T.forEach((t, i) => { const row = (i / 9) | 0; t.x = r.width / 2 + (i % 9 - 4) * u * 1.08; t.y = (r.height - 24) / 2 + (row - 1.5) * u * 1.52; }); mx = r.width * 0.3; my = r.height * 0.2; st.light = [mx, my];
}
const hit = (x, y) => T.findIndex(t => Math.abs(x - t.x) < u / 2 && Math.abs(y - t.y) < u * 0.7);
const pan = x => (x / st.w - 0.5) * 1.2;
function knock(i, d = 0) { const t = T[i]; setTimeout(() => { t.lift = 1; t.v = 0; t.hl = 1; }, d * 1000); }
function tap(i, d = 0) { const t = T[i], id = t.cell === 37 ? 0 : t.i * 4 + 1; knock(i, d); snd.clack(0.75, pan(t.x), d + 0.17); if (t.cell !== 37) snd.tile(id, 0.95, pan(t.x), d + 0.18); }
cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; const h = hit(mx, my); if (h !== hov) { hov = h; if (h >= 0) snd.play('hover', undefined, { vol: 0.5, wet: 0 }); } });
cv.addEventListener('pointerdown', e => { snd.unlock(); const r = cv.getBoundingClientRect(), i = hit(mx = e.clientX - r.left, my = e.clientY - r.top); if (i >= 0) { tap(i); $('say').textContent = i < 34 ? Faces.NAMES[i] : '패 뒷면'; } });
const burst = n => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 80 + Math.random() * 420; parts.push({ x: st.w / 2, y: st.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, s: 6 + Math.random() * 16, h: Math.random() }); } };
const melody = [1, 2, 3, 12, 13, 14, 20, 21, 22, 31, 31, 31, 8, 8];
const win = k => { snd.play('slam', undefined, { vol: 1 }); shake = [4, 8, 14][k]; const m = k === 2 ? [27, 27, 27, 28, 28, 28, 29, 29, 29, 30, 30, 30, 33, 33] : melody; m.forEach((t, i) => { const d = 0.35 + i * 0.1; knock(t, d); snd.tick(0.5, 0, d + 0.15); snd.tile(t * 4 + 1, 0.55, pan(T[t].x), d + 0.15); }); snd.fx('win', k, { delay: 1.95 }); setTimeout(() => { burst([60, 130, 260][k]); shake = [2, 7, 14][k]; }, 1950 + [530, 640, 870][k]); };
const FX = { '버리기 연속': () => [18, 9, 27, 4, 32, 14, 0, 25, 33].forEach((t, i) => { snd.slide(0.5, pan(T[t].x), i * 0.42); tap(t, i * 0.42); }), '패 섞기': () => { for (let i = 0; i < 90; i++) { const d = Math.random() * 2.2; (Math.random() < 0.3 ? snd.clack(0.35 * Math.random() + 0.1, Math.random() * 1.6 - 0.8, d) : snd.tick(0.7 * Math.random(), Math.random() * 1.6 - 0.8, d)); if (i % 5 === 0) snd.slide(0.4, Math.random() - 0.5, d); if (i < 60) knock((Math.random() * 36) | 0, d); } },
  '퐁': () => { snd.clack(0.9); snd.clack(0.8, 0, 0.08); snd.fx('call', 'pon'); }, '리치': () => { snd.fx('riichi'); snd.play('stick', undefined, { delay: 1 }); }, '화료': () => win(0), '만관 화료': () => win(1), '역만 화료': () => win(2) };
const group = (id, names, cur, fn) => { $(id).innerHTML = names.map((n, i) => `<button type="button" aria-pressed="${i === cur}">${n}</button>`).join(''); [...$(id).children].forEach((b, i) => b.addEventListener('click', () => { snd.unlock(); [...$(id).children].forEach(x => x.setAttribute('aria-pressed', x === b)); fn(i); })); };
group('art', ['가. 자개 옻칠', '나. 달밤 청화', '다. 백자'], 0, i => { st.theme = Object.values(THEMES)[i]; });
group('mat', ['가. 전통 패', '나. 옥돌', '다. 대나무와 뼈'], 0, i => { cfg.mat = i; [4, 13, 22].forEach((t, j) => { knock(t, j * 0.2); snd.clack(0.9, 0, j * 0.2 + 0.17); }); });
group('set', ['가. 국악기', '나. 오르골'], 0, i => { cfg.set = i; [0, 11, 22, 27, 32].forEach((t, j) => tap(t, j * 0.32)); });
$('fx').innerHTML = Object.keys(FX).map(n => `<button type="button">${n}</button>`).join(''); [...$('fx').children].forEach(b => b.addEventListener('click', () => { snd.unlock(); FX[b.textContent](); }));
for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, () => snd.unlock(), true); // 앱마다 소리를 허락하는 입력이 달라 모두 받는다
let last = 0;
function frame(ms) {
  const dt = Math.min(0.04, (ms - last) / 1000 || 0.016), tm = ms / 1000; last = ms;
  st.light[0] += (mx + Math.sin(tm * 0.5) * 60 - st.light[0]) * 0.07; st.light[1] += (my + Math.cos(tm * 0.4) * 40 - st.light[1]) * 0.07;
  for (const t of T) { if (t.lift > 0) { t.v += dt * 38; t.lift = Math.max(0, t.lift - t.v * dt); } t.hl *= 0.95; const l = Math.max(t.lift, hov === t.i ? 0.28 : 0) * u * 0.32, w = u * 0.5; st.push(t.x + 2 + l * 0.4, t.y + u * 0.14 + l * 0.9, w, w * 1.36, t.j, K.SHADOW, 0, 0, 0, 0, 0, 0.6, 5 + l * 0.6); t.l = l; }
  for (const t of T) { const w = u * 0.5 * (1 + t.l / u * 0.12); st.push(t.x, t.y - t.l, w, w * 1.36, t.j, K.TILE, t.cell, u * 0.17, 1, 1, 1, 0, 0, t.hl, t.i * 0.03); }
  parts = parts.filter(p => (p.l -= dt * 0.6) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.975; p.vy = p.vy * 0.975 + 60 * dt; const c = k => 0.6 + 0.4 * Math.cos(6.28 * (p.h + k)); st.push(p.x, p.y, p.s, p.s, 0, K.SPARK, 0, 0, c(0), c(0.33), c(0.62), p.l); }
  shake *= 0.9; const s = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : shake; st.draw(tm, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s); requestAnimationFrame(frame);
}
document.fonts.load('100px "Yuji Syuku"', '萬發').finally(() => { st.setAtlas(Faces.atlas(false)); layout(); new ResizeObserver(layout).observe($('wrap')); requestAnimationFrame(frame); });
}
