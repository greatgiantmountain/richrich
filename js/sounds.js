/* 소리 시안 비교 페이지. 게임과 같은 순서와 간격으로 소리를 낸다 */
(() => {
'use strict';
const $ = i => document.getElementById(i), snd = new Sound({ mat: 0, set: 0, hit: 80, tone: 70, music: 0, mute: false });
const INFO = [['felt', '펠트', '천을 깐 상과 피아노. 따뜻하고 포근해요.'], ['wood', '나무결', '나무를 톡 치는 소리와 낮은 나무 건반. 담백해요.'], ['drop', '물방울', '둥근 물방울 소리와 은은한 울림. 맑고 가벼워요.'], ['hush', '속삭임', '선율 없이 손끝으로 두드리는 소리. 가장 조용해요.'], ['now', '지금 소리', '비교용으로 넣었어요.']];
let kit = 'felt', scene = 'turn', live = [], timers = [];
const real = snd.play.bind(snd); snd.play = (...a) => { const s = real(...a); if (s) live.push(s); return s; };

const P = [0, .6, 0, -.6], at = (t, f) => timers.push(setTimeout(f, t * 1000)), say = (t, s) => at(t, () => { $('say').textContent = s; });
const lit = (t, n) => at(t, () => { const b = $('book').children[n]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 320); });
const tile = (n, v, p, t) => { snd.tile(n * 4 + 1, v, p, t); lit(t, n); };
function shuffle(t) { say(t, '패를 섞어요'); for (let i = 0; i < 10; i++) snd.slide(.45, Math.random() - .5, t + i * .22); for (let u = 0; u < 2.3; u += .02 + Math.random() * .035) Math.random() < .12 ? snd.clack(.15 + Math.random() * .3, Math.random() - .5, t + u) : snd.tick(.15 + Math.random() * .5, Math.random() - .5, t + u); return t + 2.5; }
function deal(t) { say(t, '패를 나눠요'); for (let i = 0; i < 12; i++) { const p = i % 4, u = t + i * .09; snd.slide(.35, P[p], u); for (let k = 0; k < (p ? 2 : 4); k++) snd.clack(p ? .2 : .42, P[p], u + .2 + k * .022); } for (let i = 0; i < 9; i++) snd.tick(.4, (i - 4) * .1, t + 1.5 + i * .022); snd.fx('dora', undefined, { vol: .7, delay: t + 1.9 }); return t + 2.8; }
function turn(t, p, n, ri) { say(t, `${['내가', '범이가', '달토가', '부엉이가'][p]} ${Faces.NAMES[n]}${n === 29 ? '를' : '을'} 버려요`); snd.slide(.22, P[p], t); p ? snd.tick(.3, P[p], t + .19) : snd.clack(.35, .3, t + .23); const u = t + .45, d = ri ? .38 : .27; snd.slide(.3, P[p], u); snd.clack(ri ? 1.1 : .85, P[p] * .6, u + d); tile(n, p ? .7 : .95, P[p] * .6, u + d + .012); return u + d + .3; }
function turns(t, l) { l.forEach((n, i) => { t = turn(t, i % 4, n); }); return t; }
function call(t, k) { say(t, { chi: '치', pon: '퐁', kan: '깡' }[k] + '!'); snd.fx('call', k, { delay: t, pan: .3 }); for (let i = 0; i < 3; i++) snd.clack(.75, .3, t + .22 + i * .045); return t + 1; }
function riichi(t) { say(t, '리치!'); snd.fx('riichi', undefined, { vol: .9, delay: t }); t = turn(t + .7, 0, 27, true); say(t - .1, '리치봉을 내요'); snd.play('stick', undefined, { vol: .8, delay: t + .2 }); return t + 1.1; }
function win(t, k) { say(t, ['화료', '만관 화료', '역만!'][k]); snd.play('slam', undefined, { delay: t + .32 }); snd.clack(1, 0, t + .32); for (let i = 0; i < 6; i++) snd.clack(.4, 0, t + .88 + i * .03); [1, 2, 3, 10, 11, 12, 20, 21, 22, 31, 31, 31, 4, 4].forEach((n, i) => { tile(n, .62, (i - 7) * .06, t + 1.25 + i * .07); snd.tick(.3, (i - 7) * .06, t + 1.25 + i * .07); }); snd.fx('win', k, { delay: t + 2.4 }); return t + 2.4 + [3.4, 5, 7.4][k]; }
const SC = {
  turn: ['패 버리기', t => turns(t, [2, 13, 24, 28])], flow: ['한 판 이어 듣기', t => win(riichi(turns(call(turns(deal(shuffle(t)), [8, 15, 19]), 'pon'), [5, 32, 22, 10])), 0)],
  mix: ['섞고 나누기', t => deal(shuffle(t))], call: ['치 · 퐁 · 깡', t => call(call(call(t, 'chi'), 'pon'), 'kan')], riichi: ['리치', riichi], win: ['화료', t => win(t, 0)], yaku: ['역만', t => win(t, 2)]
};
function stop() { live.forEach(s => { try { s.stop(); } catch { /* 이미 끝난 소리 */ } }); live = []; timers.forEach(clearTimeout); timers = []; snd.last = {}; $('book').querySelectorAll('.on').forEach(b => b.classList.remove('on')); }
function mark() { document.querySelectorAll('[data-kit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kit === kit)); document.querySelectorAll('[data-sc]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sc === scene)); }
function ready() { snd.unlock(); snd.kit = kit === 'now' ? null : KITS[kit]; level(); }
const level = () => { if (snd.master) snd.master.gain.value = $('vol').value / 80; };
/* 처음 쓰는 소리를 먼저 다 만든 다음, 시계를 맞춰 한꺼번에 예약한다 */
function go() {
  stop(); mark(); ready(); const p = snd.play; snd.play = (n, a) => { snd.get(n, a); }; SC[scene][1](0); timers.forEach(clearTimeout); timers = []; snd.last = {}; snd.play = p;
  const end = SC[scene][1](.08); say(end, '다시 들으려면 장면이나 소리를 눌러 주세요.');
}
$('kits').innerHTML = INFO.map(([k, n, d]) => `<button type="button" data-kit="${k}"><b>${n}</b>${d}</button>`).join(''); $('scenes').innerHTML = Object.entries(SC).map(([k, [n]]) => `<button type="button" data-sc="${k}">${n}</button>`).join('');
$('book').innerHTML = Faces.NAMES.map((n, i) => `<button type="button" data-t="${i}" aria-label="${n}"><img alt="" src="${Faces.url(i)}"></button>`).join('');
$('kits').onclick = e => { const b = e.target.closest('[data-kit]'); if (b) { kit = b.dataset.kit; go(); } }; $('scenes').onclick = e => { const b = e.target.closest('[data-sc]'); if (b) { scene = b.dataset.sc; go(); } };
$('book').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; stop(); ready(); const n = +b.dataset.t; $('say').textContent = Faces.NAMES[n]; snd.clack(.85); tile(n, .95, 0, .012); };
$('stop').onclick = () => { stop(); $('say').textContent = '멈췄어요.'; }; $('vol').oninput = level; for (const e of ['pointerdown', 'pointerup']) addEventListener(e, () => snd.unlock(), true);
mark(); window.lab = { snd, SC, KITS, stop };
})();
