/* 1인칭 화면의 아트 방향. 패의 전통 도안(개수, 배열, 글자)은 그대로 두고 그리는 방식만 바꾼다. 색은 sRGB */
(function (root) {
'use strict';
const LOOKS = {
  paper: { name: '여백', note: '흰 도자기와 먹, 붉은 점 하나', style: 'line', font: '"Shippori Mincho"', wt: 500, ink: '#24262b', a: '#d8412f', b: '#24262b', c: '#24262b',
    body: '#fbf9f4', back: '#d8412f', table: '#ebe7df', far: '#f4f1eb', line: '#24262b', text: '#24262b', ui: '#fffdf8', key: [1, .97, .92], amb: 1.0, keyI: .62, refl: .34, gloss: 1, gem: 0 },
  sherbet: { name: '셔벗', note: '말랑한 파스텔과 동글동글한 도형', style: 'solid', font: '"Zen Maru Gothic"', wt: 700, ink: '#4a4f8f', a: '#ef6a6a', b: '#2fa58e', c: '#5b63c4',
    body: '#fffcf8', back: '#8f9bea', table: '#dcd9f2', far: '#eeeafb', line: '#5b63c4', text: '#4a4f8f', ui: '#ffffff', key: [1, .97, .96], amb: 1.0, keyI: .6, refl: .3, gloss: 1, gem: 1 },
  noir: { name: '먹밤', note: '검은 유리 패에 옅은 금빛 선', style: 'cut', font: '"Shippori Mincho"', wt: 700, ink: '#efe6d6', a: '#ee7f69', b: '#a9cdb8', c: '#efe6d6',
    body: '#25272d', stick: '#efe6d6', back: '#cdb78f', table: '#17181c', far: '#0c0d10', line: '#cdb78f', text: '#efe6d6', ui: '#202228', key: [1, .93, .84], amb: .62, keyI: .95, refl: .8, gloss: 1.25, gem: 0 }
};
const NUM = '一二三四五六七八九', HON = ['東', '南', '西', '北', '', '發', '中'], CW = 256, CH = 340;
const PIN = { 2: [[0, -.6], [0, .6]], 3: [[-.6, -.7], [0, 0], [.6, .7]], 4: [[-.5, -.6], [.5, -.6], [-.5, .6], [.5, .6]], 5: [[-.6, -.68], [.6, -.68], [0, 0], [-.6, .68], [.6, .68]], 6: [[-.5, -.74], [.5, -.74], [-.5, .1], [.5, .1], [-.5, .78], [.5, .78]],
  7: [[-.64, -.86], [0, -.62], [.64, -.38], [-.46, .22], [.46, .22], [-.46, .82], [.46, .82]], 8: [-.84, -.28, .28, .84].flatMap(y => [[-.46, y], [.46, y]]), 9: [-.76, 0, .76].flatMap(y => [[-.66, y], [0, y], [.66, y]]) };
const PCOL = { 2: 'bc', 3: 'cab', 4: 'cbbc', 5: 'cbabc', 6: 'bbaaaa', 7: 'bbbaaaa', 8: 'cccccccc', 9: 'bbbaaaccc' }, PR = { 2: 50, 3: 41, 4: 43, 5: 37, 6: 35, 7: 30, 8: 31, 9: 31 };

function dot(g, s, x, y, r, col, big) {
  g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = col; const arc = (q, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke(); }, disc = q => { g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); };
  if (s === 'line') { arc(r - 3, 6); disc(r * .2); if (big) { arc(r * .68, 4); arc(r * .42, 4); } }
  else if (s === 'solid') { disc(r); g.globalCompositeOperation = 'destination-out'; if (big) for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -r * .62, r * .11, r * .2, 0, 0, 7); g.fill(); } disc(r * .32); if (big) { g.globalCompositeOperation = 'source-over'; disc(r * .16); } }
  else { arc(r - 4, 8); arc(r * .5, r * .2); if (big) { arc(r * .74, 3); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillRect(-1.5, -r * .72, 3, r * .16); } } }
  g.restore();
}
function rod(g, s, x, y, h, col, ro = 0, k = 1) {
  g.save(); g.translate(x, y); g.rotate(ro); g.fillStyle = g.strokeStyle = col; const cap = (w, a, b) => { g.beginPath(); g.roundRect(-w / 2, a, w, b - a, w / 2); g.fill(); };
  if (s === 'line') { g.lineWidth = 5.5; g.beginPath(); g.roundRect(-8 * k, -h / 2, 16 * k, h, 8 * k); g.stroke(); g.beginPath(); g.moveTo(-8 * k, 0); g.lineTo(8 * k, 0); g.stroke(); }
  else if (s === 'solid') { cap(23 * k, -h / 2, -2.5); cap(23 * k, 2.5, h / 2); }
  else { cap(8, -h / 2, h / 2); for (const q of [-h / 2 + 4, 0, h / 2 - 4]) { g.beginPath(); g.roundRect(-11 * k, q - 4, 22 * k, 8, 4); g.fill(); } }
  g.restore();
}
function bird(g, s, L) { // 1삭: 새. 원과 호 몇 개로 줄였다
  g.save(); g.translate(128, 170); g.lineCap = g.lineJoin = 'round'; const f = (c, p, fill) => { const q = new Path2D(p); if (fill) { g.fillStyle = c; g.fill(q); } else { g.strokeStyle = c; g.lineWidth = s === 'line' ? 6 : 7; g.stroke(q); } }, S = s === 'solid';
  f(L.b, 'M-56 -62 C-56 -104 2 -104 2 -62 C2 -30 62 -22 62 40 C62 66 40 78 12 78 C-34 78 -58 38 -56 -62 Z', S);
  if (S) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(new Path2D('M-18 4 C8 -6 40 8 44 44 C14 56 -14 40 -18 4Z')); g.globalCompositeOperation = 'source-over'; g.fillStyle = L.a; g.fill(new Path2D('M-10 11 C10 4 32 15 36 39 C14 46 -6 35 -10 11Z')); }
  else f(L.a, 'M-22 0 C6 -8 38 6 42 42 C12 54 -18 38 -22 0Z');
  f(L.a, 'M-56 -70 L-86 -58 L-55 -50', S); f(L.a, 'M-30 -96 C-34 -116 -20 -128 -6 -126', false); f(L.c, 'M58 52 C78 62 88 84 90 112 M44 70 C58 80 66 96 66 118', false); f(L.b, 'M0 80 V112 M20 80 V112 M-22 114 H44', false);
  g.fillStyle = S ? '#fff' : L.ink; g.beginPath(); g.arc(-28, -66, S ? 8 : 6, 0, 7); g.fill(); g.restore();
}
function face(g, cell, L) {
  let t = cell, red = false; if (cell >= 34) { t = [4, 13, 22][cell - 34]; red = true; } const s = L.style, n = t % 9 + 1, col = k => red ? L.a : L[k], fam = `${L.wt} %px ${L.font},"Batang",serif`;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const tx = (c, px, x, y, k) => { g.fillStyle = k; g.font = fam.replace('%', px); const m = g.measureText(c); g.fillText(c, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  if (t < 9) { tx(NUM[t], 126, 128, 104, red ? L.a : L.ink); tx('萬', s === 'line' ? 96 : 112, 128, 238, L.a); }
  else if (t < 18) { if (n === 1) dot(g, s, 128, 170, 86, L.a, true); else PIN[n].forEach(([x, y], i) => dot(g, s, 128 + x * 88, 170 + y * 126, PR[n], col(PCOL[n][i]))); }
  else if (t < 27) {
    const R = (x, y, h, k, r) => rod(g, s, 128 + x, 170 + y, h, col(k), r), X = 60;
    if (n === 1) bird(g, s, L); else if (n === 2) { R(0, -68, 118, 'b'); R(0, 68, 118, 'c'); } else if (n === 3) { R(0, -68, 118, 'b'); R(-46, 68, 118, 'b'); R(46, 68, 118, 'c'); }
    else if (n === 4) { R(-46, -68, 118, 'b'); R(46, -68, 118, 'c'); R(-46, 68, 118, 'c'); R(46, 68, 118, 'b'); } else if (n === 5) { R(-X, -68, 118, 'b'); R(X, -68, 118, 'c'); R(0, 0, 124, 'a'); R(-X, 68, 118, 'c'); R(X, 68, 118, 'b'); }
    else if (n === 6) for (const x of [-X, 0, X]) { R(x, -68, 118, 'b'); R(x, 68, 118, 'c'); } else if (n === 7) { R(0, -100, 78, 'a'); for (const x of [-X, 0, X]) { R(x, -5, 78, x ? 'b' : 'c'); R(x, 90, 78, x ? 'b' : 'c'); } }
    else if (n === 8) for (const k of [-1, 1]) { const m = k < 0 ? 'b' : 'c'; R(-76, k * 72, 120, m); R(76, k * 72, 120, m); R(-26, k * 72, 108, m, k * -.5); R(26, k * 72, 108, m, k * .5); } else [[-X, 'b'], [0, 'a'], [X, 'c']].forEach(([x, m]) => [-96, 0, 96].forEach(y => R(x, y, 80, m)));
  } else if (t === 31) { g.strokeStyle = L.c; g.lineWidth = s === 'line' ? 6 : s === 'solid' ? 16 : 5; g.beginPath(); g.roundRect(50, 62, 156, 216, s === 'solid' ? 34 : 10); g.stroke(); if (s === 'cut') { g.beginPath(); g.roundRect(64, 76, 128, 188, 5); g.stroke(); } }
  else tx(HON[t - 27], t === 33 ? 196 : 184, 128, 170, t === 32 ? L.b : t === 33 ? L.a : L.ink);
  g.restore();
}
function atlas(L) { // 8x5칸
  const c = document.createElement('canvas'); c.width = 2048; c.height = CH * 5; const g = c.getContext('2d');
  for (let i = 0; i < 37; i++) { const q = document.createElement('canvas'); q.width = CW; q.height = CH; face(q.getContext('2d'), i, L); g.drawImage(q, (i % 8) * CW, ((i / 8) | 0) * CH); } return c;
}
root.Looks = { LOOKS, atlas };
})(this);
