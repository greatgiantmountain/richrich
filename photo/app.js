/* 사진 점수 계산기의 화면. 패를 읽는 일은 페이지를 연 사람의 Claude에게 맡긴다 */
{
const $ = id => document.getElementById(id), C = Core, N = Faces.NAMES.concat('적5만', '적5통', '적5삭'), W = '동남서북', KEY = 'photo.score';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const items = (t, w) => t.split(' ').map((x, i, a) => ({ c: C.code(x), q: false, w: i === (w ?? a.length - 1) }));
const example = () => ({ ...C.fresh(), hand: items('2m 3m 4m 3p 4p 0p 6s 7s 8s 8p 8p 3s 4s 5s'), dora: [C.code('7p')], riichi: 1 });
let s = example(), title = '예시 손패', sel = null, mode = 'hand', adding = false, old = [], shots = [], last = null, ctl = null, status = '사진은 Claude가 읽어요. 패가 크고 또렷하게 나올수록 정확해요.';
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ seat: s.seat, round: s.round, kiriage: s.kiriage, last: title === '예시 손패' ? null : s })); } catch {} };
try { // 새로고침해도 마지막 손패와 바람을 이어서 쓴다. 사진은 남기지 않는다
  const { last: l, ...k } = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.assign(s, k);
  if (l && Array.isArray(l.hand) && Array.isArray(l.melds)) { s = { ...C.fresh(), ...l }; title = '지난 손패'; }
} catch {}

const img = (c, alt = N[c]) => `<img src="${Faces.url(c, true)}" alt="${alt || ''}">`, back = () => `<img src="${Faces.url(-1)}" alt="뒷면">`;
const btn = (a, v, n, on, off) => `<button type="button" data-a="${a}" data-v="${v}"${on == null ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${n}</button>`;
const line = (n, h) => `<div class="line"><span>${n}</span><div class="row">${h}</div></div>`;
const step = (n, k) => line(n, `<button type="button" data-a="step" data-v="${k},-1" aria-label="${n} 줄이기"${s[k] ? '' : ' disabled'}>−</button><output>${s[k]}</output><button type="button" data-a="step" data-v="${k},1" aria-label="${n} 늘리기"${s[k] < 20 ? '' : ' disabled'}>+</button>`);
const on = (z, i) => !!sel && sel.z === z && sel.i === i;

/* 고른 패로 만들 수 있는 묶음: 손패에서 뺄 자리들 */
function bundle(i, k) {
  const t = C.type(s.hand[i].c), find = (x, used) => s.hand.findIndex((h, j) => !used.includes(j) && C.type(h.c) === x);
  const take = l => { const u = []; for (const x of l) { const j = x === t && !u.includes(i) ? i : find(x, u); if (j < 0) return null; u.push(j); } return u; };
  if (k === 'pon') return take([t, t, t]);
  if (k === 'kan') return take([t, t, t, t]);
  if (t >= 27) return null;
  for (const a of [t, t - 1, t - 2]) if (a >= 0 && ((a / 9) | 0) === ((t / 9) | 0) && a % 9 < 7) { const u = take([a, a + 1, a + 2]); if (u) return u; }
  return null;
}
function draw() {
  $('hTitle').textContent = title;
  $('hand').innerHTML = s.hand.map((x, i) => `<button type="button" class="t${x.q ? ' q' : ''}${x.w ? ' w' : ''}" data-a="sel" data-v="hand,${i}" aria-pressed="${on('hand', i)}" aria-label="${N[x.c]}${x.w ? ', 이긴 패' : ''}${x.q ? ', 확실하지 않음' : ''}">${img(x.c, '')}</button>`).join('')
    + s.melds.map((m, i) => `<button type="button" class="t m" data-a="sel" data-v="melds,${i}" aria-pressed="${on('melds', i)}" aria-label="${{ chi: '치', pon: '퐁', kan: '깡', ankan: '안깡' }[m.k]} ${N[m.t[0]]}">${m.t.map((c, j) => m.k === 'ankan' && (j === 0 || j === 3) ? back() : img(c, '')).join('')}</button>`).join('')
    || '<p>아래에서 패를 눌러 넣거나 사진을 찍어 주세요.</p>';
  $('inds').innerHTML = [['dora', '도라 표시패'], ['ura', '뒷도라 표시패']].filter(([k]) => s[k].length).map(([k, n]) => `<div class="row ind"><span>${n}</span>${s[k].map((c, i) => `<button type="button" class="t" data-a="sel" data-v="${k},${i}" aria-pressed="${on(k, i)}" aria-label="${N[c]}">${img(c, '')}</button>`).join('')}</div>`).join('');
  const open = !!sel || adding || C.size(s) < 14; let h;
  if (sel) {
    const x = sel.z === 'hand' ? s.hand[sel.i] : null, m = sel.z === 'melds' ? s.melds[sel.i] : null;
    h = m ? `<p>묶음을 골랐어요. 패를 바꾸려면 먼저 풀어 주세요.</p><div class="row">${btn('free', '', '묶음 풀기')}${C.isKan(m) ? btn('ankan', '', '안깡', m.k === 'ankan') : ''}`
      : `<p><b>${N[x ? x.c : s[sel.z][sel.i]]}</b>을 골랐어요. 아래에서 맞는 패를 누르면 바뀌어요.</p><div class="row">${x ? btn('win', '', '이긴 패', x.w) + [['chi', '치로 묶기'], ['pon', '퐁으로 묶기'], ['kan', '깡으로 묶기']].filter(([k]) => s.melds.length < 4 && bundle(sel.i, k)).map(([k, n]) => btn('tie', k, n)).join('') : ''}`;
    h += btn('del', '', '빼기') + btn('off', '', '닫기') + '</div>';
  } else if (!open) h = `<div class="row"><span>틀린 패는 눌러서 고쳐요.</span>${btn('add', '', '패 넣기')}</div>`;
  else h = `<p>넣을 곳을 고르고 아래에서 패를 눌러요.</p><div class="row">${btn('mode', 'hand', '손패', mode === 'hand') + btn('mode', 'dora', '도라 표시패', mode === 'dora') + btn('mode', 'ura', '뒷도라 표시패', mode === 'ura', !s.riichi || !C.men(s))}${C.size(s) >= 14 ? btn('add', '', '닫기') : ''}</div>`;
  $('sel').innerHTML = `<div class="sel">${h}</div>`;
  $('keys').hidden = !open;
  const cnt = C.counts(s), lock = sel ? sel.z === 'melds' : mode === 'hand' ? C.size(s) >= 18 : s[mode].length >= 5;
  $('keys').innerHTML = [0, 1, 2].flatMap(k => [...Array(9).keys()].map(i => k * 9 + i).concat(34 + k)).concat([27, 28, 29, 30, 31, 32, 33])
    .map(c => `<button type="button" data-a="key" data-v="${c}" aria-label="${N[c]}"${c >= 34 ? ' class="r"' : ''}${lock || cnt[C.type(c)] >= 4 && !(sel && C.type(current()) === C.type(c)) ? ' disabled' : ''}>${img(c, '')}</button>`).join('');
  const men = C.men(s), kan = s.melds.some(C.isKan);
  $('cond').innerHTML = line('이긴 방법', btn('set', 'tsumo,0', '론', !s.tsumo) + btn('set', 'tsumo,1', '쯔모', s.tsumo))
    + line('리치', [[0, '안 함'], [1, '리치'], [2, '더블 리치']].map(([v, n]) => btn('set', `riichi,${v}`, n, (men ? s.riichi : 0) === v, !men)).join(''))
    + line('내 바람', [...W].map((w, i) => btn('set', `seat,${27 + i}`, w + (i ? '' : ' (친)'), s.seat === 27 + i)).join(''))
    + line('판의 바람', [...W].slice(0, 3).map((w, i) => btn('set', `round,${27 + i}`, w, s.round === 27 + i)).join(''))
    + line('그 밖에', btn('flag', 'ip', '일발', s.ip, !men || !s.riichi) + btn('flag', 'last', '마지막 패', s.last) + btn('flag', 'rin', '영상개화', s.rin, !s.tsumo || !kan) + btn('flag', 'chan', '창깡', s.chan, s.tsumo) + btn('flag', 'first', s.seat === 27 ? '천화' : '지화', s.first, !s.tsumo || s.melds.length || s.riichi))
    + step('본장', 'honba') + step('공탁', 'sticks') + line('모임 규칙', btn('flag', 'kiriage', '4판 30부, 3판 60부는 만관', s.kiriage));
  const r = C.calc(s, N);
  if (r.ev) {
    const e = r.ev, p = C.pay(r.base, s), sum = e.det && e.det.reduce((a, x) => a + x[1], 0);
    $('yaku').innerHTML = `<h2>역</h2><ul>${e.yaku.map(y => `<li>${esc(y[0])}<span>${e.yakuman ? '역만' : y[1] + '판'}</span></li>`).join('')}</ul>${e.det && !e.yakuman ? `<p>${e.fu}부: ${e.det.map(([n, f]) => `${n} ${f}`).join(' + ')}${sum !== e.fu ? ` = ${sum}, 10부 단위로 올림` : ''}</p>` : ''}`;
    $('bar').innerHTML = `<i>${e.yakuman ? r.rank : `${e.han}판 ${e.fu}부 ${r.rank}`}</i><b>${p.total.toLocaleString('ko-KR')}점</b><p>${p.text}</p><p class="as">${[W[s.seat - 27] + '가', s.tsumo ? '쯔모' : '론', ['리치 안 함', '리치', '더블 리치'][men ? s.riichi : 0], s.honba ? s.honba + '본장' : ''].filter(Boolean).join(', ')}일 때</p>`;
  } else { $('yaku').innerHTML = ''; $('bar').innerHTML = `<p>${r.why}</p>`; }
  store(); $('bUndo').disabled = !old.length; $('status').textContent = status;
  $('bAgain').hidden = !!ctl || !last; $('bStop').hidden = !ctl; $('cloth').classList.toggle('busy', !!ctl);
}
const current = () => sel.z === 'hand' ? s.hand[sel.i].c : sel.z === 'melds' ? s.melds[sel.i].t[0] : s[sel.z][sel.i];
const save = () => { old.push(JSON.stringify([s, title])); if (old.length > 40) old.shift(); };
const fixWin = () => { if (s.hand.length && !s.hand.some(x => x.w)) s.hand[s.hand.length - 1].w = true; };
const setWin = i => s.hand.forEach((x, j) => { x.w = j === i; });
const A = {
  sel(v) { const [z, i] = v.split(','); sel = on(z, +i) ? null : { z, i: +i }; }, off() { sel = null; }, mode(v) { mode = v; }, add() { adding = !adding; mode = 'hand'; },
  key(v) {
    save(); const c = +v;
    if (sel) { if (sel.z === 'hand') Object.assign(s.hand[sel.i], { c, q: false }); else s[sel.z][sel.i] = c; sel = null; }
    else if (mode === 'hand') { s.hand.push({ c, q: false, w: false }); setWin(s.hand.length - 1); adding = true; } else s[mode].push(c);
  },
  del() { save(); s[sel.z].splice(sel.i, 1); sel = null; fixWin(); }, win() { save(); setWin(sel.i); sel = null; },
  tie(k) { save(); const u = bundle(sel.i, k), t = u.map(j => s.hand[j].c); s.hand = s.hand.filter((_, j) => !u.includes(j)); s.melds.push({ k, t }); sel = null; fixWin(); },
  free() { save(); const [m] = s.melds.splice(sel.i, 1); s.hand.unshift(...m.t.map(c => ({ c, q: false, w: false }))); sel = null; },
  ankan() { save(); const m = s.melds[sel.i]; m.k = m.k === 'ankan' ? 'kan' : 'ankan'; },
  set(v) { save(); const [k, x] = v.split(','); s[k] = k === 'tsumo' ? !!+x : +x; if (mode === 'ura' && !s.riichi) mode = 'hand'; },
  flag(k) { save(); s[k] = !s[k]; }, step(v) { save(); const [k, d] = v.split(','); s[k] = Math.max(0, s[k] + +d); }
};
document.querySelector('main').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; A[b.dataset.a](b.dataset.v); draw();
  const q = z => document.querySelector(z), same = q(`[data-a="${b.dataset.a}"][data-v="${b.dataset.v}"]:not(:disabled)`);
  (same && same.offsetParent ? same : q('#sel button'))?.focus({ preventScroll: true });
});
$('bUndo').onclick = () => { const l = old.pop(); if (l) [s, title] = JSON.parse(l); sel = null; draw(); };
$('bClear').onclick = () => { save(); s = { ...C.fresh(), seat: s.seat, round: s.round, kiriage: s.kiriage }; title = '손패'; sel = null; mode = 'hand'; adding = false; draw(); };

/* ---------- 사진 ---------- */
const load = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no({ code: 'image_rejected' }); i.src = URL.createObjectURL(f); });
/* 사진의 한 부분을 JPEG로 만든다 */
const cut = (im, x, y, w, h, side = 2200) => new Promise((ok, no) => {
  const k = Math.min(2, side / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(im, x, y, w, h, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no({ code: 'image_rejected' }), 'image/jpeg', .92);
});
const whole = im => cut(im, 0, 0, im.naturalWidth, im.naturalHeight);
async function parts(im, box) { // 손패가 있는 곳만 잘라 겹치게 두 장으로 키운다
  const w = im.naturalWidth, h = im.naturalHeight, [l, t, r, b] = box || [0, 0, 1, 1], px = .03, py = Math.max(.04, (b - t) * .25);
  const x0 = Math.max(0, l - px) * w, x1 = Math.min(1, r + px) * w, y0 = Math.max(0, t - py) * h, y1 = Math.min(1, b + py) * h, half = (x1 - x0) * .56;
  return [await cut(im, x0, y0, half, y1 - y0), await cut(im, x1 - half, y0, half, y1 - y0)];
}
const SAY = { not_granted: '사진을 읽으려면 Claude 사용을 허용해 주세요. 새로고침하면 다시 물어봐요.', rate_limited: '지금은 Claude 사용 한도에 걸렸어요. 잠시 뒤에 다시 해 주세요.', session_expired: 'Claude에 다시 로그인해 주세요.', image_rejected: '이 사진은 열 수 없어요. 다른 사진으로 해 주세요.', images_unavailable: '이 화면에서는 사진을 읽을 수 없어요. claude.ai에서 로그인하고 열어 주세요.', invalid_json: '패를 제대로 읽지 못했어요. 다시 시도해 주세요.', cancelled: '읽기를 멈췄어요.' };
async function read(again) {
  if (ctl) ctl.abort();
  const my = ctl = new AbortController(); status = again ? '패를 확대해서 꼼꼼히 다시 읽고 있어요. 1분쯤 걸릴 수 있어요.' : '패를 읽고 있어요. 보통 1분 안에 끝나요.'; draw();
  try {
    const sample = window.claude && await claude.use('sample'), lim = sample && await sample.limits().catch(() => null);
    if (my.signal.aborted) return;
    if (!lim || !lim.images) throw { code: 'images_unavailable' };
    let images = [], prompt = C.PROMPT;
    if (again) {
      const n = Math.max(1, lim.images.maxCount); images.push(await whole(shots[0]), ...(await parts(shots[0], last.box)));
      for (const im of shots.slice(1)) images.push(await whole(im));
      images = images.slice(0, n);
      prompt += C.AGAIN + JSON.stringify({ hand: last.hand.map(x => C.text(x.c)), melds: last.melds.map(m => m.t.map(C.text)) }) + (shots.length > 1 ? '\nAny further images are other photos of the same win, such as the dora indicators.' : '');
    } else { for (const im of shots.slice(0, Math.max(1, lim.images.maxCount))) images.push(await whole(im)); if (images.length > 1) prompt += '\n\nThe images are photos of the same win, for example the hand and the dora indicators. Do not list a tile twice.'; }
    const r = C.parse(await sample.json(prompt, { images, signal: my.signal, modelTier: again ? 'complex' : 'default', cache: false }));
    if (ctl !== my) return;
    if (!r.found) { status = '사진에서 마작패를 찾지 못했어요. 패 앞면이 보이게 가까이서 찍어 주세요.'; return; }
    save(); last = r; sel = null; mode = 'hand'; adding = false; title = '읽은 패';
    const keep = again ? s : { ...C.fresh(), seat: s.seat, round: s.round, honba: s.honba, sticks: s.sticks, kiriage: s.kiriage };
    s = { ...keep, hand: r.hand.map(x => ({ ...x })), melds: r.melds, dora: r.dora.length || !again ? r.dora : s.dora, ura: r.ura.length || !again ? r.ura : s.ura };
    const carry = again ? '' : [s.honba ? `${s.honba}본장` : '', s.sticks ? `공탁 ${s.sticks}개` : ''].filter(Boolean).join(', ');
    const q = r.hand.filter(x => x.q).length;
    status = ['다 읽었어요. 사진과 같은지 보고 조건을 골라 주세요.', q ? `주황색 테두리 ${q}장은 확실하지 않아요.` : '', r.auto.length ? '같은 패 네 장은 깡으로 묶었어요. 안깡이면 눌러서 바꿔 주세요.' : '', carry ? `${carry}은 아까 고른 그대로예요.`.replace('개은', '개는') : '', r.lost ? `${r.lost}장은 읽지 못했어요.` : '', r.known ? '' : '이긴 패를 알 수 없어서 맨 끝 패로 두었어요.', r.dora.length ? '' : '도라 표시패는 보이지 않았어요.'].filter(Boolean).join(' ');
  } catch (e) { if (ctl === my) status = SAY[e && e.code] || '사진을 읽다가 문제가 생겼어요. 잠시 뒤에 다시 해 주세요.'; }
  finally { if (ctl === my) { ctl = null; draw(); show(); } }
}
// 사진 아래쪽과 읽은 패가 함께 보이도록 내린다
function show() { if (!last) return; const b = $('hand').getBoundingClientRect().bottom + 16 - $('bar').getBoundingClientRect().top; if (b > 0) scrollBy({ top: b, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
async function take(files) {
  const f = [...files].filter(x => !x.type || x.type.startsWith('image/')).slice(0, 3); if (!f.length) return;
  try { const l = await Promise.all(f.map(load)); shots.forEach(i => URL.revokeObjectURL(i.src)); shots = l; last = null; }
  catch { status = SAY.image_rejected; draw(); return; }
  $('guide').hidden = true; $('shots').hidden = false; $('shots').replaceChildren(...shots.map(i => { i.alt = '올린 사진'; return i; })); read(false);
}
for (const id of ['fCam', 'fPick']) $(id).onchange = e => { const f = [...e.target.files]; e.target.value = ''; take(f); };
$('bAgain').onclick = () => read(true); $('bStop').onclick = () => { if (ctl) ctl.abort(); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); take(e.dataTransfer.files); });

function guide() {
  const p = (id, t) => { $(id).innerHTML = t.split(' ').map(x => img(C.code(x), '')).join(''); };
  p('gDora', '7p'); p('gHand', '2m 3m 4m 3p 4p 0p 6s 7s 8s 8p'); p('gWin', '8p'); p('gMeld', '7z 7z 7z');
}
const start = d => { if (d && d.s) { ({ s, title, status } = d); old = d.old || []; } draw(); guide(); };
const hot = window.claude && claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s, title, old, status: ctl ? '' : status }));
// 패 그림은 한 번 그려 두고 쓰므로 한자 글꼴을 잠깐 기다린다
const font = document.fonts.load('700 100px "Zen Maru Gothic"', '一二三四五六七八九萬東南西北發中').catch(() => {});
Promise.race([font, new Promise(r => setTimeout(r, 2500))]).then(() => { if (hot && hot.ready) hot.ready(start); else start(hot && hot.data); });
}
