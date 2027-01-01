// 난이도: 규칙에 맞게 두는지, 숨은 패를 보지 않는지, 어려움이 쉬움보다 앞서는지
const R = require('../js/engine.js'), L = require('../js/levels.js'), assert = require('assert');
let s = 7; const rng = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, nop = async () => {}, view = new Proxy({}, { get: () => nop });
/* 남의 손과 패산을 뒤섞은 가짜 판. 판단이 달라지면 숨은 패를 본 것이다 */
const blind = (r, p) => { const q = Object.create(r), own = new Set(), pool = []; r.pl.forEach((P, i) => i !== p && pool.push(...P.hand)); const ind = new Set(r.doraInd), rest = r.live.slice(r.pos), dead = r.dead.filter(i => !ind.has(i)); pool.push(...rest, ...dead); for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  q.pl = r.pl.map((P, i) => i === p ? P : { ...P, hand: P.hand.map(() => pool.pop()) }); q.live = r.live.slice(0, r.pos).concat(rest.map(() => pool.pop())); q.dead = r.dead.map(i => ind.has(i) ? i : pool.pop()); return q; };
(async () => {
  let same = 0; const fixed = level => { const a = L.make('balance', level, () => .3); return { async turn(r, p, o) { const v = await a.turn(r, p, o); if (rng() < .2) { assert.deepEqual(await a.turn(blind(r, p), p, o), v, level + ' 숨은 패를 봄'); same++; } return v; }, async react(r, p, o) { const v = await a.react(r, p, o); if (!o.ron) { assert.deepEqual(await a.react(blind(r, p), p, o), v, level + ' 숨은 패를 봄'); same++; } return v; } }; };
  for (let i = 0; i < 4; i++) await new R.Game({ agents: ['easy', 'normal', 'hard', 'hard'].map(fixed), view, rng }).run();
  const N = +process.argv[2] || 60, place = { easy: 0, hard: 0 };
  for (let g = 0; g < N; g++) { const lv = [0, 1, 2, 3].map(q => (q + g) % 2 ? 'easy' : 'hard'), f = await new R.Game({ agents: lv.map((l, q) => L.make(['attack', 'balance', 'guard'][(q + g) % 3], l, rng)), view, rng }).run(); assert.equal(f.reduce((a, x) => a + x.score, 0), 100000); f.forEach((x, i) => { place[lv[x.p]] += i + 1; }); }
  console.log('levels ok, 숨은 패 확인', same, '평균 순위 어려움', (place.hard / N / 2).toFixed(2), '쉬움', (place.easy / N / 2).toFixed(2)); assert(place.hard < place.easy * .9);
})().catch(e => { console.error(e); process.exit(1); });
