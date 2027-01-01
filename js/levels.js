/* 가상 플레이어의 난이도. 보통은 ai.js의 AI 그대로이고, 쉬움과 어려움을 여기에서 더한다.
   어느 난이도든 자기 손과 공개된 패만 보고, 패산과 뽑는 패는 똑같이 무작위다. */
(function (root) {
'use strict';
const node = typeof module !== 'undefined', R = node ? require('./engine.js') : root.Riichi, A = node ? require('./ai.js') : root.RiichiAI;
const { tt, isRed, countOf, shanten, waits, evaluate, payments } = R, { AI, STYLES, chooseDiscard, seen, danger } = A;

/* 쉬움: 완성에 가까워지는 패는 고르지만 받는 패 수와 위험은 자주 놓친다 */
class Easy extends AI {
  async turn(r, p, o) {
    const a = await super.turn(r, p, o); if (a.a === 'riichi') return this.rng() < .75 ? a : { a: 'discard', id: a.id };
    if (a.a !== 'discard' || r.pl[p].riichi) return a;
    const b = chooseDiscard(r, p, o.discards, { guard: this.style.guard * .2 }); if (this.rng() < .35) return { a: 'discard', id: b.id };
    const l = b.all.filter(x => x.s === b.min); return { a: 'discard', id: l[(this.rng() * l.length) | 0].id };
  }
}

/* 어려움: 손마다 이길 확률과 점수, 쏘일 위험과 순위를 견주어 고른다 */
const UMA = [40, 10, -10, -20];
/* 점수표가 순위까지 생각하면 몇 포인트의 값인지. 끝이 가까울수록 순위가 뚜렷해진다 */
function worth(r, p, s) {
  const left = Math.max(0, r.g.length - 1 - r.g.kyoku), sd = 900 + 4200 * Math.sqrt(left); let e = 0;
  for (let q = 0; q < 4; q++) if (q !== p) e += 1 / (1 + Math.exp((s[p] - s[q] + (p < q ? 50 : -50)) / sd));
  const i = Math.min(2, e | 0); return s[p] / 1000 + UMA[i] + (UMA[i + 1] - UMA[i]) * (e - i) - (s[p] < 0 ? 5 : 0);
}
// 자동 대국으로 맞춘 값. h: 누군가 한 순에 끝낼 확률, hh: 위험한 상대마다 더할 확률, dr: 밀고 갈 때 한 순에 쏘일 확률, risk: 위험도를 확률로 바꾸는 비율
// cm, ca: 울어서 나아져야 하는 정도, ro, rr: 다마텐과 리치에 나올 비율, mul: 운 손이 나아가는 빠르기, g: 먼 손의 수비, hot: 손을 무너뜨려 내릴지 따져 볼 위험
const K = { h: .03, hh: .05, dr: .015, cm: 1.05, ca: .4, ro: .5, rr: .32, risk: .0115, mul: 1.5, g: .5, hot: .5 };
class Hard extends AI {
  constructor(style, rng) { super(style, rng); this.risk = { attack: .85, balance: 1, guard: 1.15 }[style] || 1; }
  /* 이번 판단에 쓰는 정보를 모은다 */
  look(r, p) {
    const sc = seen(r, p), g = r.g, P = r.pl[p], now = worth(r, p, g.scores), late = Math.max(0, 1 - r.left / 50), foes = [];
    for (let q = 0; q < 4; q++) if (q !== p) {
      const Q = r.pl[q], open = Q.melds.filter(m => m.type !== 'ankan').length, dora = Q.melds.reduce((a, m) => a + m.tiles.filter(i => isRed(i) || r.doraTypes().includes(tt(i))).length, 0);
      const w = Q.riichi ? 1 : open >= 3 ? .6 : open === 2 ? .12 + .3 * late : open === 1 ? .04 + .2 * late : .12 * late;
      const pay = (Q.riichi ? 5600 : Math.min(8000, 2200 * 1.7 ** dora)) * (q === r.dealer ? 1.5 : 1) + r.honba * 300, s = g.scores.slice(); s[p] -= pay; s[q] += pay + g.kyotaku * 1000;
      foes.push({ q, w, loss: now - worth(r, p, s) });
    }
    const hot = foes.reduce((a, f) => a + f.w, 0);
    return { r, p, sc, now, foes, hot, U: Math.max(20, 136 - sc.reduce((a, n) => a + n, 0)), T: r.left / 4, h: K.h + K.hh * hot, dr: K.dr * hot, dl: foes.reduce((a, f) => a + f.w * f.loss, 0) / (hot || 1), memo: new Map(), dora: r.doraTypes() };
  }
  riskOf(x, t) { return this.risk * x.foes.reduce((a, f) => a + Math.min(.3, danger(x.r, x.p, f.q, t, x.sc) * K.risk) * f.w * f.loss, 0); }
  gain(x, base, riichi) {
    const { r, p } = x, k = Math.round(base / 100), key = 'g' + k + riichi; let v = x.memo.get(key); if (v != null) return v;
    const s = r.g.scores.slice(), tot = base * (p === r.dealer ? 6 : 4) + r.honba * 300; s[p] += tot + r.g.kyotaku * 1000; for (let q = 0; q < 4; q++) if (q !== p) s[q] -= tot / 3;
    v = worth(r, p, s) - x.now; x.memo.set(key, v); return v;
  }
  /* 텐파이한 13장: 리치와 다마텐 가운데 나은 쪽 */
  ready(x, ids, melds, cut) {
    const key = ids.map(i => isRed(i) ? i : tt(i) * 4 + 1).sort((a, b) => a - b).join() + '/' + melds.length + '/' + (cut ?? ''), m = x.memo.get(key); if (m) return m;
    const { r, p, sc, U } = x, P = r.pl[p], men = melds.every(z => z.type === 'ankan'), w = waits(countOf(ids), melds.length), fur = w.some(t => t === cut || P.river.some(d => tt(d.id) === t)), res = { list: [], n: 0 };
    for (const ri of men && r.g.scores[p] >= 1000 && r.left >= 4 ? [0, 1] : [0]) {
      let rate = 0, sum = 0, n = 0;
      for (const t of w) {
        const left = Math.max(0, 4 - sc[t]); if (!left) continue; const win = t * 4 + 1, q = { closed: ids.concat(win), melds, win, riichi: ri, seat: r.seatWind(p), round: r.wind, dora: x.dora, ura: [] };
        const a = fur ? null : evaluate({ ...q, tsumo: false }), b = evaluate({ ...q, tsumo: true }), up = e => e ? this.gain(x, ri ? Math.min(e.base >= 2000 ? e.base * 1.15 : Math.min(2000, e.base * 1.45), 8000) : e.base, ri) : 0;
        const easy = t >= 27 ? 1.5 : t % 9 === 0 || t % 9 === 8 ? 1.25 : t % 9 === 1 || t % 9 === 7 ? 1.1 : .85, ro = a ? left / U * 3 * (ri ? K.rr : K.ro) * easy : 0, ts = b ? left / U : 0;
        rate += ro + ts; sum += ro * up(a) + ts * up(b); n += left;
      }
      if (rate) res.list.push({ ri, rate, W: sum / rate }); res.n = n;
    }
    x.memo.set(key, res); return res;
  }
  value(x, o, T) { // 텐파이를 T순 동안 밀고 갈 때의 기댓값
    const d = x.dr * (o.ri ? 1.15 : .8), all = o.rate + x.h + d, k = (1 - Math.exp(-all * T)) / all; return k * (o.rate * o.W - d * x.dl * this.risk) + Math.exp(-all * T) * 1.2 - (o.ri ? 1 - k * o.rate : 0);
  }
  best(x, res, T) { let b = { v: 0, ri: 0 }; for (const o of res.list) { const v = this.value(x, o, T); if (v > b.v) b = { v, ri: o.ri }; } return b; }
  /* 한 장으로 나아갈 수 있는 패 수 */
  wide(x, c, n) {
    const key = 'w' + n + c.join(''); let u = x.memo.get(key); if (u != null) return u; const s = shanten(c, n); u = 0;
    for (let t = 0; t < 34; t++) { const left = 4 - x.sc[t]; if (left > 0 && c[t] < 4) { c[t]++; if (shanten(c, n) < s) u += left; c[t]--; } } x.memo.set(key, u); return u;
  }
  /* 아직 먼 손이 완성되면 몇 점쯤일지 */
  hope(x, ids, melds, c) {
    const { r, p } = x, all = ids.concat(...melds.map(m => m.tiles)), ac = countOf(all), open = melds.some(m => m.type !== 'ankan'), yao = all.filter(i => R.isYao(tt(i))).length; let han = open ? 0 : 1.6, yaku = open ? 0 : 1;
    for (const i of all) han += isRed(i) + x.dora.filter(q => q === tt(i)).length;
    for (let t = 27; t < 34; t++) if (A.isYakuhai(r, p, t)) { const k = (t === r.wind) + (t === r.seatWind(p)) + (t > 30); if (ac[t] >= 3) { han += k; yaku = 1; } else if (ac[t] === 2 && x.sc[t] < 4) { han += k * .4; yaku = Math.max(yaku, .5); } }
    if (!melds.some(m => m.tiles.some(i => R.isYao(tt(i))))) { const k = [1, .7, .4, .15][yao] || 0; han += k; yaku = Math.max(yaku, k); }
    const off = Math.min(...[0, 1, 2].map(s => all.filter(i => tt(i) < 27 && ((tt(i) / 9) | 0) !== s).length)), k = [1, .7, .4, .15][off] || 0; han += k * (open ? 2 : 3); yaku = Math.max(yaku, k);
    const b = 240 * 2 ** (han - 1); return (b > 2000 ? Math.min(6000, 2000 + (b - 2000) * .25) : b) * yaku;
  }
  /* 13장 손의 기댓값 */
  hand(x, ids, melds, cut) {
    const c = countOf(ids), n = melds.length, s = shanten(c, n), { sc, U, T } = x, open = melds.some(m => m.type !== 'ankan');
    if (s <= 0) { const b = this.best(x, this.ready(x, ids, melds, cut), T); return { s, ...b }; }
    const acc = []; for (let t = 0; t < 34; t++) { const left = 4 - sc[t]; if (left <= 0 || c[t] >= 4) continue; c[t]++; if (shanten(c, n) < s) acc.push([t, left]); c[t]--; }
    const mul = open ? K.mul : 1, d = x.dr * .55; let u = 0, v = 0; for (const a of acc) u += a[1];
    const walk = f => { const q = Math.min(.9, u * mul / U), all = q + x.h + d, N = Math.max(0, T - 1); let z = 0, k = 1; for (let i = 0; i < N; i++) { z += k * (q * f(N - i - 1) - d * x.dl * this.risk); k *= Math.max(0, 1 - all); } return z; };
    if (s === 1) {
      const nexts = acc.map(([t, left]) => { const all = ids.concat(t * 4 + 1), tried = new Set(); let b = null; c[t]++;
        for (let i = 0; i < all.length; i++) { const k = tt(all[i]), key = k * 2 + isRed(all[i]); if (k === t || tried.has(key)) continue; tried.add(key); c[k]--; const z = shanten(c, n) === 0; c[k]++; if (!z) continue; const res = this.ready(x, all.filter((_, j) => j !== i), melds, k), e = this.best(x, res, T * .6); if (!b || e.v > b.v) b = { v: e.v, res }; }
        c[t]--; return [left, b && b.res]; });
      v = walk(T2 => nexts.reduce((a, [l, res]) => a + (res ? l * this.best(x, res, T2).v : 0), 0) / (u || 1));
    } else if (s === 2) { // 두 수 앞: 무엇이 오면 얼마나 넓은 이샨텐이 되는지까지 본다
      const W = this.gain(x, this.hope(x, ids, melds, c), open ? 0 : 1), f1 = new Map(), ten = { ri: open ? 0 : 1, rate: 6 / U * (open ? 2.6 : 2.1), W };
      const next = acc.map(([t, left]) => { let m = 0; c[t]++; for (let i = 0; i < 34; i++) if (c[i] && i !== t) { c[i]--; if (shanten(c, n) === 1) m = Math.max(m, this.wide(x, c, n)); c[i]++; } c[t]--; return [left, m]; });
      const avg = next.reduce((a, [l, m]) => a + l * m, 0) / (u || 1), q = Math.min(.9, avg * mul / U);
      v = walk(k => { if (f1.has(k)) return f1.get(k); let z = 0, a = 1; for (let j = 0; j < k - 1; j++) { z += a * q * Math.max(0, this.value(x, ten, k - j - 1)); a *= Math.max(0, 1 - q - x.h); } f1.set(k, z); return z; });
    }
    return { s, v, ri: 0, u };
  }
  async turn(r, p, o) {
    const P = r.pl[p]; if (o.tsumo || P.riichi || o.kyuushu) return super.turn(r, p, o);
    if (o.kan.length) { const a = await super.turn(r, p, o); if (a.a === 'kan') return a; }
    const b = chooseDiscard(r, p, o.discards, { guard: this.style.guard * .5 + K.g }); if (b.min > 2) return { a: 'discard', id: b.id };
    const x = this.look(r, p); let top = null;
    for (const y of b.all) {
      const ids = P.hand.filter(i => i !== y.id), e = y.s === b.min || (y.s <= 2 && y.u && x.hot > K.hot) ? this.hand(x, ids, P.melds, y.t) : { v: 0, ri: 0 }, v = Math.max(0, e.v) - this.riskOf(x, y.t) + y.v * 1e-5;
      if (!top || v > top.v) top = { v, id: y.id, ri: e.v > 0 && e.ri };
    }
    return top.ri && o.riichi.includes(top.id) ? { a: 'riichi', id: top.id } : { a: 'discard', id: top.id };
  }
  async react(r, p, o) {
    if (o.ron) return { a: 'ron' }; if (!o.pon.length && !o.chi.length) return { a: 'pass' };
    const P = r.pl[p], s0 = shanten(countOf(P.hand), P.melds.length); if (s0 > 2) return super.react(r, p, o);
    const x = this.look(r, p), t = tt(o.tile), base = Math.max(0, this.hand(x, P.hand, P.melds).v); let top = null;
    for (const [a, l] of [['pon', o.pon], ['chi', o.chi]]) for (const ids of l) {
      const rest = P.hand.filter(i => !ids.includes(i)), melds = P.melds.concat({ type: a, tiles: ids.concat(o.tile), from: o.from }), ban = a === 'pon' ? [t] : r.kuikae(t, ids), done = new Set();
      for (const id of rest) { const k = tt(id) * 2 + isRed(id); if (ban.includes(tt(id)) || done.has(k)) continue; done.add(k); const left = rest.filter(i => i !== id), s = shanten(countOf(left), melds.length); if (s >= s0 || s > 1) continue; const v = this.hand(x, left, melds, tt(id)).v - this.riskOf(x, tt(id)); if (!top || v > top.v) top = { v, a, ids, s }; }
    }
    if (top && top.v > base * K.cm + K.ca) return { a: top.a, ids: top.ids };
    return { a: 'pass' };
  }
}
const LEVELS = { easy: '쉬움', normal: '보통', hard: '어려움' };
const make = (style, level, rng) => new ({ easy: Easy, hard: Hard }[level] || AI)(style, rng);
const API = { LEVELS, make, Easy, Hard, worth };
if (node) module.exports = API; else root.RiichiLevels = API;
})(this);
