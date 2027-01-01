/* 사진 점수 계산기의 계산과 사진 읽기 규칙. 화면을 모른다. 점수는 게임과 같은 규칙 엔진(js/engine.js)을 쓴다.
   패 칸 번호: 0-33은 엔진의 패 종류, 34·35·36은 적도라 5만·5통·5삭 */
(function (root) {
'use strict';
const node = typeof module !== 'undefined', R = node ? require('../js/engine.js') : root.Riichi;
const { evaluate, payments, nextDora, shanten } = R;
const type = c => c < 34 ? c : [4, 13, 22][c - 34];
const fresh = () => ({ hand: [], melds: [], dora: [], ura: [], tsumo: false, riichi: 0, ip: false, last: false, rin: false, chan: false, first: false, seat: 28, round: 27, honba: 0, sticks: 0, kiriage: false });
const isKan = m => m.k === 'kan' || m.k === 'ankan';
const men = s => s.melds.every(m => m.k === 'ankan');
const size = s => s.hand.length + s.melds.length * 3;
const faces = s => [...s.hand.map(x => x.c), ...s.melds.flatMap(m => m.t)];
const counts = s => { const c = new Array(34).fill(0); for (const t of [...faces(s), ...s.dora, ...s.ura]) c[type(t)]++; return c; };

/* 세 장이나 네 장이 이어진 묶음인지 */
function meldKind(t) {
  const a = t.map(type).sort((x, y) => x - y);
  if (a.length === 3 && a[0] === a[2]) return 'pon';
  if (a.length === 4 && a[0] === a[3]) return 'kan';
  if (a.length === 3 && a[2] < 27 && a[1] === a[0] + 1 && a[2] === a[0] + 2 && a[0] % 9 < 7) return 'chi';
  return null;
}
/* 이길 때 조건 가운데 서로 맞지 않는 것은 뺀다 */
function conds(s) {
  const m = men(s), riichi = m ? s.riichi : 0, rin = s.tsumo && s.melds.some(isKan) && s.rin, chan = !s.tsumo && s.chan;
  return { riichi, rinshan: rin, chankan: chan, ippatsu: !!riichi && s.ip && !rin, last: s.last && !chan && !rin, first: s.tsumo && s.first && !s.melds.length && !riichi };
}
/* {ev, base, rank} 또는 {why} */
function calc(s, names) {
  const n = size(s), c = counts(s), over = c.findIndex(v => v > 4);
  if (over >= 0) return { why: `${names[over]}이 ${c[over]}장이에요. 같은 패는 네 장까지라서 잘못 읽은 패를 고쳐 주세요.` };
  const hc = new Array(34).fill(0); s.hand.forEach(x => hc[type(x.c)]++);
  if (n < 14) return { why: `패가 ${14 - n}장 모자라요. 아래에서 눌러 넣어 주세요.` };
  if (n > 14) return { why: hc.some(v => v === 4) ? '같은 패 네 장이 깡이면, 그 패를 누르고 깡으로 묶어 주세요.' : `패가 ${n - 14}장 많아요. 남는 패를 눌러 빼 주세요.` };
  if (shanten(hc, s.melds.length) !== -1) return { why: '아직 이긴 모양이 아니에요. 사진과 다른 패가 있는지 봐 주세요.' };
  const k = {}, id = x => { const t = type(x); return t * 4 + (k[t] = (k[t] ?? -1) + 1); };
  const closed = s.hand.map(x => id(x.c)), melds = s.melds.map(m => ({ type: m.k === 'kan' ? 'minkan' : m.k, tiles: m.t.map(id) }));
  let w = s.hand.findIndex(x => x.w); if (w < 0) w = s.hand.length - 1;
  const q = conds(s);
  const ev = evaluate({ closed, melds, win: closed[w], tsumo: s.tsumo, ...q, seat: s.seat, round: s.round,
    dora: s.dora.map(t => nextDora(type(t))), ura: q.riichi ? s.ura.map(t => nextDora(type(t))) : [], red: faces(s).filter(t => t >= 34).length });
  if (!ev) return { why: men(s) ? '모양은 완성됐지만 역이 없어요. 리치나 쯔모였다면 조건에서 골라 주세요.' : '모양은 완성됐지만 역이 없어서 이길 수 없어요.' };
  const up = s.kiriage && ev.base === 1920;
  return { ev, base: up ? 2000 : ev.base, rank: up ? '만관' : ev.rank };
}
function pay(base, s) {
  const N = v => v.toLocaleString('ko-KR'), dealer = s.seat === 27, d = payments(base, 0, s.tsumo ? null : 2, dealer ? 0 : 1, s.honba);
  const text = !s.tsumo ? `버린 사람이 ${N(d[0])}점` : dealer ? `세 사람이 ${N(-d[1])}점씩` : `친이 ${N(-d[1])}점, 나머지 두 사람이 ${N(-d[2])}점씩`;
  return { total: d[0] + s.sticks * 1000, text: text + (s.sticks ? `, 공탁 ${N(s.sticks * 1000)}점` : '') };
}

/* ---------- 사진 읽기 ---------- */
const PROMPT = `You are reading real Japanese riichi mahjong tiles from a photo of one player's WINNING hand. Accuracy matters more than speed.

Tile codes
- Characters (kanji number above 萬): 1m-9m. Circles: 1p-9p. Bamboo sticks: 1s-9s (1s is a bird).
- Red fives (all marks red): 0m, 0p, 0s. Note that a normal 5p or 5s also has one red mark in the centre; only an entirely red one is 0.
- Honors: 1z East 東, 2z South 南, 3z West 西, 4z North 北, 5z White dragon (blank or an empty frame), 6z Green dragon 發, 7z Red dragon 中.
- If you cannot tell a tile at all, write "?".

How to look
- Tiles may be rotated or upside down, and small Arabic numerals may be printed in a corner: use them.
- Go tile by tile, left to right, and COUNT the circles or sticks. Easy to confuse: 6p/8p/9p, 7p/8p, 6s/9s, 7s/8s, 2s/3s, 一二三, 六八九, 4z/7z.
- A riichi set has at most four of each tile, and a winning hand is four groups of three (a kan has four) plus a pair, or seven pairs, or thirteen orphans. Use this to double-check a doubtful tile, but never invent or change a tile that is clearly visible, and never add tiles that are not in the photo.

What goes where
- "hand": the concealed tiles, in photo order, including the winning tile.
- "win": the 0-based index in "hand" of the winning tile, when one tile of the hand is clearly set apart, turned sideways or laid on top. Otherwise null.
- "melds": only called groups, set apart from the hand, usually with one tile turned sideways. A concealed kan shows one or two of its four tiles face down: list all four codes and use type "ankan". Four identical face-up tiles side by side are a "kan", even with none turned sideways. Types: "chi", "pon", "kan", "ankan". A group of the hand that is merely spaced out, or stacked in its own row, is not a meld.
- "dora": face-up dora indicator tiles that lie apart from the hand, such as on the wall. "ura": the indicators beneath them, only if clearly a second row. Write the tile you see, not the dora it points to.
- The hand may be laid out in several rows or in spaced groups: read row by row, top to bottom.
- Ignore discards, walls, other players' tiles and tile backs.
- "unsure": the 0-based indexes in "hand" you are not fully certain of.
- "box": the area holding the hand and melds as [left, top, right, bottom], fractions 0-1 of the FIRST image.
- "found": false if there are no mahjong tiles in the photo.

Reply with only this JSON. Write "look" first: one short note per tile with what you counted.
{"look":"1: 3 circles diagonal; 2: ...","found":true,"hand":["3p","4p","0p"],"win":2,"melds":[{"type":"pon","tiles":["7z","7z","7z"]}],"dora":["2m"],"ura":[],"unsure":[],"box":[0.1,0.4,0.9,0.7]}`;
const AGAIN = `\n\nThe images are the same scene: first the whole photo, then enlarged parts of it from left to right, which overlap a little, so do not list a tile twice. Read the tiles from the enlarged parts. An earlier reading, which may contain mistakes, was: `;

const code = v => {
  const m = /^([0-9])([mpsz])$/.exec(String(v).trim().toLowerCase()); if (!m) return null;
  const n = +m[1], s = 'mpsz'.indexOf(m[2]);
  if (s === 3) return n >= 1 && n <= 7 ? 26 + n : null;
  return n === 0 ? 34 + s : s * 9 + n - 1;
};
/* Claude의 답을 화면 상태로 바꾼다. 믿을 수 없는 값은 버린다 */
function parse(r) {
  const list = v => Array.isArray(v) ? v : [], hand = [], melds = []; let lost = 0;
  const unsure = new Set(list(r && r.unsure).map(Number)), win = r && r.win != null ? Number(r.win) : -1;
  list(r && r.hand).slice(0, 20).forEach((v, i) => { const c = code(v); if (c == null) lost++; else hand.push({ c, q: unsure.has(i), w: i === win }); });
  for (const m of list(r && r.melds).slice(0, 4)) {
    const raw = list(m && m.tiles), t = raw.map(code).filter(c => c != null); lost += raw.length - t.length;
    const k = meldKind(t);
    if (k) melds.push({ k: k === 'kan' && m.type === 'ankan' ? 'ankan' : k, t }); else hand.push(...t.slice(0, 4).map(c => ({ c, q: true, w: false })));
  }
  // 손패에 같은 패가 네 장 있고 그만큼 장수가 남으면 깡으로 묶는다
  const auto = [];
  for (let t = 0; t < 34 && hand.length + melds.length * 3 > 14; t++) {
    const q = hand.filter(x => type(x.c) === t); if (q.length !== 4 || q.some(x => x.w)) continue;
    q.forEach(x => hand.splice(hand.indexOf(x), 1)); melds.push({ k: 'kan', t: q.map(x => x.c) }); auto.push(t);
  }
  const ind = v => list(v).map(code).filter(c => c != null).slice(0, 5);
  let box = list(r && r.box).map(Number); if (box.length !== 4 || box.some(v => !(v >= 0 && v <= 1)) || box[2] - box[0] < .05 || box[3] - box[1] < .02) box = null;
  const known = hand.some(x => x.w); if (!known && hand.length) hand[hand.length - 1].w = true;
  return { found: !!(hand.length || melds.length), hand, melds, dora: ind(r && r.dora), ura: ind(r && r.ura), lost, known, box, auto };
}
const text = c => c >= 34 ? '0' + 'mps'[c - 34] : c >= 27 ? c - 26 + 'z' : c % 9 + 1 + 'mps'[(c / 9) | 0];
const API = { type, fresh, isKan, men, size, counts, meldKind, conds, calc, pay, PROMPT, AGAIN, parse, code, text };
if (node) module.exports = API; else root.Core = API;
})(this);
