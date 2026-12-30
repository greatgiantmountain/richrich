// 소리가 깨지지 않고, 34종이 서로 구별되는지 검사한다
const {synth,SR}=require('../js/sound.js');const assert=require('assert');
const fp=o=>{ // 대역별 에너지 + 시간 포락 지문
 const f=[];for(let k=0;k<24;k++){const w=2*Math.PI*110*2**(k/3.4)/SR;let r=0,i=0;for(let n=0;n<Math.min(o.length,SR*.8);n++){r+=o[n]*Math.cos(w*n);i+=o[n]*Math.sin(w*n)}f.push(Math.hypot(r,i))}
 const m=Math.hypot(...f);return f.map(x=>x/m)};
const all=[];const t0=Date.now();
const S=+process.argv[2]||0;const jobs=[...Array(34).keys()].map(t=>['tile',t+100*S]).concat([['clack',0],['clack',100],['clack',200],['tick',0],['slide',0],['slam'],['stick'],['hover'],['button'],['count'],['dora'],['red'],['call','pon'],['call','chi'],['call','kan'],['riichi'],['win',0],['win',1],['win',2],['lose'],['draw'],['pad'],['impulse',0]]);
for(const [n,a] of jobs){const o=synth[n](a);let pk=0,sum=0,dc=0;for(const v of o){assert(Number.isFinite(v),n+a);pk=Math.max(pk,Math.abs(v));sum+=v*v;dc+=v}
 assert(pk<=1&&pk>.05,n+a+' peak '+pk);assert(Math.abs(dc/o.length)<.02,n+a+' dc');if(n==='tile')all.push(fp(o));else console.log(n,a??'',(o.length/SR).toFixed(2)+'s','peak',pk.toFixed(2),'rms',Math.sqrt(sum/o.length).toFixed(3))}
let mn=9,mp;for(let i=0;i<34;i++)for(let j=0;j<i;j++){const d=Math.hypot(...all[i].map((x,k)=>x-all[j][k]));if(d<mn){mn=d;mp=[j,i]}}
console.log('synth ms',Date.now()-t0,'closest pair',mp,mn.toFixed(3));assert(mn>.05);
