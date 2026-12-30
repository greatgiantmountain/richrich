/* 초보자 가이드. 가상 플레이어와 같은 판단으로 한 수를 고르고, 왜 좋은지 쉬운 말로 설명한다. 내 손과 공개된 패만 본다 */
(function (root) {
'use strict';
const node = typeof module !== 'undefined', R = node ? require('./engine.js') : root.Riichi, A = node ? require('./ai.js') : root.RiichiAI;
const { tt, isRed, countOf, normalShanten, shanten, waits } = R, { AI, STYLES, SIMPLE, chooseDiscard, bestPlan, isYakuhai, threats, danger, seen } = A;
const NAMES = [...['만', '통', '삭'].flatMap(s => [...'123456789'].map(n => n + s)), '동', '남', '서', '북', '백', '발', '중'], WHO = ['나', '범이', '달토', '부엉이'];
const eul = t => NAMES[t] + (t === 29 ? '를' : '을'), eun = t => NAMES[t] + (t === 29 ? '는' : '은'), ga = q => WHO[q] + '가', ai = new AI('guide', () => 0.5);
const left = s => s <= 0 ? '' : `완성까지 ${s + 1}장 남았어요.`;

/* 이 패가 리치한 사람에게 얼마나 안전한가 */
function safety(r, p, t, th) {
  const sc = seen(r, p), ds = th.map(q => danger(r, p, q, t, sc)), d = Math.max(...ds), who = th.map(q => WHO[q]).join(', ');
  if (th.every(q => r.pl[q].safe.has(t))) return { d: 0, say: `${eun(t)} ${who}에게 론당하지 않는 안전한 패예요.` };
  if (t >= 27 && sc[t] >= 3) return { d, say: `${eun(t)} 이미 여러 장 보여서 꽤 안전해요.` };
  return { d, say: d <= 3 ? `${eun(t)} 비교적 안전한 편이에요.` : '' };
}
function planName(r, p, mask, n) {
  if (r.isMen(p) || !n) return ''; if (mask === null) return ''; if (mask === SIMPLE) return '탕야오'; const s = [0, 9, 18].findIndex(o => mask && mask(o)); return s < 0 ? '' : ['만', '통', '삭'][s] + '과 글자패만 모으는 혼일색';
}
function discardWhy(r, p, x) {
  const P = r.pl[p], c = countOf(P.hand), t = x.t, n = P.melds.length, th = x.th, plan = planName(r, p, x.mask, n);
  if (th.length && !(x.s === 0 && x.d > 3)) {
    const s = safety(r, p, t, th), why = r.pl[th[0]].riichi ? `${ga(th[0])} 리치했어요.` : `${ga(th[0])} 곧 이길 것 같아요.`;
    if (x.s > x.min || x.min >= 2) return `${why} 내 손은 아직 멀어서 지키는 게 먼저예요. ${s.say || '모두 위험하지만 그중 가장 덜 위험해요.'}`;
    return `${why} ${s.say || '조금 위험하지만 내 손도 거의 완성이라 밀고 나갈 만해요.'}`;
  }
  if (x.s === 0) return th.length ? `${ga(th[0])} 리치해서 위험은 있지만, 나도 텐파이라 맞서 볼 만해요.` : '이 패를 버리면 텐파이! 한 장만 더 오면 완성이에요.';
  if (plan && x.mask && !x.mask(t)) return `${plan}를 노리고 있어서 ${eun(t)} 필요 없어요. ${left(x.s)}`.replace('혼일색를', '혼일색을');
  if (t >= 27 && c[t] === 1) return isYakuhai(r, p, t) ? `한 장뿐인 ${eun(t)} 세 장을 모으기가 어려워요. ${left(x.s)}` : `${eun(t)} 역도 되지 않는 외톨이 글자패예요. 이런 패부터 버려요. ${left(x.s)}`;
  if (t < 27 && c[t] === 1) {
    const k = t % 9, near = d => k + d >= 0 && k + d < 9 && c[t + d] > 0;
    if (![-2, -1, 1, 2].some(near)) return `근처에 이어질 숫자가 없는 외톨이예요. ${left(x.s)}`;
    if (!near(-1) && !near(1)) return `한 칸 떨어진 모양이라 이어지기 어려워요. ${left(x.s)}`;
  }
  return `이 패를 버려야 도움이 되는 패가 가장 많이 남아요. ${left(x.s)}`;
}
/* 지금 노릴 만한 역. hand는 버린 뒤의 손, melds는 운 묶음. [이름, 판수, 남은 조건, 완성까지 필요한 장수] */
const UNIT = ['만', '통', '삭'], runs = (c, l) => l.filter(t => !c[t]);
function targets(r, p, hand, melds, riichi) {
  const c = countOf(hand), n = melds.length, open = melds.some(m => m.type !== 'ankan'), all = countOf(hand.concat(...melds.map(m => m.tiles))), sc = seen(r, p), base = (n ? normalShanten(c, n) : shanten(c, 0)) + 1, out = [];
  if (base === 1) { // 텐파이: 실제로 이겼을 때 붙는 역을 그대로 센다
    const P = r.pl[p], old = [P.hand, P.melds, P.riichi]; [P.hand, P.melds] = [hand, melds]; if (riichi) P.riichi = 1; const w = waits(c, n), l = w.map(t => { const v = r.score(p, t * 4 + 1, false); return v ? v.yaku.filter(y => !/도라/.test(y[0])) : []; }); [P.hand, P.melds, P.riichi] = old;
    const names = new Map(); l.forEach((ys, i) => ys.forEach(y => { const e = names.get(y[0]) || { h: y[1], w: [] }; e.w.push(w[i]); names.set(y[0], e); }));
    names.forEach((e, k) => out.push([k, e.h, e.w.length === w.length ? '완성되면 붙어요' : e.w.map(t => NAMES[t]).join(', ') + '일 때', 1]));
    if (!open && !riichi && !out.length) out.push(['리치', 1, '리치를 걸면 역이 생겨요', 1]); return out.sort((a, b) => b[1] - a[1]).slice(0, 4);
  }
  const add = (name, han, cond, d) => { if (d <= base + 1 && d <= 6) out.push([name, han, cond, d]); }, cnt = f => c.reduce((a, k, t) => a + (f(t) ? k : 0), 0), only = f => normalShanten(c.map((k, t) => f(t) ? k : 0), n) + 1, fits = f => melds.every(m => m.tiles.every(i => f(tt(i))));
  if (!open) add('리치', 1, `울지 않고 ${base - 1}장 더 모으면 텐파이`, base);
  if (fits(SIMPLE)) { const k = cnt(t => !SIMPLE(t)); add('탕야오', 1, k ? `1, 9, 글자패 ${k}장 버리기` : '1, 9, 글자패를 넣지 않기', only(SIMPLE)); }
  for (let t = 27; t < 34; t++) if (isYakuhai(r, p, t)) { const h = t === r.wind && t === r.seatWind(p) ? 2 : 1, nm = (t >= 31 ? '역패 ' : h > 1 ? '자풍·장풍 ' : t === r.wind ? '장풍 ' : '자풍 ') + NAMES[t]; if (all[t] >= 3) add(nm, h, '이미 모았어요', base); else if (all[t] === 2 && sc[t] < 4) add(nm, h, `${NAMES[t]} 한 장 더`, base); }
  for (let s = 0; s < 3; s++) { const own = t => t >= s * 9 && t < s * 9 + 9, half = t => own(t) || t >= 27; if (fits(own) && !cnt(t => t >= 27)) { const k = cnt(t => !own(t)); add('청일색', open ? 5 : 6, k ? `${UNIT[s]}이 아닌 패 ${k}장 바꾸기` : `${UNIT[s]}만 모으기`, only(own)); } else if (fits(half)) { const k = cnt(t => !half(t)); add('혼일색', open ? 2 : 3, k ? `${UNIT[s]}과 글자패 말고 ${k}장 버리기` : `${UNIT[s]}과 글자패만 모으기`, only(half)); } }
  if (melds.every(m => m.type !== 'chi')) { const T = n + c.filter(k => k >= 3).length, D = c.filter(k => k === 2).length; if (T + D >= 4) add('또이또이', 2, `똑같은 셋 ${Math.max(0, 4 - T)}개 더`, 9 - 2 * T - Math.min(D, 5 - T)); }
  if (!n) { const D = c.filter(k => k >= 2).length, K = c.filter(k => k).length; if (D >= 4) add('치또이쯔', 2, `짝 ${7 - D}개 더`, 7 - D + Math.max(0, 7 - K)); }
  const line = (name, ls) => { let b = null; for (const l of ls) { const m = runs(all, l); if (m.length && m.length <= 2 && m.every(t => sc[t] < 4) && melds.every(x => x.type !== 'chi' || l.includes(tt(x.tiles[0]))) && (!b || m.length < b.length)) b = m; else if (!m.length) b = b || []; } if (b) add(name, open ? 1 : 2, b.length ? b.map(t => NAMES[t]).join(', ') + ' 모으기' : '이 모양 지키기', Math.max(base, b.length)); };
  line('일기통관', [0, 9, 18].map(o => [...Array(9).keys()].map(i => o + i))); line('삼색동순', [...Array(7).keys()].map(i => [0, 9, 18].flatMap(o => [o + i, o + i + 1, o + i + 2])));
  if (!n) { const y = c.map((k, t) => !SIMPLE(t) ? k : 0), K = y.filter(k => k).length, d = 14 - K - (y.some(k => k > 1) ? 1 : 0); if (d <= 4) add('국사무쌍', 13, `1, 9, 글자패를 ${13 - K}종류 더`, d); }
  { const g = [31, 32, 33].map(t => Math.min(3, all[t])), s = g[0] + g[1] + g[2]; if (s >= 7 && g.every(k => k)) add('대삼원', 13, '백, 발, 중 ' + (9 - s) + '장 더', Math.max(base, 9 - s)); }
  return out.sort((a, b) => a[3] - b[3] || b[1] - a[1]).slice(0, 3);
}
const Coach = {
  targets,
  async turn(r, p, o) { const v = await Coach.pick(r, p, o), P = r.pl[p]; const run = v.best && v.best.th.length && (v.best.s > v.best.min || v.best.min >= 2); /* 지킬 때는 역 이야기를 하지 않는다 */ if ((v.a === 'discard' && !P.riichi && !run) || v.a === 'riichi') v.aim = targets(r, p, P.hand.filter(i => i !== v.id), P.melds, v.a === 'riichi'); return v; },
  async react(r, p, o) { const v = await Coach.answer(r, p, o), P = r.pl[p]; if (v.a === 'pon' || v.a === 'chi') v.aim = targets(r, p, P.hand.filter(i => !v.ids.includes(i)), P.melds.concat({ type: v.a, tiles: v.ids.concat(o.tile), from: o.from, called: o.tile })); return v; },
  async pick(r, p, o) {
    const v = await ai.turn(r, p, o), P = r.pl[p], c = countOf(P.hand), n = P.melds.length;
    if (v.a === 'tsumo') return { ...v, key: 'tsumo', title: '쯔모로 이겨요', why: '손이 완성됐고 역도 있어요. 버튼을 누르면 화료예요.' };
    if (v.a === 'kyuushu') return { ...v, key: 'kyuushu', title: '이번 판은 다시 시작해요', why: '1, 9, 글자패가 아홉 종류나 돼서 손이 아주 나빠요. 이럴 때는 판을 무효로 할 수 있어요.' };
    if (v.a === 'kan') return { ...v, key: 'kan' + v.t, title: `${eul(v.t)} 깡해요`, why: '손이 느려지지 않으면서 한 장을 더 뽑고, 도라 표시패도 하나 늘어나요.' };
    const best = chooseDiscard(r, p, o.discards, STYLES.guide), t = tt(v.id);
    if (v.a === 'riichi') { c[t]--; const w = waits(c, n), sc = seen(r, p), k = w.reduce((a, x) => a + 4 - sc[x], 0); return { ...v, key: 'riichi', title: `리치를 걸고 ${eul(t)} 버려요`, why: '한 장만 더 오면 완성이에요. 리치는 그 자체로 역이 되고 점수도 올라가요.', tiles: w, n: k, tl: '기다리는 패', best }; }
    if (P.riichi) return { ...v, key: '', title: `${eul(t)} 그대로 버려요`, why: '리치 중에는 뽑은 패를 버리면서 기다려요.' };
    let why = discardWhy(r, p, best); if (best.s === 0 && o.riichi.length && !best.th.length) why = '텐파이지만 이길 수 있는 패가 거의 없거나 판이 끝나 가서, 리치는 참는 편이 좋아요.';
    return { ...v, key: '', title: `${eul(t)} 버려요`, why, tiles: best.w, n: best.u, tl: best.s === 0 ? '기다리는 패' : '다음에 오면 좋은 패', best };
  },
  /* 추천이 아닌 패를 골랐을 때의 한마디 */
  compare(r, p, best, id) {
    if (!best) return ''; const x = best.all.find(y => y.t === tt(id) && isRed(y.id) === isRed(id)) || best.all.find(y => y.t === tt(id)); if (!x || x.t === best.t) return ''; const N = eun(x.t);
    if (best.th.length && x.d > best.d + 3) return `${N} 리치한 사람에게 위험할 수 있어요.`.replace('리치한 사람', r.pl[best.th[0]].riichi ? '리치한 사람' : WHO[best.th[0]]);
    if (x.s > best.s) return `${eul(x.t)} 버리면 완성에서 한 걸음 멀어져요.`;
    if (isRed(id) || r.doraTypes().includes(x.t)) return `${N} 점수를 올려 주는 도라라서 아까워요.`;
    if (x.s < best.s || x.u >= best.u * 0.85) return `${eun(x.t).slice(0, -1)}도 괜찮은 선택이에요.`;
    return `도움이 되는 패가 ${best.u}장에서 ${x.u}장으로 줄어요.`;
  },
  async answer(r, p, o) {
    const v = await ai.react(r, p, o), P = r.pl[p], t = tt(o.tile), n = P.melds.length, c = countOf(P.hand), men = r.isMen(p), th = threats(r, p);
    if (v.a === 'ron') return { ...v, key: 'ron', title: '론으로 이겨요', why: `${eun(t)} 기다리던 패예요. 버튼을 누르면 화료예요.` };
    const plan = (a, ids) => { const cc = c.slice(); ids.forEach(i => cc[tt(i)]--); const m = P.melds.concat({ type: a, tiles: ids.concat(o.tile) }); return { ...bestPlan(r, p, m, cc), raw: normalShanten(cc, n + 1) }; };
    if (v.a !== 'pass') {
      const b = plan(v.a, v.ids), nm = v.a === 'pon' ? '퐁' : '치', own = v.a === 'pon' && isYakuhai(r, p, t);
      return { ...v, key: v.a + v.ids, title: `${nm}해요`, why: own ? `${eun(t)} 세 장만 모으면 역이 돼요. 가져오면 바로 이길 자격이 생겨요.` : (b.mask === SIMPLE ? '2부터 8까지만 쓰는 탕야오를 노리면서 ' : b.mask ? '한 무늬로 모으면서 ' : '역은 이미 마련돼 있으니 ') + (b.s === 0 ? '바로 텐파이가 돼요.' : '완성에 한 걸음 가까워져요.') };
    }
    const all = [...o.pon.map(i => plan('pon', i)), ...o.chi.map(i => plan('chi', i))], s0 = men ? shanten(c, n) : bestPlan(r, p, P.melds, c).s, raw0 = men ? shanten(c, n) : normalShanten(c, n);
    const good = all.some(x => x.s < s0), near = all.some(x => x.raw < raw0); let why;
    if (good) why = th.length ? '위험한 사람이 있어서, 지금은 손을 드러내지 않는 편이 좋아요.' : '가져오면 빨라지지만 리치를 못 걸어요. 울지 않고 모으면 점수가 더 커져요.';
    else if (near) why = '가져오면 역이 없는 손이 되기 쉬워요. 모양을 완성해도 이길 수 없어요.'; else why = '가져와도 완성에 가까워지지 않아요. 손만 드러나게 돼요.';
    return { ...v, key: 'pass', title: '패스해요', why };
  }
};
if (node) module.exports = Coach; else root.Coach = Coach;
})(this);
