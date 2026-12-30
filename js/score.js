/* 오프라인 마작용 점수 계산기. 계산은 게임과 같은 규칙 엔진을 쓴다 */
(function (root) {
'use strict';
const node = typeof module !== 'undefined', R = node ? require('./engine.js') : root.Riichi, { evaluate, payments, limitBase, nextDora, countOf, shanten } = R;
const N = v => v.toLocaleString(), size = s => s.hand.length + s.melds.length * 3, tilesOf = m => m.k === 'chi' ? [m.t, m.t + 1, m.t + 2] : Array(m.k === 'pon' ? 3 : 4).fill(m.t);
const fresh = () => ({ hand: [], melds: [], dora: [], ura: [], win: null, red: 0, tsumo: false, riichi: 0, ip: false, last: false, rin: false, chan: false, first: false });
const used = s => { const c = new Array(34).fill(0); for (const t of [...s.hand, ...s.melds.flatMap(tilesOf), ...s.dora, ...s.ura]) c[t]++; return c; };
const men = s => s.melds.every(m => m.k === 'ankan'), fives = s => [...s.hand, ...s.melds.flatMap(tilesOf)].filter(t => t < 27 && t % 9 === 4).length;

/* 손패 계산. {ev} 또는 {why} */
function calc(s) {
  const n = size(s); if (n < 14) return { why: `패를 ${14 - n}장 더 넣어 주세요.`, less: 1 };
  const k = {}, id = t => t * 4 + (k[t] = (k[t] ?? -1) + 1), closed = s.hand.map(id), melds = s.melds.map(m => ({ type: m.k === 'kan' ? 'minkan' : m.k, tiles: tilesOf(m).map(id) }));
  if (shanten(countOf(closed), melds.length) !== -1) return { why: '아직 완성된 모양이 아니에요. 패를 다시 확인해 주세요.' };
  const t = s.hand.includes(s.win) ? s.win : s.hand[s.hand.length - 1], kan = s.melds.some(m => m.k !== 'chi' && m.k !== 'pon'), m = men(s), ri = m ? s.riichi : 0;
  const ev = evaluate({ closed, melds, win: closed[s.hand.indexOf(t)], tsumo: s.tsumo, riichi: ri, ippatsu: !!ri && s.ip, rinshan: s.tsumo && kan && s.rin, chankan: !s.tsumo && s.chan, last: s.last, first: s.first && s.tsumo && !s.melds.length && !ri, seat: s.seat, round: s.round, dora: s.dora.map(nextDora), ura: ri ? s.ura.map(nextDora) : [], red: Math.min(s.red, fives(s)) });
  return ev ? { ev, base: ev.base } : { why: m && !s.tsumo ? '모양은 완성됐지만 역이 없어요. 리치를 걸었다면 조건에서 켜 주세요.' : '모양은 완성됐지만 역이 없어서 이길 수 없어요.' };
}
/* 판과 부로 계산. han 14는 역만 */
function quick({ han, fu, tsumo }) {
  if (han >= 14) return { base: 8000, rank: '역만' };
  if (han < 5) { if (fu === 20 && (!tsumo || han < 2)) return { why: tsumo ? '20부는 핑후 쯔모라서 2판부터 있어요.' : '20부는 핑후 쯔모에만 있어요. 론은 30부부터예요.' }; if (fu === 25 && han < (tsumo ? 3 : 2)) return { why: `25부는 치또이쯔라서 ${tsumo ? '쯔모면 3판' : '2판'}부터 있어요.` }; if (fu === 110 && han === 1 && tsumo) return { why: '1판 110부는 론에만 있어요.' }; }
  const base = limitBase(han, fu); return { base, rank: han >= 13 ? '헤아림 역만' : han >= 11 ? '삼배만' : han >= 8 ? '배만' : han >= 6 ? '하네만' : base >= 2000 ? '만관' : '' };
}
/* 누가 얼마를 내는지 */
function pay(base, tsumo, dealer, honba) {
  const d = payments(base, 0, tsumo ? null : 2, dealer ? 0 : 1, honba); if (!tsumo) return { total: d[0], text: `버린 사람이 ${N(d[0])}점` };
  return { total: d[0], text: dealer ? `세 사람이 ${N(-d[1])}점씩` : `친이 ${N(-d[1])}점, 나머지 두 사람이 ${N(-d[2])}점씩` };
}
/* 점수판에 한 국의 결과를 적는다. r: {type:'win',base,w,from} 또는 {type:'draw',ten:[...]} */
function record(b, r) {
  const o = b.kyoku % 4, d = [0, 0, 0, 0], n = { ...b, scores: b.scores.slice() }; let stay;
  if (r.type === 'win') { payments(r.base, r.w, r.from, o, b.honba).forEach((v, i) => { d[i] += v; }); d[r.w] += b.sticks * 1000; n.sticks = 0; stay = r.w === o; n.honba = stay ? b.honba + 1 : 0; }
  else { const t = r.ten.length; if (t && t < 4) for (let i = 0; i < 4; i++) d[i] = r.ten.includes(i) ? 3000 / t : -3000 / (4 - t); stay = r.ten.includes(o); n.honba = b.honba + 1; }
  if (!stay) n.kyoku = b.kyoku + 1; n.scores = b.scores.map((v, i) => v + d[i]); return { board: n, d };
}
const board0 = () => ({ names: ['동가', '남가', '서가', '북가'], scores: [25000, 25000, 25000, 25000], kyoku: 0, honba: 0, sticks: 0 });
if (node) { module.exports = { calc, quick, pay, record, fresh, board0 }; return; }

root.makeScore = function ({ $, snd, load, store }) {
  const D = $('dScore'), B = $('sBody'), WN = '동남서북', init = { tab: 'hand', mode: 'hand', s: { ...fresh(), seat: 28, round: 27 }, q: { han: 3, fu: 30, tsumo: false, dealer: false }, b: board0(), log: [], old: [], form: null };
  let S = { ...init, ...load('jagae.score', {}) }; const pic = t => `<img src="${Faces.url(t, true)}" alt="${Faces.NAMES[t]}">`;
  const btn = (a, v, n, on, off) => `<button type="button" data-a="${a}" data-v="${v}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${n}</button>`, line = (n, h) => `<div class="sr"><span>${n}</span>${h}</div>`;
  const step = (n, a, v, min, max) => line(n, btn(a, -1, '−', null, v <= min).replace('>−', ` aria-label="${n} 줄이기">−`) + `<output>${v}</output>` + btn(a, 1, '+', null, v >= max).replace('>+', ` aria-label="${n} 늘리기">+`));
  const MODES = [['hand', '손패'], ['chi', '치'], ['pon', '퐁'], ['kan', '깡'], ['ankan', '안깡'], ['dora', '도라 표시패'], ['ura', '뒷도라 표시패']];
  const HOW = { hand: '들고 있던 패와 마지막에 온 패를 모두 눌러요.', chi: '가장 작은 숫자를 누르면 이어지는 세 장이 들어가요.', pon: '누른 패가 세 장 들어가요.', kan: '남의 패를 받아 만든 깡이에요. 누른 패가 네 장 들어가요.', ankan: '혼자 네 장을 모은 깡이에요.', dora: '상에 뒤집힌 표시패를 그대로 눌러요. 도라는 알아서 계산해요.', ura: '리치로 이겼을 때 표시패 아래에 있는 패예요.' };
  const can = t => { const s = S.s, u = used(s), n = size(s), f = 4 - u[t], m = S.mode; return m === 'hand' ? f > 0 && n < 14 : m === 'chi' ? t < 27 && t % 9 < 7 && [0, 1, 2].every(i => u[t + i] < 4) && n <= 11 : m === 'pon' ? f >= 3 && n <= 11 : m === 'dora' ? f > 0 && s.dora.length < 5 : m === 'ura' ? f > 0 && s.ura.length < 5 : f >= 4 && n <= 11; };
  function handTab() {
    const s = S.s, r = calc(s), full = size(s) >= 14, m = men(s), kan = s.melds.some(x => x.k === 'kan' || x.k === 'ankan'), sorted = s.hand.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]);
    const inds = (k, n) => s[k].length ? `<div class="sr"><span>${n}</span><div class="sh" style="min-height:0;padding:4px">${s[k].map((t, i) => `<button type="button" data-a="un${k}" data-v="${i}" aria-label="${Faces.NAMES[t]} 빼기">${pic(t)}</button>`).join('')}</div></div>` : '';
    let h = `<div class="s2"><div><h3>패</h3><div class="sh">${sorted.map(([t, i]) => `<button type="button" data-a="un" data-v="${i}" aria-label="${Faces.NAMES[t]} 빼기">${pic(t)}</button>`).join('')}${s.melds.map((x, i) => `<button type="button" class="m" data-a="unm" data-v="${i}" aria-label="묶음 빼기">${tilesOf(x).map((t, j) => x.k === 'ankan' && (j === 0 || j === 3) ? `<img src="${Faces.url(-1)}" alt="">` : pic(t)).join('')}</button>`).join('')}${size(s) ? '' : '<em>아래에서 패를 눌러 넣어 주세요. 넣은 패를 누르면 빠져요.</em>'}</div>`;
    if (full && s.hand.length) h += `<h3>어느 패로 이겼나요?</h3><div class="sh">${[...new Set(s.hand)].sort((a, b) => a - b).map(t => `<button type="button" data-a="win" data-v="${t}" class="${t === s.win ? 'w' : ''}" aria-pressed="${t === s.win}">${pic(t)}</button>`).join('')}</div>`;
    h += inds('dora', '도라 표시') + inds('ura', '뒷도라 표시') + `<div class="sr" style="margin-top:12px">${MODES.map(([k, n]) => btn('mode', k, n, S.mode === k, k === 'ura' && !(m && s.riichi))).join('')}</div><p class="sn">${HOW[S.mode]}</p><div class="sk">${[...Array(34).keys()].map(t => `<button type="button" data-a="add" data-v="${t}"${can(t) ? '' : ' disabled'}>${pic(t)}</button>`).join('')}</div><div class="sr">${btn('clear', '', '모두 지우기')}</div></div><div>`;
    h += `<h3>조건</h3>${line('이긴 방법', btn('tsumo', 0, '론', !s.tsumo) + btn('tsumo', 1, '쯔모', s.tsumo))}${line('내 바람', [...WN].map((w, i) => btn('seat', 27 + i, w + (i ? '' : ' (친)'), s.seat === 27 + i)).join(''))}${line('판의 바람', [...WN].slice(0, 3).map((w, i) => btn('round', 27 + i, w, s.round === 27 + i)).join(''))}${line('리치', [['0', '안 함'], ['1', '리치'], ['2', '더블 리치']].map(([v, n]) => btn('riichi', v, n, s.riichi === +v, !m)).join(''))}`;
    h += line('그 밖에', btn('flag', 'ip', '일발', s.ip, !s.riichi || !m) + btn('flag', 'last', s.tsumo ? '해저로월' : '하저로어', s.last) + btn('flag', 'rin', '영상개화', s.rin, !s.tsumo || !kan) + btn('flag', 'chan', '창깡', s.chan, s.tsumo) + btn('flag', 'first', s.seat === 27 ? '천화' : '지화', s.first, !s.tsumo || s.melds.length || s.riichi)) + step('적도라', 'red', Math.min(s.red, fives(s)), 0, Math.min(4, fives(s))) + step('본장', 'honba', S.b.honba, 0, 30);
    if (r.ev) h += `<h3>점수</h3><div class="why"><b>${r.ev.rank || `${r.ev.han}판 ${r.ev.fu}부`}</b> ${Terms.rank(r.ev, s.seat === 27)}${r.ev.rank ? Terms.ladder(r.ev, s.seat === 27) : ''}</div><h3>역</h3><ul class="yk" style="columns:1">${r.ev.yaku.map(y => `<li style="animation:none"><div><b>${y[0]}</b><small>${Terms.yaku(y[0])}</small></div><span>${r.ev.yakuman ? '역만' : y[1] + '판'}</span></li>`).join('')}</ul>${r.ev.det && !r.ev.yakuman ? `<p class="sn"><b>${r.ev.fu}부</b>: ${r.ev.det.map(([n, f]) => `${n} ${f}`).join(' + ')}${r.ev.det.reduce((a, x) => a + x[1], 0) !== r.ev.fu ? ', 10부 단위로 올림' : ''}</p>` : ''}`;
    foot(r.ev ? { base: r.base, tsumo: s.tsumo, dealer: s.seat === 27, label: r.ev.yakuman ? r.ev.rank : `${r.ev.han}판 ${r.ev.fu}부 ${r.ev.rank}` } : r); return h + '</div></div>';
  }
  function quickTab() {
    const q = S.q, r = quick(q); foot(r.base ? { base: r.base, tsumo: q.tsumo, dealer: q.dealer, label: q.han >= 14 ? '역만' : `${q.han}판${q.han < 5 ? ` ${q.fu}부` : ''} ${r.rank}` } : r);
    return `<h3>판과 부</h3>${line('판', [...Array(14).keys()].map(i => btn('qhan', i + 1, i === 13 ? '역만' : i + 1, q.han === i + 1)).join(''))}${line('부', [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110].map(f => btn('qfu', f, f, q.han < 5 && q.fu === f, q.han >= 5)).join(''))}${q.han >= 5 ? '<p class="sn">5판부터는 부와 관계없이 점수가 정해져요.</p>' : ''}<h3>조건</h3>${line('이긴 방법', btn('qt', 0, '론', !q.tsumo) + btn('qt', 1, '쯔모', q.tsumo))}${line('이긴 사람', btn('qd', 0, '자', !q.dealer) + btn('qd', 1, '친 (동)', q.dealer))}${step('본장', 'honba', S.b.honba, 0, 30)}`;
  }
  function foot(r) {
    if (r.why) { S.res = null; $('sFoot').innerHTML = `<span>${r.why}</span>`; return; } S.res = r; const p = pay(r.base, r.tsumo, r.dealer, S.b.honba);
    $('sFoot').innerHTML = `<div><span>${r.label}${S.b.honba ? ` · ${S.b.honba}본장` : ''}</span><b>${N(p.total)}점</b><span>${p.text}</span></div>${btn('rec', '', '점수판에 적기').replace('<button', '<button class="main"')}`;
  }
  const title = b => `${WN[(b.kyoku >> 2) % 4]} ${b.kyoku % 4 + 1}국`, nm = i => { const d = document.createElement('i'); d.textContent = S.b.names[i]; return d.innerHTML; };
  function boardTab() {
    const b = S.b, o = b.kyoku % 4, f = S.form; let h = `<div class="s2"><div><h3>${title(b)}${b.honba ? ` · ${b.honba}본장` : ''}${b.sticks ? ` · 공탁 ${b.sticks}개` : ''}</h3><div class="sb">${[0, 1, 2, 3].map(i => `<div><i class="${i === o ? 'd' : ''}">${WN[(i - o + 4) % 4]}</i><input data-n="${i}" maxlength="10" aria-label="이름" value="${nm(i).replace(/"/g, '&quot;')}"><input class="n" data-s="${i}" inputmode="numeric" aria-label="${nm(i).replace(/"/g, '&quot;')} 점수" value="${N(b.scores[i])}">${btn('stick', i, '리치', null, b.scores[i] < 1000)}</div>`).join('')}</div><p class="sn">‘리치’를 누르면 1,000점을 내고 공탁에 쌓여요. 이름과 점수는 눌러서 바로 고칠 수 있어요.</p>`;
    if (f && f.type === 'win') { const r = f.res, ws = [0, 1, 2, 3].filter(i => (i === o) === r.dealer); h += `<h3>${r.label} ${r.tsumo ? '쯔모' : '론'}</h3>${line('이긴 사람', ws.map(i => btn('fw', i, nm(i), f.w === i)).join(''))}${r.tsumo ? '' : line('버린 사람', [0, 1, 2, 3].filter(i => i !== f.w).map(i => btn('ff', i, nm(i), f.from === i)).join(''))}<div class="sr">${btn('ok', '', '기록하기', null, f.w == null || (!r.tsumo && f.from == null)).replace('<button', '<button class="main"')}${btn('no', '', '취소')}</div>`; }
    else if (f) h += `<h3>유국</h3>${line('텐파이', [0, 1, 2, 3].map(i => btn('ft', i, nm(i), f.ten.includes(i))).join(''))}<div class="sr">${btn('ok', '', '기록하기').replace('<button', '<button class="main"')}${btn('no', '', '취소')}</div>`;
    else h += `<h3>이번 국 결과</h3><div class="sr">${btn('go', 'hand', '화료: 손패로 계산')}${btn('go', 'quick', '화료: 판·부로 계산')}${btn('draw', '', '유국')}</div>`;
    h += `</div><div><h3>기록</h3>${S.log.length ? `<ul class="lg">${S.log.slice().reverse().map(l => `<li></li>`).join('')}</ul>` : '<p class="sn">아직 기록이 없어요.</p>'}<div class="sr">${btn('undo', '', '한 단계 되돌리기', null, !S.old.length)}${btn('new', '', S.ask ? '정말 새로 시작' : '새 게임')}</div>${line('시작 점수', [25000, 30000, 35000].map(v => btn('base', v, N(v), (S.start || 25000) === v)).join(''))}<p class="sn">시작 점수는 새 게임부터 적용돼요. 두 사람이 함께 론했을 때는 한 사람만 기록하고 나머지는 점수를 직접 고쳐 주세요.</p></div></div>`; $('sFoot').innerHTML = ''; return h;
  }
  function draw() {
    const y = B.scrollTop, act = document.activeElement, key = act && act.dataset && act.dataset.a && [act.dataset.a, act.dataset.v]; $('sTabs').innerHTML = [['hand', '손패로 계산'], ['quick', '판·부로 계산'], ['board', '점수판']].map(([k, n]) => btn('tab', k, n).replace('<button', `<button role="tab" aria-selected="${S.tab === k}" aria-pressed="${S.tab === k}"`)).join('');
    B.innerHTML = { hand: handTab, quick: quickTab, board: boardTab }[S.tab](); B.querySelectorAll('.lg li').forEach((l, i) => { l.textContent = S.log[S.log.length - 1 - i]; }); B.scrollTop = y; if (key) D.querySelector(`[data-a="${key[0]}"][data-v="${key[1]}"]`)?.focus({ preventScroll: true }); store('jagae.score', { ...S, ask: false });
  }
  const save = () => { S.old.push(JSON.stringify([S.b, S.log])); if (S.old.length > 30) S.old.shift(); };
  const A = {
    tab: v => { S.tab = v; B.scrollTop = 0; }, mode: v => { S.mode = v; }, go: v => { S.tab = v; S.s.round = 27 + Math.min(2, S.b.kyoku >> 2); B.scrollTop = 0; },
    add: v => { const s = S.s, t = +v; if (!can(t)) return; if (S.mode === 'hand') { s.hand.push(t); s.win = t; } else if (S.mode === 'dora' || S.mode === 'ura') s[S.mode].push(t); else { s.melds.push({ k: S.mode, t }); if (!men(s)) { s.riichi = 0; s.ura = []; } S.mode = 'hand'; } snd.clack(.6); snd.tile(t * 4 + 1, .8, 0, .012); return 1; },
    un: v => { const s = S.s; s.hand.splice(+v, 1); if (!s.hand.includes(s.win)) s.win = s.hand.length ? s.hand[s.hand.length - 1] : null; }, unm: v => { S.s.melds.splice(+v, 1); }, undora: v => { S.s.dora.splice(+v, 1); }, unura: v => { S.s.ura.splice(+v, 1); }, win: v => { S.s.win = +v; },
    clear: () => { S.s = { ...fresh(), seat: S.s.seat, round: S.s.round }; S.mode = 'hand'; }, tsumo: v => { S.s.tsumo = !!+v; S.s.rin = S.s.chan = S.s.first = false; }, seat: v => { S.s.seat = +v; }, round: v => { S.s.round = +v; }, riichi: v => { S.s.riichi = +v; S.s.first = false; if (!+v) { S.s.ip = false; S.s.ura = []; if (S.mode === 'ura') S.mode = 'hand'; } }, flag: v => { S.s[v] = !S.s[v]; }, red: v => { S.s.red = Math.max(0, Math.min(fives(S.s), Math.min(S.s.red, fives(S.s)) + +v)); }, honba: v => { S.b.honba = Math.max(0, S.b.honba + +v); },
    qhan: v => { S.q.han = +v; }, qfu: v => { S.q.fu = +v; }, qt: v => { S.q.tsumo = !!+v; }, qd: v => { S.q.dealer = !!+v; },
    rec: () => { const o = S.b.kyoku % 4, w = S.res.dealer ? o : S.tab === 'hand' ? (o + S.s.seat - 27) % 4 : null; S.form = { type: 'win', res: S.res, w, from: null }; S.tab = 'board'; B.scrollTop = 0; }, fw: v => { S.form.w = +v; if (S.form.from === +v) S.form.from = null; }, ff: v => { S.form.from = +v; }, ft: v => { const l = S.form.ten; l.includes(+v) ? l.splice(l.indexOf(+v), 1) : l.push(+v); }, no: () => { S.form = null; }, draw: () => { S.form = { type: 'draw', ten: [] }; },
    stick: v => { save(); S.b = { ...S.b, scores: S.b.scores.map((x, i) => x - (i === +v ? 1000 : 0)), sticks: S.b.sticks + 1 }; S.log.push(`${title(S.b)} ${S.b.names[v]} 리치`); snd.play('stick', undefined, { vol: .7 }); return 1; },
    ok: () => { const f = S.form, b = S.b, win = f.type === 'win', { board, d } = record(b, win ? { type: 'win', base: f.res.base, w: f.w, from: f.res.tsumo ? null : f.from } : f); save(); S.log.push(`${title(b)}${b.honba ? ` ${b.honba}본장` : ''} ${win ? `${b.names[f.w]} ${f.res.tsumo ? '쯔모' : `론 (${b.names[f.from]})`} ${f.res.label.trim()}` : '유국'}: ${d.map((v, i) => v ? `${b.names[i]} ${v > 0 ? '+' : ''}${N(v)}` : '').filter(Boolean).join(', ') || '점수 이동 없음'}`); S.b = board; S.form = null; if (win) A.clear(); snd.fx(win ? 'dora' : 'draw'); return 1; },
    undo: () => { const l = S.old.pop(); if (l) [S.b, S.log] = JSON.parse(l); S.form = null; }, base: v => { S.start = +v; }, new: () => { if (S.log.length && !S.ask) { S.ask = true; return; } save(); S.b = { ...board0(), names: S.b.names, scores: Array(4).fill(S.start || 25000) }; S.log = []; S.form = null; S.ask = false; }
  };
  D.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; snd.unlock(); if (b.dataset.a !== 'new') S.ask = false; if (!A[b.dataset.a](b.dataset.v)) snd.fx('button'); draw(); };
  B.onchange = e => { const { n, s } = e.target.dataset; if (n != null) S.b.names[n] = e.target.value.trim() || board0().names[n]; else if (s != null) { const v = parseInt(e.target.value.replace(/[^\d-]/g, ''), 10); if (Number.isFinite(v)) { save(); S.b = { ...S.b, scores: S.b.scores.map((x, i) => i === +s ? v : x) }; } } setTimeout(draw, 0); };
  $('sX').onclick = () => { snd.fx('button'); D.close(); }; $('bScore').onclick = () => { snd.unlock(); snd.fx('button'); draw(); D.showModal(); };
};
})(this);
