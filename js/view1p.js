/* 1인칭 아트 시안: 대국 중간 장면을 놓고 손패를 버려 볼 수 있다 */
{
const $ = i => document.getElementById(i), snd = new Sound({ hit: 80, tone: 70, music: 0, mat: 0, set: 0 }), st = new Stage3($('c')), { TH, TD } = TILE3, LK = Looks.LOOKS, Q = -Math.PI / 2, LEAN = -.36;
const T = [], RV = [[27, 8, 17, 30, 1, 21], [9, 33, 29, 18, 26, 0, 12], [28, 31, 8, 24, 3, 16, 19], [30, 0, 26, 14, 32, 6]], sticks = [1]; let hand = [2, 3, 34, 11, 12, 13, 14, 19, 20, 21, 32, 32, 7].map(c => ({ c })), drawn = { c: 22 }, wall = [4, 15, 23, 33, 5, 10, 25, 31, 1, 18, 6, 29], hov = null, mx = 0, my = 0, ox = 0, oy = 0, lookK = 'paper';
const seat = (p, x, y, z) => { const a = p * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return { x: x * c + z * s, y, z: -x * s + z * c, ry: a }; };
const river = [[], [], [], []], side = [-1, 5, -1, -1];
const poseRiver = (p, i) => { const r = river[p], row = Math.min(2, (i / 6) | 0), k = i - row * 6; let x = -2.55; for (let j = row * 6; j < i; j++) x += side[p] === j ? 1.36 : 1.02; const sd = side[p] === i; return { ...seat(p, x + (sd ? .17 : 0), TD / 2, 4.3 + row * 1.39 + (sd ? .17 : 0)), rx: Q, rz: sd ? Math.PI / 2 : Math.sin(i * 7.3 + p * 3) * .014 }; };
const poseHand = i => ({ ...seat(0, (i - 6.4) * 1.0, TH / 2 + .05, 9.7), rx: LEAN, rz: 0 }), poseDrawn = () => ({ ...seat(0, 7.0, TH / 2 + .05, 9.7), rx: LEAN, rz: 0 });
const add = (c, pose, tag) => { const t = { c, ...pose, tag, lift: 0, glow: 0 }; T.push(t); return t; };
RV.forEach((l, p) => l.forEach((c, i) => { river[p].push(null); river[p][i] = add(c, poseRiver(p, i), 'river'); }));
hand = hand.map((h, i) => add(h.c, poseHand(i), 'hand')).sort((a, b) => ord(a) - ord(b)); function ord(t) { return t.c >= 34 ? [4.5, 13.5, 22.5][t.c - 34] : t.c; } hand.forEach((t, i) => Object.assign(t, poseHand(i))); drawn = add(drawn.c, poseDrawn(), 'hand');
for (const p of [1, 2, 3]) { const n = p === 2 ? 10 : 13; for (let i = 0; i < n; i++) add(-1, { ...seat(p, (i - (n - 1) / 2) * 1.0 - (p === 2 ? 1.4 : 0), TH / 2, 9.7), rx: 0, rz: 0 }, 'opp'); }
[[15, 0], [16, 1], [17, 0]].forEach(([c, s], i) => add(c, { ...seat(2, [5.6, 6.8, 8.0][i], TD / 2, 9.6 + (s ? .17 : 0)), rx: Q, rz: s ? Math.PI / 2 : 0 }, 'meld'));
[23, -1, -1, -1, -1].forEach((c, i) => add(c, { ...seat(0, (i - 2) * .74, TD * .36, -.45), rx: c < 0 ? -Q : Q, rz: 0, s: .72 }, 'dora'));
function decal(L) { // 상에 새긴 점수
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'), u = 2048 / 17.2; g.translate(1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = L.line; g.globalAlpha = .3; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-3.05 * u, -3.05 * u, 6.1 * u, 6.1 * u, .5 * u); g.stroke(); g.globalAlpha = 1; g.fillStyle = L.text;
  ['동', '남', '서', '북'].forEach((w, p) => { g.save(); g.rotate(-p * Math.PI / 2); g.font = `600 ${.6 * u}px "IBM Plex Sans KR"`; g.fillText(['26,300', '23,000', '25,700', '24,000'][p], .35 * u, (p ? 2.45 : 2.05) * u); g.font = `700 ${.56 * u}px "Hahmlet"`; g.fillStyle = p ? L.text : L.a; g.fillText(w, -1.25 * u, (p ? 2.45 : 2.05) * u); g.restore(); g.fillStyle = L.text; });
  g.font = `600 ${.44 * u}px "IBM Plex Sans KR"`; g.fillText('동 2국 · 남은 패 38', 0, 1.02 * u); return c;
}
function setLook(k) { lookK = k; const L = LK[k]; st.setLook(L); st.setDecal(decal(L)); const b = document.body.style; b.setProperty('--t', L.text); b.setProperty('--u', L.ui); b.setProperty('--f', L.far); [...$('pick').children].forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k)); $('note').textContent = L.note; }
$('pick').innerHTML = Object.entries(LK).map(([k, l], i) => `<button type="button" data-k="${k}">${'가나다'[i]}. ${l.name}</button>`).join(''); $('pick').onclick = e => { const b = e.target.closest('button'); if (b) { snd.unlock(); setLook(b.dataset.k); [0, .11, .2].forEach(d => snd.clack(.6, 0, d)); } };
const pick = (x, y) => { let best = null, bd = 1e9; for (const t of hand.concat(drawn || [])) { const a = st.project(t.x, t.y, t.z), b = st.project(t.x + .5, t.y, t.z), h = st.project(t.x, t.y + .7, t.z), dx = Math.abs(x - a[0]), dy = Math.abs(y - a[1]); if (dx < b[0] - a[0] + 1 && dy < (a[1] - h[1]) * 1.12 && dx < bd) { best = t; bd = dx; } } return best; };
const go = (t, to, dur, arc = 0, delay = 0, land) => { t.tw = { a: { x: t.x, y: t.y, z: t.z, rx: t.rx, rz: t.rz }, to, t: -delay, dur, arc, land }; };
let busy = false;
function discard(t) {
  if (busy || !drawn) return; busy = true; const all = hand.concat(drawn).filter(x => x !== t); if (river[0].length >= 18) { river[0].forEach(x => T.splice(T.indexOf(x), 1)); river[0] = []; } river[0].push(t); t.tag = 'river'; snd.slide(.35);
  go(t, poseRiver(0, river[0].length - 1), .3, 1.3, 0, () => { snd.clack(.95); snd.tile(t.c >= 34 ? [16, 52, 88][t.c - 34] : t.c * 4 + 1, .95, 0, .012); t.glow = 1; });
  hand = all.sort((a, b) => ord(a) - ord(b)); drawn = null; hand.forEach((h, i) => go(h, poseHand(i), .24, 0, .12)); for (let i = 0; i < 3; i++) snd.tick(.25, i * .1, .18 + i * .035);
  setTimeout(() => { const c = wall.shift(); wall.push(c); drawn = add(c, { ...poseDrawn(), z: 6, y: 3.2, rx: Q }, 'hand'); go(drawn, poseDrawn(), .28, .3, 0, () => { snd.clack(.4, .3); busy = false; }); snd.slide(.25, .3); }, 850);
}
$('c').addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; const h = e.pointerType === 'mouse' ? pick(e.clientX, e.clientY) : null; if (h !== hov) { hov = h; if (h) snd.play('hover', undefined, { vol: .6, wet: 0 }); $('c').style.cursor = h ? 'pointer' : ''; } });
$('c').addEventListener('click', e => { snd.unlock(); const t = pick(e.clientX, e.clientY); if (t) discard(t); });
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = 0;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.04, (ms - last) / 1000 || .016); last = ms; ox += ((RM ? 0 : mx) - ox) * .05; oy += ((RM ? 0 : -my) - oy) * .05; st.camera(ox, oy);
  for (const t of T) {
    let arc = 0; const w = t.tw; if (w) { w.t += dt; if (w.t > 0) { const k = Math.min(1, w.t / w.dur), e = k * k * (3 - 2 * k); for (const f in w.a) t[f] = w.a[f] + (w.to[f] - w.a[f]) * e; arc = Math.sin(Math.PI * k) * w.arc; if (k === 1) { t.tw = null; w.land && w.land(); } } }
    t.lift += ((hov === t && t.tag === 'hand' && !busy ? .26 : 0) - t.lift) * .3; t.glow *= .95; st.put(st.tile, t.x, t.y + arc + t.lift, t.z, t.rx, t.ry, t.rz, t.s || 1, t.c, 0, t.glow);
  }
  for (const p of sticks) { const q = seat(p, 0, .07, 3.35); st.put(st.stick, q.x, q.y, q.z, 0, q.ry, 0, 1, -1, 1, 0); } st.draw();
}
Promise.all(['500 80px "Shippori Mincho"', '700 80px "Shippori Mincho"', '700 80px "Zen Maru Gothic"', '600 40px "IBM Plex Sans KR"', '400 40px "IBM Plex Sans KR"', '700 40px "Hahmlet"'].map(f => document.fonts.load(f, '萬동2'))).finally(() => { setLook(location.hash.slice(1) in LK ? location.hash.slice(1) : 'paper'); const rs = () => { st.top = 116 / innerHeight; st.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)); }; rs(); addEventListener('resize', rs); requestAnimationFrame(frame); });
}
