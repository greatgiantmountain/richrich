/* 리치마작 규칙 엔진. 화면과 소리를 모른다. 브라우저와 Node에서 모두 돈다.
   패 id 0..135, 종류 = id>>2. 0-8 만, 9-17 통, 18-26 삭, 27-30 동남서북, 31 백 32 발 33 중 */
(function (root) {
'use strict';
const tt = id => id >> 2;
const isRed = id => id === 16 || id === 52 || id === 88;
const isHonor = t => t >= 27;
const isYao = t => t >= 27 || t % 9 === 0 || t % 9 === 8;
const nextDora = t => t < 27 ? (t % 9 === 8 ? t - 8 : t + 1) : t < 31 ? (t === 30 ? 27 : t + 1) : (t === 33 ? 31 : t + 1);
const countOf = ids => { const c = new Array(34).fill(0); for (const i of ids) c[i >> 2]++; return c; };
const byTile = (a, b) => a - b;

/* ---------- 샹텐: 무늬마다 "몸통 m개와 머리 p개까지 필요한 장수"를 구해 합친다 ---------- */
const suitMemo = new Map();
const INF = 99;
function suitTable(c, off, len) {
  let key = len;
  for (let i = 0; i < len; i++) key = key * 5 + c[off + i];
  let r = suitMemo.get(key);
  if (r) return r;
  // 상태: a = 두 칸 전 시작한 슌쯔, b = 한 칸 전 시작한 슌쯔, m, p
  let cur = new Map([[0, 0]]);
  const enc = (a, b, m, p) => ((a * 5 + b) * 5 + m) * 2 + p;
  for (let i = 0; i < len; i++) {
    const nx = new Map(), have = c[off + i];
    for (const [k, cost] of cur) {
      const p = k & 1, k2 = k >> 1, m = k2 % 5, b = ((k2 / 5) | 0) % 5, a = (k2 / 25) | 0;
      const maxR = len === 9 && i < 7 ? 4 - m : 0;
      for (let s = 0; s <= maxR; s++) for (let t = 0; t <= 1; t++) for (let q = 0; q <= 1 - p; q++) {
        const need = a + b + s + 3 * t + 2 * q;
        if (need > 4 || m + s + t > 4) continue;
        const e = enc(b, s, m + s + t, p + q), v = cost + Math.max(0, need - have);
        const o = nx.get(e);
        if (o === undefined || v < o) nx.set(e, v);
      }
    }
    cur = nx;
  }
  r = new Array(10).fill(INF);
  for (const [k, v] of cur) {
    const p = k & 1, k2 = k >> 1;
    if (k2 >= 5) continue; // 끝나지 않은 슌쯔
    if (v < r[p * 5 + k2]) r[p * 5 + k2] = v;
  }
  suitMemo.set(key, r);
  return r;
}
function normalShanten(c, melds) {
  const need = 4 - melds;
  let acc = null;
  for (let s = 0; s < 4; s++) {
    const t = suitTable(c, s * 9, s < 3 ? 9 : 7);
    if (!acc) { acc = t; continue; }
    const n = new Array(10).fill(INF);
    for (let m = 0; m <= need; m++) for (let x = 0; x <= m; x++) {
      n[m] = Math.min(n[m], acc[x] + t[m - x]);
      n[5 + m] = Math.min(n[5 + m], acc[5 + x] + t[m - x], acc[x] + t[5 + m - x]);
    }
    acc = n;
  }
  return acc[5 + need] - 1;
}
function chiitoiShanten(c) {
  let p = 0, k = 0;
  for (let i = 0; i < 34; i++) { if (c[i]) k++; if (c[i] >= 2) p++; }
  return 6 - p + Math.max(0, 7 - k);
}
function kokushiShanten(c) {
  let k = 0, p = 0;
  for (let i = 0; i < 34; i++) if (isYao(i) && c[i]) { k++; if (c[i] >= 2) p = 1; }
  return 13 - k - p;
}
function shanten(c, melds) {
  const n = normalShanten(c, melds);
  return melds ? n : Math.min(n, chiitoiShanten(c), kokushiShanten(c));
}
/* 13장(또는 10, 7...)의 대기패 종류 */
function waits(c, melds) {
  const w = [];
  if (shanten(c, melds) !== 0) return w;
  for (let t = 0; t < 34; t++) if (c[t] < 4) { c[t]++; if (shanten(c, melds) === -1) w.push(t); c[t]--; }
  return w;
}

/* ---------- 화료 분해와 점수 ---------- */
function decompose(c, sets) {
  const out = [];
  const go = (i, acc, left, pair) => {
    while (i < 34 && !c[i]) i++;
    if (i === 34) { if (!left) out.push({ pair, sets: acc.slice() }); return; }
    if (!left) return;
    if (c[i] >= 3) { c[i] -= 3; acc.push({ k: 't', t: i }); go(i, acc, left - 1, pair); acc.pop(); c[i] += 3; }
    if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; acc.push({ k: 's', t: i }); go(i, acc, left - 1, pair); acc.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
  };
  for (let p = 0; p < 34; p++) if (c[p] >= 2) { c[p] -= 2; go(0, [], sets, p); c[p] += 2; }
  return out;
}
const GREEN = new Set([19, 20, 21, 23, 25, 32]);
const WIND = ['동', '남', '서', '북'];

function evaluate(x) {
  // x: closed(ids, 화료패 포함), melds, win, tsumo, riichi, ippatsu, rinshan, chankan, last, first, seat, round(풍 종류), dora[], ura[]
  const c = countOf(x.closed), wt = tt(x.win), open = x.melds.some(m => m.type !== 'ankan'), men = !open;
  const all = x.closed.concat(...x.melds.map(m => m.tiles)), ac = countOf(all);
  const base = [];
  if (x.riichi === 2) base.push(['더블 리치', 2]); else if (x.riichi) base.push(['리치', 1]);
  if (x.ippatsu) base.push(['일발', 1]);
  if (x.tsumo && men) base.push(['멘젠쯔모', 1]);
  if (x.rinshan) base.push(['영상개화', 1]);
  if (x.chankan) base.push(['창깡', 1]);
  if (x.last && x.tsumo && !x.rinshan) base.push(['해저로월', 1]);
  if (x.last && !x.tsumo) base.push(['하저로어', 1]);
  const types = []; for (let i = 0; i < 34; i++) if (ac[i]) types.push(i);
  const suits = new Set(types.filter(t => t < 27).map(t => (t / 9) | 0)), hasH = types.some(isHonor);
  const common = [];
  if (types.every(t => !isYao(t))) common.push(['탕야오', 1]);
  if (suits.size === 1) common.push(hasH ? ['혼일색', men ? 3 : 2] : ['청일색', men ? 6 : 5]);
  const honro = types.every(isYao);
  const ym0 = [];
  if (x.first) ym0.push([x.seat === 27 ? '천화' : '지화', 1]);
  if (!suits.size) ym0.push(['자일색', 1]);
  if (types.every(t => GREEN.has(t))) ym0.push(['녹일색', 1]);
  const cand = [];
  const add = (yaku, fu, ym, det) => cand.push({ yaku, fu, ym, det });

  if (!x.melds.length && kokushiShanten(c) === -1) add([], 0, [['국사무쌍', 1]].concat(ym0.filter(y => y[0].endsWith('화'))));
  if (!x.melds.length && chiitoiShanten(c) === -1) {
    const y = base.concat(common, [['치또이쯔', 2]]); if (honro) y.push(['혼노두', 2]);
    add(y, 25, ym0.slice(), [['치또이쯔', 25]]);
  }
  const meldSets = x.melds.map(m => m.type === 'chi' ? { k: 's', t: Math.min(...m.tiles.map(tt)), open: true }
    : { k: 't', t: tt(m.tiles[0]), open: m.type !== 'ankan', kan: m.type !== 'pon' });
  for (const d of decompose(c, 4 - x.melds.length)) {
    // 화료패가 들어간 자리마다 따로 계산해 가장 높은 것을 고른다
    const places = [];
    if (d.pair === wt) places.push(-1);
    d.sets.forEach((s, i) => { if (s.k === 't' ? s.t === wt : wt < 27 && wt >= s.t && wt <= s.t + 2) places.push(i); });
    for (const pl of places) {
      const sets = d.sets.map((s, i) => ({ ...s, open: false, ron: i === pl && !x.tsumo })).concat(meldSets);
      const runs = sets.filter(s => s.k === 's'), trips = sets.filter(s => s.k === 't');
      let wait = 'ryan';
      if (pl === -1) wait = 'tan';
      else if (sets[pl].k === 't') wait = 'shan';
      else { const o = wt - sets[pl].t, n = sets[pl].t % 9; if (o === 1) wait = 'kan'; else if ((o === 2 && n === 0) || (o === 0 && n === 6)) wait = 'pen'; }
      const yp = t => (t >= 31 ? 2 : 0) + (t === x.seat ? 2 : 0) + (t === x.round ? 2 : 0);
      const pinfu = men && runs.length === 4 && wait === 'ryan' && !yp(d.pair);
      let fu = 20; const det = [['기본', 20]], plus = (n, f) => { if (f) { fu += f; det.push([n, f]); } }; // det: 부가 어떻게 붙었는지
      for (const s of trips) { let f = 2; if (!s.open && !s.ron) f *= 2; if (isYao(s.t)) f *= 2; if (s.kan) f *= 4; plus((s.open || s.ron ? '밍' : '안') + (s.kan ? '깡' : '커') + (isYao(s.t) ? ' (1·9·글자패)' : ''), f); }
      plus('역패 머리', yp(d.pair));
      if (wait === 'tan' || wait === 'kan' || wait === 'pen') plus({ tan: '단기', kan: '간짱', pen: '변짱' }[wait] + ' 대기', 2);
      if (x.tsumo && !pinfu) plus('쯔모', 2);
      if (!x.tsumo && men) plus('멘젠 론', 10);
      if (!x.tsumo && open && fu === 20) plus('울고 론', 10);
      fu = Math.ceil(fu / 10) * 10;
      const y = base.concat(common);
      if (pinfu) y.push(['핑후', 1]);
      if (men) {
        const m = {}; runs.forEach(s => m[s.t] = (m[s.t] || 0) + 1);
        const p = Object.values(m).reduce((a, v) => a + (v >> 1), 0);
        if (p === 2) y.push(['량페코', 3]); else if (p === 1) y.push(['이페코', 1]);
      }
      const T = t => trips.some(s => s.t === t);
      if (T(31)) y.push(['역패 백', 1]); if (T(32)) y.push(['역패 발', 1]); if (T(33)) y.push(['역패 중', 1]);
      if (T(x.round)) y.push(['장풍 ' + WIND[x.round - 27], 1]);
      if (T(x.seat)) y.push(['자풍 ' + WIND[x.seat - 27], 1]);
      for (let i = 0; i < 7; i++) if ([0, 9, 18].every(o => runs.some(s => s.t === o + i))) { y.push(['삼색동순', men ? 2 : 1]); break; }
      for (let i = 0; i < 9; i++) if ([0, 9, 18].every(o => T(o + i))) { y.push(['삼색동각', 2]); break; }
      for (const o of [0, 9, 18]) if ([0, 3, 6].every(i => runs.some(s => s.t === o + i))) { y.push(['일기통관', men ? 2 : 1]); break; }
      if (runs.length && isYao(d.pair) && sets.every(s => s.k === 't' ? isYao(s.t) : s.t % 9 === 0 || s.t % 9 === 6))
        y.push(hasH ? ['찬타', men ? 2 : 1] : ['준찬타', men ? 3 : 2]);
      if (trips.length === 4) y.push(['또이또이', 2]);
      const ank = trips.filter(s => !s.open && !s.ron).length, kans = trips.filter(s => s.kan).length;
      if (ank === 3) y.push(['산안커', 2]);
      if (kans === 3) y.push(['산깡쯔', 2]);
      const dr = trips.filter(s => s.t >= 31).length, wi = trips.filter(s => s.t >= 27 && s.t < 31).length;
      if (dr === 2 && d.pair >= 31) y.push(['소삼원', 2]);
      if (honro) y.push(['혼노두', 2]);
      const ym = ym0.slice();
      if (ank === 4) ym.push(['스안커', 1]);
      if (dr === 3) ym.push(['대삼원', 1]);
      if (wi === 4) ym.push(['대사희', 1]); else if (wi === 3 && d.pair >= 27 && d.pair < 31) ym.push(['소사희', 1]);
      if (honro && !hasH) ym.push(['청노두', 1]);
      if (kans === 4) ym.push(['스깡쯔', 1]);
      if (men && !x.melds.length && suits.size === 1 && !hasH) {
        const o = [...suits][0] * 9;
        if ([3, 1, 1, 1, 1, 1, 1, 1, 3].every((n, i) => c[o + i] >= n)) ym.push(['구련보등', 1]);
      }
      add(y, fu, ym, det);
    }
  }
  let best = null;
  for (const k of cand) {
    let r;
    if (k.ym.length) r = { yaku: k.ym.map(y => [y[0], 13]), yakuman: k.ym.length, han: 13 * k.ym.length, fu: 0, base: 8000 * k.ym.length };
    else {
      if (!k.yaku.length) continue;
      const y = k.yaku.slice();
      const n = l => (l || []).reduce((a, t) => a + ac[t], 0);
      const d = n(x.dora), u = x.riichi ? n(x.ura) : 0, a = x.red ?? all.filter(isRed).length;
      if (d) y.push(['도라', d]); if (a) y.push(['적도라', a]); if (u) y.push(['뒷도라', u]);
      const han = y.reduce((s, v) => s + v[1], 0);
      r = { yaku: y, yakuman: 0, han, fu: k.fu, det: k.det, base: limitBase(han, k.fu) };
    }
    if (!best || r.base > best.base || (r.base === best.base && (r.han > best.han || (r.han === best.han && r.fu > best.fu)))) best = r;
  }
  if (best) best.rank = best.yakuman ? (best.yakuman > 1 ? best.yakuman + '배 역만' : '역만') : best.han >= 13 ? '헤아림 역만' : best.han >= 11 ? '삼배만' : best.han >= 8 ? '배만' : best.han >= 6 ? '하네만' : best.base >= 2000 ? '만관' : '';
  return best;
}
function limitBase(han, fu) {
  if (han >= 13) return 8000; if (han >= 11) return 6000; if (han >= 8) return 4000; if (han >= 6) return 3000; if (han >= 5) return 2000;
  return Math.min(2000, fu * 2 ** (2 + han));
}
const up = n => Math.ceil(n / 100) * 100;
function payments(base, p, from, dealer, honba) {
  const d = [0, 0, 0, 0];
  if (from == null) {
    for (let q = 0; q < 4; q++) if (q !== p) { const v = up(base * (p === dealer || q === dealer ? 2 : 1)) + 100 * honba; d[q] -= v; d[p] += v; }
  } else { const v = up(base * (p === dealer ? 6 : 4)) + 300 * honba; d[from] -= v; d[p] += v; }
  return d;
}

/* ---------- 한 국 ---------- */
class Round {
  constructor(g) {
    Object.assign(this, { g, dealer: g.kyoku % 4, wind: 27 + ((g.kyoku / 4) | 0) % 4, honba: g.honba });
    const w = Array.from({ length: 136 }, (_, i) => i);
    for (let i = 135; i > 0; i--) { const j = (g.rng() * (i + 1)) | 0; [w[i], w[j]] = [w[j], w[i]]; }
    this.wall = g.nextWall || w; g.nextWall = null;
    this.live = this.wall.slice(0, 122); this.dead = this.wall.slice(122); // dead: 0-3 영상패, 4.. 도라(4,6,8,10,12) 뒷도라(5,7,9,11,13)
    this.breakAt = (g.rng() * 68) | 0;
    this.pos = 0; this.rinshan = 0; this.kans = 0; this.doraN = 1; this.pendingDora = 0;
    this.pl = [0, 1, 2, 3].map(() => ({ hand: [], melds: [], river: [], riichi: 0, ippatsu: false, tempF: false, riichiF: false, safe: new Set(), drawn: null, turns: 0, riichiAt: -1 }));
    this.calls = 0; this.over = false; this.cur = this.dealer;
  }
  get left() { return this.live.length - this.pos; }
  seatWind(p) { return 27 + (p - this.dealer + 4) % 4; }
  get doraInd() { return this.dead.filter((_, i) => i >= 4 && i % 2 === 0).slice(0, this.doraN); }
  get uraInd() { return this.dead.filter((_, i) => i >= 5 && i % 2 === 1).slice(0, this.doraN); }
  doraTypes() { return this.doraInd.map(i => nextDora(tt(i))); }
  isMen(p) { return this.pl[p].melds.every(m => m.type === 'ankan'); }
  waitsOf(p) { const P = this.pl[p]; return waits(countOf(P.hand), P.melds.length); }
  furiten(p, w) { const P = this.pl[p]; return P.tempF || P.riichiF || w.some(t => P.river.some(r => tt(r.id) === t)); }
  score(p, win, tsumo, ex = {}) {
    const P = this.pl[p];
    return evaluate({
      closed: tsumo ? P.hand : P.hand.concat(win), melds: P.melds, win, tsumo, riichi: P.riichi, ippatsu: P.ippatsu, rinshan: tsumo && ex.rinshan, chankan: ex.chankan,
      last: this.left === 0 && !ex.chankan, first: tsumo && P.turns === 0 && this.calls === 0,
      seat: this.seatWind(p), round: this.wind, dora: this.doraTypes(), ura: this.uraInd.map(i => nextDora(tt(i)))
    });
  }
  async play() {
    const { g } = this, v = g.view;
    await v.start(this);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
      const p = (this.dealer + i) % 4;
      for (let j = 0; j < (k < 3 ? 4 : 1); j++) this.pl[p].hand.push(this.live[this.pos++]);
      await v.deal(this, p);
    }
    this.pl.forEach(P => P.hand.sort(byTile));
    await v.sorted(this);
    let p = this.dealer, mode = 'draw', ex = {};
    for (;;) {
      const P = this.pl[p]; this.cur = p;
      let drawn = null, ban = null;
      if (mode === 'draw' || mode === 'rinshan') {
        if (mode === 'draw' && !this.left) return this.exhaust();
        drawn = mode === 'draw' ? this.live[this.pos++] : this.dead[this.rinshan++];
        if (mode === 'rinshan') this.live.pop(); // 왕패를 14장으로 유지한다
        P.hand.push(drawn); P.drawn = drawn; ex = { rinshan: mode === 'rinshan' };
        if (!P.riichi) P.tempF = false;
        await v.draw(this, p, drawn, ex.rinshan);
      } else { ban = ex.ban; ex = {}; P.tempF = false; }
      const o = this.turnOptions(p, drawn, ban, ex);
      const a = await g.agents[p].turn(this, p, o);
      if (a.a === 'tsumo' && o.tsumo) return this.win([{ p, from: null, ev: o.tsumo, tile: drawn }]);
      if (a.a === 'kyuushu' && o.kyuushu) return this.abort('구종구패', p);
      if (a.a === 'kan') {
        const kk = o.kan.find(k => k.t === a.t);
        if (!kk) throw Error('bad kan');
        const chank = await this.selfKan(p, kk);
        if (chank) return chank;
        mode = 'rinshan'; continue;
      }
      const list = a.a === 'riichi' ? o.riichi : o.discards;
      if (!list.includes(a.id)) throw Error('bad discard ' + JSON.stringify(a));
      const res = await this.discard(p, a.id, a.a === 'riichi', drawn);
      if (res.end) return res.end;
      p = res.p; mode = res.mode; ex = res.ex || {};
    }
  }
  turnOptions(p, drawn, ban, ex) {
    const P = this.pl[p], n = P.melds.length, c = countOf(P.hand), o = { tsumo: null, riichi: [], kan: [], kyuushu: false, discards: [], drawn };
    if (drawn != null && shanten(c, n) === -1) o.tsumo = this.score(p, drawn, true, ex);
    o.discards = P.riichi ? [drawn] : P.hand.filter(i => !ban || !ban.includes(tt(i)));
    if (drawn != null) {
      if (!P.riichi && this.isMen(p) && this.g.scores[p] >= 1000 && this.left >= 4) {
        const seen = {};
        o.riichi = P.hand.filter(i => { const t = tt(i); if (!(t in seen)) { c[t]--; seen[t] = shanten(c, n) === 0 && waits(c, n).length > 0; c[t]++; } return seen[t]; });
      }
      if (this.left > 0 && this.kans < 4) {
        for (let t = 0; t < 34; t++) if (c[t] === 4) {
          if (P.riichi) {
            if (tt(drawn) !== t) continue;
            c[t]--; const w0 = waits(c, n).join(); c[t] -= 3; const w1 = waits(c, n + 1).join(); c[t] += 4;
            if (w0 !== w1) continue;
          }
          o.kan.push({ t, type: 'ankan' });
        }
        if (!P.riichi) P.melds.forEach(m => { if (m.type === 'pon' && c[tt(m.tiles[0])]) o.kan.push({ t: tt(m.tiles[0]), type: 'kakan' }); });
      }
      if (P.turns === 0 && this.calls === 0) { let k = 0; for (let t = 0; t < 34; t++) if (isYao(t) && c[t]) k++; o.kyuushu = k >= 9; }
    }
    return o;
  }
  clearIppatsu() { this.pl.forEach(P => P.ippatsu = false); }
  async selfKan(p, k) {
    const P = this.pl[p], v = this.g.view, ids = P.hand.filter(i => tt(i) === k.t);
    P.hand = P.hand.filter(i => tt(i) !== k.t).sort(byTile); P.drawn = null;
    let m;
    if (k.type === 'ankan') { m = { type: 'ankan', tiles: ids, from: p }; P.melds.push(m); }
    else { m = P.melds.find(x => x.type === 'pon' && tt(x.tiles[0]) === k.t); m.type = 'kakan'; m.tiles.push(ids[0]); m.added = ids[0]; }
    await v.call(this, p, 'kan', m);
    // 창깡 (안깡은 국사무쌍만)
    const wins = [];
    for (let i = 1; i < 4; i++) {
      const q = (p + i) % 4, w = this.waitsOf(q);
      if (!w.includes(k.t)) continue;
      if (k.type === 'ankan' && (this.pl[q].melds.length || kokushiShanten(countOf(this.pl[q].hand)) !== 0)) continue;
      const ev = this.furiten(q, w) ? null : this.score(q, ids[0], false, { chankan: true });
      const r = ev ? await this.g.agents[q].react(this, q, { tile: ids[0], from: p, ron: ev, pon: [], chi: [], kan: null }) : { a: 'pass' };
      if (r.a === 'ron') wins.push({ p: q, from: p, ev, tile: ids[0] }); else { this.pl[q].tempF = true; if (this.pl[q].riichi) this.pl[q].riichiF = true; }
    }
    if (wins.length) {
      if (k.type === 'kakan') { m.type = 'pon'; m.tiles.pop(); m.added = null; } else P.melds.pop();
      P.robbed = ids[0];
      if (k.type === 'ankan') P.hand.push(...ids.slice(1));
      return this.win(wins);
    }
    this.kans++; this.calls++; this.clearIppatsu();
    if (this.pendingDora) { this.doraN += this.pendingDora; this.pendingDora = 0; await v.dora(this); }
    if (k.type === 'ankan') { this.doraN++; await v.dora(this); } else this.pendingDora++;
    return null;
  }
  async discard(p, id, riichi, drawn) {
    const P = this.pl[p], v = this.g.view, t = tt(id);
    P.hand = P.hand.filter(i => i !== id).sort(byTile); P.drawn = null;
    P.ippatsu = false;
    if (riichi) { P.riichi = P.turns === 0 && this.calls === 0 ? 2 : 1; P.riichiAt = P.river.length; }
    P.river.push({ id, riichi, taken: false, tsumogiri: id === drawn });
    P.turns++; P.safe.add(t);
    this.pl.forEach((Q, q) => { if (q !== p && Q.riichi) Q.safe.add(t); });
    if (riichi) await v.riichi(this, p);
    await v.discard(this, p, id, riichi);
    if (this.pendingDora) { this.doraN += this.pendingDora; this.pendingDora = 0; await v.dora(this); }
    // 반응: 론 > 퐁/깡 > 치
    const opts = [], ans = [];
    for (let i = 1; i < 4; i++) {
      const q = (p + i) % 4, Q = this.pl[q], c = countOf(Q.hand), o = { tile: id, from: p, ron: null, pon: [], chi: [], kan: null, q };
      const w = this.waitsOf(q);
      if (w.includes(t)) { o.inWait = true; if (!this.furiten(q, w)) o.ron = this.score(q, id, false); }
      if (!Q.riichi && this.left > 0) {
        const same = Q.hand.filter(x => tt(x) === t);
        if (same.length >= 2) {
          const reds = same.filter(isRed), pl = same.filter(x => !isRed(x));
          if (pl.length >= 2) o.pon.push(pl.slice(0, 2));
          if (reds.length && pl.length) o.pon.push([reds[0], pl[0]]);
          o.pon = o.pon.filter(ids => Q.hand.some(x => !ids.includes(x) && tt(x) !== t));
        }
        if (same.length === 3 && this.kans < 4) o.kan = same;
        if (i === 1 && t < 27) {
          const n = t % 9;
          for (const [a, b] of [[-2, -1], [-1, 1], [1, 2]]) {
            if (n + a < 0 || n + b > 8 || !c[t + a] || !c[t + b]) continue;
            const pick = k => { const l = Q.hand.filter(x => tt(x) === k), r = l.find(isRed), q0 = l.find(x => !isRed(x)); return [q0, r].filter(x => x != null); };
            for (const x of pick(t + a)) for (const y of pick(t + b)) {
              const ids = [x, y], bn = this.kuikae(t, ids);
              if (Q.hand.some(z => !ids.includes(z) && !bn.includes(tt(z)))) o.chi.push(ids);
            }
          }
        }
      }
      opts.push(o);
    }
    const has = o => o.ron || o.pon.length || o.chi.length || o.kan;
    const lvl = a => a.a === 'ron' ? 3 : a.a === 'pon' || a.a === 'kan' ? 2 : a.a === 'chi' ? 1 : 0;
    const order = opts.slice().sort((a, b) => (this.g.agents[a.q].human ? 1 : 0) - (this.g.agents[b.q].human ? 1 : 0));
    let top = 0;
    for (const o of order) {
      if (!has(o)) { ans.push({ a: 'pass', o }); continue; }
      const can = o.ron ? 3 : o.pon.length || o.kan ? 2 : 1;
      if (this.g.agents[o.q].human && (can < top || (top === 3 && !o.ron))) { ans.push({ a: 'pass', o }); continue; }
      const r = await this.g.agents[o.q].react(this, o.q, o); r.o = o; ans.push(r); top = Math.max(top, lvl(r));
    }
    const rons = opts.map(o => ans.find(a => a.o === o)).filter(a => a.a === 'ron');
    if (rons.length) return { end: this.win(rons.map(a => ({ p: a.o.q, from: p, ev: a.o.ron, tile: id })), riichi) };
    for (const o of opts) if (o.inWait) { this.pl[o.q].tempF = true; if (this.pl[o.q].riichi) this.pl[o.q].riichiF = true; }
    if (riichi) { this.g.scores[p] -= 1000; this.g.kyotaku++; P.ippatsu = true; await v.stick(this, p); }
    if (this.pl.every(Q => Q.riichi)) return { end: this.abort('사가 리치') };
    if (this.calls === 0 && t >= 27 && t < 31 && this.pl.every(Q => Q.river.length === 1 && tt(Q.river[0].id) === t)) return { end: this.abort('사풍연타') };
    if (this.kans === 4 && !this.pl.some(Q => Q.melds.filter(m => m.type !== 'pon' && m.type !== 'chi').length === 4)) return { end: this.abort('사깡유국') };
    const best = ans.filter(a => lvl(a) > 0).sort((a, b) => lvl(b) - lvl(a))[0];
    if (best) {
      const q = best.o.q, Q = this.pl[q];
      P.river[P.river.length - 1].taken = true;
      const ids = best.a === 'kan' ? best.o.kan : best.ids;
      const m = { type: best.a === 'kan' ? 'minkan' : best.a, tiles: ids.concat(id), from: p, called: id };
      Q.hand = Q.hand.filter(i => !ids.includes(i)); Q.melds.push(m);
      this.calls++; this.clearIppatsu(); this.cur = q;
      await v.call(this, q, best.a, m);
      if (best.a === 'kan') {
        this.kans++;
        if (this.pendingDora) { this.doraN += this.pendingDora; this.pendingDora = 0; await v.dora(this); }
        this.pendingDora++;
        return { p: q, mode: 'rinshan' };
      }
      return { p: q, mode: 'called', ex: { ban: best.a === 'pon' ? [t] : this.kuikae(t, ids) } };
    }
    return { p: (p + 1) % 4, mode: 'draw' };
  }
  kuikae(t, ids) {
    const [a, b] = ids.map(tt).sort(byTile), r = [t];
    if (b - a === 1) { if (t < a && b % 9 < 8) r.push(b + 1); if (t > b && a % 9 > 0) r.push(a - 1); }
    return r;
  }
  win(wins) {
    const deltas = [0, 0, 0, 0], g = this.g;
    wins.forEach((w, i) => {
      w.pay = payments(w.ev.base, w.p, w.from, this.dealer, i ? 0 : this.honba);
      w.pay.forEach((v, q) => deltas[q] += v);
      w.points = w.pay[w.p];
      if (!i && g.kyotaku) { w.sticks = g.kyotaku * 1000; deltas[w.p] += w.sticks; g.kyotaku = 0; }
      w.ura = this.pl[w.p].riichi ? this.uraInd : [];
    });
    return { type: 'win', wins, deltas, renchan: wins.some(w => w.p === this.dealer), dora: this.doraInd };
  }
  abort(reason, p) { return { type: 'abort', reason, p, deltas: [0, 0, 0, 0], renchan: true, tenpai: [] }; }
  exhaust() {
    const ten = [0, 1, 2, 3].filter(p => this.waitsOf(p).length), d = [0, 0, 0, 0];
    const nag = [0, 1, 2, 3].filter(p => this.pl[p].river.length && this.pl[p].river.every(r => isYao(tt(r.id)) && !r.taken));
    if (nag.length) nag.forEach(p => payments(2000, p, null, this.dealer, 0).forEach((v, q) => d[q] += v));
    else if (ten.length && ten.length < 4) for (let p = 0; p < 4; p++) d[p] = ten.includes(p) ? 3000 / ten.length : -3000 / (4 - ten.length);
    return { type: 'draw', reason: nag.length ? '유국만관' : '황패유국', nagashi: nag, tenpai: ten, deltas: d, renchan: ten.includes(this.dealer) };
  }
}

/* ---------- 한 판 (동풍전 4국, 반장전 8국) ---------- */
class Game {
  constructor({ agents, view, length = 4, rng = Math.random, saved, nextWall = null }) {
    Object.assign(this, { agents, view, length, rng, nextWall, scores: [25000, 25000, 25000, 25000], kyoku: 0, honba: 0, kyotaku: 0 }, saved);
  }
  async run() {
    for (;;) {
      this.round = new Round(this);
      const res = await this.round.play();
      const before = this.scores.slice();
      res.deltas.forEach((v, i) => this.scores[i] += v);
      const end = this.advance(res);
      await this.view.result(this.round, res, before, end);
      if (end) break;
    }
    const rank = [0, 1, 2, 3].sort((a, b) => this.scores[b] - this.scores[a] || a - b);
    this.scores[rank[0]] += this.kyotaku * 1000; this.kyotaku = 0;
    const uma = [20, 10, -10, -20], final = rank.map((p, i) => ({ p, score: this.scores[p], pt: Math.round((this.scores[p] - 30000) / 100) / 10 + uma[i] + (i ? 0 : 20) }));
    await this.view.gameOver(final);
    return final;
  }
  advance(res) {
    const top = Math.max(...this.scores), dl = this.kyoku % 4, k = this.kyoku;
    this.honba = res.type === 'win' && !res.renchan ? 0 : this.honba + 1;
    if (!res.renchan) this.kyoku++;
    if (this.scores.some(s => s < 0)) return true;
    if (res.renchan) return res.type !== 'abort' && k >= this.length - 1 && this.scores[dl] >= 30000 && this.scores.every((s, q) => q === dl || s < top);
    return this.kyoku >= this.length && (top >= 30000 || this.kyoku >= this.length + 4);
  }
}
const API = { tt, isRed, isHonor, isYao, nextDora, countOf, shanten, normalShanten, waits, evaluate, payments, limitBase, decompose, Round, Game, WIND };
if (typeof module !== 'undefined') module.exports = API; else root.Riichi = API;
})(this);
