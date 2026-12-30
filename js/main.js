/* 화면, 연출, 사람의 조작 */
{
const { tt, isRed, countOf, shanten, waits, Game } = Riichi, { AI, chooseDiscard, seen } = RiichiAI, K = StageKind;
const $ = i => document.getElementById(i), body = document.body, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 환경 */ } };
const cfg = { theme: 'nacre', mat: 0, set: 0, hit: 80, tone: 70, music: 40, mute: false, speed: 1, help: false, hint: false, ...load('jagae.cfg', {}) };
const snd = new Sound(cfg);
let st; try { st = new Stage($('cv')); } catch { $('home').innerHTML = '<h1>자개 리치</h1><p>이 브라우저에서는 WebGL2를 쓸 수 없어 게임을 그리지 못합니다. 다른 브라우저로 열어 주세요.</p>'; throw Error('WebGL2 없음'); }

/* ---------- 등장인물 ---------- */
const head = (bg, inner) => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="g${bg.slice(1)}" cx=".35" cy=".25" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs><rect width="100" height="100" fill="${bg}"/>${inner}<rect width="100" height="100" fill="url(#g${bg.slice(1)})"/><path d="M10 34C22 8 62 0 86 22C62 16 30 20 10 34Z" fill="#fff" opacity=".45"/></svg>`;
const eyes = (y, d, r = 5, c = '#1c1210') => [50 - d, 50 + d].map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .35}" fill="#fff"/>`).join('');
const WHO = [
  { name: '나', tag: '', svg: head('#7a2338', `<path d="M16 20L40 38L20 58ZM84 20L60 38L80 58Z" fill="#e8772e"/><path d="M22 27L35 39L24 50ZM78 27L65 39L76 50Z" fill="#4a1c14"/><path d="M50 30C76 30 88 50 82 62C76 76 60 90 50 92C40 90 24 76 18 62C12 50 24 30 50 30Z" fill="#f08a3c"/><path d="M50 92C40 90 24 76 18 62C34 58 44 66 50 78C56 66 66 58 82 62C76 76 60 90 50 92Z" fill="#fff6ea"/>${eyes(57, 15)}<ellipse cx="50" cy="83" rx="6" ry="4.5" fill="#2a1512"/>`) },
  { name: '범이', tag: '공격형', style: 'attack', svg: head('#1f4a52', `<circle cx="24" cy="30" r="13" fill="#e9a23a"/><circle cx="76" cy="30" r="13" fill="#e9a23a"/><circle cx="24" cy="31" r="6" fill="#5a2c12"/><circle cx="76" cy="31" r="6" fill="#5a2c12"/><ellipse cx="50" cy="58" rx="36" ry="33" fill="#f3b047"/><path d="M50 26L45 42H55ZM36 29L36 42L43 40ZM64 29L64 42L57 40ZM14 54L28 57L14 61ZM86 54L72 57L86 61ZM17 68L29 66L20 74ZM83 68L71 66L80 74Z" fill="#4b210f"/><ellipse cx="50" cy="73" rx="19" ry="14" fill="#fff4e0"/>${eyes(55, 15, 5.5)}<path d="M43 66H57L50 74Z" fill="#c4485a"/><path d="M50 74V79M50 79Q43 84 39 79M50 79Q57 84 61 79" stroke="#4b210f" stroke-width="2.4" fill="none" stroke-linecap="round"/>`) },
  { name: '달토', tag: '균형형', style: 'balance', svg: head('#4a3b78', `<ellipse cx="36" cy="24" rx="9" ry="24" fill="#f7f2f0" transform="rotate(-8 36 24)"/><ellipse cx="64" cy="24" rx="9" ry="24" fill="#f7f2f0" transform="rotate(8 64 24)"/><ellipse cx="36" cy="25" rx="4.5" ry="17" fill="#f0a9b4" transform="rotate(-8 36 25)"/><ellipse cx="64" cy="25" rx="4.5" ry="17" fill="#f0a9b4" transform="rotate(8 64 25)"/><ellipse cx="50" cy="63" rx="32" ry="28" fill="#fffaf6"/>${eyes(60, 14, 5.5, '#7c1f35')}<circle cx="28" cy="71" r="6" fill="#f7b8bf" opacity=".8"/><circle cx="72" cy="71" r="6" fill="#f7b8bf" opacity=".8"/><path d="M46 69H54L50 74Z" fill="#d9607a"/><path d="M50 74Q45 81 41 76M50 74Q55 81 59 76" stroke="#8a4a58" stroke-width="2.2" fill="none" stroke-linecap="round"/>`) },
  { name: '부엉', tag: '수비형', style: 'guard', svg: head('#8a5a24', `<path d="M20 18L42 34L24 52ZM80 18L58 34L76 52Z" fill="#53382a"/><ellipse cx="50" cy="60" rx="35" ry="34" fill="#6d4c38"/><path d="M50 92C36 90 28 80 30 70Q50 82 70 70C72 80 64 90 50 92Z" fill="#d9bd98"/><circle cx="35" cy="54" r="16" fill="#f3e3c6"/><circle cx="65" cy="54" r="16" fill="#f3e3c6"/><circle cx="35" cy="54" r="11" fill="#f0a72c"/><circle cx="65" cy="54" r="11" fill="#f0a72c"/>${eyes(54, 15, 6.5)}<path d="M44 62H56L50 74Z" fill="#e58a24"/>`) }
];
$('seats').innerHTML = WHO.map((w, i) => `<div class="seat" id="seat${i}">${w.svg}<span>${w.name}<small>${w.tag}</small></span></div>`).join('');

/* ---------- 배치 ---------- */
let W = 0, H = 0, L = {}, round = null, gen = 0, mode = 'title';
function layout() {
  W = innerWidth; H = innerHeight; const two = W < 620 && H > W * 1.15, bar = H < 480 ? 46 : 58, rows = two ? 2 : 1;
  let u = (W - 6) / 17.8, hw; const tot = () => { hw = Math.min(1.7 * u, (W - 20) / (two ? 7.6 : 14.7), 92); return 16.75 * u + bar + rows * hw * 1.45 + 16; };
  while (tot() > H && u > 8) u -= 0.25;
  const free = H - tot(), cx = W / 2, cy = 6 + free * 0.4 + 8.9 * u, m = W / 2 - 8.9 * u;
  L = { u, hw, two, bar, cx, cy, barY: cy + 7.8 * u, handY: cy + 7.8 * u + bar + hw * 0.72, big: m >= 118, m };
  st.resize(W, H, Math.min(2, devicePixelRatio || 1)); st.setInlay(drawInlay(W, H, mode === 'title' ? null : L));
  const mid = $('mid').style; mid.left = cx - 2.9 * u + 'px'; mid.top = cy - 2.9 * u + 'px'; mid.width = mid.height = 5.8 * u + 'px'; mid.fontSize = Math.max(11.5, 0.56 * u) + 'px';
  $('round').style.top = 1.3 * u + 'px'; $('left').style.top = 3.3 * u + 'px';
  for (let p = 0; p < 4; p++) { const [x, y] = rot(p, 0, 1.98 * u); $('s' + p).style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${-90 * p}deg)`; }
  body.classList.toggle('compact', !L.big); body.classList.toggle('short', H < 560); const z = L.big ? Math.min(92, m * 0.62, H * 0.13) : Math.min(64, Math.max(32, 2.1 * u));
  const o = 8.9 * u + m / 2, S = L.big ? [[cx - o, cy + 5.6 * u], [cx + o, cy], [cx + o, cy - 6.6 * u], [cx - o, cy - 1.2 * u]] : [[Math.max(30, cx - 7.9 * u), L.barY + bar / 2 - 2], [cx + 7.9 * u, cy + 6.5 * u], [cx + 6.7 * u, cy - 8.0 * u], [cx - 7.9 * u, cy - 6.4 * u]];
  S.forEach(([x, y], p) => { const s = $('seat' + p); s.style.cssText = `left:${x}px;top:${y}px;--z:${p || L.big ? z : Math.min(z, bar - 8)}px`; s.classList.toggle('low', y < 130); });
  const act = $('act').style, w = Math.min(W - 16, Math.max(17 * u, 620)); act.width = w - (L.big ? 0 : 2.6 * u) + 'px'; act.right = (W - w) / 2 + 'px'; act.bottom = H - (L.barY + bar - 5) + 'px';
  const inf = $('info').style; inf.left = (L.big ? cx - 7.6 * u : cx - 6.4 * u) + 'px'; inf.top = L.barY + (bar - 34) / 2 + 'px';
  const au = $('auto').style; if (L.big) { au.left = '8px'; au.right = 'auto'; au.top = 'auto'; au.bottom = '10px'; } else { au.left = 'auto'; au.right = '8px'; au.top = '10px'; au.bottom = 'auto'; }
  if (mode === 'title') scatter(); else if (phys) phys = null;
  if (round) sync({ snap: true });
}
function rot(p, x, y) { return [[x, y], [y, -x], [-x, -y], [-y, x]][p]; }
const seatXY = (p, d) => { const [x, y] = rot(p, 0, d * L.u); return [L.cx + x, L.cy + y]; };

/* ---------- 패 개체 ---------- */
const E = Array.from({ length: 136 }, (_, id) => ({ id, cell: Faces.cellOf(id), x: 0, y: 0, rot: 0, w: 20, flip: 0, z: 0, th: 0.34, hl: 0, tint: 0, hop: 0, vis: 1, tw: null, to: null, tf: null }));
const eOut = t => 1 - (1 - t) ** 3, eIn = t => t * t * (3 - 2 * t);
function poses(r) {
  const { u, cx, cy, hw, two } = L, P = new Array(136), put = (id, p, x, y, ro, w, flip, z, th = 0.34) => { const [a, b] = rot(p, x * u, y * u); P[id] = { x: cx + a, y: cy + b, rot: -Math.PI / 2 * p + ro, w: w * u / 2, flip, z, th }; };
  r.wall.forEach((id, i) => { // 가운데를 두르는 작은 패산
    const s = (r.breakAt + (i >> 1)) % 68, side = (s / 17) | 0, k = s % 17, top = i % 2 === 0;
    put(id, [0, 3, 2, 1][side], (8 - k) * 0.298, 2.62, 0, 0.285, 0, top ? 0.6 : 0.5, 0.3); if (top) P[id].y -= 0.09 * u;
  });
  if (r.showDora) for (let i = 0; i < 5; i++) { const id = r.dead[4 + i * 2]; put(id, 0, (i - 2) * 0.62, -0.22, 0, 0.58, i < r.doraN ? 1 : 0, 0.7); }
  r.pl.forEach((Q, p) => {
    let x = 0, row = 0, n = 0, side = false; // 버림패
    for (let i = 0; i < Q.river.length; i++) {
      const d = Q.river[i]; if (d.riichi) side = true; if (d.taken) continue;
      if (n && n % 6 === 0 && row < 2) { row++; x = 0; } const w = side ? 1.36 : 1;
      put(d.id, p, -3 + x + w / 2, 3.98 + row * 1.33 + (side ? 0.18 : 0), (side ? -Math.PI / 2 : 0) + Math.sin(d.id * 12.9) * 0.018, 0.96, 1, 1); x += w; n++; side = false;
    }
    Q.melds.forEach((m, k) => { // 운 패: 자기 오른쪽 구석
      const s = 0.8, y = 4.1 + k * 1.13; let rx = 7.45; const from = (m.from - p + 4) % 4, own = m.tiles.filter(i => i !== m.called && i !== m.added).sort((a, b) => a - b), seq = own.map(i => [i, 0]);
      if (m.type !== 'ankan') { const cl = [[m.called, 1]]; if (m.added != null) cl.push([m.added, 1]); seq.splice(from === 3 ? 0 : from === 2 ? 1 : seq.length, 0, ...cl); }
      seq.reverse().forEach(([id, sd], j) => { const w = (sd ? 1.36 : 1) * s; put(id, p, rx - w / 2, y + (sd ? 0.18 * s : 0), sd ? -Math.PI / 2 : 0, 0.96 * s, m.type === 'ankan' && (j === 0 || j === 3) ? 0 : 1, 1); rx -= w; });
    });
    const base = 13 - 3 * Q.melds.length, hd = Q.hand.filter(i => i !== Q.drawn); if (Q.drawn != null && Q.hand.includes(Q.drawn)) hd.push(Q.drawn);
    hd.forEach((id, i) => {
      const dr = id === Q.drawn && hd.length === base + 1;
      if (p === 0) {
        const wd = hw * 0.985, step = hw * 1.015; let X, Y = L.handY;
        if (two) { const c = 7, a = i < c ? 0 : 1; X = 10 + step / 2 + (i % c) * step + (dr ? hw * 0.35 : 0) * (a ? 1 : 0); if (dr && i >= c && i % c === 6) X = W - 8 - step / 2; Y += a * hw * 1.45; X += (W - 20 - c * step) / 2; }
        else X = cx - (base - 1) / 2 * step - hw * 0.55 + i * step + (dr ? hw * 0.3 : 0);
        P[id] = { x: X, y: Y, rot: 0, w: wd / 2, flip: 1, z: 3, th: 0.26 };
      } else put(id, p, (i - (base - 1) / 2) * 0.735 + (dr ? 0.25 : 0), 8.25, 0, 0.72, Q.open ? 1 : 0, 2, 0.5);
    });
  });
  return P;
}
const near = (a, b) => Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.rot - b.rot) < 0.004 && a.flip === b.flip && Math.abs(a.w - b.w) < 0.3;
function sync({ dur = 190, delay = 0, arc = 0, snap = false, over = {} } = {}) {
  if (!round) return; const P = poses(round);
  P.forEach((to, id) => {
    const e = E[id]; e.vis = 1; let d = to.rot - e.rot; to.rot = e.rot + Math.atan2(Math.sin(d), Math.cos(d));
    if (snap) { e.tw = null; Object.assign(e, to); e.to = to; return; }
    if (e.to && near(e.to, to)) return; const o = over[id] || {};
    e.to = to; e.tw = { a: { x: e.x, y: e.y, rot: e.rot, w: e.w, flip: e.flip, th: e.th }, t: -(o.delay ?? (typeof delay === 'function' ? delay(id) : delay)) / 1000, dur: (o.dur ?? dur) / 1000, arc: o.arc ?? arc, land: o.land, z0: e.z };
  });
}
const pan = x => (x / W - 0.5) * 1.3, sp = ms => ms * cfg.speed, sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 손으로 섞기: 원끼리 부딪히는 간단한 물리 ---------- */
let phys = null, ptr = { x: -999, y: -999, vx: 0, vy: 0, t: 0 }, lastTick = 0;
function scatter() {
  const N = W < 620 ? 84 : 136, w = Math.sqrt(W * H * 0.36 / (N * 1.36)), h = $('home').getBoundingClientRect();
  phys = { kind: 'title', r: w * 0.66, ax: W / 2, ay: H / 2, hx: W / 2 + w * 0.3, hy: H / 2 + w * 0.3, ob: { x: W / 2, y: H / 2, hx: h.width / 2 + w * 0.5, hy: h.height / 2 + w * 0.6 }, b: [] };
  let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  E.forEach((e, i) => { const k = (i * 59) % 136; e.vis = k < N ? 1 : 0; e.tw = null; e.to = null; if (k >= N) return; Object.assign(e, { x: rn() * W, y: rn() * H, rot: rn() * 6.28, w: w / 2, flip: rn() < 0.8 ? 1 : 0, z: 1, th: 0.34 }); phys.b.push({ e, vx: 0, vy: 0, vr: 0 }); });
  for (let i = 0; i < 70; i++) physStep(0.016, true);
}
function physStep(dt, quiet) {
  const { b, r, ax, ay, hx, hy, ob, kind } = phys, now = performance.now(), mix = kind === 'mix';
  if (mix) phys.t += dt;
  for (const o of b) {
    const e = o.e;
    if (mix) { const k = Math.min(1, phys.t * 3) * Math.max(0, 1 - Math.max(0, phys.t - phys.len + 0.35) / 0.35); for (let j = 0; j < 4; j++) { const a = phys.t * (j % 2 ? 2.6 : -2.2) + j * 1.57, X = ax + Math.cos(a) * hx * 0.48, Y = ay + Math.sin(a) * hy * 0.48, dx = e.x - X, dy = e.y - Y, q = Math.hypot(dx, dy) / (hx * 0.42); if (q < 1) { const f = (1 - q) * L.u * 170 * k * (j % 2 ? 1 : -1); o.vx += (-dy / (q * hx * 0.42 + 1) * f - dx * 2) * dt; o.vy += (dx / (q * hx * 0.42 + 1) * f - dy * 2) * dt; } } }
    else if (!quiet) { const dx = e.x - ptr.x, dy = e.y - ptr.y, d = Math.hypot(dx, dy), R = r * 1.9; if (d < R && d > 0.1) { const f = (1 - d / R); o.vx += (dx / d * 900 * Math.min(1, Math.hypot(ptr.vx, ptr.vy) / 200) + ptr.vx * 4) * f * dt * 3; o.vy += (dy / d * 900 * Math.min(1, Math.hypot(ptr.vx, ptr.vy) / 200) + ptr.vy * 4) * f * dt * 3; o.vr += (Math.random() - 0.5) * f; } }
    const fr = Math.exp(-dt * (mix ? 3 : 4.5)); o.vx *= fr; o.vy *= fr; o.vr *= fr; const v = Math.hypot(o.vx, o.vy), mv = r * 45; if (v > mv) { o.vx *= mv / v; o.vy *= mv / v; }
    e.x += o.vx * dt; e.y += o.vy * dt; e.rot += o.vr * dt;
    if (e.x < ax - hx + r) { e.x = ax - hx + r; o.vx = Math.abs(o.vx) * 0.5; } if (e.x > ax + hx - r) { e.x = ax + hx - r; o.vx = -Math.abs(o.vx) * 0.5; } if (e.y < ay - hy + r) { e.y = ay - hy + r; o.vy = Math.abs(o.vy) * 0.5; } if (e.y > ay + hy - r) { e.y = ay + hy - r; o.vy = -Math.abs(o.vy) * 0.5; }
    if (ob) { const dx = e.x - ob.x, dy = e.y - ob.y, px = ob.hx + r - Math.abs(dx), py = ob.hy + r - Math.abs(dy); if (px > 0 && py > 0) { if ((px < py || ob.hy + r * 1.5 > hy) && ob.hx + r * 1.5 < hx) { e.x += Math.sign(dx || 1) * px * 0.5; } else e.y += Math.sign(dy || 1) * py * 0.5; } }
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
    const A = b[i], B = b[j], dx = B.e.x - A.e.x, dy = B.e.y - A.e.y; if (Math.abs(dx) > 2 * r || Math.abs(dy) > 2 * r) continue; const d = Math.hypot(dx, dy); if (d >= 2 * r || d < 0.01) continue;
    const nx = dx / d, ny = dy / d, p = (2 * r - d) * 0.4; A.e.x -= nx * p; A.e.y -= ny * p; B.e.x += nx * p; B.e.y += ny * p;
    const v = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (v < 0) { const k = v * 0.72; A.vx += k * nx; A.vy += k * ny; B.vx -= k * nx; B.vy -= k * ny; const s = ((B.vx - A.vx) * -ny + (B.vy - A.vy) * nx) / r * 0.12; A.vr += s; B.vr += s;
      const f = -v / (r * 14); if (!quiet && f > 0.12 && now - lastTick > (mix ? 13 : 24)) { lastTick = now; f > 0.7 && Math.random() < 0.5 ? snd.clack(Math.min(0.5, f * 0.35), pan(A.e.x)) : snd.tick(Math.min(0.7, f * 0.7), pan(A.e.x)); } }
  }
}

/* ---------- 매 프레임 ---------- */
let parts = [], fx = [], shake = 0, last = 0, sticks = [], hov = -1, sel = -1, lastDiscard = -1, mx = 0, my = 0, handHot = [];
const spark = (x, y, n, v, s = 9) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = v * (0.2 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, l: 1, d: 0.7 + Math.random() * 1.1, s: s * (0.5 + Math.random()), h: Math.random() }); } };
const ring = (x, y, s, d = 0.5) => fx.push({ k: K.RING, x, y, s, t: 0, d }), beam = (x, y, w, h, ro, d = 0.7) => fx.push({ k: K.BEAM, x, y, w, h, ro, t: 0, d });
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(0.04, (ms - last) / 1000 || 0.016), T = ms / 1000; last = ms; if (document.hidden) return;
  st.light[0] += (mx + Math.sin(T * 0.45) * 70 - st.light[0]) * 0.05; st.light[1] += (my + Math.cos(T * 0.37) * 50 - st.light[1]) * 0.05;
  ptr.vx *= 0.85; ptr.vy *= 0.85; if (phys) physStep(dt);
  const { u, cx, cy } = L, game = mode === 'game';
  if (game && round && round.showMid) {
    const P = 2.92 * u; st.push(cx, cy, P, P, 0, K.PANEL, 0, 0, 1, 1, 1, 1, u * 0.42);
    const a = round.cur, [x, y] = seatXY(a, 2.95); st.push(x, y, (a % 2 ? 0.35 : 2.6) * u, (a % 2 ? 2.6 : 0.35) * u, 0, K.GLOW, 0, 0, 1, 0.82, 0.6, 0.55 + 0.25 * Math.sin(T * 4));
    sticks.forEach((s, p) => { if (s == null) return; const t = Math.min(1, (ms - s) / 340), e = eOut(t), [X, Y] = seatXY(p, 6.5 - 3.33 * e); const r = -Math.PI / 2 * p + (1 - e) * 2; st.push(X + 2, Y + 4, 1.45 * u, 0.13 * u, r, K.SHADOW, 0, 0, 0, 0, 0, 0.6, 4); st.push(X, Y, 1.5 * u, 0.13 * u, r, K.STICK, 0, 0); });
  }
  const ht = hov >= 0 && game && round && round.pl[0].hand.includes(hov) ? hov >> 2 : -1, dora = game && round && round.showDora ? round.doraTypes() : [];
  for (const e of E) {
    const w = e.tw; let arc = 0;
    if (w) { w.t += dt; if (w.t > 0) { const k = Math.min(1, w.t / w.dur), q = w.arc ? eIn(k) : eOut(k); for (const f of ['x', 'y', 'rot', 'w', 'flip']) e[f] = w.a[f] + (e.to[f] - w.a[f]) * q; e.th = e.to.th; arc = Math.sin(Math.PI * k) * w.arc; e.z = k < 1 && w.arc ? 6 : e.to.z; if (k >= 1) { e.tw = null; Object.assign(e, e.to); w.land && w.land(e); } } }
    e.arc = arc; const own = game && e.z === 3; const up = own && (hov === e.id || sel === e.id) && pend ? e.w * 0.42 : own && hov === e.id ? e.w * 0.2 : 0; e.hop += (up - e.hop) * 0.3;
    const dim = own && pend && pend.only && !pend.only.includes(e.id) ? 1 : 0; e.tint += (dim - e.tint) * 0.2;
    let h = e.flash > 0 ? (e.flash -= dt * 1.6) : 0; if (game && e.id === lastDiscard && e.z === 1) h = Math.max(h, 0.55); if (own && (isRed(e.id) || dora.includes(e.id >> 2))) h = Math.max(h, 0.3); if (own && e.id === hintId && pend) h = Math.max(h, 1); e.hl += (h - e.hl) * 0.25; e.same = ht >= 0 && !own && e.id >> 2 === ht && e.flip > 0.9;
  }
  const vis = E.filter(e => e.vis).sort((a, b) => (a.z - b.z) * 1e5 + a.y - b.y);
  for (let i = 0; i < vis.length;) { // 같은 층끼리 그림자를 먼저 깐다
    let j = i; const z = Math.floor(vis[i].z); while (j < vis.length && Math.floor(vis[j].z) === z) j++;
    for (let k = i; k < j; k++) { const e = vis[k], l = e.arc + e.hop / e.w * 0.6, w = e.w * Math.max(0.06, Math.abs(Math.cos(Math.PI * (1 - e.flip)))); st.push(e.x + e.w * (0.10 + l * 0.35), e.y + e.w * (e.th + 0.05 + l * 0.8), w, e.w * 1.36, e.rot, K.SHADOW, 0, 0, 0, 0, 0, 0.62 / (1 + l * 0.5), e.w * (0.22 + l * 0.25)); }
    for (let k = i; k < j; k++) { const e = vis[k], c = Math.cos(Math.PI * (1 - e.flip)), w = e.w * (1 + e.arc * 0.16), y = e.y - e.hop - e.arc * e.w * 1.1, tn = e.same ? 0.75 : e.tint * 0.9; st.push(e.x, y, w * Math.max(0.05, Math.abs(c)), w * 1.36, e.rot, K.TILE, c > 0 ? e.cell : 37, e.w * e.th, e.same ? 0.72 : 0.5, e.same ? 0.98 : 0.48, e.same ? 0.9 : 0.5, tn, 0, Math.max(0, e.hl), e.id * 0.013); }
    i = j;
  }
  fx = fx.filter(f => (f.t += dt) < f.d); for (const f of fx) { const k = f.t / f.d, a = (1 - k) ** 1.5; if (f.k === K.RING) { const s = f.s * (0.25 + eOut(k)); st.push(f.x, f.y, s, s, 0, K.RING, 0, 0, 1, 0.9, 0.75, a); } else st.push(f.x, f.y, f.w * (0.4 + eOut(k)), f.h * (1 - k * 0.5), f.ro, K.BEAM, 0, 0, 1, 0.86, 0.72, a); }
  parts = parts.filter(p => (p.l -= dt / p.d) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * 1.7); p.vx *= f; p.vy = p.vy * f + 70 * dt; const c = k => 0.62 + 0.38 * Math.cos(6.283 * (p.h + k)); st.push(p.x, p.y, p.s, p.s, 0, K.SPARK, 0, 0, c(0), c(0.33), c(0.62), Math.min(1, p.l * 1.6)); }
  shake *= Math.exp(-dt * 7); const s = RM ? 0 : shake; st.draw(T, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
}

/* ---------- 글자 연출과 점수판 ---------- */
const say = t => { $('live').textContent = t; };
function splash(text, p, cls = '') { const b = document.createElement('b'); b.textContent = text; b.className = cls; const [x, y] = p == null ? [L.cx, L.cy] : seatXY(p, 4.9); b.style.left = Math.min(W - 70, Math.max(70, x)) + 'px'; b.style.top = y + 'px'; $('splash').append(b); setTimeout(() => b.remove(), 1700); say((p == null ? '' : WHO[p].name + ' ') + text); }
function bubble(p, t) { const s = $('seat' + p); s.querySelector('.bub')?.remove(); const b = document.createElement('div'); b.className = 'bub'; b.textContent = t; s.append(b); setTimeout(() => b.remove(), 1500); }
function board() {
  const r = round, g = r.g; $('round').textContent = `${Riichi.WIND[r.wind - 27]} ${r.dealer + 1}국`; $('left').innerHTML = `남은 패 ${r.left}<small>${[r.honba ? r.honba + '본장' : '', g.kyotaku ? '공탁 ' + g.kyotaku : ''].filter(Boolean).join(' ')}</small>`;
  for (let p = 0; p < 4; p++) { const s = $('s' + p); s.innerHTML = `<b>${Riichi.WIND[r.seatWind(p) - 27]}</b>${(r.shown || g.scores)[p]}`; s.className = `sc${p === r.dealer ? ' dl' : ''}${p === r.cur ? ' on' : ''}`; $('seat' + p).classList.toggle('on', p === r.cur); }
}
const img = (id, k = '') => `<img src="${Faces.url(id < 0 ? 37 : Faces.cellOf(id), cfg.help)}" alt="${id < 0 ? '뒷면' : (isRed(id) ? '적' : '') + Faces.NAMES[id >> 2]}"${k}>`;

/* ---------- 엔진이 부르는 연출 ---------- */
const landRiver = (vol, tone) => e => { snd.clack(vol, pan(e.x)); snd.tile(e.id, tone, pan(e.x), 0.012); ring(e.x, e.y, e.w * 2.6, 0.38); spark(e.x, e.y, 5, 60, 6); for (const o of E) if (o !== e && o.z === 1 && Math.hypot(o.x - e.x, o.y - e.y) < e.w * 3 && !o.tw) o.flash = 0.25; };
const view = {
  async start(r) {
    round = r; r.showMid = r.showDora = false; sticks = []; lastDiscard = -1; hintId = -1; info(); store('jagae.save', { kyoku: r.g.kyoku, honba: r.g.honba, kyotaku: r.g.kyotaku, scores: r.g.scores, length: r.g.length }); board();
    if (!RM) {
      body.classList.add('mix'); E.forEach(e => { e.vis = 1; e.z = 1; e.to = null; e.th = 0.34; e.tw = null; }); const w = L.u * 0.78, R = 7.6 * L.u, first = !view.shuffled; view.shuffled = true;
      if (first || Math.abs(E[0].w * 2 - w) > 1) E.forEach(e => { const to = { x: L.cx + (Math.random() - 0.5) * R * 1.9, y: L.cy + (Math.random() - 0.5) * R * 1.9, rot: Math.random() * 6.28, w: w / 2, flip: 0, z: 1, th: 0.34 }; e.to = to; e.tw = { a: { ...e }, t: -Math.random() * 0.16, dur: 0.34, arc: 0.5, z0: 1 }; });
      snd.slide(0.8); for (let i = 0; i < 14; i++) snd.tick(0.4, Math.random() - 0.5, 0.2 + Math.random() * 0.3); await sleep(sp(520));
      E.forEach(e => { e.tw = null; e.to = null; e.flip = 0; e.w = w / 2; }); phys = { kind: 'mix', t: 0, len: (first ? 2.1 : 1.3) * (cfg.speed < 1 ? 0.7 : 1), r: w * 0.655, ax: L.cx, ay: L.cy, hx: R, hy: R, b: E.map(e => ({ e, vx: 0, vy: 0, vr: 0 })) };
      const len = phys.len; for (let t = 0; t < len - 0.3; t += 0.22) snd.slide(0.45, Math.random() - 0.5, t); await sleep(len * 1000); phys = null; if (round !== r) return;
    } else E.forEach(e => { e.to = null; });
    r.showMid = true; body.classList.remove('mix'); const at = []; r.wall.forEach((id, i) => { at[id] = ((r.breakAt * 2 + i) % 136) * 3.2; });
    sync({ dur: 330, delay: id => at[id] * cfg.speed, arc: 0.25 }); for (let i = 0; i < 40; i++) snd.tick(0.35, Math.sin(i * 0.6) * 0.5, (0.3 + i * 0.011) * cfg.speed + 0.03); [0, 1, 2, 3].forEach(i => snd.clack(0.5, [0, 0.4, 0, -0.4][i], 0.42 + i * 0.09));
    splash(`${Riichi.WIND[r.wind - 27]} ${r.dealer + 1}국`, null, 'soft'); await sleep(sp(850));
  },
  async deal(r, p) { sync({ dur: 230, arc: 0.3 }); const [x] = seatXY(p, 8); snd.slide(0.35, pan(x)); for (let i = 0; i < (p === 0 ? 4 : 2); i++) snd.clack(p === 0 ? 0.42 : 0.2, pan(x), 0.17 + i * 0.022); board(); await sleep(sp(88)); },
  async sorted(r) { await sleep(230); r.showDora = true; sync({ dur: 260 }); for (let i = 0; i < 9; i++) snd.tick(0.4, (i - 4) * 0.1, i * 0.022); await sleep(sp(260)); const e = E[r.doraInd[0]]; e.flash = 1; snd.fx('dora', undefined, { vol: 0.7 }); snd.clack(0.4); ring(e.x, e.y, L.u * 1.5); await sleep(sp(350)); info(); },
  async draw(r, p, id, rin) { board(); const [x] = seatXY(p, 8); snd.slide(0.22, pan(x)); sync({ dur: sp(190), over: { [id]: { arc: 0.4, dur: Math.max(130, sp(210)), land: e => p === 0 ? snd.clack(0.35, 0.3) : snd.tick(0.3, pan(e.x)) } } }); if (rin) await sleep(sp(260)); await sleep(p === 0 ? sp(150) : sp(110)); },
  async discard(r, p, id, ri) { board(); lastDiscard = id; const d = Math.max(150, sp(ri ? 340 : 250)); snd.slide(0.3, pan(E[id].x)); sync({ dur: 210, over: { [id]: { dur: d, arc: ri ? 1.3 : 0.75, land: landRiver(ri ? 1.1 : 0.85, p === 0 ? 0.95 : 0.7) } } }); if (p === 0) { info(); for (let i = 0; i < 3; i++) snd.tick(0.22, i * 0.1, 0.1 + i * 0.03); } await sleep(d + sp(p === 0 ? 130 : 190)); info(); },
  async riichi(r, p) { board(); splash('리치', p); bubble(p, '리치!'); snd.fx('riichi', undefined, { vol: 0.9 }); const [x, y] = seatXY(p, 5.2); await sleep(420); beam(x, y, L.u * 9, L.u * 1.7, -Math.PI / 2 * p, 0.8); spark(x, y, 40, 320, 11); shake = 5; await sleep(sp(260)); },
  async stick(r, p) { sticks[p] = performance.now(); const [x] = seatXY(p, 3); snd.play('stick', undefined, { vol: 0.8, pan: pan(x), delay: 0.27 }); board(); await sleep(sp(330)); },
  async call(r, p, kind, m) { board(); const t = { pon: '퐁', chi: '치', kan: '깡' }[kind]; splash(t, p); bubble(p, t + '!'); const [x, y] = seatXY(p, 5); snd.fx('call', kind, { pan: pan(x) }); lastDiscard = -1; sync({ dur: 240, arc: 0.6 }); m.tiles.forEach((_, i) => snd.clack(0.75, pan(x), 0.2 + i * 0.045)); await sleep(240); ring(x, y, L.u * 4); spark(x, y, 14, 180); shake = kind === 'kan' ? 6 : 2.5; if (p === 0) info(); await sleep(sp(330)); },
  async dora(r) { sync({ dur: 260 }); const e = E[r.doraInd[r.doraN - 1]]; e.flash = 1.2; ring(e.x, e.y, L.u * 1.8); snd.fx('dora'); await sleep(sp(420)); },
  async result(r, res, before, end) {
    hintId = -1; info(); act([]); pend = null; r.shown = before.slice(); await sleep(sp(250));
    if (res.type === 'win') for (const w of res.wins) { await winShow(r, w); await panel(r, res, w, before, w === res.wins[res.wins.length - 1], end); }
    else {
      snd.fx('draw'); splash(res.reason, null, 'soft'); (res.type === 'abort' ? (res.p != null ? [res.p] : []) : res.tenpai).forEach(p => { r.pl[p].open = true; snd.clack(0.5, pan(seatXY(p, 8)[0]), 0.35 + p * 0.09); });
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
function celebrate(k) { const n = [70, 170, 340][k]; spark(L.cx, L.cy, RM ? n / 6 : n, [330, 520, 760][k], [10, 13, 17][k]); ring(L.cx, L.cy, L.u * [6, 9, 13][k], 0.8); if (k) for (let i = 0; i < 6; i++) beam(L.cx, L.cy, Math.max(W, H) * 0.7, L.u * [0, 0.8, 1.4][k], i * Math.PI / 6 + 0.2, 1.1 + k * 0.3); shake = [4, 10, 18][k]; }
async function winShow(r, w) {
  const Q = r.pl[w.p], ts = w.from == null, k = w.ev.yakuman || w.ev.han >= 13 ? 2 : w.ev.base >= 2000 ? 1 : 0, [x, y] = seatXY(w.p, 6.6); r.cur = w.p; board();
  splash(ts ? '쯔모' : '론', w.p, 'big'); bubble(w.p, ts ? '쯔모!' : '론!'); const e = E[w.tile];
  if (!ts && !Q.hand.includes(w.tile)) { for (const P of r.pl) { P.river.forEach(d => { if (d.id === w.tile) d.taken = true; }); if (P.robbed === w.tile) P.robbed = null; } Q.hand = Q.hand.concat(w.tile); Q.drawn = w.tile; }
  sync({ dur: 260, over: { [w.tile]: { dur: 300, arc: 1.8 } } }); await sleep(ts ? 120 : 300); snd.play('slam', undefined, { pan: pan(x) }); snd.clack(1, pan(x)); ring(e.x, e.y, L.u * 5, 0.6); spark(e.x, e.y, 34, 340, 11); shake = 9; e.flash = 1.6;
  await sleep(sp(560)); Q.open = true; sync({ dur: 240 }); for (let i = 0; i < 6; i++) snd.clack(0.4, pan(x), i * 0.03); await sleep(330);
  // 화료한 손이 왼쪽부터 자기 소리로 노래한다
  const run = Q.hand.filter(i => i !== w.tile).sort((a, b) => a - b).concat(w.tile), st0 = 105 * Math.max(0.7, cfg.speed);
  for (let i = 0; i < run.length; i++) { const q = E[run[i]]; q.flash = 1.3; q.hop = q.w * 0.9; snd.tile(q.id, 0.62, pan(q.x)); snd.tick(0.3, pan(q.x)); spark(q.x, q.y, 3, 70, 7); await sleep(st0); }
  await sleep(160); w.p === 0 || k ? snd.fx('win', k) : snd.fx('win', 0, { vol: 0.75 }); const hit = [530, 640, 870][k]; if (k) st.mood = 0.55; await sleep(hit); st.mood = 1; celebrate(k); if (k) splash(w.ev.rank, null, 'big'); await sleep(k ? 1250 : 500);
}
function panel(r, res, w, before, lastOne, end) {
  const R = $('res'), dl = w && !lastOne ? w.pay : res.deltas; let h = '';
  if (w) {
    const Q = r.pl[w.p], ev = w.ev, cl = Q.hand.filter(i => i !== w.tile).sort((a, b) => a - b);
    h = `<h2>${WHO[w.p].name} ${w.from == null ? '쯔모' : '론'}</h2><div>${w.from == null ? '스스로 뽑아 화료' : WHO[w.from].name + '의 패로 화료'}</div><div class="hand">${cl.map(i => img(i)).join('')}<i></i>${img(w.tile)}${Q.melds.map(m => '<i></i>' + m.tiles.map((t, i) => img(m.type === 'ankan' && (i === 0 || i === 3) ? -1 : t)).join('')).join('')}</div>
    <div class="ds"><div>도라 표시 ${res.dora.map(i => img(i)).join('')}</div>${w.ura.length ? `<div>뒷도라 표시 ${w.ura.map(i => img(i)).join('')}</div>` : ''}</div>
    <ul class="yk">${ev.yaku.map((y, i) => `<li style="animation-delay:${i * 110}ms"><b>${y[0]}</b><span>${ev.yakuman ? '역만' : y[1] + '판'}</span></li>`).join('')}</ul>
    <div class="pt"><small>${ev.yakuman ? '' : `${ev.han}판 ${ev.fu}부 `}${ev.rank}</small>${w.points.toLocaleString()}점</div>`;
    ev.yaku.forEach((_, i) => snd.play('count', undefined, { delay: i * 0.11, rate: 1 + i * 0.06 }));
  } else h = `<h2>${res.reason}</h2><div>${res.type === 'abort' ? '이번 국은 무효로 하고 본장을 쌓아 다시 시작합니다.' : res.nagashi.length ? res.nagashi.map(p => WHO[p].name).join(', ') + ' 유국만관' : res.tenpai.length ? '텐파이: ' + res.tenpai.map(p => WHO[p].name).join(', ') : '아무도 텐파이하지 못했습니다.'}</div>`;
  h += `<div class="sco">${[0, 1, 2, 3].map(p => `<div>${WHO[p].svg}<b>${WHO[p].name}</b><span data-p="${p}">${before[p].toLocaleString()}</span><span class="${dl[p] > 0 ? 'up' : 'dn'}">${dl[p] ? (dl[p] > 0 ? '+' : '') + dl[p].toLocaleString() : ''}</span></div>`).join('')}</div><div class="foot"><button type="button" class="main" id="rN">${!lastOne ? '다음 화료' : end ? '최종 결과' : '다음 국'}</button></div>`;
  R.innerHTML = h; R.hidden = false; R.scrollTop = 0;
  const g0 = gen, t0 = performance.now() + (w ? w.ev.yaku.length * 110 + 200 : 250); let lt = 0;
  (function roll(t) { if (R.hidden || g0 !== gen) return; const k = Math.min(1, Math.max(0, (t - t0) / 700)); R.querySelectorAll('[data-p]').forEach(s => { const p = +s.dataset.p; s.textContent = (Math.round((before[p] + dl[p] * eOut(k)) / 100) * 100).toLocaleString(); }); if (k > 0 && k < 1 && t - lt > 55) { lt = t; snd.play('count', undefined, { vol: 0.4, rate: 0.9 + k * 0.5 }); } if (k < 1) requestAnimationFrame(roll); })(performance.now());
  r.shown = before.map((v, p) => v + dl[p]); board(); $('rN').focus({ preventScroll: true });
  return new Promise(ok => { $('rN').onclick = () => { snd.fx('button'); R.hidden = true; for (let p = 0; p < 4; p++) before[p] += w && !lastOne ? dl[p] : 0; if (w && !lastOne) dl.forEach((v, p) => { res.deltas[p] -= v; }); r.pl.forEach(P => { P.open = false; }); ok(); }; });
}

/* ---------- 사람의 차례 ---------- */
let pend = null, hintId = -1;
function act(list) { $('act').innerHTML = ''; list.forEach(([html, fn, hot]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; if (hot) b.className = 'hot'; b.onclick = () => { snd.unlock(); snd.fx('button'); fn(); }; $('act').append(b); }); }
function done(v) { const p = pend; if (!p) return; pend = null; hintId = -1; sel = -1; act([]); p.ok(v); }
function info() { // 텐파이면 대기패와 남은 장수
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
      const normal = () => { pend = { ok, o, mode: 'turn', only: o.discards }; if (o.discards.length === P.hand.length) pend.only = null; const l = [];
        if (o.kyuushu) l.push(['구종구패', () => done({ a: 'kyuushu' })]); o.kan.forEach(k => l.push(['깡 ' + img(k.t * 4 + 1), () => done({ a: 'kan', t: k.t })]));
        if (o.riichi.length) l.push(['리치', () => { pend = { ok, o, mode: 'riichi', only: o.riichi }; sel = -1; act([['취소', normal]]); info(); }, 1]); if (o.tsumo) l.push(['쯔모', () => done({ a: 'tsumo' }), 1]); act(l); info(); };
      normal(); if (cfg.hint && !P.riichi) hintId = chooseDiscard(r, 0, o.discards, { guard: 1 }).id; say('내 차례' + (o.drawn != null ? ', ' + Faces.NAMES[o.drawn >> 2] + ' 뽑음' : ''));
    });
  },
  react(r, p, o) {
    if (o.ron && autoWin) return Promise.resolve({ a: 'ron' }); if (!o.ron && noCall) return Promise.resolve({ a: 'pass' });
    return new Promise(ok => {
      pend = { ok, o, mode: 'react', only: null }; const l = [['패스', () => done({ a: 'pass' })]], set = ids => ids.concat(o.tile).sort((a, b) => a - b).map(i => img(i)).join('');
      o.chi.forEach(ids => l.push([`치 ${set(ids)}`, () => done({ a: 'chi', ids })])); o.pon.forEach(ids => l.push([o.pon.length > 1 ? `퐁 ${set(ids)}` : '퐁', () => done({ a: 'pon', ids })])); if (o.kan) l.push(['깡', () => done({ a: 'kan' })]); if (o.ron) l.push(['론', () => done({ a: 'ron' }), 1]);
      act(l); snd.play('hover', undefined, { vol: 1 }); E[o.tile].flash = 1;
    });
  }
};
function throwTile(id) { if (!pend || pend.mode === 'react') return; const l = pend.mode === 'riichi' ? pend.o.riichi : pend.o.discards; if (!l.includes(id)) return; done({ a: pend.mode === 'riichi' ? 'riichi' : 'discard', id }); }
const handAt = (x, y) => { if (!round || mode !== 'game') return -1; for (const id of round.pl[0].hand) { const e = E[id]; if (e.z === 3 && Math.abs(x - e.x) < e.w * 1.02 && y > e.y - e.w * 1.36 - e.hop - 2 && y < e.y + e.w * 1.65) return id; } return -1; };
const setHov = id => { if (id === hov) return; hov = id; if (id >= 0) snd.play('hover', undefined, { vol: 0.7, wet: 0, rate: 0.95 + (id >> 2) * 0.006 }); $('cv').style.cursor = id >= 0 ? 'pointer' : ''; info(); };
const cv = $('cv');
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; const now = performance.now(), dt = Math.max(8, now - ptr.t) / 1000; if (e.target === cv && ptr.x > -900 && dt < 0.2) { ptr.vx = ptr.vx * 0.5 + (mx - ptr.x) / dt * 0.5; ptr.vy = ptr.vy * 0.5 + (my - ptr.y) / dt * 0.5; } ptr.x = e.target === cv ? mx : -999; ptr.y = my; ptr.t = now; if (e.pointerType === 'mouse') setHov(e.target === cv ? handAt(mx, my) : -1); });
cv.addEventListener('pointerdown', e => {
  snd.unlock(); mx = e.clientX; my = e.clientY; const id = handAt(mx, my);
  if (mode === 'title') { let b = null; for (const o of E) if (o.vis && Math.hypot(o.x - mx, o.y - my) < o.w * 1.25) b = o; if (b) { b.flip = 1; b.flash = 1; snd.clack(0.7, pan(b.x)); snd.tile(b.id, 0.85, pan(b.x), 0.01); ring(b.x, b.y, b.w * 4); spark(b.x, b.y, 10, 120); } return; }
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
let autoWin = false, noCall = false, game = null;
$('aWin').onclick = () => { autoWin = !autoWin; $('aWin').setAttribute('aria-pressed', autoWin); snd.fx('button'); }; $('aCall').onclick = () => { noCall = !noCall; $('aCall').setAttribute('aria-pressed', noCall); snd.fx('button'); };
const never = new Promise(() => {}), guard = (o, g) => new Proxy(o, { get: (t, k) => typeof t[k] !== 'function' ? t[k] : async (...a) => { if (g !== gen) return never; const v = await t[k](...a); return g === gen ? v : never; } });
function slow(ai) { return { async turn(r, p, o) { const t = performance.now(), v = await ai.turn(r, p, o); await sleep(Math.max(0, sp(r.pl[p].riichi ? 260 : 330 + Math.random() * 420) - (performance.now() - t))); return v; }, react: (r, p, o) => ai.react(r, p, o) }; }
function start(length, saved, opt = {}) {
  const g = ++gen; snd.unlock(); pend = null; act([]); $('res').hidden = true; mode = 'game'; body.classList.remove('title'); phys = null; round = null; view.shuffled = false; layout();
  game = new Game({ length, saved, view: guard(view, g), agents: [guard(human, g), ...WHO.slice(1).map(w => guard(slow(new AI(w.style)), g))], ...opt }); game.run().catch(e => { if (g === gen) { console.error(e); splash('오류가 났습니다', null, 'soft'); } });
}
function home() { gen++; snd.fx('button'); pend = null; act([]); round = null; $('res').hidden = true; mode = 'title'; body.className = 'title'; sticks = []; const s = load('jagae.save', null), b = $('goOn'); b.hidden = !s; if (s) b.textContent = `이어하기 (${Riichi.WIND[((s.kyoku / 4) | 0) % 4]} ${s.kyoku % 4 + 1}국부터)`; layout(); }
$('go4').onclick = () => { start(4); snd.fx('button'); }; $('go8').onclick = () => { start(8); snd.fx('button'); }; $('goOn').onclick = () => { const s = load('jagae.save', null); if (s) start(s.length, s); }; $('bHome').onclick = home;
for (const [b, d] of [['bSet', 'dSet'], ['bBook', 'dBook'], ['bGuide', 'dGuide']]) $(b).onclick = () => { snd.unlock(); snd.fx('button'); if (d === 'dBook') $('book').innerHTML = Faces.NAMES.map((n, i) => `<button type="button" data-t="${i}">${img(i * 4 + 1)}</button>`).join(''); $(d).showModal(); };
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => { snd.fx('button'); d.close(); }; });
$('book').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; snd.unlock(); snd.clack(0.6); snd.tile(b.dataset.t * 4 + 1, 1, 0, 0.012); };
function settings() {
  const pick = (k, t, o) => `<div class="o" role="group" aria-label="${t}">${t}<div>${o.map(([v, n]) => `<button type="button" data-k="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[k] === v}">${n}</button>`).join('')}</div></div>`, vol = (k, t) => `<label class="o">${t}<input type="range" id="v-${k}" data-k="${k}" min="0" max="100" value="${cfg[k]}"><output>${cfg[k]}</output></label>`;
  $('setBody').innerHTML = pick('theme', '그래픽', Object.entries(THEMES).map(([k, v]) => [k, v.name])) + pick('mat', '패 부딪히는 소리', [[0, '전통 패'], [1, '옥돌'], [2, '대나무와 뼈']]) + pick('set', '패 고유음', [[0, '국악기'], [1, '오르골']]) + vol('hit', '부딪힘') + vol('tone', '고유음') + vol('music', '배경음')
    + pick('mute', '소리', [[false, '켜기'], [true, '끄기']]) + pick('speed', '진행 속도', [[1, '보통'], [0.5, '빠르게']]) + pick('help', '패에 숫자 표시', [[false, '끄기'], [true, '켜기']]) + pick('hint', '버릴 패 추천', [[false, '끄기'], [true, '켜기']]);
}
$('setBody').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k; cfg[k] = JSON.parse(b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(k); if (k === 'set') [0, 11, 22, 32].forEach((t, i) => snd.tile(t * 4 + 1, 0.8, 0, i * 0.25)); else [0, 0.13, 0.3].forEach(d => snd.clack(0.8, 0, d)); };
$('setBody').oninput = e => { const k = e.target.dataset.k; if (!k) return; cfg[k] = +e.target.value; e.target.nextElementSibling.value = cfg[k]; apply(k); }; $('setBody').onchange = e => { if (e.target.dataset.k === 'tone') snd.tile(41, 1); else if (e.target.dataset.k === 'hit') snd.clack(1); };
function apply(k) { st.theme = THEMES[cfg.theme] || THEMES.nacre; body.dataset.theme = cfg.theme; snd.apply(); if (!k || k === 'help') st.setAtlas(Faces.atlas(cfg.help)); store('jagae.cfg', cfg); }
const YAKU = [['리치', '1판', '울지 않고 텐파이를 선언'], ['일발', '1판', '리치 뒤 한 바퀴 안에 화료'], ['멘젠쯔모', '1판', '울지 않고 스스로 뽑아 화료'], ['핑후', '1판', '슌쯔 4개, 역패 아닌 머리, 양면 대기'], ['탕야오', '1판', '2부터 8까지만 사용'], ['역패', '1판', '백·발·중, 자풍, 장풍의 커쯔'], ['이페코', '1판', '같은 슌쯔 2개 (울면 무효)'], ['해저·하저·영상·창깡', '1판', '마지막 패, 깡 보충패, 가깡 패로 화료'],
  ['삼색동순', '2판 (울면 1)', '세 무늬의 같은 숫자 슌쯔'], ['일기통관', '2판 (울면 1)', '한 무늬 123 456 789'], ['찬타', '2판 (울면 1)', '모든 몸통에 1·9나 자패'], ['치또이쯔', '2판', '서로 다른 또이쯔 7개'], ['또이또이', '2판', '커쯔 4개'], ['산안커', '2판', '울지 않은 커쯔 3개'], ['삼색동각', '2판', '세 무늬의 같은 숫자 커쯔'], ['산깡쯔·소삼원·혼노두', '2판', '깡 3개 / 삼원패 둘과 머리 / 1·9와 자패만'],
  ['혼일색', '3판 (울면 2)', '한 무늬와 자패'], ['준찬타', '3판 (울면 2)', '모든 몸통에 1·9'], ['량페코', '3판', '이페코 2개'], ['청일색', '6판 (울면 5)', '한 무늬만'], ['역만', '', '국사무쌍, 스안커, 대삼원, 소사희, 대사희, 자일색, 녹일색, 청노두, 구련보등, 스깡쯔, 천화, 지화']];
$('guide').innerHTML = `<p>패 14장으로 <b>몸통 4개와 머리 1개</b>를 만들면 화료입니다. 몸통은 이어지는 숫자 셋(슌쯔)이나 같은 패 셋(커쯔)이고, 역이 하나 이상 있어야 합니다.</p><h3>조작</h3><p>마우스는 패를 한 번 눌러 버립니다. 터치는 한 번 눌러 고르고 한 번 더 눌러 버립니다. 키보드는 좌우 화살표로 고르고 Enter로 버리며, Esc는 패스입니다.</p><h3>이 게임의 규칙</h3><p>25,000점으로 시작해 30,000점을 기준으로 정산합니다. 적도라는 무늬마다 1장이고, 울어도 탕야오가 됩니다. 한 패에 여러 명이 론할 수 있습니다. 점수가 0점 아래로 내려가면 바로 끝나고, 마지막 국까지 30,000점을 넘은 사람이 없으면 연장합니다. 순위 점수는 +20, +10, -10, -20이며 1위가 20을 더 받습니다. 책임지불은 적용하지 않습니다.</p><h3>역</h3><table>${YAKU.map(y => `<tr><td>${y[0]}</td><td>${y[1]}</td><td>${y[2]}</td></tr>`).join('')}</table>`;
settings(); mx = innerWidth * 0.3; my = innerHeight * 0.2; st.light = [mx, my];
document.fonts.load('100px "Yuji Syuku"', '萬發').finally(() => { apply(); home(); let q; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(layout, 80); }); requestAnimationFrame(frame); });
window.jagae = { start, cfg, E, get round() { return round; }, get pend() { return pend; }, done, act: () => [...$('act').children] };
}
