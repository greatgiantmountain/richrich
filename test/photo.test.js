/* 사진 점수 계산기: 알려진 점수, 사진 답 해석, 잘못된 입력 */
const assert = require('assert'), C = require('../photo/core.js'), N = Array.from({ length: 37 }, (_, i) => 'T' + i);
const H = (t, o = {}) => { const a = t.split(' '), i = a.findIndex(x => x.endsWith('*')); return { ...C.fresh(), hand: a.map((x, j) => ({ c: C.code(x.replace('*', '')), w: j === (i < 0 ? a.length - 1 : i) })), ...o }; };
const M = (k, t) => ({ k, t: t.split(' ').map(C.code) }), P = s => { const r = C.calc(s, N); assert(r.ev, r.why); return [r.ev.han, r.ev.fu, C.pay(r.base, s).total]; };
const eg = '2m 3m 4m 3p 4p 0p 6s 7s 8s 8p 8p 3s 4s 5s';
assert.deepEqual(P(H(eg, { riichi: 1, dora: [C.code('7p')] })), [6, 30, 12000]);
assert.deepEqual(P(H(eg, { tsumo: true, seat: 27, honba: 2, sticks: 1 })), [4, 20, 9400]); // 친 2,600점씩, 2본장, 공탁 1개
const h4 = H('2m 3m 4m 3p 4p 0p 6s 7s 8s 8p 8p 3s 4s 5s', { riichi: 1 }); // 리치 탕야오 핑후 적도라 4판 30부
assert.deepEqual(P(h4), [4, 30, 7700]); assert.deepEqual(P({ ...h4, kiriage: true }), [4, 30, 8000]);
assert.deepEqual(P(H('2m 3m 4m 5p 6p 7p 9s 9s 2s 3s 4s', { melds: [M('pon', '7z 7z 7z')] })), [1, 30, 1000]);
assert.equal(C.calc(H('1m 9m 1p 9p 1s 9s 1z 2z 3z 4z 5z 6z 7z 7z'), N).ev.yakuman, 1);
for (const [s, re] of [[H('1m 2m'), /모자라/], [H('1m 1m 1m 1m 1m 2m'), /네 장까지/], [H(eg + ' 1z'), /많아요/], [H('1m 1m 1m 1m 2m 3m 4m 5p 6p 7p 9s 9s 2s 3s 4s'), /깡/], [H('1m 3m 5m 7m 9m 1p 3p 5p 7p 9p 1s 3s 5s 7s'), /이긴 모양/], [H('1m 1m 1m 3p 4p 5p 6s 7s 8s 8p 8p 3s 4s 5s'), /역이 없어요/]]) assert.match(C.calc(s, N).why, re);
// 사진 답
for (let c = 0; c < 37; c++) assert.equal(C.code(C.text(c)), c);
const r = C.parse({ hand: ['3p', '4P', '0p', '?', '8z', '9m'], win: 2, unsure: [1, 5], melds: [{ type: 'ankan', tiles: ['7z', '7z', '7z', '7z'] }, { type: 'chi', tiles: ['3s', '1s', '2s'] }, { type: 'pon', tiles: ['1m', '2m', '4m'] }], dora: ['2m', '<b>'], box: [.1, .2, .9, .8] });
assert.equal(r.lost, 2); assert.deepEqual(r.melds.map(m => m.k), ['ankan', 'chi']); assert.equal(r.hand.length, 7); assert(r.hand[2].w && r.known && r.hand[1].q && r.hand[3].q); assert.deepEqual(r.dora, [1]); assert(r.box);
for (const bad of [null, [], 'x', {}, { hand: 'abc', melds: 5, box: [1] }, { found: false }]) assert.equal(C.parse(bad).found, false);
assert(C.parse({ hand: ['1m', '2m'], win: null }).hand[1].w);
const kan = C.parse({ hand: '5s 5s 5s 1z 1z 1z 1z 9p 9p 9p 1m 1m 1m 4p 4p'.split(' '), win: null });
assert.deepEqual(kan.melds, [{ k: 'kan', t: [27, 27, 27, 27] }]); assert.equal(kan.hand.length, 11);
assert.equal(C.parse({ hand: '1m 1m 1m 1m 2m 3m 5p 5p 5p 7s 8s 9s 2z 2z'.split(' ') }).melds.length, 0); // 14장이면 깡이 아니다
console.log('photo ok');
