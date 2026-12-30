// 시안마다 34종이 구별되는지, 지금 소리보다 실제로 작고 덜 날카로운지 숫자로 확인한다
const assert = require('assert'), { synth, SR } = require('../js/sound.js'), KITS = require('../js/kits.js');
const band = (o, f) => { const w = 2 * Math.PI * f / SR, n = Math.min(o.length, SR * 0.5) | 0, c = 2 * Math.cos(w); let a = 0, b = 0; for (let i = 0; i < n; i++) { const s = o[i] + c * a - b; b = a; a = s; } return Math.sqrt(Math.max(0, a * a + b * b - c * a * b)); };
const F = [...Array(56).keys()].map(i => 60 * 2 ** (i / 7.4)), fp = o => { const f = F.map(x => band(o, x)), m = Math.hypot(...f); return f.map(x => x / m); };
const env = o => { const f = []; for (let k = 0; k < 10; k++) { let e = 0; for (let i = (k * 0.04 * SR) | 0; i < (k + 1) * 0.04 * SR && i < o.length; i++) e += o[i] * o[i]; f.push(Math.sqrt(e)); } const m = Math.hypot(...f); return f.map(x => x / m * 0.6); };
/* 변화량의 크기: 고음일수록, 클수록 커지는 날카로움 */
const sharp = o => { let e = 0; for (let i = 1; i < o.length; i++) e += (o[i] - o[i - 1]) ** 2; return Math.sqrt(e / o.length); }, rms = o => Math.sqrt(o.reduce((s, v) => s + v * v, 0) / o.length), peak = o => o.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const all = [['clack', 0], ['tick', 0], ['slide', 0], ['slam'], ['stick'], ['hover'], ['button'], ['count'], ['red'], ['dora'], ['call', 'chi'], ['call', 'pon'], ['call', 'kan'], ['riichi'], ['win', 0], ['win', 1], ['win', 2], ['lose'], ['draw']];
const row = (n, K) => console.log(n.padEnd(6), 'clack', '날카로움 ' + sharp(K.clack(0)).toFixed(4), 'peak', peak(K.clack(0)).toFixed(2), '| riichi', rms(K.riichi()).toFixed(3), '| win', [0, 1, 2].map(t => rms(K.win(t)).toFixed(3)).join(' '));
row('now', synth);
for (const id in KITS) {
  const K = KITS[id]; row(id, K); for (const [n, a] of all) { const o = K[n](a); assert(o.every(Number.isFinite), id + n); const p = peak(o); assert(p > 0.01 && p <= 0.6, id + n + a + ' peak ' + p); assert(p <= peak(synth[n](a)) + 0.01, id + n + a + ' louder ' + p); }
  assert(sharp(K.clack(0)) < sharp(synth.clack(0)) / 3, id + ' clack 날카로움');
  const f = [...Array(34).keys()].map(t => { const o = K.tile(t); return fp(o).concat(env(o)); }); let mn = 9, mp; for (let i = 0; i < 34; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(...f[i].map((x, k) => x - f[j][k])); if (d < mn) { mn = d; mp = [j, i]; } } console.log('       closest tiles', mp, mn.toFixed(3)); assert(mn > 0.05, id + ' 패 구별');
}
console.log('kits ok');
