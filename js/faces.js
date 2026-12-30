/* 패 그림. 모두 캔버스로 직접 그린다. */
(function (root) {
'use strict';
const INK = '#17234f', RED = '#b8202e', GRN = '#0b6b4c';
const NUM = '一二三四五六七八九', HON = ['東', '南', '西', '北', '', '發', '中'];
const NAMES = [...[...'123456789'].map(n => n + '만'), ...[...'123456789'].map(n => n + '통'), ...[...'123456789'].map(n => n + '삭'), '동', '남', '서', '북', '백', '발', '중'];
const TF = '"Yuji Syuku","Noto Serif CJK KR","Batang",serif';
const CW = 192, CH = 256, COLS = 8, ROWS = 5; // 칸: 0-33 패, 34-36 적5, 37 뒷면, 38 빈 면

function dot(g, x, y, r, a, b = a) {
  g.save(); g.translate(x, y);
  g.fillStyle = a; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.moveTo(r * 0.78, 0); g.arc(0, 0, r * 0.78, 0, Math.PI * 2, true); g.fill();
  g.beginPath(); g.arc(0, 0, r * 0.66, 0, 7); g.fill();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -r * 0.4, r * 0.12, r * 0.2, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill();
  g.globalCompositeOperation = 'source-over'; g.fillStyle = b; g.beginPath(); g.arc(0, 0, r * 0.13, 0, 7); g.fill();
  g.restore();
}
function stick(g, x, y, h, col, rot = 0, w = 17) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col;
  const s = h / 2;
  for (const k of [-1, 1]) { g.beginPath(); g.roundRect(-w * 0.36, k < 0 ? -s : 3, w * 0.72, s - 3, 3); g.fill(); }
  for (const yy of [-s, 0, s]) { g.beginPath(); g.roundRect(-w / 2, yy - 5, w, 10, 5); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  g.fillRect(-1.3, -s + 11, 2.6, s - 21); g.fillRect(-1.3, 10, 2.6, s - 21);
  g.restore();
}
function bird(g) { // 1삭: 대나무에 앉은 새
  g.save(); g.translate(96, 128);
  stick(g, 0, 78, 74, GRN, Math.PI / 2, 15);
  const f = (c, p) => { g.fillStyle = c; g.fill(new Path2D(p)); };
  f(INK, 'M18 30 C40 46 62 40 74 84 C52 74 36 72 22 58 Z');
  f(RED, 'M12 34 C28 54 44 62 50 98 C32 82 18 72 10 54 Z');
  f(GRN, 'M4 36 C12 58 22 72 22 102 C8 86 0 70 -2 50 Z');
  f(GRN, 'M-34 -38 C-14 -44 8 -28 22 -4 C36 20 30 44 8 50 C-18 54 -38 34 -40 6 C-40 -8 -44 -26 -34 -38 Z');
  f(RED, 'M-30 8 C-10 -10 16 0 26 26 C12 42 -16 42 -30 8 Z');
  f(GRN, 'M-46 -84 C-26 -92 -8 -76 -12 -54 C-14 -40 -22 -30 -36 -28 C-50 -30 -58 -44 -58 -58 C-58 -70 -54 -80 -46 -84 Z');
  f(RED, 'M-58 -66 L-80 -54 L-57 -50 Z'); f(RED, 'M-40 -86 C-38 -104 -28 -110 -18 -106 C-24 -100 -26 -92 -28 -84 Z');
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(-40, -62, 7, 0, 7); g.fill();
  g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-18 + i * 10, 8 + i * 2); g.quadraticCurveTo(-8 + i * 9, 20, -12 + i * 11, 33); } g.stroke();
  g.globalCompositeOperation = 'source-over'; g.fillStyle = INK; g.beginPath(); g.arc(-40, -62, 4, 0, 7); g.fill();
  g.restore();
}
const P = { // 통: [x, y, 색] 격자 -1..1
  2: [[0, -.62, GRN], [0, .62, INK]], 3: [[-.62, -.72, INK], [0, 0, RED], [.62, .72, GRN]], 4: [[-.5, -.6, INK], [.5, -.6, GRN], [-.5, .6, GRN], [.5, .6, INK]],
  5: [[-.62, -.68, INK], [.62, -.68, GRN], [0, 0, RED], [-.62, .68, GRN], [.62, .68, INK]], 6: [[-.5, -.74, GRN], [.5, -.74, GRN], [-.5, .1, RED], [.5, .1, RED], [-.5, .78, RED], [.5, .78, RED]],
  7: [[-.66, -.86, GRN], [0, -.62, GRN], [.66, -.38, GRN], [-.46, .22, RED], [.46, .22, RED], [-.46, .82, RED], [.46, .82, RED]],
  8: [-.84, -.28, .28, .84].flatMap(y => [[-.46, y, INK], [.46, y, INK]]), 9: [[-.76, GRN], [0, RED], [.76, INK]].flatMap(([y, c]) => [[-.68, y, c], [0, y, c], [.68, y, c]])
};
const PR = { 2: 40, 3: 32, 4: 34, 5: 29, 6: 28, 7: 24, 8: 25, 9: 25 };
function face(g, cell, help) {
  let t = cell, red = false;
  if (cell >= 34 && cell < 37) { t = [4, 13, 22][cell - 34]; red = true; }
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = t % 9 + 1;
  if (cell === 37) { // 뒷면: 상감 구름과 매화
    g.strokeStyle = g.fillStyle = 'rgba(244,252,246,.62)'; g.lineWidth = 3; g.beginPath(); g.roundRect(26, 26, CW - 52, CH - 52, 20); g.stroke();
    g.translate(96, 128); for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -21, 13, 16, 0, 0, 7); g.fill(); }
    g.lineWidth = 3.5; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.scale(s, s); g.beginPath(); g.moveTo(-44, 66); g.bezierCurveTo(-48, 50, -26, 46, -22, 58); g.bezierCurveTo(-16, 46, 6, 48, 4, 62); g.bezierCurveTo(22, 54, 32, 64, 26, 74); g.stroke(); g.restore(); }
  } else if (cell === 38) { /* 빈 면 */ }
  else if (t < 9) {
    g.fillStyle = red ? RED : INK; g.font = `104px ${TF}`; g.fillText(NUM[t], 96, 80);
    g.fillStyle = RED; g.font = `98px ${TF}`; g.fillText('萬', 96, 180);
  } else if (t < 18) {
    if (n === 1) {
      dot(g, 96, 128, 66, GRN, RED); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(96, 128, 31, 0, 7); g.fill(); g.restore(); dot(g, 96, 128, 27, RED, GRN);
    } else for (const [x, y, c] of P[n]) dot(g, 96 + x * 66, 128 + y * 94, PR[n], red ? RED : c);
  } else if (t < 27) {
    const c = red ? RED : GRN, X = 96, S = (x, y, h, k, r) => stick(g, X + x, 128 + y, h, red ? RED : k, r);
    if (n === 1) bird(g);
    else if (n === 2) { S(0, -52, 88, GRN); S(0, 52, 88, INK); }
    else if (n === 3) { S(0, -52, 88, GRN); S(-38, 52, 88, GRN); S(38, 52, 88, INK); }
    else if (n === 4) { S(-38, -52, 88, GRN); S(38, -52, 88, INK); S(-38, 52, 88, INK); S(38, 52, 88, GRN); }
    else if (n === 5) { S(-46, -52, 88, c); S(46, -52, 88, INK); S(0, 0, 96, RED); S(-46, 52, 88, INK); S(46, 52, 88, c); }
    else if (n === 6) for (const x of [-46, 0, 46]) { S(x, -52, 88, GRN); S(x, 52, 88, x ? INK : GRN); }
    else if (n === 7) { S(0, -76, 58, RED); for (const x of [-46, 0, 46]) { S(x, -4, 58, x ? GRN : INK); S(x, 68, 58, x ? GRN : INK); } }
    else if (n === 8) for (const k of [-1, 1]) { const m = k < 0 ? GRN : INK; S(-56, k * 54, 88, m); S(56, k * 54, 88, m); S(-19, k * 54, 78, m, k * -0.52); S(19, k * 54, 78, m, k * 0.52); }
    else for (const [x, m] of [[-46, GRN], [0, RED], [46, INK]]) for (const y of [-72, 0, 72]) S(x, y, 60, m);
  } else if (t === 31) {
    g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(34, 42, 124, 172, 12); g.stroke(); g.lineWidth = 3; g.beginPath(); g.roundRect(48, 56, 96, 144, 7); g.stroke();
  } else { g.fillStyle = t === 32 ? GRN : t === 33 ? RED : INK; g.font = `${t === 33 ? 168 : 150}px ${TF}`; g.fillText(HON[t - 27], 96, 130); }
  if (help && t < 34 && cell < 37) {
    g.font = '700 40px "IBM Plex Sans KR",sans-serif'; g.lineWidth = 8; g.strokeStyle = '#f6f1e4'; const s = t < 27 ? String(n) : '동남서북백발중'[t - 27];
    g.strokeText(s, 166, 32); g.fillStyle = red ? RED : '#4c4538'; g.fillText(s, 166, 32);
  }
  g.restore();
}
function atlas(help) {
  const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const g = c.getContext('2d');
  for (let i = 0; i < 39; i++) { const s = document.createElement('canvas'); s.width = CW; s.height = CH; face(s.getContext('2d'), i, help); g.drawImage(s, (i % COLS) * CW, ((i / COLS) | 0) * CH); }
  return c;
}
const cellOf = id => id === 16 ? 34 : id === 52 ? 35 : id === 88 ? 36 : id >> 2;
/* HTML 패널에 쓰는 작은 패 그림 */
const urls = new Map();
function url(cell, help) {
  const k = cell + (help ? 'h' : ''); if (urls.has(k)) return urls.get(k);
  const c = document.createElement('canvas'); c.width = 120; c.height = 172; const g = c.getContext('2d');
  const back = cell === 37, rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  g.fillStyle = back ? '#e2dac6' : '#4f8d7c'; rr(1, 12, 118, 158, 16); g.fill(); g.fillStyle = back ? '#4b8877' : '#d6ccb4'; rr(1, 8, 118, 154, 16); g.fill();
  let l = g.createLinearGradient(0, 0, 60, 158); if (back) { l.addColorStop(0, '#a5d3c3'); l.addColorStop(1, '#5c9f8c'); } else { l.addColorStop(0, '#fffdf6'); l.addColorStop(1, '#ece4d1'); }
  g.fillStyle = l; rr(1, 1, 118, 156, 16); g.fill();
  const s = document.createElement('canvas'); s.width = CW; s.height = CH; face(s.getContext('2d'), cell, help); g.drawImage(s, 7, 9, 106, 141);
  g.save(); rr(1, 1, 118, 156, 16); g.clip(); l = g.createLinearGradient(0, 0, 90, 90); l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 0); g.lineTo(104, 0); g.quadraticCurveTo(50, 30, 0, 84); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; rr(3, 3, 114, 152, 14); g.stroke();
  const u = c.toDataURL(); urls.set(k, u); return u;
}
root.Faces = { atlas, cellOf, url, NAMES, COLS, ROWS };
})(this);
