/* 가상 플레이어. 자기 손과 공개된 패만 본다. */
(function (root) {
'use strict';
const R = typeof module !== 'undefined' ? require('./engine.js') : root.Riichi;
const { tt, isRed, isYao, countOf, normalShanten, shanten, waits } = R;
const SIMPLE = t => !isYao(t);
const suitOf = t => t < 27 ? (t / 9) | 0 : 3;

function seen(r, p) {
  const c = countOf(r.pl[p].hand);
  r.pl.forEach(P => { P.melds.forEach(m => m.tiles.forEach(i => c[tt(i)]++)); P.river.forEach(d => { if (!d.taken) c[tt(d.id)]++; }); });
  r.doraInd.forEach(i => c[tt(i)]++);
  return c;
}
const masked = (c, f) => f ? c.map((n, t) => f(t) ? n : 0) : c;
const isYakuhai = (r, p, t) => t >= 31 || t === r.wind || t === r.seatWind(p);

/* 운 손이 노릴 수 있는 역들. mask가 null이면 어떤 패든 좋다 */
function plans(r, p, melds, c) {
  const out = [], ts = melds.map(m => tt(m.tiles[0]));
  if (melds.some(m => m.type !== 'chi' && isYakuhai(r, p, tt(m.tiles[0]))) || c.some((n, t) => n >= 3 && isYakuhai(r, p, t))) out.push(null);
  if (melds.every(m => m.tiles.every(i => SIMPLE(tt(i))))) out.push(SIMPLE);
  for (let s = 0; s < 3; s++) if (ts.every(t => suitOf(t) === s || t >= 27)) out.push(t => suitOf(t) === s || t >= 27);
  return out;
}
function bestPlan(r, p, melds, c) {
  let b = { s: 99, mask: null };
  for (const mask of plans(r, p, melds, c)) { const s = normalShanten(masked(c, mask), melds.length); if (s < b.s) b = { s, mask }; }
  return b;
}
function danger(r, p, q, t, sc) {
  const Q = r.pl[q];
  if (Q.safe.has(t)) return 0;
  let d;
  if (t >= 27) d = [5, 4, 2, 0.4, 0][sc[t]];
  else {
    const n = t % 9, S = k => Q.safe.has(t + k);
    const lo = n >= 3 ? S(-3) : true, hi = n <= 5 ? S(3) : true;
    const suji = n >= 3 && n <= 5 ? lo && hi : n < 3 ? S(3) : S(-3);
    const half = n >= 3 && n <= 5 && (lo || hi);
    const edge = Math.min(n, 8 - n);
    d = suji ? [1, 2, 2.6, 3, 3][edge] : half ? 7 : [5.5, 7.5, 9, 10, 11][edge];
    // 벽: 옆 패가 다 보이면 양면 대기가 줄어든다
    if ((n < 8 && sc[t + 1] >= 4) || (n > 0 && sc[t - 1] >= 4)) d *= 0.7;
  }
  if (r.doraTypes().includes(t)) d += 3;
  return d;
}
function threats(r, p) {
  return [0, 1, 2, 3].filter(q => q !== p && (r.pl[q].riichi || r.pl[q].melds.filter(m => m.type !== 'ankan').length >= 3))
    .map(q => ({ q, w: r.pl[q].riichi ? 1 : 0.55 }));
}
function chooseDiscard(r, p, list, style) {
  const P = r.pl[p], n = P.melds.length, c = countOf(P.hand), sc = seen(r, p), men = r.isMen(p), dora = r.doraTypes();
  const mask = men ? null : bestPlan(r, p, P.melds, c).mask;
  const sh = cc => men ? shanten(cc, n) : normalShanten(masked(cc, mask), n);
  const th = threats(r, p), cand = new Map();
  for (const id of list) { const k = tt(id) * 2 + (isRed(id) ? 1 : 0); if (!cand.has(k)) cand.set(k, { id, t: tt(id) }); }
  const cs = [...cand.values()];
  for (const x of cs) { c[x.t]--; x.s = sh(c); c[x.t]++; }
  const min = Math.min(...cs.map(x => x.s));
  const wd = th.length ? [5, 30, 160, 400][Math.min(3, Math.max(0, min))] * style.guard : 0;
  for (const x of cs) {
    x.u = 0; x.w = [];
    if (x.s === min || (th.length && x.s === min + 1)) {
      c[x.t]--;
      for (let t = 0; t < 34; t++) { const left = 4 - sc[t]; if (left > 0 && c[t] < 4 && (!mask || mask(t))) { c[t]++; if (sh(c) < x.s) { x.u += left; x.w.push(t); } c[t]--; } }
      c[x.t]++;
    }
    let keep = 0;
    keep += dora.filter(d => d === x.t).length * 7 + (isRed(x.id) ? 6 : 0);
    if (x.t >= 27) { if (isYakuhai(r, p, x.t) && c[x.t] >= 2 && men) keep += 6; else if (isYakuhai(r, p, x.t)) keep += 0.6; }
    else keep += [0, 0.5, 1.2, 1.5, 1.6][Math.min(x.t % 9, 8 - x.t % 9)];
    x.d = th.reduce((a, h) => a + danger(r, p, h.q, x.t, sc) * h.w, 0);
    x.v = x.u - keep - (x.s - min) * 130 - x.d * wd;
  }
  cs.sort((a, b) => b.v - a.v); cs[0].all = cs; cs[0].mask = mask; cs[0].min = min; cs[0].th = th.map(h => h.q);
  return cs[0];
}
const STYLES = {
  attack: { guard: 0.45, call: 1.25, riichi: 1 },
  balance: { guard: 1, call: 1, riichi: 1 },
  guide: { guard: 1.2, call: 1, riichi: 1 }, // 초보자 가이드가 따르는 판단
  guard: { guard: 1.9, call: 0.7, riichi: 0.85 }
};
class AI {
  constructor(style = 'balance', rng = Math.random) { this.style = STYLES[style]; this.rng = rng; }
  async turn(r, p, o) {
    if (o.tsumo) return { a: 'tsumo' };
    const P = r.pl[p], c = countOf(P.hand), th = threats(r, p);
    if (P.riichi) { if (o.kan.length && !th.length) return { a: 'kan', t: o.kan[0].t }; return { a: 'discard', id: o.drawn }; }
    if (o.kyuushu && shanten(c, 0) > 3) return { a: 'kyuushu' };
    for (const k of o.kan) {
      if (th.length) break;
      const s0 = shanten(c, P.melds.length), n = c[k.t]; c[k.t] = 0;
      const s1 = shanten(c, P.melds.length + (k.type === 'ankan' ? 1 : 0)); c[k.t] = n;
      if (s1 <= s0 && s0 <= 2) return { a: 'kan', t: k.t };
    }
    const b = chooseDiscard(r, p, o.discards, this.style);
    if (o.riichi.length) {
      const sc = seen(r, p); let best = null;
      for (const id of o.riichi) {
        const t = tt(id); c[t]--; const w = waits(c, P.melds.length); c[t]++;
        const left = w.reduce((a, x) => a + 4 - sc[x], 0), fur = w.some(x => x === t || P.river.some(d => tt(d.id) === x));
        const v = left - (fur ? 6 : 0) - (isRed(id) ? 1.5 : 0) - r.doraTypes().filter(d => d === t).length * 1.5;
        if (left > 0 && (!best || v > best.v)) best = { id, v, left };
      }
      const last = r.left < 8 || (th.length && best && best.left <= 2);
      if (best && best.v > 0 && !last && this.rng() < this.style.riichi && (!th.length || b.s === 0)) return { a: 'riichi', id: best.id };
    }
    return { a: 'discard', id: b.id };
  }
  async react(r, p, o) {
    if (o.ron) return { a: 'ron' };
    const P = r.pl[p], c = countOf(P.hand), t = tt(o.tile), men = r.isMen(p), n = P.melds.length;
    if (!o.pon.length && !o.chi.length) return { a: 'pass' };
    const s0 = men ? shanten(c, n) : bestPlan(r, p, P.melds, c).s, th = threats(r, p).length;
    let best = null;
    const tryCall = (a, ids) => {
      const cc = c.slice(); ids.forEach(i => cc[tt(i)]--);
      const m = P.melds.concat({ type: a, tiles: ids.concat(o.tile) }), pl = bestPlan(r, p, m, cc);
      if (pl.s >= s0) return;
      const yh = a === 'pon' && isYakuhai(r, p, t);
      const dora = P.hand.concat(o.tile).filter(i => isRed(i) || r.doraTypes().includes(tt(i))).length;
      let want = yh ? 0.92 : men ? (pl.s <= 1 ? 0.45 : pl.s === 2 ? 0.2 : 0) + dora * 0.15 : 0.9;
      if (men && !yh && s0 === 1) want -= 0.2;       // 멘젠 리치가 가까우면 참는다
      if (th && pl.s > 0) want -= 0.6;
      want = want * this.style.call - ids.filter(isRed).length * 0.01;
      if (!best || pl.s < best.s || (pl.s === best.s && want > best.want)) best = { a, ids, s: pl.s, want };
    };
    o.pon.forEach(ids => tryCall('pon', ids)); o.chi.forEach(ids => tryCall('chi', ids));
    return best && this.rng() < best.want ? { a: best.a, ids: best.ids } : { a: 'pass' };
  }
}
const API = { AI, chooseDiscard, seen, STYLES, SIMPLE, bestPlan, isYakuhai, threats, danger };
if (typeof module !== 'undefined') module.exports = API; else root.RiichiAI = API;
})(this);
