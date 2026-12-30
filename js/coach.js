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
const Coach = {
  async turn(r, p, o) {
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
  async react(r, p, o) {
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
