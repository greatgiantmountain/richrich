/* 리치 과일 색(붉은 껍질, 뽀얀 과육, 갈색 씨, 초록 잎)과 패 그림. 전통 도안(개수, 배열, 글자)은 그대로 두고 둥근 도형으로 그린다 */
(function (root) {
'use strict';
const LOOK = { ink: '#5c2e2c', a: '#e2455d', b: '#43985a', c: '#8a4a3c', body: '#fffaf6', back: '#e8667b', table: '#f7dcdc', far: '#fdf0ee', stick: '#fffaf6', line: '#c73f58', text: '#5c2e2c',
  key: [1, .97, .96], amb: 1.0, keyI: .6, refl: .3, gloss: 1 };
const NUM = '一二三四五六七八九', HON = ['東', '南', '西', '北', '', '發', '中'], CW = 256, CH = 340;
const PIN = { 2: [[0, -.6], [0, .6]], 3: [[-.6, -.7], [0, 0], [.6, .7]], 4: [[-.5, -.6], [.5, -.6], [-.5, .6], [.5, .6]], 5: [[-.6, -.68], [.6, -.68], [0, 0], [-.6, .68], [.6, .68]], 6: [[-.5, -.74], [.5, -.74], [-.5, .1], [.5, .1], [-.5, .78], [.5, .78]],
  7: [[-.64, -.86], [0, -.62], [.64, -.38], [-.46, .22], [.46, .22], [-.46, .82], [.46, .82]], 8: [-.84, -.28, .28, .84].flatMap(y => [[-.46, y], [.46, y]]), 9: [-.76, 0, .76].flatMap(y => [[-.66, y], [0, y], [.66, y]]) };
const PCOL = { 2: 'bc', 3: 'cab', 4: 'cbbc', 5: 'cbabc', 6: 'bbaaaa', 7: 'bbbaaaa', 8: 'cccccccc', 9: 'bbbaaaccc' }, PR = { 2: 50, 3: 41, 4: 43, 5: 37, 6: 35, 7: 30, 8: 31, 9: 31 };

function dot(g, x, y, r, col, big) {
  const disc = q => { g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); }; g.save(); g.translate(x, y); g.fillStyle = col; disc(r); g.globalCompositeOperation = 'destination-out';
  if (big) for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -r * .62, r * .11, r * .2, 0, 0, 7); g.fill(); }
  disc(r * .32); if (big) { g.globalCompositeOperation = 'source-over'; disc(r * .16); } g.restore();
}
function rod(g, x, y, h, col, ro = 0) { g.save(); g.translate(x, y); g.rotate(ro); g.fillStyle = col; for (const a of [-h / 2, 2.5]) { g.beginPath(); g.roundRect(-11.5, a, 23, h / 2 - 2.5, 11.5); g.fill(); } g.restore(); }
function bird(g, L) { // 1삭: 새
  g.save(); g.translate(128, 170); g.lineCap = g.lineJoin = 'round'; const fill = (c, p) => { g.fillStyle = c; g.fill(new Path2D(p)); }, line = (c, p) => { g.strokeStyle = c; g.lineWidth = 9; g.stroke(new Path2D(p)); };
  fill(L.b, 'M-56 -62 C-56 -104 2 -104 2 -62 C2 -30 62 -22 62 40 C62 66 40 78 12 78 C-34 78 -58 38 -56 -62 Z'); g.globalCompositeOperation = 'destination-out'; fill('#000', 'M-18 4 C8 -6 40 8 44 44 C14 56 -14 40 -18 4Z'); g.globalCompositeOperation = 'source-over'; fill(L.a, 'M-10 11 C10 4 32 15 36 39 C14 46 -6 35 -10 11Z');
  fill(L.a, 'M-56 -70 L-86 -58 L-55 -50'); line(L.a, 'M-30 -96 C-34 -116 -20 -128 -6 -126'); line(L.c, 'M58 52 C78 62 88 84 90 112 M44 70 C58 80 66 96 66 118'); line(L.b, 'M0 80 V112 M20 80 V112 M-22 114 H44'); g.fillStyle = '#fff'; g.beginPath(); g.arc(-28, -66, 8, 0, 7); g.fill(); g.restore();
}
function face(g, cell, help) {
  const L = LOOK; let t = cell, red = false; if (cell >= 34) { t = [4, 13, 22][cell - 34]; red = true; } const n = t % 9 + 1, col = k => red ? L.a : L[k];
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const tx = (c, px, x, y, k) => { g.fillStyle = k; g.font = `700 ${px}px "Zen Maru Gothic","Batang",sans-serif`; const m = g.measureText(c); g.fillText(c, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  if (t < 9) { tx(NUM[t], 126, 128, 104, red ? L.a : L.ink); tx('萬', 112, 128, 238, L.a); }
  else if (t < 18) { if (n === 1) dot(g, 128, 170, 86, L.a, true); else PIN[n].forEach(([x, y], i) => dot(g, 128 + x * 88, 170 + y * 126, PR[n], col(PCOL[n][i]))); }
  else if (t < 27) {
    const R = (x, y, h, k, r) => rod(g, 128 + x, 170 + y, h, col(k), r), X = 60;
    if (n === 1) bird(g, L); else if (n === 2) { R(0, -68, 118, 'b'); R(0, 68, 118, 'c'); } else if (n === 3) { R(0, -68, 118, 'b'); R(-46, 68, 118, 'b'); R(46, 68, 118, 'c'); }
    else if (n === 4) { R(-46, -68, 118, 'b'); R(46, -68, 118, 'c'); R(-46, 68, 118, 'c'); R(46, 68, 118, 'b'); } else if (n === 5) { R(-X, -68, 118, 'b'); R(X, -68, 118, 'c'); R(0, 0, 124, 'a'); R(-X, 68, 118, 'c'); R(X, 68, 118, 'b'); }
    else if (n === 6) for (const x of [-X, 0, X]) { R(x, -68, 118, 'b'); R(x, 68, 118, 'c'); } else if (n === 7) { R(0, -100, 78, 'a'); for (const x of [-X, 0, X]) { R(x, -5, 78, x ? 'b' : 'c'); R(x, 90, 78, x ? 'b' : 'c'); } }
    else if (n === 8) for (const k of [-1, 1]) { const m = k < 0 ? 'b' : 'c'; R(-76, k * 72, 120, m); R(76, k * 72, 120, m); R(-26, k * 72, 108, m, k * -.5); R(26, k * 72, 108, m, k * .5); } else [[-X, 'b'], [0, 'a'], [X, 'c']].forEach(([x, m]) => [-96, 0, 96].forEach(y => R(x, y, 80, m)));
  } else if (t === 31) { g.strokeStyle = L.c; g.lineWidth = 16; g.beginPath(); g.roundRect(50, 62, 156, 216, 34); g.stroke(); }
  else tx(HON[t - 27], t === 33 ? 196 : 184, 128, 170, t === 32 ? L.b : t === 33 ? L.a : L.ink);
  if (help) { const q = t < 27 ? String(n) : '동남서북백발중'[t - 27]; g.font = '600 50px "IBM Plex Sans KR",sans-serif'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = L.body; g.strokeText(q, 224, 34); g.fillStyle = red ? L.a : L.ink; g.fillText(q, 224, 34); }
  g.restore();
}
function atlas(help) { // 8x5칸
  const c = document.createElement('canvas'); c.width = 2048; c.height = CH * 5; const g = c.getContext('2d');
  for (let i = 0; i < 37; i++) { const q = document.createElement('canvas'); q.width = CW; q.height = CH; face(q.getContext('2d'), i, help); g.drawImage(q, (i % 8) * CW, ((i / 8) | 0) * CH); } return c;
}
/* HTML 패널에 쓰는 작은 패 그림 */
const urls = new Map();
function url(cell, help) { // cell -1: 뒷면
  const k = cell + (help ? 'h' : ''); if (urls.has(k)) return urls.get(k); const c = document.createElement('canvas'); c.width = 120; c.height = 172; const g = c.getContext('2d'), R = (y, h, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(1, y, 118, h, 20); g.fill(); };
  R(12, 158, cell < 0 ? '#eadad6' : '#dc5f74'); R(6, 152, cell < 0 ? '#f7eeea' : '#eadfdb'); R(1, 153, cell < 0 ? LOOK.back : '#fffdfb'); if (cell >= 0) { const q = document.createElement('canvas'); q.width = CW; q.height = CH; face(q.getContext('2d'), cell, help); g.drawImage(q, 7, 8, 106, 140); }
  g.strokeStyle = '#ebcdce'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(2, 2, 116, 167, 20); g.stroke();
  const u = c.toDataURL(); urls.set(k, u); return u;
}
const NAMES = [...['만', '통', '삭'].flatMap(s => [...'123456789'].map(n => n + s)), '동', '남', '서', '북', '백', '발', '중'], cellOf = id => id === 16 ? 34 : id === 52 ? 35 : id === 88 ? 36 : id >> 2;
root.Faces = { LOOK, atlas, url, cellOf, NAMES };
})(this);
