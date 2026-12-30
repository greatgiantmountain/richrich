/* 차분한 소리 네 벌. 게임은 나무결(wood)을 쓰고 나머지는 시안 페이지에만 있다. 각 벌은 sound.js의 synth와 같은 이름의 함수를 갖고, 얼마나 자주 울릴지(gap)와 크기까지 함께 정한다. */
(function (root) {
'use strict';
const { modes, noise, finish, buf, hz, deg, SR, TAU, reseed, rnd } = typeof module !== 'undefined' ? require('./sound.js').util : root.Sound.util;

/* 날카로운 고음을 깎는다 */
function soft(o, fc, times = 2) { const k = 1 - Math.exp(-TAU * fc / SR); while (times--) { let y = 0; for (let i = 0; i < o.length; i++) { y += (o[i] - y) * k; o[i] = y; } } return o; }

/* 악기: (버퍼, 음높이, 시작, 크기, 길이) */
const felt = (o, m, at, g, d = 1) => { // 천을 댄 피아노
  const f = hz(m), L = Math.min(1.5, 0.75 * (330 / f) ** 0.45) * d, p = [];
  for (let k = 1; k < 7; k++) { const fk = f * k * Math.sqrt(1 + 0.0005 * k * k); p.push([fk, k ** -2.1, L / k ** 0.7], [fk * 1.0012, 0.6 * k ** -2.1, L * 1.2 / k ** 0.7]); }
  modes(o, p, at, g, 0.007); noise(o, { at, dur: 0.05, f0: 260, q: 0.9, gain: g * 0.22, a: 0.006 });
};
const bar = (o, m, at, g, d = 1) => { // 부드러운 채로 치는 낮은 나무 건반
  const f = hz(m), L = 0.24 * (330 / f) ** 0.5 * d; modes(o, [[f, 1, L], [f * 3.98, 0.1, L * 0.22], [f * 9.2, 0.015, L * 0.08]], at, g, 0.003);
  noise(o, { at, dur: 0.018, f0: 620, q: 0.9, gain: g * 0.2, a: 0.002 });
};
const drop = (o, m, at, g, d = 1) => { // 물방울: 끝이 살짝 올라가는 둥근 소리
  const one = (at, g) => { const f = hz(m), s = (at * SR) | 0, n = Math.min(o.length - s, (0.9 * d * SR) | 0), L = 0.1 * d; let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * f * (1 - 0.32 * Math.exp(-t / 0.016)) / SR; o[s + i] += (Math.sin(ph) + 0.07 * Math.sin(2 * ph)) * g * Math.min(1, t / 0.004) * Math.exp(-t / L); } };
  one(at, g); one(at + 0.17, g * 0.16);
};
const hum = (o, m, at, g, d = 1) => { // 손끝으로 두드린 나무통의 여운
  const f = hz(m); modes(o, [[f, 1, 0.07 * d], [f * 1.51, 0.3, 0.035 * d], [f * 2.3, 0.14, 0.02 * d]], at, g, 0.003); noise(o, { at, dur: 0.03, f0: Math.min(1500, f * 2), q: 0.8, gain: g * 0.3, a: 0.003 });
};
const swell = (o, ms, at, dur, g) => ms.forEach((m, j) => { const f = hz(m), s = (at * SR) | 0, n = Math.min(o.length - s, (dur * SR) | 0); for (let i = 0; i < n; i++) { const t = i / SR; o[s + i] += g * Math.sin(Math.PI * i / n) ** 1.5 * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.003 * t + j)); } });

/* 벌마다 다른 재질의 부딪힘. body: 울림, air: 스치는 결 */
const tap = (body, cut, len, air) => (v, peak = 0.4, k = 1) => {
  reseed(77 + v * 131); const o = buf(0.3), r = (0.9 + rnd() * 0.2) * k;
  modes(o, body.map(([f, a, d]) => [f * r, a, d * len]), 0, 1, 0.0016); noise(o, { dur: 0.022, f0: air * r, q: 0.7, gain: 0.45, a: 0.0015 });
  return finish(soft(o, cut), peak);
};
const cloth = (f, peak) => v => { reseed(300 + v * 91); const o = buf(0.36); noise(o, { dur: 0.32, f0: f * (0.9 + rnd() * 0.2), f1: f * 1.4, q: 1.1, gain: 0.7, a: 0.1, shape: 1.4 }); return finish(soft(o, f * 2.5), peak); };

function kit(c) {
  const { play, hit } = c, seq = (len, list, peak, pre) => { reseed(500); const o = buf(len); if (pre) pre(o); for (const [m, at, g = 1, d = 1] of list) play(o, m, at, g, d); return finish(soft(o, c.cut), peak); };
  const p = c.level, k = {
    name: c.name, gap: c.gap, others: c.others, wet: c.wet,
    clack: v => hit(v % 100, c.tap), tick: v => hit(40 + v, c.tap * 0.5, 1.35), slide: cloth(c.cloth, c.tap * 0.3),
    slam: () => { const o = buf(0.5), h = hit(3, 1, 0.8); o.set(h); modes(o, [[92, 0.8, 0.09], [184, 0.5, 0.05]], 0, 1, 0.003); return finish(o, c.tap * 1.45); },
    stick: () => { const o = buf(0.6); [0, 0.11, 0.18].forEach((t, i) => { const h = hit(20 + i, 0.7 ** i, 1.25), s = (t * SR) | 0; for (let j = 0; j < h.length && s + j < o.length; j++) o[s + j] += h[j]; }); return finish(o, c.tap * 0.7); },
    hover: () => hit(60, 0.07, 1.5), button: () => seq(0.7, [[c.key + 12, 0, 1, 0.5]], p * 0.45), count: () => seq(0.3, [[c.key + 24, 0, 1, 0.3]], p * 0.25),
    tile: x => c.tile(x % 100, seq, p), red: () => seq(1.2, [[c.key + 19, 0.1, 1, 0.8]], p * 0.35), dora: () => seq(1.8, [[c.key + 12, 0], [c.key + 19, 0.14, 0.8]], p * 0.7),
    call: n => seq(1.4, { chi: [[0, 0], [2, 0.1, 0.9]], pon: [[0, 0], [7, 0.1, 0.9]], kan: [[-5, 0], [0, 0.1, 0.9], [7, 0.2, 0.8]] }[n].map(([m, ...r]) => [c.key + m, ...r]), p),
    lose: () => seq(2.4, [[c.key + 9, 0, 0.8], [c.key + 4, 0.28, 0.7], [c.key, 0.56, 0.7]], p * 0.8), draw: () => seq(2.4, [[c.key + 7, 0], [c.key + 2, 0.32, 0.8]], p * 0.7)
  };
  k.riichi = () => seq(2.6, c.riichi, p * 1, c.lift); k.win = t => seq([3.4, 4.8, 7.2][t], c.win[t], p * [1, 1.1, 1.25][t], c.glow && (o => c.glow(o, t)));
  return k;
}
/* 화음을 아래에서 위로 천천히 굴린다 */
const roll = (ms, at, st, g = 1, d = 1) => ms.map((m, i) => [m, at + i * st, g * (1 - i * 0.05), d]);
/* 만은 낮은 한 음, 통은 위로 이어지는 두 음, 삭은 아래로 짧게 끊는 두 음. 바람은 5도, 삼원은 저마다의 짧은 화음 */
const honor = (t, K) => t < 31 ? [[K + [0, 2, 7, 9][t - 27], 0], [K + [7, 9, 14, 16][t - 27], 0.015, 0.7]] : [[[K + 12, 0], [K + 14, 0.02, 0.6]], [[K + 4, 0], [K + 9, 0.09, 0.9], [K + 14, 0.18, 0.7]], [[K - 12, 0], [K - 5, 0.02, 0.8], [K + 4, 0.04, 0.6]]][t - 31];
const plain = lo => (t, seq, p) => { const n = t % 9, s = (t / 9) | 0; return s === 0 ? seq(1.8, [[deg(n, lo), 0]], p) : s === 1 ? seq(1.8, [[deg(n, lo + 12), 0], [deg(n + 3, lo + 12), 0.11, 0.6]], p * 0.9) : s === 2 ? seq(0.8, [[deg(n, lo + 12), 0, 1, 0.22], [deg(n, lo), 0.085, 0.8, 0.22]], p * 0.95) : seq(2, honor(t, lo + 50), p * 0.95); };

const KITS = {
  felt: kit({ name: '펠트', play: felt, key: 62, cut: 2600, level: 0.34, tap: 0.3, gap: 0.075, others: 0.5, wet: 0.7, cloth: 520, hit: tap([[310, 1, 0.022], [545, 0.6, 0.014], [980, 0.3, 0.008]], 1500, 1, 700), tile: plain(0),
    riichi: [[50, 0], [57, 0.12], [64, 0.24], [69, 0.36, 0.9], [74, 0.5, 0.8]],
    win: [roll([50, 57, 62, 66, 69, 73], 0, 0.11), [...roll([43, 50, 59, 62, 66], 0, 0.1, 0.9), ...roll([50, 57, 62, 66, 69, 76], 0.85, 0.12)], [...roll([43, 50, 59, 62, 66], 0, 0.11, 0.8), ...roll([45, 52, 61, 64, 69], 1, 0.11, 0.9), ...roll([38, 50, 57, 62, 66, 69, 73, 76, 81], 2.1, 0.15)]] }),
  wood: kit({ name: '나무결', play: bar, key: 62, cut: 3000, level: 0.36, tap: 0.34, gap: 0.07, others: 0.5, wet: 0.45, cloth: 700, hit: tap([[430, 1, 0.026], [1010, 0.45, 0.013], [1720, 0.18, 0.007]], 2100, 1, 1000), tile: plain(0),
    riichi: [[50, 0], [50, 0.16, 0.7], [57, 0.32], [62, 0.44], [69, 0.56]],
    win: [[[57, 0], [62, 0.13], [64, 0.26], [69, 0.39], [62, 0.6, 0.8], [74, 0.6, 0.9]], [[50, 0], [57, 0.12], [62, 0.24], [64, 0.36], [69, 0.48], [71, 0.6], [62, 0.85], [69, 0.85], [74, 0.85], [50, 1.25, 0.8], [62, 1.25, 0.6]], [[50, 0], [57, 0.13], [62, 0.26], [64, 0.39], [69, 0.52], [71, 0.65], [74, 0.78], [55, 1.1], [62, 1.23], [67, 1.36], [71, 1.49], [74, 1.62], [79, 1.75], [50, 2.15], [62, 2.15], [69, 2.15], [74, 2.15], [78, 2.4, 0.7], [81, 2.65, 0.6], [86, 2.9, 0.45], [50, 3.3, 0.6], [62, 3.3, 0.5]]] }),
  drop: kit({ name: '물방울', play: drop, key: 74, cut: 4200, level: 0.3, tap: 0.26, gap: 0.085, others: 0.45, wet: 1.1, cloth: 440, hit: tap([[250, 1, 0.026], [690, 0.55, 0.012]], 1300, 1, 520), tile: plain(12),
    riichi: [[62, 0], [69, 0.2], [74, 0.36], [76, 0.48], [81, 0.58, 0.9]],
    win: [[[69, 0], [74, 0.17], [76, 0.31], [81, 0.43], [86, 0.53, 0.7]], [[62, 0], [69, 0.17], [74, 0.32], [76, 0.45], [81, 0.56], [86, 0.66, 0.8], [74, 1.1, 0.7], [81, 1.3, 0.6], [88, 1.46, 0.4]], [[62, 0], [69, 0.19], [74, 0.36], [76, 0.51], [81, 0.64], [83, 0.75], [86, 0.85], [67, 1.4], [74, 1.6], [79, 1.77], [83, 1.92], [86, 2.05, 0.8], [62, 2.6], [69, 2.62], [74, 2.82, 0.9], [81, 3.05, 0.7], [86, 3.35, 0.5], [88, 3.75, 0.35], [93, 4.2, 0.2]]],
    glow: (o, t) => t && swell(o, [50, 57, 62], [0, 0.7, 2][t], [0, 3.4, 4.6][t], 0.14) }),
  hush: kit({ name: '속삭임', play: hum, key: 57, cut: 2200, level: 0.27, tap: 0.27, gap: 0.1, others: 0.6, wet: 0.35, cloth: 600, hit: tap([[205, 1, 0.024], [470, 0.4, 0.011]], 1150, 1, 850),
    // 선율 없이 두드리는 높이와 횟수만 다르다
    tile: (t, seq, p) => { const n = t % 9, s = (t / 9) | 0, m = 45 + n * 2; return s === 0 ? seq(0.6, [[m, 0, 1, 1.4]], p) : s === 1 ? seq(0.6, [[m + 13, 0, 1, 1.3], [m + 13, 0.085, 0.4]], p * 0.9) : s === 2 ? seq(0.4, [[m + 24, 0, 1, 0.5], [m + 5, 0, 0.5, 0.5]], p * 0.85) : seq(0.8, [[[43, 0], [55, 0.09, 0.6]], [[47, 0], [59, 0.09, 0.6]], [[50, 0], [62, 0.09, 0.6]], [[55, 0], [43, 0.09, 0.8]], [[74, 0, 1, 1.8]], [[60, 0], [67, 0.08, 0.8], [74, 0.16, 0.6]], [[38, 0, 1, 2.4], [45, 0, 0.6, 2]]][t - 27], p); },
    riichi: [[45, 0, 1, 1.8], [45, 0.2, 0.7, 1.4], [57, 0.4, 0.9, 2]], lift: o => swell(o, [57, 64], 0.2, 1.9, 0.13),
    win: [[[45, 0, 1, 2], [57, 0.14, 0.7, 2]], [[45, 0, 1, 2.2], [52, 0.14, 0.8, 2], [57, 0.28, 0.7, 2]], [[38, 0, 1, 2.6], [45, 0.16, 0.9, 2.2], [52, 0.32, 0.8, 2.2], [57, 0.48, 0.7, 2], [38, 2, 0.7, 2.6]]],
    glow: (o, t) => { swell(o, [57, 61, 64], 0.15, 2.8, 0.16); if (t) swell(o, [50, 57, 66, 69], 1.2, [0, 3.4, 3.4][t], 0.15); if (t === 2) swell(o, [57, 64, 69, 73, 76], 2.8, 4.2, 0.15); } })
};
if (typeof module !== 'undefined') module.exports = KITS; else root.KITS = KITS;
})(this);
