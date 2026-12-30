/* 모든 소리를 코드로 합성한다. synth.* 는 순수 함수(Float32Array)라 Node에서도 검사할 수 있다. */
(function (root) {
'use strict';
const SR = 44100, TAU = Math.PI * 2;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const buf = s => new Float32Array((s * SR) | 0);
const hz = m => 440 * 2 ** ((m - 69) / 12);

/* 감쇠하는 사인 배음 묶음: [주파수, 크기, 감쇠초] */
function modes(out, list, at = 0, gain = 1, attack = 0.0008) {
  const o = (at * SR) | 0;
  for (const [f, a, d] of list) {
    if (f > SR * 0.45) continue;
    const n = Math.min(out.length - o, (d * 7 * SR) | 0), w = TAU * f / SR, ph = rnd() * 0.6, k = Math.exp(-1 / (d * SR)), at0 = attack * SR;
    let e = a * gain;
    for (let i = 0; i < n; i++) { out[o + i] += Math.sin(w * i + ph) * e * (i < at0 ? i / at0 : 1); e *= k; }
  }
  return out;
}
/* 대역 통과 잡음 */
function noise(out, { at = 0, dur, f0, f1 = f0, q = 1, gain = 1, a = 0.002, shape = 3 }) {
  const o = (at * SR) | 0, n = Math.min(out.length - o, (dur * SR) | 0); let lo = 0, bd = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n, f = f0 * (f1 / f0) ** t, g = 2 * Math.sin(Math.PI * Math.min(f, SR / 7) / SR);
    lo += g * bd; const hi = (rnd() * 2 - 1) - lo - q * bd; bd += g * hi;
    const s = i / SR; out[o + i] += bd * gain * Math.min(1, s / a) * (1 - t) ** shape;
  }
  return out;
}
/* 뜯는 현 (가야금/거문고 느낌) */
function pluck(out, f, { at = 0, gain = 1, bright = 0.5, sustain = 0.996, bend = 0 } = {}) {
  const o = (at * SR) | 0, N = SR / f, len = Math.ceil(N) + 4, d = new Float32Array(len);
  let lp = 0; for (let i = 0; i < len; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * (0.15 + bright * 0.8); d[i] = lp; }
  let w = 0, prev = 0, dc = 0;
  for (let i = 0; o + i < out.length; i++) {
    const vib = bend ? 1 + bend * Math.sin(TAU * 5.2 * i / SR) * Math.min(1, i / SR / 0.35) * 0.004 : 1;
    let r = w - (N - 0.5) * vib; while (r < 0) r += len;
    const i0 = r | 0, fr = r - i0, s = d[i0] * (1 - fr) + d[(i0 + 1) % len] * fr;
    const y = (s * 0.5 + prev * 0.5) * sustain; prev = s;
    d[w] = y; w = (w + 1) % len; dc += (s - dc) * 0.002;
    out[o + i] += (s - dc) * gain * Math.min(1, i / 40);
  }
  return out;
}
/* 숨이 섞인 관악기 (대금 느낌) */
function flute(out, f, { at = 0, dur = 1, gain = 1, breath = 0.25, glide = 0, vib = 1 } = {}) {
  const o = (at * SR) | 0, n = Math.min(out.length - o, (dur * SR) | 0); let ph = 0, lo = 0, bd = 0;
  for (let i = 0; i < n; i++) {
    const s = i / SR, t = i / n, e = Math.min(1, s / 0.05) * Math.min(1, (1 - t) / 0.45) ** 1.5;
    const ff = f * 2 ** (glide * Math.exp(-s / 0.06) / 12) * (1 + vib * 0.006 * Math.sin(TAU * 5.4 * s) * Math.min(1, s / 0.3));
    ph += TAU * ff / SR;
    const g = 2 * Math.sin(Math.PI * ff * 2 / SR); lo += g * bd; bd += g * ((rnd() * 2 - 1) - lo - 0.25 * bd);
    out[o + i] += (Math.sin(ph) + 0.32 * Math.sin(2 * ph) + 0.16 * Math.sin(3 * ph) + 0.05 * Math.sin(5 * ph) + bd * breath * (0.4 + Math.exp(-s / 0.05))) * e * gain * 0.6;
  }
  return out;
}
const bell = (f, d = 0.7) => [[f, 1, d], [f * 2.0, 0.35, d * 0.7], [f * 2.76, 0.42, d * 0.5], [f * 5.4, 0.2, d * 0.25], [f * 8.93, 0.08, d * 0.12]];
const wood = (f, d = 0.16) => [[f, 1, d], [f * 3.93, 0.3, d * 0.4], [f * 9.6, 0.12, d * 0.18]];
const gong = (f, d) => [[f, 1, d], [f * 1.006, 0.7, d], [f * 1.48, 0.55, d * 0.8], [f * 1.99, 0.5, d * 0.7], [f * 2.41, 0.4, d * 0.5], [f * 3.13, 0.3, d * 0.4], [f * 4.27, 0.2, d * 0.25], [f * 5.9, 0.12, d * 0.15]];
function finish(out, peak) {
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v));
  const g = m ? peak / m : 1, n = out.length, f = Math.min(n, 1500);
  for (let i = 0; i < n; i++) out[i] *= g * (i > n - f ? (n - i) / f : 1);
  return out;
}

/* 모든 고유음이 어울리도록 D 5음계(D E G A B)에 맞춘다 */
const PENTA = [50, 52, 55, 57, 59];
const deg = (n, base = 0) => PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5) + base;

/* 두 번째 음색 묶음: 오르골. 무늬마다 옥타브와 울림이 다르다 */
function musicBox(t) {
  const n = t % 9, s = (t / 9) | 0, o = buf(1.9);
  const box = (f, at, g, d = 0.5) => modes(o, [[f, 1, d], [f * 2, 0.22, d * 0.5], [f * 3.01, 0.3, d * 0.22], [f * 6.27, 0.14, d * 0.08]], at, g);
  if (s === 0) { box(hz(deg(n, 12)), 0, 1, 0.65); box(hz(deg(n, 0)), 0, 0.35, 0.5); }
  else if (s === 1) { box(hz(deg(n, 24)), 0, 1, 0.5); box(hz(deg(n + 2, 24)), 0.09, 0.45, 0.4); }
  else if (s === 2) { box(hz(deg(n, 12)), 0, 0.8, 0.22); box(hz(deg(n, 24)), 0.11, 0.8, 0.3); }
  else [[0, 5, 10], [10, 7, 5], [4, 7, 9], [9, 4, 2], [15], [12, 14, 17, 19], [0, 5, 7, 10, 12]][n].forEach((d, i) => box(hz(deg(d, 12)), i * 0.08, 0.8));
  return finish(o, 0.5);
}
const synth = {
  /* 패끼리, 패와 상이 부딪히는 소리. v: 변주 번호 */
  clack(x) {
    const mat = (x / 100) | 0, v = x % 100;
    seed = 77 + v * 131; const o = buf(mat === 1 ? 0.4 : 0.22), k = 0.92 + rnd() * 0.2;
    if (mat === 1) { // 옥돌: 맑고 길게 울린다
      noise(o, { dur: 0.004, f0: 7000 * k, q: 0.6, gain: 0.7, a: 0.0002 });
      modes(o, [[2480 * k, 0.7, 0.03], [3925 * k, 0.8, 0.036], [5610 * k, 0.5, 0.024], [8240 * k, 0.3, 0.014], [330 * k, 0.35, 0.02]], 0, 1, 0.0002);
      return finish(o, 0.6);
    }
    if (mat === 2) { // 대나무와 뼈: 낮고 마른 소리
      noise(o, { dur: 0.01, f0: 2300 * k, q: 0.8, gain: 0.8, a: 0.0004 });
      modes(o, [[640 * k, 0.8, 0.022], [1130 * k, 0.9, 0.016], [1980 * k, 0.55, 0.01], [3400 * k, 0.25, 0.006], [150 * k, 0.6, 0.035]], 0, 1, 0.0004);
      return finish(o, 0.85);
    }
    noise(o, { dur: 0.007, f0: 5200 * k, q: 0.7, gain: 0.9, a: 0.0003 });
    modes(o, [[1720 * k, 0.55, 0.011], [2890 * k, 0.8, 0.009], [4210 * k, 0.6, 0.007], [6350 * k, 0.4, 0.0045], [9100 * k, 0.2, 0.003]], 0, 1, 0.0002);
    modes(o, [[196 * k, 0.5, 0.028], [412 * k, 0.32, 0.018]], 0.0006);
    if (v % 3 === 0) modes(o, [[3100 * k, 0.25, 0.006], [5200 * k, 0.2, 0.004]], 0.016 + rnd() * 0.012); // 살짝 튕김
    return finish(o, 0.8);
  },
  /* 얇게 스치는 작은 부딪힘 (정렬, 섞기) */
  tick(v) {
    seed = 900 + v * 57; const o = buf(0.08), k = 0.85 + rnd() * 0.45;
    noise(o, { dur: 0.004, f0: 6500 * k, q: 0.8, gain: 0.5, a: 0.0002 });
    modes(o, [[2600 * k, 0.6, 0.006], [4300 * k, 0.7, 0.005], [7000 * k, 0.4, 0.003]], 0, 1, 0.0002);
    return finish(o, 0.6);
  },
  /* 옻칠한 상 위로 미끄러지는 소리 */
  slide(v) {
    seed = 300 + v * 91; const o = buf(0.3);
    noise(o, { dur: 0.26, f0: 1500 + rnd() * 500, f1: 3400, q: 0.9, gain: 0.7, a: 0.05, shape: 1.6 });
    noise(o, { dur: 0.22, f0: 420, f1: 700, q: 1.1, gain: 0.4, a: 0.03, shape: 1.6 });
    return finish(o, 0.4);
  },
  /* 패를 크게 내려치는 소리 */
  slam() {
    seed = 4242; const o = buf(0.7);
    noise(o, { dur: 0.012, f0: 4600, q: 0.6, gain: 1.2, a: 0.0002 });
    modes(o, [[1600, 0.7, 0.016], [2750, 0.9, 0.012], [4100, 0.6, 0.008], [6600, 0.35, 0.005]], 0, 1, 0.0002);
    modes(o, [[68, 1.6, 0.12], [131, 1, 0.07], [243, 0.6, 0.04]], 0.0005);
    return finish(o, 0.95);
  },
  stick() {
    seed = 555; const o = buf(0.9);
    [0, 0.09, 0.15, 0.185].forEach((t, i) => modes(o, [[2350 + i * 60, 0.7, 0.03], [5120, 0.5, 0.02], [8300, 0.25, 0.01], [640, 0.3, 0.02]], t, 0.8 ** (i * 1.6), 0.0003));
    return finish(o, 0.6);
  },
  hover() { seed = 12; return finish(modes(buf(0.07), [[3400, 0.6, 0.006], [5600, 0.4, 0.004]], 0, 1, 0.0006), 0.22); },
  button() { seed = 31; const o = buf(0.5); modes(o, wood(hz(74), 0.05)); modes(o, bell(hz(86), 0.12), 0.01, 0.25); return finish(o, 0.4); },
  count() { seed = 8; return finish(modes(buf(0.12), [[2637, 0.6, 0.02], [5274, 0.3, 0.012]]), 0.25); },
  dora() { seed = 61; const o = buf(2); [0, 2, 4, 7].forEach((n, i) => modes(o, bell(hz(deg(n, 36)), 0.45), i * 0.055, 0.8 - i * 0.1)); return finish(o, 0.45); },
  /* 종류마다 다른 34가지 고유음. 만=현, 통=유리와 물방울, 삭=대나무, 풍=바람, 삼원=의식의 소리 */
  tile(x) {
    const t = x % 100, n = t % 9;
    seed = 1000 + t * 7919;
    if (x >= 100) return musicBox(t);
    if (t < 9) { // 만: 가야금, 숫자가 클수록 높은 음
      const o = buf(1.5), f = hz(deg(n, 0));
      pluck(o, f, { gain: 1, bright: 0.45 + n * 0.03, sustain: 0.9965, bend: n % 2 ? 1 : 0.4 });
      if (n === 8) pluck(o, f * 1.5, { at: 0.07, gain: 0.5, bright: 0.6 });
      if (n === 0) pluck(o, f / 2, { gain: 0.6, bright: 0.3 });
      modes(o, wood(420, 0.012), 0, 0.12);
      return finish(o, 0.62);
    }
    if (t < 18) { // 통: 유리 종. 동그라미 수가 늘면 물방울이 따라 튄다
      const o = buf(1.7), f = hz(deg(n, 24));
      modes(o, bell(f, 0.42 + (8 - n) * 0.05));
      const drops = n === 0 ? 0 : Math.min(3, 1 + (n >> 1));
      for (let i = 1; i <= drops; i++) modes(o, [[f * [1, 1.5, 2, 3][i], 0.35 / i, 0.16]], 0.06 * i + rnd() * 0.02);
      if (n === 0) modes(o, gong(f / 2, 0.7), 0, 0.5);
      return finish(o, 0.5);
    }
    if (t < 27) { // 삭: 대나무 마림바. 1삭은 새소리
      const o = buf(1.1);
      if (n === 0) {
        let ph = 0;
        for (const [at, d, a, b, w] of [[0, 0.09, 2600, 4100, 0], [0.12, 0.07, 3900, 3000, 0], [0.22, 0.3, 3300, 3700, 1]]) {
          const s = (at * SR) | 0, m = (d * SR) | 0;
          for (let i = 0; i < m; i++) { const x = i / m, f = a + (b - a) * x + (w ? 420 * Math.sin(TAU * 26 * i / SR) : 0); ph += TAU * f / SR; o[s + i] += Math.sin(ph) * Math.sin(Math.PI * x) ** 0.7 * (w ? 0.8 : 1); }
        }
        modes(o, wood(hz(62), 0.1), 0, 0.5);
        return finish(o, 0.4);
      }
      const f = hz(deg(n, 12));
      modes(o, wood(f, 0.2 - n * 0.008)); modes(o, wood(f * 1.002, 0.14), 0.045, 0.35);
      if (n >= 5) modes(o, wood(f * 1.5, 0.12), 0.09, 0.4);
      if (n === 8) modes(o, wood(f * 2, 0.12), 0.135, 0.35);
      noise(o, { dur: 0.02, f0: 2400, q: 0.8, gain: 0.25 });
      return finish(o, 0.6);
    }
    if (t < 31) { // 동남서북: 바람을 닮은 대금, 방향마다 음과 굴곡이 다르다
      const o = buf(1.5), k = t - 27, f = hz([74, 78 - 2, 69, 67][k]);
      noise(o, { dur: 1.2, f0: [900, 1500, 700, 420][k], f1: [1700, 900, 1400, 300][k], q: 0.5, gain: 0.16, a: 0.25, shape: 1.4 });
      flute(o, f, { dur: 1.1, glide: [-3, 2, -2, -5][k], breath: [0.2, 0.15, 0.3, 0.5][k], vib: [1, 1.4, 0.8, 2][k] });
      return finish(o, 0.46);
    }
    if (t === 31) { // 백: 비어 있는 맑은 놋그릇
      const o = buf(2.4); modes(o, [[hz(81), 1, 0.9], [hz(81) * 1.004, 0.8, 0.9], [hz(81) * 2.71, 0.3, 0.5], [hz(81) * 5.15, 0.1, 0.2]], 0, 1, 0.012); return finish(o, 0.42);
    }
    if (t === 32) { // 발: 옥 풍경이 흩어진다
      const o = buf(2); [12, 10, 13, 9, 11].forEach((d, i) => modes(o, bell(hz(deg(d, 24)), 0.3), i * 0.065 + rnd() * 0.015, 0.8 - i * 0.1)); return finish(o, 0.42);
    }
    const o = buf(1.8); // 중: 북과 징
    modes(o, [[73, 1.5, 0.2], [118, 0.8, 0.12], [176, 0.5, 0.07]]); noise(o, { dur: 0.05, f0: 900, q: 0.7, gain: 0.5 });
    modes(o, gong(hz(50), 0.5), 0.01, 0.45);
    return finish(o, 0.75);
  },
  red() { seed = 505; const o = buf(1.3); [14, 16, 19].forEach((d, i) => modes(o, bell(hz(deg(d, 24)), 0.28), 0.05 + i * 0.05, 0.6)); return finish(o, 0.28); },
  call(kind) { // 퐁, 치, 깡
    seed = { chi: 21, pon: 22, kan: 23 }[kind]; const o = buf(1.4), l = { chi: [5, 6, 7], pon: [7, 7, 10], kan: [2, 5, 7, 10] }[kind];
    l.forEach((d, i) => { pluck(o, hz(deg(d, 0)), { at: i * 0.075, gain: 0.7, bright: 0.7 }); modes(o, wood(hz(deg(d, 12)), 0.09), i * 0.075, 0.5); });
    if (kind === 'kan') modes(o, [[65, 1.4, 0.16], [130, 0.6, 0.1]]);
    return finish(o, 0.6);
  },
  riichi() { // 기운이 모였다가 터진다
    seed = 1004; const o = buf(3);
    noise(o, { dur: 0.42, f0: 500, f1: 6500, q: 0.45, gain: 0.35, a: 0.38, shape: 0.25 });
    modes(o, [[62, 1.6, 0.3], [94, 0.8, 0.2]], 0.42); modes(o, gong(hz(62), 0.9), 0.42, 0.35);
    [5, 7, 10, 12, 15].forEach((d, i) => pluck(o, hz(deg(d, 0)), { at: 0.42 + i * 0.045, gain: 0.55, bright: 0.8 }));
    [15, 17, 20].forEach((d, i) => modes(o, bell(hz(deg(d, 12)), 0.6), 0.62 + i * 0.07, 0.3));
    return finish(o, 0.75);
  },
  /* 화료. tier 0 보통, 1 만관 이상, 2 역만 */
  win(tier) {
    seed = 7000 + tier; const L = [3.6, 5, 7.5][tier], o = buf(L);
    const run = [[0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 10, 12, 14, 15], [-5, -3, 0, 2, 4, 5, 7, 9, 10, 12, 14, 15, 17, 19, 20]][tier], st = [0.07, 0.06, 0.055][tier];
    modes(o, [[55, 1.4, 0.35], [82, 0.8, 0.25]]);
    run.forEach((d, i) => { pluck(o, hz(deg(d, 0)), { at: i * st, gain: 0.5, bright: 0.75, sustain: 0.998 }); modes(o, bell(hz(deg(d, 24)), 0.5), i * st, 0.13); });
    const hit = run.length * st + 0.04;
    [0, 5, 7, 9, 10].forEach((d, i) => pluck(o, hz(deg(d, 0)), { at: hit + i * 0.012, gain: 0.55, bright: 0.8, sustain: 0.9985 }));
    [10, 12, 14, 17].forEach((d, i) => modes(o, bell(hz(deg(d, 12)), 1), hit + i * 0.05, 0.22));
    if (tier) { modes(o, gong(hz(38), 1.5), hit, 0.8); modes(o, [[49, 1.8, 0.4]], hit); noise(o, { at: hit, dur: 1.8, f0: 7000, f1: 4000, q: 0.5, gain: 0.12, shape: 2 }); }
    if (tier === 2) {
      [0, 0.38, 0.76, 0.95, 1.14].forEach((t, i) => modes(o, [[62, 1.6, 0.22], [104, 0.8, 0.12]], hit + 0.5 + t, 0.6 + i * 0.12));
      [[62, 1.7], [69, 1.7], [74, 1.7], [78, 2.2], [81, 2.2], [86, 2.6]].forEach(([m, a]) => { const f = hz(m), s = ((hit + a - 0.6) * SR) | 0; for (let i = 0; s + i < o.length; i++) { const t = i / SR, e = Math.min(1, t / 0.7) * Math.min(1, (o.length - s - i) / SR / 1.6); o[s + i] += (Math.sin(TAU * f * t + 0.8 * Math.sin(TAU * 5 * t) * 0.6) + 0.4 * Math.sin(TAU * f * 2.003 * t) + 0.15 * Math.sin(TAU * f * 3 * t)) * 0.13 * e; } });
      for (let i = 0; i < 26; i++) modes(o, bell(hz(deg(15 + ((rnd() * 10) | 0), 24)), 0.35), hit + 1.4 + rnd() * 2.8, 0.09);
    }
    return finish(o, 0.85);
  },
  lose() { seed = 404; const o = buf(2.4); [7, 5, 4, 2].forEach((d, i) => pluck(o, hz(deg(d, -12)), { at: i * 0.17, gain: 0.7, bright: 0.3, bend: 2 })); return finish(o, 0.5); },
  draw() { seed = 405; const o = buf(3); [81, 74, 69].forEach((m, i) => modes(o, bell(hz(m), 0.8), i * 0.28, 0.6)); return finish(o, 0.4); },
  /* 16초를 도는 낮은 배경음 */
  pad() {
    const L = 16, n = L * SR, o = new Float32Array(n);
    [[38, 1, 1], [45, 0.7, 2], [50, 0.55, 3], [57, 0.32, 1], [62, 0.22, 2], [64, 0.16, 3], [69, 0.1, 5]].forEach(([m, a, r], j) => {
      const f = Math.round(hz(m) * L) / L, g = Math.round(hz(m) * 1.003 * L) / L;
      for (let i = 0; i < n; i++) { const t = i / SR; o[i] += a * (0.55 + 0.45 * Math.sin(TAU * r * t / L + j * 1.7)) * (Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * g * t + j) + 0.15 * Math.sin(TAU * f * 2 * t)); }
    });
    let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) o[i] *= 0.5 / m; return o;
  },
  impulse(ch) { seed = 99 + ch * 13; const o = buf(1.9); let lp = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; lp += ((rnd() * 2 - 1) - lp) * (0.75 * Math.exp(-t * 1.6) + 0.08); o[i] = lp * Math.exp(-t * 3.4) * (t < 0.012 ? t / 0.012 : 1); } return o; }
};

class Sound {
  constructor(cfg) { this.cfg = cfg; this.cache = new Map(); this.ctx = null; this.last = {}; }
  /* 브라우저는 첫 클릭 뒤에만 소리를 허락한다 */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C({ latencyHint: 'interactive' });
    c.resume().catch(() => {});
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.release.value = 0.18; comp.connect(c.destination);
    this.master = c.createGain(); this.master.connect(comp);
    this.verb = c.createConvolver(); const ir = c.createBuffer(2, 1.9 * SR | 0, c.sampleRate); /* 컨볼버 버퍼는 장치와 샘플레이트가 같아야 한다 */ for (let i = 0; i < 2; i++) ir.copyToChannel(synth.impulse(i), i); this.verb.buffer = ir; this.verb.connect(this.master);
    this.bus = {}; for (const k of ['hit', 'tone', 'music']) { this.bus[k] = c.createGain(); this.bus[k].connect(this.master); }
    this.apply(); this.warm();
  }
  apply() {
    if (!this.ctx) return; const { cfg, ctx } = this;
    for (const k in this.bus) this.bus[k].gain.setTargetAtTime(cfg.mute ? 0 : (cfg[k] / 100) ** 1.6 * (k === 'music' ? (this.kit ? 0.2 : 0.35) : 1.25), ctx.currentTime, 0.03);
  }
  /* 게임이 끊기지 않게 조금씩 미리 만든다 */
  warm() {
    const jobs = [...Array(12).keys()].map(i => ['clack', i + 100 * (this.cfg.mat || 0)]).concat([...Array(8).keys()].map(i => ['tick', i]), [0, 1, 2, 3].map(i => ['slide', i]), [['slam'], ['hover'], ['button'], ['stick'], ['count']],
      [...Array(34).keys()].map(i => ['tile', i + 100 * (this.cfg.set || 0)]), [['red'], ['call', 'pon'], ['call', 'chi'], ['call', 'kan'], ['riichi'], ['dora'], ['win', 0], ['win', 1], ['draw'], ['lose'], ['win', 2], ['pad']]);
    const go = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 6) this.get(...jobs.shift()); if (jobs.length) setTimeout(go, 12); else this.music(); };
    go();
  }
  /* 소리 벌(kits.js)을 고르면 synth 대신 쓴다 */
  get(name, arg) {
    const K = this.kit, k = (K ? K.name : '') + name + ':' + arg; let b = this.cache.get(k);
    if (!b) { const d = (K && K[name] || synth[name])(arg); b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); this.cache.set(k, b); }
    return b;
  }
  play(name, arg, { vol = 1, pan = 0, rate = 1, delay = 0, bus = 'hit', wet = 0.15 } = {}) {
    if (this.kit) wet *= this.kit.wet;
    const c = this.ctx; if (!c || this.cfg.mute || c.state === 'closed') return;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + delay; s.buffer = this.get(name, arg); s.playbackRate.value = rate; g.gain.value = vol; s.connect(g);
    let o = g; if (c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(o); }
    o.connect(this.bus[bus]);
    if (wet) { const w = c.createGain(); w.gain.value = wet * (this.cfg[bus] / 100) ** 1.6; o.connect(w); w.connect(this.verb); }
    s.start(t); return s;
  }
  /* 차분한 벌에서는 잇달아 부딪힐 때 솎아 낸다 */
  thin(k, delay) { if (!this.kit || !this.ctx) return false; const t = this.ctx.currentTime + delay; if (Math.abs(t - (this.last[k] ?? -9)) < this.kit.gap) return true; this.last[k] = t; return false; }
  clack(vol = 1, pan = 0, delay = 0) { if (vol < 0.8 && this.thin('clack', delay)) return; this.play('clack', ((Math.random() * 12) | 0) + 100 * (this.cfg.mat || 0), { vol, pan, delay, rate: 0.95 + Math.random() * 0.12, wet: 0.12 }); }
  tick(vol = 1, pan = 0, delay = 0) { if (this.thin('tick', delay)) return; this.play('tick', (Math.random() * 8) | 0, { vol, pan, delay, rate: 0.85 + Math.random() * 0.35, wet: 0.08 }); }
  slide(vol = 1, pan = 0, delay = 0) { this.play('slide', (Math.random() * 4) | 0, { vol, pan, delay, rate: 0.9 + Math.random() * 0.25, wet: 0.06 }); }
  tile(id, vol = 1, pan = 0, delay = 0) {
    if (this.kit && vol < 0.8) vol *= this.kit.others; // 남이 버린 패는 더 작게
    this.play('tile', (id >> 2) + 100 * (this.cfg.set || 0), { vol, pan, delay, bus: 'tone', wet: 0.32 });
    if (id === 16 || id === 52 || id === 88) this.play('red', undefined, { vol, pan, delay, bus: 'tone', wet: 0.4 });
  }
  fx(name, arg, o) { return this.play(name, arg, { bus: 'tone', wet: 0.28, ...o }); }
  music() { if (this.pad || !this.ctx) return; const s = this.pad = this.ctx.createBufferSource(); s.buffer = this.get('pad'); s.loop = true; s.connect(this.bus.music); s.start(); }
}
const util = { modes, noise, finish, buf, hz, deg, SR, TAU, rnd, reseed: s => { seed = s; } }; Sound.util = util;
if (typeof module !== 'undefined') module.exports = { synth, SR, util }; else root.Sound = Sound;
})(this);
