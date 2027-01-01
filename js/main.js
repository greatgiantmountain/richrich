/* 화면, 연출, 사람의 조작 */
{
const { tt, isRed, countOf, shanten, waits, Game } = Riichi, { seen } = RiichiAI, Levels = RiichiLevels, { TH, TD } = TILE3;
const $ = i => document.getElementById(i), body = document.body, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 환경 */ } };
const cfg = { hit: 80, tone: 70, music: 40, mute: false, speed: 1, help: false, guide: false, level: 'normal', ...load('jagae.cfg', {}) };
const snd = new Sound(cfg); snd.kit = KITS.wood;
let st; try { st = new Stage3($('cv')); } catch (e) { console.error(e); $('home').innerHTML = '<h1>셔벗 리치</h1><p>이 브라우저에서는 WebGL2를 쓸 수 없어 게임을 그리지 못합니다. 다른 브라우저로 열어 주세요.</p>'; throw Error('WebGL2 없음'); }

/* ---------- 등장인물 ---------- */
const head = (bg, inner) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${inner}</svg>`;
const eyes = (y, d, r = 5, c = '#45231f') => [50 - d, 50 + d].map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const WHO = [
  { name: '나', tag: '', svg: head('#ffdcd2', `<path d="M18 22L42 40L22 60ZM82 22L58 40L78 60Z" fill="#f2946c" stroke="#f2946c" stroke-width="6" stroke-linejoin="round"/><path d="M50 32C76 32 88 50 82 63C76 78 60 90 50 91C40 90 24 78 18 63C12 50 24 32 50 32Z" fill="#f8a47e"/><path d="M50 91C40 90 24 78 18 63C34 59 44 67 50 78C56 67 66 59 82 63C76 78 60 90 50 91Z" fill="#fffaf6"/>${eyes(58, 15)}<ellipse cx="50" cy="83" rx="6" ry="4.5" fill="#45231f"/>`) },
  { name: '범이', tag: '공격형', style: 'attack', svg: head('#ffedb8', `<circle cx="25" cy="33" r="12" fill="#f6b84f"/><circle cx="75" cy="33" r="12" fill="#f6b84f"/><ellipse cx="50" cy="60" rx="35" ry="31" fill="#fcc968"/><path d="M50 32V44M38 35V43M62 35V43M19 58H27M81 58H73M21 69H28M79 69H72" stroke="#a9653a" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="74" rx="17" ry="12" fill="#fffaf0"/>${eyes(58, 15)}<path d="M45 69H55L50 75Z" fill="#ef6a6a" stroke="#ef6a6a" stroke-width="3" stroke-linejoin="round"/>`) },
  { name: '달토', tag: '균형형', style: 'balance', svg: head('#fbd5d8', `<ellipse cx="37" cy="29" rx="9" ry="22" fill="#fff"/><ellipse cx="63" cy="29" rx="9" ry="22" fill="#fff"/><ellipse cx="37" cy="30" rx="4" ry="14" fill="#ffc3c6"/><ellipse cx="63" cy="30" rx="4" ry="14" fill="#ffc3c6"/><ellipse cx="50" cy="65" rx="31" ry="26" fill="#fff"/>${eyes(62, 14)}<circle cx="29" cy="72" r="5.5" fill="#ffc3c6"/><circle cx="71" cy="72" r="5.5" fill="#ffc3c6"/><path d="M46 71H54L50 75Z" fill="#ef6a6a" stroke="#ef6a6a" stroke-width="3" stroke-linejoin="round"/>`) },
  { name: '부엉', tag: '수비형', style: 'guard', svg: head('#c5ece1', `<path d="M23 24L42 40L26 54ZM77 24L58 40L74 54Z" fill="#8a5a48" stroke="#8a5a48" stroke-width="6" stroke-linejoin="round"/><ellipse cx="50" cy="61" rx="33" ry="31" fill="#a87460"/><circle cx="36" cy="56" r="15" fill="#fff"/><circle cx="64" cy="56" r="15" fill="#fff"/>${eyes(56, 14, 7)}<path d="M45 68H55L50 76Z" fill="#fbbf57" stroke="#fbbf57" stroke-width="3" stroke-linejoin="round"/>`) }
];
$('seats').innerHTML = WHO.map((w, i) => `<div class="seat" id="seat${i}">${w.svg}<span>${w.name}<small>${w.tag}</small></span></div>`).join('');

/* ---------- 배치. 단위는 패 너비, x 오른쪽 / y 위 / z 나에게 가까운 쪽 ---------- */
const Q = Math.PI / 2, OPP = 9.7; let W = 0, H = 0, L = {}, round = null, gen = 0, mode = 'title';
const seat = (p, x, y, z) => { const a = p * Q, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return { x: x * c + z * s, y, z: -x * s + z * c, ry: a }; };
const scr = (p, x, y, z) => { const q = seat(p, x, y, z); return st.project(q.x, q.y, q.z); };
function layout() {
  W = innerWidth; H = innerHeight; const two = W < 620 && H > W * 1.15, title = mode === 'title', short = H < 520;
  L = { two, s: two ? 2 : 1, lean: two ? -.62 : -.36, r: two ? 8.7 : OPP, XL: [-6.9, -5.9, -7, -8], XR: [7.7, 8.3, 7.3, 6.4] };
  st.free = title ? { pitch: 1.12, d: W / H > 1 ? 24 : 27, z: 0 } : null; st.near = two ? [7.55, 1, 13.6, 14.9] : [7.7, .7, 9.9, 10.3]; st.top = two ? 118 / H : short ? .09 : 66 / H;
  st.resize(W, H, Math.min(2, devicePixelRatio || 1) * quality); body.classList.toggle('compact', W < 900 || short);
  if (title) return scatter(); phys = null;
  const z = Math.max(38, Math.min(72, H * .085, W * .11)), clampX = x => Math.max(z / 2 + 8, Math.min(W - z / 2 - 8, x)), ht = scr(0, 0, two ? 3.5 : 1.5, two ? 10.6 : 9.4)[1];
  const S = [[scr(0, two ? -6.4 : -6.6, 0, 8)[0], ht - z * .8], scr(1, 7.4, 1, 12), scr(2, -8.4, 1, 9.7), scr(3, -7.4, 1, 12)]; if (two) { S[1] = [W, scr(1, 7.4, 1, 8)[1] - 34]; S[3] = [0, S[1][1]]; S[2] = [W / 2, scr(2, 0, 1.4, 9.7)[1] - z * .75]; }
  S.forEach(([x, y], p) => { const s = $('seat' + p); s.style.cssText = `left:${clampX(x)}px;top:${Math.max(z / 2 + (p === 1 || p === 3 ? 58 : 8), y)}px;--z:${z}px`; s.classList.toggle('low', y < 170); });
  L.act = ht; const act = $('act').style; act.right = Math.max(8, W - scr(0, 7.7, 0, 9.7)[0]) + 'px'; act.left = z + 20 + 'px'; act.bottom = H - ht + 8 + 'px'; const inf = $('info').style; inf.left = S[0][0] + z / 2 + 10 + 'px'; inf.top = ht - 48 + 'px'; $('auto').style.cssText = 'right:8px;top:8px';
  if (round) { board(); sync({ snap: true }); }
}

/* ---------- 패 개체 ---------- */
const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'], E = Array.from({ length: 136 }, (_, id) => ({ id, cell: Faces.cellOf(id), x: 0, y: -2, z: 0, rx: Q, ry: 0, rz: 0, s: 1, vis: 0, zone: 'wall', tint: 0, hop: 0, dim: 0, flash: 0, tw: null, to: null }));
const eOut = t => 1 - (1 - t) ** 3, eIn = t => t * t * (3 - 2 * t);
function poses(r) {
  const P = new Array(136), put = (id, p, x, y, z, rx, rz, s, zone) => { P[id] = { ...seat(p, x, y, z), rx, rz, s, zone }; };
  for (const id of r.wall) P[id] = { x: 0, y: -1.3, z: 0, rx: Q, ry: 0, rz: 0, s: .7, zone: 'wall' }; // 남은 패는 상 아래에 있다
  if (r.showDora) for (let i = 0; i < 5; i++) put(r.dead[4 + i * 2], 0, (i - 2) * .74, TD * .36, -.45, i < r.doraN ? -Q : Q, 0, .72, 'dora');
  r.pl.forEach((A, p) => {
    let x = -3.06, row = 0, n = 0, side = false; // 버림패
    for (const d of A.river) { if (d.riichi) side = true; if (d.taken) continue; if (n && n % 6 === 0 && row < 2) { row++; x = -3.06; } const w = side ? 1.36 : 1.02; put(d.id, p, x + w / 2, TD / 2, 4.3 + row * 1.39 + (side ? .17 : 0), -Q, side ? Q : Math.sin(d.id * 7.3) * .014, 1, 'river'); x += w; n++; side = false; }
    const two = L.two && p === 0, rad = p ? L.r : 9.7, base = 13 - 3 * A.melds.length, wid = m => m.tiles.length + (m.type === 'ankan' ? 0 : m.added != null ? .72 : .36) + .16, all = A.melds.reduce((a, m) => a + wid(m), 0);
    const avail = two ? 14.8 - Math.max(0, A.hand.length - 7) * 2.12 : L.XR[p] - L.XL[p] - base - 1.5, s = Math.min(two ? 1.4 : .86, avail / (all || 1)); let rx = two ? 7.4 : L.XR[p];
    for (const m of A.melds) { // 운 패: 자기 오른쪽에 눕힌다
      const from = (m.from - p + 4) % 4, seq = m.tiles.filter(i => i !== m.called && i !== m.added).sort((a, b) => a - b).map(i => [i, 0]);
      if (m.type !== 'ankan') { const cl = [[m.called, 1]]; if (m.added != null) cl.push([m.added, 1]); seq.splice(from === 3 ? 0 : from === 2 ? 1 : seq.length, 0, ...cl); }
      seq.reverse().forEach(([id, sd], j) => { const w = (sd ? 1.36 : 1) * s; put(id, p, rx - w / 2, TD / 2 * s, (two ? 14.1 : rad - .1) + (sd ? .17 * s : 0), m.type === 'ankan' && (j === 0 || j === 3) ? Q : -Q, sd ? Q : 0, s, 'meld'); rx -= w; }); rx -= .16 * s;
    }
    const hd = A.hand.filter(i => i !== A.drawn), has = A.drawn != null && A.hand.includes(A.drawn); if (has) hd.push(A.drawn);
    hd.forEach((id, i) => {
      const dr = has && id === A.drawn && hd.length === base + 1;
      if (two) { const c = 7, a = i < c ? 0 : 1; put(id, 0, -7.45 + 1.06 + (i % c) * 2.12, TH + .1, a ? 14.2 : 10.7, L.lean, 0, 2, 'hand'); }
      else if (p === 0) put(id, 0, L.XL[0] + .5 + i + (dr ? .4 : 0), TH / 2 + .05, 9.7, L.lean, 0, 1, 'hand');
      else if (A.open) put(id, p, L.XL[p] + .5 + i * 1.02 + (dr ? .35 : 0), TD / 2, rad, -Q, 0, 1, 'open');
      else put(id, p, L.XL[p] + .5 + i + (dr ? .4 : 0), TH / 2, rad, 0, 0, 1, 'opp');
    });
  });
  return P;
}
const wrap = (to, a) => a + Math.atan2(Math.sin(to - a), Math.cos(to - a)), near = (a, b) => a.zone === b.zone && KEYS.every(k => Math.abs(a[k] - b[k]) < .01);
function sync({ dur = 190, delay = 0, arc = 0, snap = false, over = {} } = {}) {
  if (!round) return; poses(round).forEach((to, id) => {
    const e = E[id]; if (e.to && near(e.to, { ...to, ry: wrap(to.ry, e.to.ry), rz: wrap(to.rz, e.to.rz) }) && !snap) return;
    if (!snap && e.zone === 'wall' && to.zone !== 'wall' && !e.vis) Object.assign(e, { x: 0, y: -.5, z: 0, rx: to.zone === 'dora' ? Q : Q * .8, ry: to.ry, rz: 0, s: .7 });
    if (to.zone !== 'wall') e.vis = 1; to.ry = wrap(to.ry, e.ry); to.rz = wrap(to.rz, e.rz); const o = over[id] || {}; e.to = to; e.zone = to.zone;
    if (snap) { e.tw = null; Object.assign(e, to); e.vis = to.zone === 'wall' ? 0 : 1; return; }
    const a = {}; for (const k of KEYS) a[k] = e[k]; e.tw = { a, t: -(o.delay ?? (typeof delay === 'function' ? delay(id) : delay)) / 1000, dur: (o.dur ?? dur) / 1000, arc: o.arc ?? arc, land: o.land };
  });
}
const pan = x => x / 11, sp = ms => ms * cfg.speed, sleep = ms => new Promise(r => setTimeout(r, ms)), seatP = (p, d, y = 0) => seat(p, 0, y, d);

/* ---------- 손으로 섞기: 원끼리 부딪히는 간단한 물리 (x, z 평면) ---------- */
let phys = null, ptr = { x: 99, z: 99, vx: 0, vz: 0, t: 0 }, lastTick = 0;
function scatter() {
  st.camera(); const h = $('home').getBoundingClientRect(), a = st.ground(h.left, h.top), b = st.ground(h.right, h.bottom), tl = st.ground(0, 0), br = st.ground(W, H), hx = Math.min(24, Math.max(-tl[0], br[0]) + .6), hy = (br[1] - tl[1]) / 2 + .4, N = Math.max(50, Math.min(136, Math.round(hx * hy * 4 * .3 / 1.34)));
  phys = { kind: 'title', r: .7, ax: 0, az: (tl[1] + br[1]) / 2, hx, hy, ob: { x: 0, z: (a[1] + b[1]) / 2, hx: Math.max(-a[0], b[0]) + .1, hy: (b[1] - a[1]) / 2 + .1 }, b: [] };
  let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  E.forEach((e, i) => { const k = (i * 59) % 136; e.vis = k < N ? 1 : 0; e.tw = null; e.to = null; e.zone = 'mix'; e.hop = 0; if (k >= N) return; Object.assign(e, { x: (rn() * 2 - 1) * hx, y: TD / 2, z: phys.az + (rn() * 2 - 1) * hy, rx: rn() < .82 ? -Q : Q, ry: (rn() - .5) * 2.4, rz: 0, s: 1 }); phys.b.push({ e, vx: 0, vz: 0, vr: 0 }); });
  for (let i = 0; i < 90; i++) physStep(.016, true);
}
function physStep(dt, quiet) {
  const { b, r, ax, az, hx, hy, ob, kind } = phys, now = performance.now(), mix = kind === 'mix'; if (mix) phys.t += dt; const sv = Math.min(1, Math.hypot(ptr.vx, ptr.vz) / 5);
  for (const o of b) {
    const e = o.e;
    if (mix) { const k = Math.min(1, phys.t * 3) * Math.max(0, 1 - Math.max(0, phys.t - phys.len + .35) / .35), R = hx * .44; for (let j = 0; j < 4; j++) { const a = phys.t * (j % 2 ? 2.6 : -2.2) + j * Q, dx = e.x - ax - Math.cos(a) * hx * .46, dz = e.z - az - Math.sin(a) * hy * .46, d = Math.hypot(dx, dz) + .02; if (d < R) { const f = (1 - d / R) * 170 * k * (j % 2 ? 1 : -1); o.vx += (-dz / d * f - dx * 6) * dt; o.vz += (dx / d * f - dz * 6) * dt; } } o.vx -= (e.x - ax) * 2 * dt; o.vz -= (e.z - az) * 2 * dt; }
    else if (!quiet) { const dx = e.x - ptr.x, dz = e.z - ptr.z, d = Math.hypot(dx, dz), R = r * 2; if (d < R && d > .01) { const f = 1 - d / R; o.vx += (dx / d * 60 * sv + ptr.vx * 12) * f * dt; o.vz += (dz / d * 60 * sv + ptr.vz * 12) * f * dt; o.vr += (Math.random() - .5) * f * sv; } }
    const fr = Math.exp(-dt * (mix ? 3 : 4.5)); o.vx *= fr; o.vz *= fr; o.vr *= fr; const v = Math.hypot(o.vx, o.vz); if (v > 30) { o.vx *= 30 / v; o.vz *= 30 / v; }
    e.x += o.vx * dt; e.z += o.vz * dt; e.ry += o.vr * dt; const X = hx - r, Z = hy - r;
    if (Math.abs(e.x - ax) > X) { const g = Math.sign(e.x - ax); e.x = ax + g * X; o.vx = -g * Math.abs(o.vx) * .5; } if (Math.abs(e.z - az) > Z) { const g = Math.sign(e.z - az); e.z = az + g * Z; o.vz = -g * Math.abs(o.vz) * .5; }
    if (ob) { const dx = e.x - ob.x, dz = e.z - ob.z, px = ob.hx + r - Math.abs(dx), pz = ob.hy + r - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz && ob.hx + r * 2 < hx) e.x += Math.sign(dx || 1) * px * .5; else e.z += Math.sign(dz || 1) * pz * .5; } }
  }
  for (let ps = 0; ps < 2; ps++) for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const A = b[i], B = b[j], dx = B.e.x - A.e.x, dz = B.e.z - A.e.z; if (Math.abs(dx) > 2 * r || Math.abs(dz) > 2 * r) continue; const d = Math.hypot(dx, dz); if (d >= 2 * r || d < .001) continue;
    const nx = dx / d, nz = dz / d, p = (2 * r - d) * .4; A.e.x -= nx * p; A.e.z -= nz * p; B.e.x += nx * p; B.e.z += nz * p; const v = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz;
    if (v < 0) { const k = v * .72; A.vx += k * nx; A.vz += k * nz; B.vx -= k * nx; B.vz -= k * nz; const s = ((B.vx - A.vx) * -nz + (B.vz - A.vz) * nx) * .12; A.vr += s; B.vr += s; const f = -v / 10; if (!quiet && f > .1 && now - lastTick > (mix ? 13 : 24)) { lastTick = now; f > .7 && Math.random() < .5 ? snd.clack(Math.min(.5, f * .35), pan(A.e.x)) : snd.tick(Math.min(.7, f * .7), pan(A.e.x)); } }
  }
}

/* ---------- 매 프레임 ---------- */
const CF = [[.89, .27, .36], [.26, .60, .35], [.54, .29, .24], [.95, .55, .62], [1, .79, .40], [1, 1, 1]];
let parts = [], fx = [], shake = 0, zoom = 0, zoomTo = 0, last = 0, sticks = [], hov = -1, sel = -1, lastDiscard = -1, mx = 0, my = 0, ox = 0, oy = 0;
/* 종잇조각이 튀어 올랐다가 상 위로 떨어진다 */
const confetti = (q, n, v, s = .13) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = v * (.25 + Math.random() * .75); parts.push({ x: q.x, y: q.y + .3, z: q.z, vx: Math.cos(a) * k * .7, vy: k * (.7 + Math.random() * .8), vz: Math.sin(a) * k * .7, s: s * (.6 + Math.random() * .9), c: CF[(Math.random() * 6) | 0], r: Math.random() * 6, w: (Math.random() - .5) * 14, f: Math.random() * 6, round: Math.random() < .35, l: 1.6 + Math.random() * 1.4 }); } };
const ring = (q, s, d = .5, c = CF[3], w = .07) => fx.push({ x: q.x, y: Math.max(.02, q.y - .3), z: q.z, s, d, c, w, t: 0 });
let burst = null, slowMs = 16, tuned = 0, quality = 1, idle = 0;
function frame(ms) {
  requestAnimationFrame(frame); const raw = ms - last, dt = Math.min(.04, raw / 1000 || .016), td = Math.min(.25, raw / 1000 || .016), T = ms / 1000; last = ms; idle = $('dTut').open || $('dScore').open ? idle + 1 : 0; if (document.hidden || idle > 20) return; // 수업 창이 떠 있으면 뒤의 상은 멈춰 둔다
  if (raw < 400) { slowMs += (raw - slowMs) * .04; if (slowMs > 30 && ms - tuned > 2500 && quality * Math.min(2, devicePixelRatio || 1) >= 1) { quality *= .75; tuned = ms; slowMs = 16; st.resize(W, H, Math.min(2, devicePixelRatio || 1) * quality); } } // 느린 기기에서는 해상도를 낮춰 부드러움을 지킨다
  const m = RM ? 0 : 1; ox += (m * (mx / W * 2 - 1) - ox) * .05; oy += (m * -(my / H * 2 - 1) - oy) * .05; zoom += (zoomTo - zoom) * .06; shake *= Math.exp(-dt * 8); st.camera(ox + m * (Math.random() - .5) * shake * .05, oy + m * (Math.random() - .5) * shake * .05, m * zoom);
  ptr.vx *= .85; ptr.vz *= .85; if (phys) physStep(dt); const game = mode === 'game' && round;
  if (game && round.showMid) sticks.forEach((s, p) => { if (s == null) return; const k = Math.min(1, (ms - s) / 360), e = eOut(k), q = seat(p, 0, .07 + Math.sin(Math.PI * k) * 1.2, 6.5 - 3.15 * e); st.put(st.stick, q.x, q.y, q.z, 0, q.ry + (1 - e) * 2, 0, 1, -1, 1, 0); });
  const ht = hov >= 0 && game && round.pl[0].hand.includes(hov) ? hov >> 2 : -1, dora = game && round.showDora ? round.doraTypes() : [];
  for (const e of E) {
    const w = e.tw; let arc = 0;
    if (w) { w.t += td; if (w.t > 0) { const k = Math.min(1, w.t / w.dur), q = w.arc ? eIn(k) : eOut(k); for (const f of KEYS) e[f] = w.a[f] + (e.to[f] - w.a[f]) * q; arc = Math.sin(Math.PI * k) * w.arc; if (k >= 1) { e.tw = null; if (e.zone === 'wall') e.vis = 0; w.land && w.land(e); } } }
    if (!e.vis) continue; const own = game && e.zone === 'hand', act = own && (hov === e.id || sel === e.id); if (!(e.flash > 1)) e.hop += ((act ? (pend ? .28 : .12) : own && e.id === hintId ? .16 : 0) * e.s - e.hop) * .3; else e.hop += (.34 * e.s - e.hop) * .4;
    e.dim += ((own && pend && pend.only && !pend.only.includes(e.id) ? 1 : 0) - e.dim) * .2; if (e.flash > 0) e.flash -= dt * 1.8;
    let tn = 0; if (game) { if (own && e.id === hintId && pend) tn = -.55 - .2 * Math.sin(T * 5); else if (own && (isRed(e.id) || dora.includes(e.id >> 2))) tn = -.2; else if (e.id === lastDiscard && e.zone === 'river') tn = -.42; if (ht >= 0 && !own && e.id >> 2 === ht && e.zone !== 'opp' && e.rx < 0) tn = .5; } e.tint += (tn - e.tint) * .25;
    st.put(st.tile, e.x, e.y + arc + e.hop, e.z, e.rx, e.ry, e.rz, e.s, e.zone === 'opp' ? -1 : e.cell, 0, e.dim > .02 ? -e.dim : Math.max(0, Math.min(1, e.flash)), e.tint);
  }
  if (burst) { burst.t += dt; const k = burst.t / burst.d; if (k >= 1) burst = null; else { st.ray = [...burst.c, Math.min(1, k * 8) * (1 - k) * burst.a]; } } else st.ray = null;
  fx = fx.filter(f => (f.t += dt) < f.d); for (const f of fx) { const k = f.t / f.d, s = f.s * (.2 + .8 * eOut(k)), a = st.project(f.x, f.y, f.z), b = st.project(f.x + s, f.y, f.z), c = st.project(f.x, f.y, f.z + s); st.fx(a[0], a[1], Math.abs(b[0] - a[0]), Math.abs(c[1] - a[1]), 0, 1, f.w * (1 - k), f.c, (1 - k) * .9); }
  parts = parts.filter(p => (p.l -= dt) > 0); for (const p of parts) { if (p.y > .03 || p.vy > 0) { const d = Math.exp(-dt * 1.5); p.vx *= d; p.vz *= d; p.vy = p.vy * d - 9 * dt; p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; p.r += p.w * dt; p.f += p.w * dt; } else p.flat = 1; const a = st.project(p.x, p.y, p.z), b = st.project(p.x + p.s, p.y, p.z), s = Math.abs(b[0] - a[0]); st.fx(a[0], a[1], s, (p.round ? s : s * .55) * (p.flat ? .7 : Math.max(.15, Math.abs(Math.cos(p.f)))), p.r, 0, 0, p.c, Math.min(1, p.l * 2)); }
  st.draw(T);
}

/* ---------- 글자 연출과 점수판 ---------- */
const say = t => { $('live').textContent = t; };
function splash(text, p, cls = '') { const b = document.createElement('b'); b.textContent = text; b.className = cls; const q = p == null ? st.project(0, 0, 0) : scr(p, 0, .5, p ? 6 : 5.6); b.style.left = Math.min(W - 70, Math.max(70, q[0])) + 'px'; b.style.top = Math.max(60, q[1]) + 'px'; $('splash').append(b); setTimeout(() => b.remove(), 1700); say((p == null ? '' : WHO[p].name + ' ') + text); }
function bubble(p, t) { const s = $('seat' + p); s.querySelector('.bub')?.remove(); const b = document.createElement('div'); b.className = 'bub'; b.textContent = t; s.append(b); setTimeout(() => b.remove(), 1500); }
const dcv = document.createElement('canvas'); dcv.width = dcv.height = 1024; let dkey = '';
function decal(hole) { // 상 가운데의 점수판. hole이면 패가 드나드는 자리를 연다
  const r = round, g = dcv.getContext('2d'), u = 1024 / 6.8, D = Faces.LOOK, sc = r && (r.shown || r.g.scores), key = !r || (!hole && !r.showMid) ? 'none' : hole ? 'hole' : [sc, r.cur, r.left, r.honba, r.g.kyotaku, r.g.kyoku].join(); if (key === dkey) return; dkey = key;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1024, 1024); if (key !== 'none') {
    g.translate(512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.beginPath(); g.roundRect(-3.05 * u, -3.05 * u, 6.1 * u, 6.1 * u, .55 * u);
    if (hole) { const l = g.createLinearGradient(0, -3 * u, 0, 3 * u); l.addColorStop(0, '#a93449'); l.addColorStop(1, '#f2a0aa'); g.fillStyle = l; g.fill(); }
    else {
      g.strokeStyle = D.line; g.globalAlpha = .28; g.lineWidth = 5; g.stroke(); g.globalAlpha = 1;
      for (let p = 0; p < 4; p++) { g.save(); g.rotate(-p * Q); const y = (p ? 2.4 : 2.02) * u; if (p === r.cur) { g.fillStyle = D.a; g.beginPath(); g.roundRect(-.75 * u, 2.98 * u, 1.5 * u, .14 * u, .07 * u); g.fill(); } g.fillStyle = D.text; g.font = `600 ${.6 * u}px "IBM Plex Sans KR"`; g.fillText(sc[p].toLocaleString(), .35 * u, y); g.fillStyle = p === r.dealer ? D.a : D.text; g.font = `400 ${.58 * u}px "Jua"`; g.fillText(Riichi.WIND[r.seatWind(p) - 27], -1.25 * u, y); g.restore(); }
      g.fillStyle = D.text; g.font = `600 ${.42 * u}px "IBM Plex Sans KR"`; const ex = [r.honba ? r.honba + '본장' : '', r.g.kyotaku ? '공탁 ' + r.g.kyotaku : ''].filter(Boolean).join(' · '); g.fillText(`${Riichi.WIND[r.wind - 27]} ${r.dealer + 1}국 · 남은 패 ${r.left}`, 0, (ex ? .72 : 1.0) * u); if (ex) { g.font = `400 ${.36 * u}px "IBM Plex Sans KR"`; g.fillText(ex, 0, 1.27 * u); }
    }
  } st.setDecal(dcv);
}
function board() { const r = round; decal(!!r.hole); for (let p = 0; p < 4; p++) $('seat' + p).classList.toggle('on', p === r.cur); }
const img = id => `<img src="${Faces.url(id < 0 ? -1 : Faces.cellOf(id), helpOn)}" alt="${id < 0 ? '뒷면' : (isRed(id) ? '적' : '') + Faces.NAMES[id >> 2]}">`;

/* ---------- 엔진이 부르는 연출 ---------- */
const landRiver = (vol, tone) => e => { snd.clack(vol, pan(e.x)); snd.tile(e.id, tone, pan(e.x), .012); ring(e, 1.7, .4); shake = Math.max(shake, vol); for (const o of E) if (o !== e && o.zone === 'river' && !o.tw && Math.hypot(o.x - e.x, o.z - e.z) < 1.8) o.hop = .05; };
const view = {
  async start(r) {
    round = r; r.level = cfg.level; r.showMid = r.showDora = r.hole = false; sticks = []; lastDiscard = -1; hintId = -1; zoomTo = 0; info(); if (!r.g.learn) store('jagae.save', { kyoku: r.g.kyoku, honba: r.g.honba, kyotaku: r.g.kyotaku, scores: r.g.scores, length: r.g.length }); board();
    if (!RM) {
      const s = .84, R = 7.5; E.forEach(e => { if (!e.vis) Object.assign(e, { x: 0, y: -.6, z: 0, s: .7, rx: Q }); e.vis = 1; e.zone = 'mix'; e.to = { x: (Math.random() - .5) * R * 1.8, y: TD / 2 * s, z: (Math.random() - .5) * R * 1.8, rx: e.rx > 0 ? Q : Q, ry: e.ry + (Math.random() - .5) * 2, rz: 0, s }; const a = {}; for (const k of KEYS) a[k] = e[k]; e.tw = { a, t: -Math.random() * .16, dur: .38, arc: 1.4 }; });
      snd.slide(.8); for (let i = 0; i < 14; i++) snd.tick(.4, Math.random() - .5, .2 + Math.random() * .3); await sleep(560);
      E.forEach(e => { e.tw = null; Object.assign(e, e.to); e.to = null; }); phys = { kind: 'mix', t: 0, len: (view.shuffled ? 1.2 : 2) * (cfg.speed < 1 ? .7 : 1), r: .7 * s, ax: 0, az: 0, hx: R, hy: R, b: E.map(e => ({ e, vx: 0, vz: 0, vr: 0 })) }; view.shuffled = true;
      const len = phys.len; for (let t = 0; t < len - .3; t += .22) snd.slide(.45, Math.random() - .5, t); await sleep(len * 1000); phys = null; if (round !== r) return;
      r.hole = true; board(); E.forEach(e => { const d = Math.hypot(e.x, e.z), a = {}; for (const k of KEYS) a[k] = e[k]; e.zone = 'wall'; e.to = { x: e.x * .12, y: -1.4, z: e.z * .12, rx: Q, ry: e.ry + .6, rz: 0, s: s }; e.tw = { a, t: -d * .035 - Math.random() * .05, dur: .34, arc: .9 }; }); snd.slide(.9); for (let i = 0; i < 26; i++) snd.tick(.5, Math.sin(i) * .4, .16 + i * .017); [0, 1, 2].forEach(i => snd.clack(.5, 0, .5 + i * .07)); await sleep(680);
    } else E.forEach(e => { e.vis = 0; e.zone = 'wall'; e.tw = e.to = null; });
    r.hole = true; board(); splash(`${Riichi.WIND[r.wind - 27]} ${r.dealer + 1}국`, null, 'soft'); await sleep(sp(520));
  },
  async deal(r, p) { sync({ dur: 270, arc: 1.4 }); const q = seatP(p, 8); snd.slide(.35, pan(q.x)); for (let i = 0; i < (p === 0 ? 4 : 2); i++) snd.clack(p === 0 ? .42 : .2, pan(q.x), .2 + i * .022); await sleep(sp(88)); },
  async sorted(r) { await sleep(270); r.showDora = r.showMid = true; r.hole = false; board(); sync({ dur: 280 }); for (let i = 0; i < 9; i++) snd.tick(.4, (i - 4) * .1, i * .022); await sleep(sp(300)); const e = E[r.doraInd[0]]; e.flash = 1; snd.fx('dora', undefined, { vol: .7 }); snd.clack(.4); ring(e, 1.6); await sleep(sp(350)); info(); },
  async draw(r, p, id, rin) { board(); const q = seatP(p, 8); snd.slide(.22, pan(q.x)); sync({ dur: sp(190), over: { [id]: { arc: .9, dur: Math.max(150, sp(230)), land: e => p === 0 ? snd.clack(.35, .3) : snd.tick(.3, pan(e.x)) } } }); if (rin) await sleep(sp(260)); await sleep(p === 0 ? sp(170) : sp(120)); },
  async discard(r, p, id, ri) { board(); lastDiscard = id; const d = Math.max(160, sp(ri ? 380 : 270)); snd.slide(.3, pan(E[id].x)); sync({ dur: 210, over: { [id]: { dur: d, arc: ri ? 2.4 : 1.2, land: landRiver(ri ? 1.1 : .85, p === 0 ? .95 : .7) } } }); if (p === 0) { info(); for (let i = 0; i < 3; i++) snd.tick(.22, i * .1, .1 + i * .03); } await sleep(d + sp(p === 0 ? 130 : 190)); info(); },
  async riichi(r, p) { board(); splash('리치', p); bubble(p, '리치!'); snd.fx('riichi', undefined, { vol: .9 }); zoomTo = .05; await sleep(420); const q = seatP(p, 5.4); confetti(q, RM ? 8 : 34, 6); ring(q, 5, .7, CF[0], .05); shake = 4; await sleep(sp(260)); zoomTo = 0; },
  async stick(r, p) { sticks[p] = performance.now(); snd.play('stick', undefined, { vol: .8, pan: pan(seatP(p, 3).x), delay: .28 }); board(); await sleep(sp(340)); },
  async call(r, p, kind, m) { board(); const t = { pon: '퐁', chi: '치', kan: '깡' }[kind]; splash(t, p); bubble(p, t + '!'); const q = seatP(p, 7); snd.fx('call', kind, { pan: pan(q.x) }); lastDiscard = -1; sync({ dur: 260, arc: .8 }); m.tiles.forEach((_, i) => snd.clack(.75, pan(q.x), .22 + i * .045)); await sleep(260); const e = E[m.tiles[0]]; ring(e, 3.2, .55, CF[1]); confetti(e, 9, 4); shake = kind === 'kan' ? 4 : 1.5; if (p === 0) info(); await sleep(sp(330)); },
  async dora(r) { sync({ dur: 260 }); const e = E[r.doraInd[r.doraN - 1]]; e.flash = 1.5; ring(e, 1.8, .6, CF[4]); snd.fx('dora'); await sleep(sp(420)); },
  async result(r, res, before, end) {
    hintId = -1; info(); act([]); pend = null; r.shown = before.slice(); await sleep(sp(250));
    if (res.type === 'win') for (const w of res.wins) { await winShow(r, w); await panel(r, res, w, before, w === res.wins[res.wins.length - 1], end); }
    else {
      snd.fx('draw'); splash(res.reason, null, 'soft'); (res.type === 'abort' ? (res.p != null ? [res.p] : []) : res.tenpai).forEach(p => { r.pl[p].open = true; snd.clack(.5, pan(seatP(p, 8).x), .35 + p * .09); });
      await sleep(300); sync({ dur: 300 }); await sleep(1500); await panel(r, res, null, before, true, end);
    }
    $('res').hidden = true;
  },
  async gameOver(fin) {
    store('jagae.save', null); const me = fin.findIndex(f => f.p === 0); if (me === 0) { snd.fx('win', 1); celebrate(2); } else if (me === 3) snd.fx('lose'); else snd.fx('dora');
    const R = $('res'); R.innerHTML = `<h2>${me === 0 ? '1위로 마쳤습니다' : (me + 1) + '위로 마쳤습니다'}</h2><div class="sco">${fin.map((f, i) => `<div>${WHO[f.p].svg}<b>${i + 1}위 ${WHO[f.p].name}</b><span>${f.score.toLocaleString()}</span><span class="${f.pt >= 0 ? 'up' : 'dn'}">${f.pt > 0 ? '+' : ''}${f.pt.toFixed(1)}</span></div>`).join('')}</div><div class="foot"><button type="button" id="rH">처음으로</button><button type="button" class="main" id="rA">한 판 더</button></div>`;
    R.hidden = false; $('rH').onclick = home; const len = round.g.length; $('rA').onclick = () => { snd.fx('button'); start(len); }; $('rA').focus();
  }
};
function celebrate(k) { const n = [70, 170, 330][k], o = { x: 0, y: .4, z: 0 }; confetti(o, RM ? n / 6 : n, [9, 12, 15][k], [.15, .18, .2][k]); [0, 1, 2].slice(0, k + 1).forEach(i => ring(o, [6, 9, 13][k] * (1 - i * .22), .8 + i * .15, CF[i], .025)); if (k && !RM) burst = { t: 0, d: [0, 1.8, 3][k], a: [0, .8, 1][k], c: k === 2 ? CF[4] : [1, 1, 1] }; shake = [2, 5, 9][k]; }
async function winShow(r, w) {
  const A = r.pl[w.p], ts = w.from == null, k = w.ev.yakuman || w.ev.han >= 13 ? 2 : w.ev.base >= 2000 ? 1 : 0, x = seatP(w.p, 8).x; r.cur = w.p; board(); splash(ts ? '쯔모' : '론', w.p, 'big'); bubble(w.p, ts ? '쯔모!' : '론!'); const e = E[w.tile];
  if (!ts && !A.hand.includes(w.tile)) { for (const P of r.pl) { P.river.forEach(d => { if (d.id === w.tile) d.taken = true; }); if (P.robbed === w.tile) P.robbed = null; } A.hand = A.hand.concat(w.tile); A.drawn = w.tile; }
  sync({ dur: 260, over: { [w.tile]: { dur: 320, arc: 2.6 } } }); zoomTo = .06; await sleep(ts ? 120 : 320); snd.play('slam', undefined, { pan: pan(x) }); snd.clack(1, pan(x)); ring(e, 5, .7, CF[0]); confetti(e, 26, 6.5); shake = 6; e.flash = 1.6;
  await sleep(sp(560)); A.open = true; sync({ dur: 260 }); for (let i = 0; i < 6; i++) snd.clack(.4, pan(x), i * .03); await sleep(330);
  // 화료한 손이 왼쪽부터 자기 소리로 노래한다
  const run = A.hand.filter(i => i !== w.tile).sort((a, b) => a - b).concat(w.tile), st0 = 105 * Math.max(.7, cfg.speed);
  for (const id of run) { const q = E[id]; q.flash = 1.35; snd.tile(id, .62, pan(q.x)); snd.tick(.3, pan(q.x)); confetti(q, 2, 3, .1); await sleep(st0); }
  await sleep(160); snd.fx('win', w.p === 0 || k ? k : 0, { vol: w.p === 0 || k ? 1 : .75 }); if (k) zoomTo = .08; await sleep([530, 640, 870][k]); zoomTo = 0; celebrate(k); if (k) splash(w.ev.rank, null, 'big'); await sleep(k ? 1250 : 500);
}
function panel(r, res, w, before, lastOne, end) {
  const R = $('res'), dl = w && !lastOne ? w.pay : res.deltas; let h = '';
  if (w) {
    const Q = r.pl[w.p], ev = w.ev, cl = Q.hand.filter(i => i !== w.tile).sort((a, b) => a - b);
    h = `<h2>${WHO[w.p].name} ${w.from == null ? '쯔모' : '론'}</h2><div>${w.from == null ? '스스로 뽑아 화료' : WHO[w.from].name + '의 패로 화료'}</div><div class="hand">${cl.map(i => img(i)).join('')}<i></i>${img(w.tile)}${Q.melds.map(m => '<i></i>' + m.tiles.map((t, i) => img(m.type === 'ankan' && (i === 0 || i === 3) ? -1 : t)).join('')).join('')}</div>
    <div class="ds"><div>도라 표시 ${res.dora.map(i => img(i)).join('')}</div>${w.ura.length ? `<div>뒷도라 표시 ${w.ura.map(i => img(i)).join('')}</div>` : ''}</div>
    <ul class="yk">${ev.yaku.map((y, i) => `<li style="animation-delay:${i * 110}ms"><div><b>${y[0]}</b><small>${Terms.yaku(y[0])}</small></div><span>${ev.yakuman ? '역만' : y[1] + '판'}</span></li>`).join('')}</ul>
    <div class="pt"><small>${ev.yakuman ? '' : `${ev.han}판 ${ev.fu}부 `}${ev.rank}</small>${w.points.toLocaleString()}점</div><div class="why"><b>${ev.rank || `${ev.han}판 ${ev.fu}부`}</b> ${Terms.rank(ev, w.p === r.dealer)}${ev.rank ? Terms.ladder(ev, w.p === r.dealer) : ''}</div>`;
    ev.yaku.forEach((_, i) => snd.play('count', undefined, { delay: i * 0.11, rate: 1 + i * 0.06 }));
  } else h = `<h2>${res.reason}</h2><div>${res.type === 'abort' ? '이번 국은 무효로 하고 본장을 쌓아 다시 시작합니다.' : res.nagashi.length ? res.nagashi.map(p => WHO[p].name).join(', ') + ' 유국만관' : res.tenpai.length ? '텐파이: ' + res.tenpai.map(p => WHO[p].name).join(', ') : '아무도 텐파이하지 못했습니다.'}</div>`;
  h += `<div class="sco">${[0, 1, 2, 3].map(p => `<div>${WHO[p].svg}<b>${WHO[p].name}</b><span data-p="${p}">${before[p].toLocaleString()}</span><span class="${dl[p] > 0 ? 'up' : 'dn'}">${dl[p] ? (dl[p] > 0 ? '+' : '') + dl[p].toLocaleString() : ''}</span></div>`).join('')}</div><div class="foot"><button type="button" class="main" id="rN">${r.g.learn ? '연습 마치기' : !lastOne ? '다음 화료' : end ? '최종 결과' : '다음 국'}</button></div>`;
  R.innerHTML = h; R.hidden = false; R.scrollTop = 0;
  const g0 = gen, t0 = performance.now() + (w ? w.ev.yaku.length * 110 + 200 : 250); let lt = 0;
  (function roll(t) { if (R.hidden || g0 !== gen) return; const k = Math.min(1, Math.max(0, (t - t0) / 700)); R.querySelectorAll('[data-p]').forEach(s => { const p = +s.dataset.p; s.textContent = (Math.round((before[p] + dl[p] * eOut(k)) / 100) * 100).toLocaleString(); }); if (k > 0 && k < 1 && t - lt > 55) { lt = t; snd.play('count', undefined, { vol: 0.4, rate: 0.9 + k * 0.5 }); } if (k < 1) requestAnimationFrame(roll); })(performance.now());
  r.shown = before.map((v, p) => v + dl[p]); board(); $('rN').focus({ preventScroll: true });
  return new Promise(ok => { $('rN').onclick = () => { snd.fx('button'); R.hidden = true; for (let p = 0; p < 4; p++) before[p] += w && !lastOne ? dl[p] : 0; if (w && !lastOne) dl.forEach((v, p) => { res.deltas[p] -= v; }); r.pl.forEach(P => { P.open = false; }); ok(); }; });
}

/* ---------- 사람의 차례 ---------- */
let pend = null, hintId = -1;
function act(list) { $('act').innerHTML = ''; list.forEach(([html, fn, hot, key]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; if (hot) b.className = 'hot'; if (key) b.dataset.k = key; b.onclick = () => { snd.unlock(); snd.fx('button'); fn(); }; $('act').append(b); }); }
function done(v) { const p = pend; if (!p) return; pend = null; hintId = -1; sel = -1; act([]); paint(); p.ok(v); }
/* 초보자 가이드: 추천을 구해 위쪽 말풍선에 적고, 그 패와 버튼을 돋보이게 한다 */
const guiding = () => cfg.guide && round && !round.g.learn && mode === 'game';
function guide(r, o, kind) { if (!guiding()) return; Coach[kind](r, 0, o).then(v => { if (!pend || pend.o !== o) return; pend.adv = v; paint(); say(v.title + '. ' + v.why); }).catch(e => console.error(e)); }
function paint() {
  const v = guiding() && pend && pend.adv, C = $('coach'), on = guiding() && !!v; if (round && round.g.learn) return; body.classList.toggle('guide', on); hintId = -1; document.querySelectorAll('#act .rec').forEach(b => b.classList.remove('rec')); if (!on) return;
  if (v.id != null && (v.a === 'discard' ? pend.mode === 'turn' : v.a === 'riichi' && pend.mode === 'riichi')) hintId = v.id;
  const w = v.tiles && v.tiles.length < 8 ? v.tiles : [], k = pend.mode === 'riichi' && v.a !== 'riichi' ? '' : v.key; for (const b of $('act').children) if (k && b.dataset.k === k) b.classList.add('rec');
  if (C.adv !== v || !C.firstChild) { C.adv = v; C.innerHTML = `<button type="button" id="cOff" aria-label="초보자 가이드 끄기">끄기</button><strong>${v.title}</strong><div id="cWhy">${v.why}</div><div id="cAlt"></div>${w.length ? `<div class="nx">${v.tl} ${w.map(t => img(t * 4 + 1)).join('')}<span>${v.n}장</span></div>` : ''}${v.aim && v.aim.length ? `<ul class="aim" aria-label="노릴 만한 역">${v.aim.map(([n, h, t]) => `<li><b>${n}</b> <i>${h >= 13 ? '역만' : h + '판'}</i> ${t}</li>`).join('')}</ul>` : ''}`; $('cOff').onclick = () => { snd.fx('button'); setGuide(false); }; }
}
function setGuide(on) { cfg.guide = on; if (!on && pend) pend.adv = null; apply('guide'); settings(); paint(); if (on && pend && round) guide(round, pend.o, pend.mode === 'react' ? 'react' : 'turn'); }
function info() { const a = $('cAlt'), q = sel >= 0 ? sel : hov; if (a && pend && pend.adv) a.textContent = q >= 0 && pend.mode === 'turn' && pend.adv.best && round.pl[0].hand.includes(q) ? Coach.compare(round, 0, pend.adv.best, q) : ''; waitsInfo(); }
function waitsInfo() { // 텐파이면 대기패와 남은 장수
  const el = $('info'), r = round; el.innerHTML = ''; if (!r || mode !== 'game' || !r.pl[0].hand.length) return; const P = r.pl[0], n = P.melds.length, full = P.hand.length % 3 === 2, cur = sel >= 0 ? sel : hov, id = full ? (P.hand.includes(cur) ? cur : P.riichi ? P.drawn : -1) : -1;
  if (full && id < 0) return; const hd = P.hand.filter(i => i !== id), c = countOf(hd); if (hd.length % 3 !== 1) return; const w = waits(c, n); if (!w.length) return;
  const sc = seen(r, 0), old = P.hand; P.hand = hd; const fr = r.furiten(0, w) || (id >= 0 && w.includes(id >> 2)), ri = pend && pend.mode === 'riichi';
  el.innerHTML = '대기 ' + w.map(t => { const l = Math.max(0, 4 - sc[t]), ok = ri || P.riichi || r.score(0, t * 4 + 1, false); return `<span>${img(t * 4 + 1)}${l}장${ok ? '' : ' <em>역 없음</em>'}</span>`; }).join('') + (fr ? '<em>후리텐</em>' : ''); P.hand = old;
}
const human = {
  human: true,
  turn(r, p, o) {
    const P = r.pl[0]; if (o.tsumo && autoWin) return sleep(200).then(() => ({ a: 'tsumo' }));
    if (P.riichi && !o.tsumo && !o.kan.length) return sleep(Math.max(260, sp(480))).then(() => ({ a: 'discard', id: o.drawn }));
    return new Promise(ok => {
      const normal = () => { pend = { ok, o, adv: pend && pend.adv, mode: 'turn', only: o.discards }; if (o.discards.length === P.hand.length) pend.only = null; const l = [];
        if (o.kyuushu) l.push(['구종구패', () => done({ a: 'kyuushu' }), 0, 'kyuushu']); o.kan.forEach(k => l.push(['깡 ' + img(k.t * 4 + 1), () => done({ a: 'kan', t: k.t }), 0, 'kan' + k.t]));
        if (o.riichi.length) l.push(['리치', () => { pend = { ok, o, adv: pend.adv, mode: 'riichi', only: o.riichi }; sel = -1; act([['취소', normal]]); info(); paint(); }, 1, 'riichi']); if (o.tsumo) l.push(['쯔모', () => done({ a: 'tsumo' }), 1, 'tsumo']); act(l); info(); paint(); };
      normal(); guide(r, o, 'turn'); say('내 차례' + (o.drawn != null ? ', ' + Faces.NAMES[o.drawn >> 2] + ' 뽑음' : ''));
    });
  },
  react(r, p, o) {
    if (o.ron && autoWin) return Promise.resolve({ a: 'ron' }); if (!o.ron && noCall) return Promise.resolve({ a: 'pass' });
    return new Promise(ok => {
      pend = { ok, o, mode: 'react', only: null }; const l = [['패스', () => done({ a: 'pass' }), 0, 'pass']], set = ids => ids.concat(o.tile).sort((a, b) => a - b).map(i => img(i)).join('');
      o.chi.forEach(ids => l.push([`치 ${set(ids)}`, () => done({ a: 'chi', ids }), 0, 'chi' + ids])); o.pon.forEach(ids => l.push([o.pon.length > 1 ? `퐁 ${set(ids)}` : '퐁', () => done({ a: 'pon', ids }), 0, 'pon' + ids])); if (o.kan) l.push(['깡', () => done({ a: 'kan' })]); if (o.ron) l.push(['론', () => done({ a: 'ron' }), 1, 'ron']);
      act(l); guide(r, o, 'react'); snd.play('hover', undefined, { vol: 1 }); E[o.tile].flash = 1;
    });
  }
};
function throwTile(id) { if (!pend || pend.mode === 'react') return; const l = pend.mode === 'riichi' ? pend.o.riichi : pend.o.discards; if (!l.includes(id)) return; done({ a: pend.mode === 'riichi' ? 'riichi' : 'discard', id }); }
const handAt = (x, y) => { if (!round || mode !== 'game') return -1; let best = -1, bd = 1e9; for (const id of round.pl[0].hand) { const e = E[id]; if (e.zone !== 'hand') continue; const a = st.project(e.x, e.y, e.z), b = st.project(e.x + e.s / 2, e.y, e.z), h = st.project(e.x, e.y + e.s * .68, e.z), dx = Math.abs(x - a[0]), dy = (y - a[1]) / (a[1] - h[1]); if (dx < b[0] - a[0] + 1 && dy > -1.25 && dy < 1.35 && dx + Math.abs(dy) * 9 < bd) { bd = dx + Math.abs(dy) * 9; best = id; } } return best; };
const setHov = id => { if (id === hov) return; hov = id; if (id >= 0) snd.play('hover', undefined, { vol: 0.7, wet: 0, rate: 0.95 + (id >> 2) * 0.006 }); $('cv').style.cursor = id >= 0 ? 'pointer' : ''; info(); };
const cv = $('cv');
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; const now = performance.now(), dt = Math.max(8, now - ptr.t) / 1000; if (mode === 'title' && st.vp) { const on = e.target === cv, [x, z] = on ? st.ground(mx, my) : [99, 99]; if (on && ptr.x < 90 && dt < .2) { ptr.vx = ptr.vx * .5 + (x - ptr.x) / dt * .5; ptr.vz = ptr.vz * .5 + (z - ptr.z) / dt * .5; } ptr.x = x; ptr.z = z; ptr.t = now; } if (e.pointerType === 'mouse') setHov(e.target === cv ? handAt(mx, my) : -1); });
cv.addEventListener('pointerdown', e => {
  snd.unlock(); mx = e.clientX; my = e.clientY; const id = handAt(mx, my);
  if (mode === 'title') { const [x, z] = st.ground(mx, my); let b = null, bd = .85; for (const o of E) { const d = Math.hypot(o.x - x, o.z - z); if (o.vis && d < bd) { bd = d; b = o; } } if (b) { b.rx = -Q; b.flash = 1.4; snd.clack(.7, pan(b.x)); snd.tile(b.id, .85, pan(b.x), .01); ring(b, 1.8); confetti(b, 6, 4); } return; }
  if (id < 0) { sel = -1; info(); return; }
  if (e.pointerType === 'mouse') throwTile(id); else if (sel === id) throwTile(id); else { sel = id; snd.play('hover', undefined, { vol: 1 }); info(); } // 터치는 한 번 고르고 한 번 더 눌러 버린다
});
for (const e of ['pointerdown', 'pointerup', 'click']) addEventListener(e, () => snd.unlock(), true); // 앱마다 소리를 허락하는 입력이 달라 모두 받는다
addEventListener('keydown', e => {
  snd.unlock(); if (mode !== 'game' || !round || document.querySelector('dialog[open]') || !$('res').hidden) return; const onBtn = document.activeElement?.tagName === 'BUTTON';
  const h = round.pl[0].hand.slice().sort((a, b) => a - b), dr = round.pl[0].drawn; if (dr != null && h.includes(dr)) { h.splice(h.indexOf(dr), 1); h.push(dr); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const i = h.indexOf(sel), d = e.key === 'ArrowLeft' ? -1 : 1; sel = h[i < 0 ? h.length - 1 : (i + d + h.length) % h.length]; snd.play('hover'); document.activeElement?.blur(); info(); e.preventDefault(); }
  else if ((e.key === 'Enter' || e.key === ' ') && !onBtn && sel >= 0) { throwTile(sel); e.preventDefault(); }
  else if (e.key === 'Escape' && pend) { if (pend.mode === 'react') done({ a: 'pass' }); else if (pend.mode === 'riichi') $('act').firstChild.click(); }
});

/* ---------- 시작, 끝, 메뉴 ---------- */
let autoWin = false, noCall = false, game = null, helpOn = cfg.help;
const look = h => { if (h !== helpOn) { helpOn = h; st.setLook(Faces.LOOK, Faces.atlas(h)); } };
$('aWin').onclick = () => { autoWin = !autoWin; $('aWin').setAttribute('aria-pressed', autoWin); snd.fx('button'); }; $('aCall').onclick = () => { noCall = !noCall; $('aCall').setAttribute('aria-pressed', noCall); snd.fx('button'); };
const never = new Promise(() => {}), guard = (o, g) => new Proxy(o, { get: (t, k) => typeof t[k] !== 'function' ? t[k] : async (...a) => { if (g !== gen) return never; const v = await t[k](...a); return g === gen ? v : never; } });
/* 고른 난이도로 두는 가상 플레이어. 대국 중에 바꾸면 다음 국부터 바뀐다 */
function rival(style) { const by = {}, ai = r => by[r.level] ||= Levels.make(style, r.level); return { turn: (r, p, o) => ai(r).turn(r, p, o), react: (r, p, o) => ai(r).react(r, p, o) }; }
function slow(ai) { return { async turn(r, p, o) { const t = performance.now(), v = await ai.turn(r, p, o); await sleep(Math.max(0, sp(r.pl[p].riichi ? 260 : 330 + Math.random() * 420) - (performance.now() - t))); return v; }, react: (r, p, o) => ai.react(r, p, o) }; }
function start(length, saved, opt = {}) {
  const g = ++gen; snd.unlock(); pend = null; act([]); $('res').hidden = true; mode = 'game'; body.className = opt.learn ? 'learn' : ''; $('coach').innerHTML = ''; phys = null; round = null; view.shuffled = false; look(cfg.help || !!opt.learn); layout(); if (opt.learn) { autoWin = noCall = false; for (const b of ['aWin', 'aCall']) $(b).setAttribute('aria-pressed', false); }
  game = new Game({ length, saved, nextWall: opt.nextWall, view: guard(opt.view ? Object.assign(Object.create(view), opt.view) : view, g), agents: (opt.agents || [human, ...WHO.slice(1).map(w => slow(rival(w.style)))]).map(a => guard(a, g)) }); game.learn = !!opt.learn; game.run().catch(e => { if (g === gen) { console.error(e); splash('오류가 났습니다', null, 'soft'); } });
}
function home() { gen++; snd.fx('button'); pend = null; act([]); round = null; $('res').hidden = true; mode = 'title'; body.className = 'title'; look(cfg.help); sticks = []; zoomTo = 0; parts = []; decal(); const s = load('jagae.save', null), b = $('goOn'); b.hidden = !s; if (s) b.textContent = `이어하기 (${Riichi.WIND[((s.kyoku / 4) | 0) % 4]} ${s.kyoku % 4 + 1}국부터)`; layout(); }
$('go4').onclick = () => { start(4); snd.fx('button'); }; $('go8').onclick = () => { start(8); snd.fx('button'); }; $('goOn').onclick = () => { const s = load('jagae.save', null); if (s) start(s.length, s); }; $('bHome').onclick = home;
/* 전체 화면. 허용하지 않는 브라우저(아이폰 등)에서는 단추를 보이지 않는다 */
const full = { root: document.documentElement, get can() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }, get on() { return !!(document.fullscreenElement || document.webkitFullscreenElement); } };
function paintFull() { const b = $('bFull'), t = full.on ? '전체 화면 끝내기' : '전체 화면으로 보기'; b.hidden = !full.can; b.classList.toggle('on', full.on); b.title = t; b.setAttribute('aria-label', t); const s = $('setFull'); if (s) s.textContent = full.on ? '끝내기' : '켜기'; }
async function toggleFull() {
  snd.unlock(); snd.fx('button'); const r = full.root;
  try { if (full.on) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (r.requestFullscreen ? r.requestFullscreen({ navigationUI: 'hide' }) : r.webkitRequestFullscreen()); }
  catch { const n = $('note'); n.textContent = '이 창에서는 전체 화면을 쓸 수 없어요. 브라우저에서 게임만 따로 열어 보세요.'; n.hidden = false; n.showPopover?.(); clearTimeout(n.t); n.t = setTimeout(() => { n.hidePopover?.(); n.hidden = true; }, 5000); }
}
$('bFull').onclick = toggleFull; $('setBody').addEventListener('click', e => { if (e.target.id === 'setFull') toggleFull(); }); for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, paintFull); paintFull();
addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F' || e.key === 'ㄹ') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && full.can && !/INPUT|TEXTAREA/.test(e.target.tagName)) toggleFull(); });
for (const [b, d] of [['bSet', 'dSet'], ['bBook', 'dBook'], ['bGuide', 'dGuide']]) $(b).onclick = () => { snd.unlock(); snd.fx('button'); if (d === 'dBook') $('book').innerHTML = Faces.NAMES.map((n, i) => `<button type="button" data-t="${i}">${img(i * 4 + 1)}</button>`).join(''); $(d).showModal(); };
document.querySelectorAll('dialog:not(#dTut):not(#dScore)').forEach(d => { d.querySelector('.close').onclick = () => { snd.fx('button'); d.close(); }; });
$('book').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; snd.unlock(); snd.clack(0.6); snd.tile(b.dataset.t * 4 + 1, 1, 0, 0.012); };
function settings() {
  const pick = (k, t, o) => `<div class="o" role="group" aria-label="${t}">${t}<div>${o.map(([v, n]) => `<button type="button" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[k] === v}">${n}</button>`).join('')}</div></div>`, vol = (k, t) => `<label class="o">${t}<input type="range" id="v-${k}" data-k="${k}" min="0" max="100" value="${cfg[k]}"><output>${cfg[k]}</output></label>`;
  $('setBody').innerHTML = vol('hit', '부딪힘') + vol('tone', '고유음') + vol('music', '배경음')
    + pick('mute', '소리', [[false, '켜기'], [true, '끄기']]) + pick('speed', '진행 속도', [[1, '보통'], [0.5, '빠르게']]) + pick('help', '패에 숫자 표시', [[false, '끄기'], [true, '켜기']]) + pick('guide', '초보자 가이드 (추천과 이유 보기)', [[false, '끄기'], [true, '켜기']]) + pick('level', '상대 난이도 (대국 중에는 다음 국부터)', LV)
    + (full.can ? `<div class="o" role="group" aria-label="전체 화면">전체 화면<div><button type="button" id="setFull">${full.on ? '끝내기' : '켜기'}</button></div></div>` : '');
}
const LV = Object.entries(Levels.LEVELS), setLevel = v => { cfg.level = v; apply('level'); document.querySelectorAll('[data-k="level"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === JSON.stringify(v))); };
$('level').innerHTML = '<span>상대 난이도</span>' + LV.map(([v, n]) => `<button type="button" data-k="level" data-v='"${v}"'>${n}</button>`).join(''); $('level').onclick = e => { const b = e.target.closest('button'); if (!b) return; snd.unlock(); snd.fx('button'); setLevel(JSON.parse(b.dataset.v)); };
$('setBody').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k; if (k === 'guide') { snd.fx('button'); return setGuide(JSON.parse(b.dataset.v)); } if (k === 'level') { snd.fx('button'); return setLevel(JSON.parse(b.dataset.v)); } cfg[k] = JSON.parse(b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(k); [0, 0.13, 0.3].forEach(d => snd.clack(0.8, 0, d)); };
$('setBody').oninput = e => { const k = e.target.dataset.k; if (!k) return; cfg[k] = +e.target.value; e.target.nextElementSibling.value = cfg[k]; apply(k); }; $('setBody').onchange = e => { if (e.target.dataset.k === 'tone') snd.tile(41, 1); else if (e.target.dataset.k === 'hit') snd.clack(1); };
function apply(k) { snd.apply(); document.querySelectorAll('#level button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === JSON.stringify(cfg.level))); const gb = $('bCoach'); gb.setAttribute('aria-pressed', cfg.guide); gb.textContent = '초보자 가이드 ' + (cfg.guide ? '켬' : '끔'); if (!k || k === 'help') { helpOn = cfg.help; st.setLook(Faces.LOOK, Faces.atlas(helpOn)); } store('jagae.cfg', cfg); }
const YAKU = [['리치', '1판', '울지 않고 텐파이를 선언'], ['일발', '1판', '리치 뒤 한 바퀴 안에 화료'], ['멘젠쯔모', '1판', '울지 않고 스스로 뽑아 화료'], ['핑후', '1판', '슌쯔 4개, 역패 아닌 머리, 양면 대기'], ['탕야오', '1판', '2부터 8까지만 사용'], ['역패', '1판', '백·발·중, 자풍, 장풍의 커쯔'], ['이페코', '1판', '같은 슌쯔 2개 (울면 무효)'], ['해저·하저·영상·창깡', '1판', '마지막 패, 깡 보충패, 가깡 패로 화료'],
  ['삼색동순', '2판 (울면 1)', '세 무늬의 같은 숫자 슌쯔'], ['일기통관', '2판 (울면 1)', '한 무늬 123 456 789'], ['찬타', '2판 (울면 1)', '모든 몸통에 1·9나 자패'], ['치또이쯔', '2판', '서로 다른 또이쯔 7개'], ['또이또이', '2판', '커쯔 4개'], ['산안커', '2판', '울지 않은 커쯔 3개'], ['삼색동각', '2판', '세 무늬의 같은 숫자 커쯔'], ['산깡쯔·소삼원·혼노두', '2판', '깡 3개 / 삼원패 둘과 머리 / 1·9와 자패만'],
  ['혼일색', '3판 (울면 2)', '한 무늬와 자패'], ['준찬타', '3판 (울면 2)', '모든 몸통에 1·9'], ['량페코', '3판', '이페코 2개'], ['청일색', '6판 (울면 5)', '한 무늬만'], ['역만', '', '국사무쌍, 스안커, 대삼원, 소사희, 대사희, 자일색, 녹일색, 청노두, 구련보등, 스깡쯔, 천화, 지화']];
$('guide').innerHTML = `<p>패 14장으로 <b>몸통 4개와 머리 1개</b>를 만들면 화료입니다. 몸통은 이어지는 숫자 셋(슌쯔)이나 같은 패 셋(커쯔)이고, 역이 하나 이상 있어야 합니다.</p><h3>조작</h3><p>마우스는 패를 한 번 눌러 버립니다. 터치는 한 번 눌러 고르고 한 번 더 눌러 버립니다. 키보드는 좌우 화살표로 고르고 Enter로 버리며, Esc는 패스입니다.</p><h3>이 게임의 규칙</h3><p>25,000점으로 시작해 30,000점을 기준으로 정산합니다. 적도라는 무늬마다 1장이고, 울어도 탕야오가 됩니다. 한 패에 여러 명이 론할 수 있습니다. 점수가 0점 아래로 내려가면 바로 끝나고, 마지막 국까지 30,000점을 넘은 사람이 없으면 연장합니다. 순위 점수는 +20, +10, -10, -20이며 1위가 20을 더 받습니다. 책임지불은 적용하지 않습니다.</p><h3>점수 단계</h3><p>역과 도라의 ‘판’을 더해 점수를 정해요. 4판까지는 묶음과 기다리는 모양에 붙는 ‘부’도 함께 계산하고, 5판부터는 이름이 붙은 정해진 점수를 받아요. 친은 여기에 한 배 반이에요.</p><table>${Terms.TIERS.map(([n, c, v, k]) => `<tr><td>${n}</td><td>${c}</td><td>${v.toLocaleString()}점${k > 1 ? `, 만관의 ${k}배` : ''}</td></tr>`).join('')}</table><h3>역</h3><table>${YAKU.map(y => `<tr><td>${y[0]}</td><td>${y[1]}</td><td>${y[2]}</td></tr>`).join('')}</table>`;
const tutor = makeTutor({ bright: () => { if (pend) pend.only = null; }, $, snd, human, view, sleep, start, home, load, store, numbers: () => { cfg.help = cfg.guide = true; apply('help'); settings(); } }); $('bCoach').onclick = () => { snd.unlock(); snd.fx('button'); setGuide(!cfg.guide); }; makeScore({ $, snd, load, store }); $('bLearn').onclick = () => tutor.open();
settings(); mx = innerWidth / 2; my = innerHeight / 2;
Promise.all([['700 80px "Zen Maru Gothic"', '萬發'], ['400 80px "Jua"', '동1'], ['600 40px "IBM Plex Sans KR"', '국1'], ['400 40px "IBM Plex Sans KR"', '국1']].map(a => document.fonts.load(...a))).finally(() => { apply(); home(); let q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(layout, 80); }); requestAnimationFrame(frame); });
window.jagae = { snd, start, sync, board, cfg, E, stage: st, get round() { return round; }, get pend() { return pend; }, done, act: () => [...$('act').children] };
}
