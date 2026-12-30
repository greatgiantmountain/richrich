/* 마작 배우기. 문제를 푸는 짧은 수업과, 패산을 정해 둔 연습 두 판 */
(function (root) {
'use strict';
const OFF = { m: 0, p: 9, s: 18, z: 27 }, parse = s => { const o = []; for (const [, n, k] of s.matchAll(/(\d+)([mpsz])/g)) for (const d of n) o.push(OFF[k] + +d - 1); return o; };
const pic = t => `<img src="${Faces.url(t, true)}" alt="${Faces.NAMES[t]}">`, pics = s => parse(s).map(pic).join('');
const row = (l, sm) => `<div class="gs${sm ? ' sm' : ''}">${l.map(([s, n]) => `<div class="g3"><div>${pics(s)}</div>${n || ''}</div>`).join('')}</div>`;

/* pick: 패를 눌러 고르기, op: 보기에서 고르기. yes는 정답, [맞았을 때, 틀렸을 때] */
const steps = () => [ // 글꼴을 읽은 뒤에 그려야 해서 열 때 만든다
 
  { t: '세 장씩 넷, 짝 하나', h: `<p>마작은 네 명이 번갈아 패를 한 장씩 뽑고 버리면서, <b>14장짜리 완성된 손</b>을 가장 먼저 만드는 게임이에요.</p><p>완성된 손은 거의 언제나 <b>세 장짜리 묶음 넷과 같은 패 두 장인 짝 하나</b>로 이루어져요. 이렇게 완성해서 이기는 것을 ‘화료’라고 해요.</p>${row([['234m', '묶음'], ['567p', '묶음'], ['345s', '묶음'], ['999s', '묶음'], ['55z', '짝']])}` },
  { t: '패는 네 종류예요', h: `<p>숫자패는 <b>만, 통, 삭</b> 세 무늬로 1부터 9까지 있어요. 나머지는 숫자가 없는 <b>글자패</b>예요. 같은 패가 네 장씩 들어 있어요.</p>${row([['123456789m', '만: 한자로 쓴 숫자'], ['123456789p', '통: 동그라미의 수'], ['123456789s', '삭: 막대의 수. 1삭만 새 그림'], ['1234567z', '글자패: 동 남 서 북 백 발 중']], 1)}<p>한자를 몰라도 괜찮아요. 수업과 연습에서는 패 구석에 숫자와 이름을 적어 둘게요.</p>` },
  { t: '무늬를 구별해 봐요', h: '<p>동그라미가 그려진 패가 통이에요. 개수가 곧 숫자예요.</p>', ask: '통을 모두 눌러 보세요.', pick: '3m5p7s2p1z9p6s', yes: '529p', ok: '맞아요. 5통, 2통, 9통이에요.', no: '이 패는 통이 아니에요. 동그라미를 찾아보세요.' },
  { t: '묶음은 두 가지예요', h: `<p>같은 무늬에서 <b>숫자가 이어지는 셋</b>(슌쯔), 또는 <b>똑같은 패 셋</b>(커쯔)이 묶음이에요. 글자패는 이어지지 않아서 똑같은 셋만 돼요.</p>${row([['234p', '이어지는 셋'], ['888m', '똑같은 셋'], ['777z', '똑같은 셋']])}`, ask: '묶음이 아닌 것은 어느 것일까요?', op: [['456s', ''], ['3m4p5s', ''], ['222z', '']], yes: 1, ok: '맞아요. 숫자는 이어져도 무늬가 서로 달라서 묶음이 아니에요.', no: '이건 올바른 묶음이에요. 무늬가 섞인 것을 찾아보세요.' },
  { t: '무엇을 기다릴까요', h: `<p>4만과 5만이 있어요. 한 장만 더 오면 이어지는 묶음이 돼요.</p>${row([['45m', '']])}`, ask: '묶음을 완성하는 패를 모두 눌러 보세요.', pick: '2m3m4p6m7m6s', yes: '36m', ok: '맞아요. 양쪽 어디로든 완성되니까 기다리기 좋은 모양이에요.', no: '이 패로는 4만, 5만과 이어지지 않아요.' },
  { t: '한 장 뽑고, 한 장 버려요', h: '<p>평소에는 13장을 들고 있어요. 내 차례에 한 장을 뽑아 14장이 되면, <b>필요 없는 한 장을 버려</b> 다시 13장으로 만들어요.</p><p>묶음도 짝도 되기 어려운 외톨이 패부터 버리면 돼요.</p>', ask: '어느 패를 버리면 좋을까요?', pick: '234m567p34s678s88s4z', hand: 1, yes: '4z', ok: '맞아요. 북은 한 장뿐이고 이어질 수도 없는 외톨이예요.', no: '이 패는 묶음이나 짝에 쓰이고 있어요. 혼자 떨어진 패를 찾아보세요.' },
  { t: '한 장만 남은 상태', h: `<p>한 장만 더 오면 완성되는 상태를 <b>텐파이</b>라고 해요. 마지막 한 장을 내가 뽑으면 <b>쯔모</b>, 다른 사람이 버린 패로 완성하면 <b>론</b>이라고 외치고 이겨요.</p>${row([['234m'], ['567p'], ['678s'], ['88s'], ['34s', '여기가 미완성']], 1)}`, ask: '이 손을 완성하는 패를 모두 눌러 보세요.', pick: '2s5s6p8s1z', yes: '25s', ok: '맞아요. 2삭이면 2·3·4, 5삭이면 3·4·5가 돼요.', no: '이 패로는 3삭, 4삭이 묶음이 되지 않아요.' },
  { t: '남이 버린 패를 가져와요', h: `<p>다른 사람이 버린 패로 묶음을 만들 수도 있어요. 이것을 ‘울기’라고 해요.</p><p><b>퐁</b>: 같은 패 두 장이 있을 때, 누가 버려도 가져와요.<br><b>치</b>: 이어지는 묶음이 될 때, 내 왼쪽 사람이 버린 것만 가져와요.<br><b>깡</b>: 같은 패 네 장을 모아요. 대신 한 장을 더 뽑아요.</p><p>빨라지지만, 가져온 묶음은 모두에게 보이고 나중에 배울 리치를 못 하게 돼요.</p>`, ask: '나에게 발이 두 장 있고, 맞은편 사람이 발을 버렸어요. 무엇을 할 수 있을까요?', op: [['', '치'], ['', '퐁'], ['', '깡']], yes: 1, ok: '맞아요. 똑같은 패 셋이 되니까 퐁이에요.', no: '치는 이어지는 숫자일 때, 깡은 같은 패 네 장일 때예요.' },
  { t: '이기려면 ‘역’이 필요해요', h: '<p>모양을 완성해도 <b>역</b>이라는 조건을 하나 이상 갖춰야 이길 수 있어요. 처음에는 이 세 가지만 기억하면 충분해요.</p><p><b>리치</b>: 한 번도 울지 않고 텐파이가 되면 선언해요.<br><b>탕야오</b>: 2부터 8까지의 숫자패만 써요.<br><b>역패</b>: 백, 발, 중 가운데 하나를 세 장 모아요. 내 자리의 바람이나 지금 판의 바람도 돼요.</p>', ask: '탕야오가 되는 손은 어느 쪽일까요?', op: [['123m456p789s234s99p', ''], ['234m678m345p456s55p', '']], yes: 1, ok: '맞아요. 1과 9, 글자패가 하나도 없어요.', no: '이 손에는 1이나 9가 들어 있어서 탕야오가 아니에요.' },
  { t: '리치, 가장 든든한 무기', h: '<p>울지 않고 텐파이가 되면 1,000점을 걸고 <b>리치</b>를 외칠 수 있어요. 그것만으로 역이 하나 생겨요. 대신 그 뒤로는 손을 바꿀 수 없어요.</p><p>한 가지 조심할 점이 있어요. <b>내가 기다리는 패를 전에 버린 적이 있으면 론을 할 수 없어요.</b> 이것을 ‘후리텐’이라고 해요. 직접 뽑는 쯔모는 할 수 있어요.</p>', ask: '5통을 기다리는데, 나는 아까 5통을 버렸어요. 다른 사람이 5통을 버리면?', op: [['', '론으로 이긴다'], ['', '론을 할 수 없다']], yes: 1, ok: '맞아요. 이럴 때는 직접 뽑기를 기다리거나, 기다리는 패를 바꿔야 해요.', no: '후리텐이라서 론은 할 수 없어요.' },
  { t: '점수를 올려 주는 도라', h: `<p>상 가운데에 뒤집힌 패 한 장이 <b>도라 표시패</b>예요. 그 <b>다음 숫자</b>가 도라이고, 가지고 이기면 한 장마다 점수가 올라가요. 9 다음은 1이에요.</p><p>도라는 역이 아니라 덤이라서, 도라만으로는 이길 수 없어요. 붉은색으로 그린 5도 도라로 쳐요.</p>${row([['4s', '표시패']])}`, ask: '그러면 도라는 무엇일까요?', pick: '3s4s5s5p', yes: '5s', ok: '맞아요. 4삭 다음인 5삭이 도라예요.', no: '표시패의 바로 다음 숫자를 찾아보세요.' },
  { t: '연습 1. 리치로 이기기', h: '<p>이제 진짜 상에 앉아 볼까요? 무엇을 하면 되는지 위쪽에서 하나씩 알려 드릴게요.</p><p>목표는 <b>울지 않고 텐파이를 만들어 리치</b>를 거는 거예요. 1분 정도 걸려요.</p>', play: 0 },
  { t: '연습 2. 퐁으로 빠르게 이기기', h: `<p>이번에는 <b>역패</b>를 노려요. 발이 두 장 있을 때 누군가 발을 버리면 퐁을 해서 바로 역을 만들 수 있어요.</p>${row([['66z', '발 두 장'], ['6z', '한 장 더']])}`, play: 1 },
  { t: '이제 둘 수 있어요', h: '<p>외울 것은 세 가지예요.</p><p><b>하나.</b> 묶음 넷과 짝 하나를 만들어요.<br><b>둘.</b> 외톨이 글자패부터 버려요.<br><b>셋.</b> 울지 않고 텐파이가 되면 리치를 걸어요.</p><p>다른 역은 첫 화면의 ‘규칙과 역’에서 볼 수 있어요. <b>초보자 가이드</b>를 켜고 시작하면, 플레이하는 동안 추천하는 수와 이유를 계속 알려 드려요.</p>', end: 1 }
];

/* 정해 둔 패산. 자리 0..52는 배패, 그 뒤는 차례대로 뽑는 패 */
const seats = [0, 1, 2, 3, 16, 17, 18, 19, 32, 33, 34, 35, 48];
function wall({ hand, draws, dora }) {
  const w = new Array(136), used = new Set(), put = (i, t) => { const id = [1, 2, 3, 0].map(k => t * 4 + k).find(x => !used.has(x)); used.add(id); w[i] = id; };
  parse(hand).forEach((t, i) => put(seats[i], t)); parse(draws).forEach((t, i) => put(52 + i, t)); put(126, parse(dora)[0]); put(127, 30);
  const rest = [...Array(136).keys()].filter(i => !used.has(i)).sort((a, b) => (a * 47) % 137 - (b * 47) % 137); for (let i = 0; i < 136; i++) if (w[i] == null) w[i] = rest.pop(); return w;
}
const lone = r => { const c = {}; r.pl[0].hand.forEach(i => { c[i >> 2] = (c[i >> 2] || 0) + 1; }); return r.pl[0].hand.filter(i => i >> 2 >= 27 && c[i >> 2] === 1); };
const TAP = matchMedia('(pointer: coarse)').matches ? ' 한 번 누르면 고르고, 한 번 더 누르면 버려요.' : ' 패를 누르면 버려요.';
const PLAY = [
  { wall: { hand: '234m6m56p345s77s3z4z', draws: '7m2z1p7z' + '1z9p2z1p' + '8m7z9p1s' + '9m2z4p', dora: '2m' }, // 내가, 범이, 달토, 부엉이 순서로 뽑는다
    turn: [['한 장을 뽑아 14장이 됐어요. <b>서</b>와 <b>북</b>은 한 장뿐인 외톨이예요. 둘 중 하나를 버려 보세요.' + TAP, lone], ['이번에 뽑은 <b>동</b>도 외톨이네요. 글자패는 똑같은 셋이 모여야 해서 한 장이면 쓰기 어려워요. 밝게 보이는 패를 하나 버려요.', lone], ['8만이 와서 6·7·8만이 됐어요. 이제 4통이나 7통이면 완성이에요! <b>리치</b> 버튼을 누르고, 남은 글자패를 버려요.', lone, 'riichi']],
    wait: ['다른 세 사람이 차례로 뽑고 버려요. 버린 패는 각자 앞에 놓여요.', '손이 점점 모이고 있어요. 다음 차례를 기다려요.', '리치를 걸었어요! 이제 손은 바꿀 수 없고, 4통이나 7통이 나오기를 기다려요.'], ron: '4통이 나왔어요! 기다리던 패예요. <b>론</b>을 눌러 이겨요.' },
  { wall: { hand: '345m234p67s99p66z4z', draws: '3z6z' + '1m1z9m8s', dora: '8p' },
    turn: [['<b>발</b> 두 장은 아껴 둬요. 외톨이인 <b>서</b>나 <b>북</b>을 버려요.' + TAP, lone], ['퐁한 묶음은 옆에 펼쳐져요. 가져온 만큼 한 장을 버려야 해요. 마지막 외톨이를 버리면 텐파이예요.', lone], ['8삭을 직접 뽑아서 완성됐어요! 발 세 장이 역이 되니 이길 수 있어요. <b>쯔모</b>를 눌러요.', () => [], 'tsumo']],
    wait: ['누가 발을 버리는지 지켜봐요.', '이제 5삭이나 8삭이면 완성이에요. 울었기 때문에 리치는 걸 수 없지만, 발 세 장이 이미 역이에요.'], pon: '범이가 <b>발</b>을 버렸어요! <b>퐁</b>을 눌러 가져와요.' }
];

root.makeTutor = function ({ bright, $, snd, human, view, sleep, start, home, load, store, numbers }) {
  const D = $('dTut'), B = $('tBody'), C = $('coach'); let at = 0, STEPS = null;
  const coach = t => { C.innerHTML = t; C.classList.remove('new'); void C.offsetWidth; C.classList.add('new'); };
  const nice = t => { snd.clack(.7); if (t != null) snd.tile(t * 4 + 1, .9, 0, .012); };
  function show(i) {
    at = i; store('jagae.learn', i); const s = STEPS[i]; $('tPr').max = STEPS.length; $('tPr').value = i + 1; $('tP').style.visibility = i ? '' : 'hidden';
    const q = s.pick ? `<div class="pk${s.hand ? ' hand14' : ''}">${parse(s.pick).map(t => `<button type="button" data-t="${t}">${pic(t)}</button>`).join('')}</div>` : s.op ? `<div class="op">${s.op.map(([p, n], k) => `<button type="button" data-o="${k}">${p ? `<span>${pics(p)}</span>` : ''}${n}</button>`).join('')}</div>` : '';
    B.innerHTML = `<h2>${s.t}</h2>${s.h}${s.ask ? `<div class="ask">${s.ask}</div>${q}<p class="fb" role="status"></p>` : ''}`; B.scrollTop = 0;
    $('tN').textContent = s.play != null ? '연습 시작' : s.end ? '가이드 켜고 시작' : '다음'; $('tP').textContent = s.end ? '그냥 시작' : '이전'; $('tN').focus({ preventScroll: true });
    const fb = B.querySelector('.fb'), tell = (t, y) => { fb.textContent = t; fb.className = 'fb' + (y ? ' y' : ''); fb.scrollIntoView({ block: 'nearest' }); if (y) snd.fx('dora', undefined, { vol: .8, delay: .15 }); }; let left = s.pick && parse(s.yes).length;
    B.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.className || !s.ask) return; snd.unlock();
      if (s.pick) { const t = +b.dataset.t, y = parse(s.yes).includes(t); nice(t); b.className = y ? 'ok' : 'no'; if (y && left) left--; if (y) left ? tell(`좋아요. ${left}개 더 있어요.`) : tell(s.ok, 1); else if (left) tell(s.no); }
      else { const y = +b.dataset.o === s.yes; nice(); b.className = y ? 'ok' : 'no'; tell(y ? s.ok : s.no, y); }
    };
  }
  function practice(n) {
    D.close(); const P = PLAY[n]; let k = 0;
    const me = { human: true,
      turn(r, p, o) { if (r.pl[0].riichi && !o.tsumo) return human.turn(r, p, { ...o, kan: [] }); const s = P.turn[k]; if (!s) return human.turn(r, p, o); k++; coach(s[0]); const l = s[1](r), v = human.turn(r, p, { ...o, kan: [], kyuushu: false, discards: s[2] ? [] : l, riichi: s[2] === 'riichi' ? o.riichi.filter(i => l.includes(i)) : [], tsumo: s[2] === 'tsumo' ? o.tsumo : null }); if (s[2]) bright(); return v; },
      async react(r, p, o) { const t = o.ron ? P.ron : o.pon.length && P.pon; if (!t) return { a: 'pass' }; coach(t); for (;;) { const v = await human.react(r, p, { ...o, chi: [], kan: null }); if (v.a !== 'pass') return v; coach('이번에는 가져와 볼게요. ' + t); } } };
    const bot = { async turn(r, p, o) { await sleep(620); return { a: 'discard', id: o.drawn ?? o.discards[0] }; }, async react() { return { a: 'pass' }; } };
    coach('패를 섞고 13장씩 나눠요. 패는 자동으로 정리돼요.'); C.scrollTop = 0;
    start(4, undefined, { learn: true, nextWall: wall(P.wall), agents: [me, bot, bot, bot], view: {
      async discard(r, p, id, ri) { await view.discard(r, p, id, ri); if (p === 0 && P.wait[k - 1] && !(r.pl[0].riichi && !ri)) coach(P.wait[k - 1]); },
      async result(...a) { coach('이겼어요! 아래에서 역과 점수를 확인해요.'); await view.result(...a); home(); show(at + 1); D.showModal(); await new Promise(() => {}); } } });
  }
  $('tN').onclick = () => { snd.unlock(); snd.fx('button'); const s = STEPS[at]; if (s.play != null) practice(s.play); else if (s.end) { store('jagae.learn', 0); numbers(); D.close(); start(4); } else show(at + 1); };
  $('tP').onclick = () => { snd.fx('button'); if (STEPS[at].end) { store('jagae.learn', 0); D.close(); start(4); } else show(at - 1); };
  $('tX').onclick = () => { snd.fx('button'); D.close(); };
  return { open() { STEPS ??= steps(); snd.unlock(); snd.fx('button'); show(Math.min(STEPS.length - 1, load('jagae.learn', 0))); D.showModal(); } };
};
})(this);
