const R=require('../js/engine.js'),{AI}=require('../js/ai.js');const assert=require('assert');
// "123m456p11z" -> ids
function T(s){const used={},o=[];for(const m of s.matchAll(/([0-9]+)([mpsz])/g))for(const d of m[1]){const r=d==='0',n=r?5:+d,t={m:0,p:9,s:18,z:27}[m[2]]+n-1;used[t]??=(t<27&&n===5?(r?0:1):0);if(r)o.push(t*4);else o.push(t*4+(used[t]++));}return o}
const E=(closed,win,o={})=>{const c=T(closed+win);return R.evaluate({closed:c,melds:o.melds||[],win:c[c.length-1],tsumo:!!o.tsumo,riichi:o.riichi||0,seat:o.seat||28,round:27,dora:o.dora||[],ura:[],...o.x})};
const M=(type,s)=>({type,tiles:T(s)});
const chk=(name,r,yaku,han,fu,base)=>{const y=r?r.yaku.map(x=>x[0]).sort().join():null;assert.equal(y,yaku.sort().join(),name);if(han!=null)assert.equal(r.han,han,name+' han');if(fu!=null)assert.equal(r.fu,fu,name+' fu');if(base!=null)assert.equal(r.base,base,name)};
chk('pinfu ron',E('234m567m345p67s99p','8s'),['핑후'],1,30);
chk('pinfu tsumo tanyao',E('234m567m345p67s88p','8s',{tsumo:1}),['핑후','탕야오','멘젠쯔모'],3,20);
chk('chiitoi',E('1133m5577p2288s4z','4z',{riichi:1}),['리치','치또이쯔'],3,25,800);
chk('ryanpeiko over chiitoi',E('223344m667788p5s','5s'),['량페코','탕야오'],4,40);
chk('suuankou',E('111m333p555s7772z','2z',{seat:29,tsumo:1}),['스안커']);
chk('sanankou ron',E('111m333p555s22z77z','7z'),['산안커','또이또이','역패 중'],5);
chk('kokushi',E('19m19p19s1234567z','1z'),['국사무쌍'],13);
chk('chuuren',E('1112345678999m','5m'),['구련보등']);
chk('daisangen',E('234m1z',"1z",{melds:[M('pon','555z'),M('pon','666z'),M('pon','777z')]}),['대삼원']);
chk('sanshoku open',E('234m234p9s','9s',{melds:[M('chi','234s'),M('chi','678m')]}),['삼색동순'],1,30);
chk('ittsu',E('123456789m23p99s','1p'),['일기통관','핑후'],3,30);
chk('junchan',E('123m789m123p99s78p','9p'),['준찬타','핑후'],4,30);
chk('chanta',E('123m789m123p11z78p','9p',{seat:28}),['찬타'],2);
chk('honitsu',E('123m456m789m11z22z','2z',{seat:28}),['혼일색','일기통관','자풍 남'],6);
assert.equal(E('234m678p9s','9s',{melds:[M('chi','123s'),M('chi','678m')]}),null);
// 부: 안깡 야오 32 + 20 + 멘젠론10 + 단기2 = 64→70
{const r=E('234m567p345s2p','2p',{melds:[M('ankan','1111z')],riichi:1});assert.equal(r.fu,70)}
// 점수표
const pay=(h,f,p,from)=>R.payments(Math.min(2000,f*2**(2+h)),p,from,0,0);
assert.equal(pay(1,30,1,2)[1],1000);assert.equal(pay(3,30,0,2)[0],5800);assert.equal(pay(4,30,1,2)[1],7700);assert.equal(pay(3,60,1,2)[1],7700);assert.deepEqual(pay(2,30,1,null),[-1000,2000,-500,-500]);assert.equal(pay(5,30,0,1)[0],12000);
// 대기
assert.deepEqual(R.waits(R.countOf(T('1112345678999m')),0),[0,1,2,3,4,5,6,7,8]);
assert.deepEqual(R.waits(R.countOf(T('23456m11p')),2),[0,3,6]);
// 샹텐을 화료 분해와 대조
{let s=7;const rng=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};for(let k=0;k<3000;k++){const w=[...Array(36).keys()].map(i=>[rng(),i]).sort((a,b)=>a[0]-b[0]).slice(0,14).map(x=>x[1]);const c=R.countOf(w);const win=R.decompose(c,4).length>0;assert.equal(R.normalShanten(c,0)===-1,win)}}
console.log('unit ok');
// 자동 대국
(async()=>{
 const N=+process.argv[2]||60;let s=42;const rng=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
 const st={rounds:0,win:0,tsumo:0,draw:0,abort:0,riichi:0,called:0,deal:[0,0,0,0],wins:[0,0,0,0],yaku:{},first:[0,0,0,0],pts:0},t0=Date.now();
 const chkR=r=>{const all=[...r.live.slice(r.pos),...r.dead.slice(r.rinshan)];r.pl.forEach(P=>{all.push(...P.hand);P.melds.forEach(m=>all.push(...m.tiles));P.river.forEach(d=>{if(!d.taken)all.push(d.id)})});assert.equal(new Set(all).size,all.length)};
 const nop=async()=>{};
 for(let g=0;g<N;g++){const view={start:nop,deal:nop,sorted:nop,draw:async(r)=>{assert.equal(r.left+r.kans*1<=70,true)},discard:async r=>{chkR(r);r.pl.forEach((P)=>assert.equal(P.hand.length+P.melds.length*3,13))},call:nop,dora:nop,riichi:async()=>{st.riichi++},stick:nop,gameOver:nop,
  result:async(r,res,b)=>{st.rounds++;st[res.type]++;assert.equal(r.g.scores.reduce((a,b)=>a+b,0)+r.g.kyotaku*1000,100000);r.pl.forEach(P=>{if(P.melds.some(m=>m.type!=='ankan'))st.called++});if(res.type==='win')res.wins.forEach(w=>{st.wins[w.p]++;if(w.from==null)st.tsumo++;else st.deal[w.from]++;st.pts+=w.points;w.ev.yaku.forEach(y=>st.yaku[y[0]]=(st.yaku[y[0]]||0)+1)})}};
  const ag=['balance','attack','balance','guard'].map(x=>new AI(x,rng));const f=await new R.Game({agents:ag,view,length:8,rng}).run();st.first[f[0].p]++;}
 console.log(st,(Date.now()-t0)+'ms');
})().catch(e=>{console.error(e);process.exit(1)});
