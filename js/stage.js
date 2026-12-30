/* WebGL2 무대: 옻칠 상, 자개, 유약 바른 패를 픽셀마다 조명해 그린다. 좌표는 CSS 픽셀, y는 아래로. */
(function (root) {
'use strict';
const K = { TILE: 0, SHADOW: 1, GLOW: 2, PANEL: 3, STICK: 4, SPARK: 5, RING: 6, BEAM: 7 };
const VS = `#version 300 es
layout(location=0) in vec2 c; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 d; layout(location=4) in vec4 e;
uniform vec2 res; out vec2 p; flat out vec4 A,B,D,E;
void main(){ float k=b.y; vec2 h=a.zw; float pad=k<.5? b.w+3. : k<1.5? e.x*2.+4. : 2.;
 float r=length(h)+pad; vec2 ext=k<2.5&&k>1.5||k>4.5&&k<6.5? h : vec2(r); if(k>2.5&&k<3.5) ext=h+30.;
 p=c*ext; vec2 s=(a.xy+p)/res*2.-1.; gl_Position=vec4(s.x,-s.y,0,1); A=a;B=b;D=d;E=e; }`;
const FS = `#version 300 es
precision highp float; in vec2 p; flat in vec4 A,B,D,E; out vec4 o;
uniform sampler2D atlas; uniform vec3 back0, back1, pan; uniform vec2 light; uniform float ext, time, dpr;
float box(vec2 q, vec2 h, float r){ vec2 d=abs(q)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
float win(vec2 r){ vec2 q=abs(r-vec2(-.34,-.42)); float w=smoothstep(.34,.2,q.x)*smoothstep(.27,.14,q.y); return w*(1.-.5*smoothstep(.03,.0,abs(r.x+.34))); }
float sweep(vec2 q, vec2 dir, vec2 h, float r){ float lo_=0., hi_=1.; for(int i=0;i<9;i++){ float a1=mix(lo_,hi_,.36), a2=mix(lo_,hi_,.64); if(box(q-dir*a1,h,r)<box(q-dir*a2,h,r)) hi_=a2; else lo_=a1; }  return (lo_+hi_)*.5; }
vec3 iri(float t){ return .62+.38*cos(6.283*(t+vec3(0.,.33,.62))); }
void main(){
 float k=B.y, aa=1./dpr;
 vec2 h=A.zw; float cr=cos(B.x), sr=sin(B.x); mat2 inv=mat2(cr,-sr,sr,cr); vec2 q=inv*p;
 if(k<.5){
  float face=B.z, th=B.w, r=min(h.x,h.y)*.24; r=min(r,h.x);
  float d=box(q,h,r); vec2 dir=inv*vec2(0,1)*th; bool back=face>36.5&&face<37.5;
  vec3 ivory=vec3(.972,.95,.9), jade=back0; float a; vec3 col;
  float un=min(h.x*1.,h.y);
  if(d<aa){
   a=1.; if(d>-aa) a=max(clamp(.5-d/aa,0.,1.),clamp(.5-box(q-dir*sweep(q,dir,h,r),h,r)/aa,0.,1.)); vec2 uv=q/h;
   float bw=un*.26, e=clamp(1.+d/bw,0.,1.); vec2 g=normalize(vec2(box(q+vec2(.5,0),h,r)-box(q-vec2(.5,0),h,r),box(q+vec2(0,.5),h,r)-box(q-vec2(0,.5),h,r))+1e-5);
   vec2 n=g*e*e*1.05+uv*.05; vec4 tx=vec4(0); float sp=0.;
   if(face>=0.){
    vec2 cell=vec2(mod(face,8.),floor(face/8.)); vec2 tu=uv*.5/vec2(.94,.95)+.5; vec2 cs=1./vec2(8.,5.);
    if(all(greaterThan(tu,vec2(.01)))&&all(lessThan(tu,vec2(.99)))){
     tu=(cell+tu)*cs; tx=texture(atlas,tu,-.6); vec2 s=vec2(1./1536.,1./1280.)*1.6;
     float ax=texture(atlas,tu+vec2(s.x,0)).a-texture(atlas,tu-vec2(s.x,0)).a, ay=texture(atlas,tu+vec2(0,s.y)).a-texture(atlas,tu-vec2(0,s.y)).a;
     n+=vec2(ax,ay)*(back?-.12:.42); sp=tx.a; } }
   vec2 ns=mat2(cr,sr,-sr,cr)*n; vec3 N=normalize(vec3(ns,1.));
   vec2 lp=(light-A.xy-p)/ext; vec3 L=normalize(vec3(lp*1.1,.95)); float df=max(dot(N,L),0.);
   vec3 base=back? mix(jade,back1,e*e*.75) : mix(ivory,ivory*vec3(.93,.89,.80),e*e*.5);
   if(back) base*=.96+.05*sin(q.y*.9+sin(q.x*.4)*2.);
   base=mix(base,tx.a>0.?tx.rgb/tx.a:base,tx.a);
   col=base*(.47+.56*df);
   vec2 rv=N.xy*1.5-lp*.62+vec2(-.12,-.1); float w=win(rv);
   float fr=.10+.90*pow(1.-N.z,1.4);
   col+=w*(back?.42:.36*(1.-.7*tx.a))*(.45+fr*1.8)*vec3(1.,.985,.96);
   vec3 H=normalize(L+vec3(0,0,1)); col+=pow(max(dot(N,H),0.),90.)*(.32+sp*.35);
   float rim=smoothstep(-1.6*un*.05,0.,d); col+=rim*.22*clamp(-ns.y+.2,0.,1.); col*=1.-rim*.28*clamp(ns.y,0.,1.);
   if(D.a>0.) col=mix(col,col*D.rgb,D.a);
   if(E.y>0.){ float s=smoothstep(.16,.0,abs(uv.x*.5+uv.y*.35-(fract(time*.45+E.z)*3.-1.5))); col+=E.y*(.10+s*.5)*vec3(1.,.95,.86); col+=E.y*iri(uv.y*.3+time*.3+uv.x*.2)*e*e*.35; }
  } else {
   float sm=sweep(q,dir,h,r), m=box(q-dir*sm,h,r), t=sm; if(m<0.){ float x0=0., x1=sm; for(int i=0;i<7;i++){ float xm=(x0+x1)*.5; if(box(q-dir*xm,h,r)<0.) x1=xm; else x0=xm; } t=x1; }
   a=clamp(.5-m/aa,0.,1.); bool top=back? t<.5 : t<.52;
   vec3 lo=back? ivory*.80 : jade*.78, hi=back? jade*.72 : ivory*.84; col=top?hi:lo;
   float lx=clamp((light.x-A.x-p.x)/ext,-1.,1.); col*=.80+.18*(1.-abs(lx)); col+=.30*smoothstep(.10,.0,abs(t-.26))+.22*smoothstep(.09,.0,abs(t-.76)); col*=1.-.35*smoothstep(.75,1.,t);
   if(D.a>0.) col=mix(col,col*D.rgb,D.a);
  }
  col=mix(col,col*col*(3.-2.*col),.18); o=vec4(clamp(col,0.,1.)*a,a)*E.w; return; }
 if(k<1.5){ float b=E.x; float d=box(q,h,min(h.x,h.y)*.3); float s=1.-smoothstep(-b,b,d); s*=s; o=vec4(vec3(.05,.0,.015)*s*D.a,s*D.a); return; }
 if(k<2.5){ float l=length(p/h); float s=pow(max(0.,1.-l),2.2); o=vec4(D.rgb*s*D.a,0.); return; }
 if(k<3.5){ float r=E.x; float d=box(q,h,r); float s=1.-smoothstep(-2.,28.,d); vec4 sh=vec4(0,0,0,s*s*.55*(d>0.?1.:0.));
  float a=clamp(.5-d/aa,0.,1.); vec2 lp=(light-A.xy-p)/ext; vec3 c=pan*mix(1.,.4,clamp(q.y/h.y*.5+.5,0.,1.));
  float e=smoothstep(-7.,-.5,d); vec2 rv=-lp*.8+q/h*.42; c+=win(rv)*.13*vec3(1.,.9,.88); c+=e*iri(atan(q.y,q.x)*.8+lp.x*1.2+lp.y+q.x/h.x*.4)*.55; c*=1.-smoothstep(-13.,-9.,d)*smoothstep(-6.,-9.,d)*.7;
  o=mix(sh,vec4(c,1.),a); return; }
 if(k<4.5){ float d=box(q,h,h.y); float a=clamp(.5-d/aa,0.,1.); float y=q.y/h.y; vec3 c=vec3(.96,.93,.86)*(.72+.28*sqrt(max(0.,1.-y*y)))+.35*smoothstep(.3,0.,abs(y+.42));
  float r=length(q/h.y); c=mix(c,vec3(.78,.09,.13),smoothstep(.62,.5,r)); o=vec4(c*a,a); return; }
 if(k<5.5){ float l=length(p/h); vec2 z=abs(p/h); float s=pow(max(0.,1.-l),3.)+.5*max(0.,1.-z.x*14.)*max(0.,1.-z.y)+.5*max(0.,1.-z.y*14.)*max(0.,1.-z.x); o=vec4(D.rgb*s*D.a,0.); return; }
 if(k<6.5){ float l=length(p/h); float s=smoothstep(.16,0.,abs(l-.82))*D.a; o=vec4(mix(D.rgb,iri(atan(p.y,p.x)*.5+time*.2),.5)*s,0.); return; }
 float y=abs(q.y/h.y), x=q.x/h.x; float s=pow(max(0.,1.-y),3.)*max(0.,1.-x*x); o=vec4(D.rgb*s*D.a,0.);
}`;
const BV = `#version 300 es
layout(location=0) in vec2 c; out vec2 u; void main(){ u=c*.5+.5; u.y=1.-u.y; gl_Position=vec4(c,0,1);} `;
const BF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D inlay; uniform vec3 c0, c1, c2, tint; uniform float nacre; uniform vec2 res, light; uniform float ext, time, mood;
float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 iri(float t){ return .60+.40*cos(6.283*(t+vec3(0.,.33,.62))); }
void main(){ vec2 p=u*res; vec2 l=(light-p)/ext; float d=length(l);
 vec3 c=mix(c0,c1,smoothstep(0.,1.55,d)); c+=c2*exp(-d*d*2.2);
 float g=hh(floor(p*1.5))*.5+.5*hh(floor(vec2(p.x*.05,p.y*1.2))); c*=.975+.05*g;
 vec2 r=-l*.9+vec2(-.1,.15); vec2 w=abs(r-vec2(.05,.42)); float refl=smoothstep(.42,.1,w.x)*smoothstep(.22,.04,w.y)*(1.-.45*smoothstep(.02,.0,abs(r.x-.05))); c+=refl*vec3(.16,.115,.12);
 vec4 tx=texture(inlay,u); float m=tx.r;
 if(m>.01){ vec2 s=p/9.; vec2 i=floor(s); float md=9., m2=9., id=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 n=i+vec2(x,y); vec2 q=n+vec2(hh(n),hh(n+7.7)); float e=length(s-q); if(e<md){m2=md;md=e;id=hh(n+3.1);} else if(e<m2) m2=e; }
  float crack=smoothstep(.0,.10,m2-md); float f=id*.55+dot(l,vec2(.75,.55))+p.x*.0011+p.y*.0007; vec3 k=mix(iri(f),vec3(.93,.95,.92),.42); float gl=.40+.75*exp(-d*d*1.5)+.35*pow(max(0.,cos(6.283*(f*.8+id))),6.);
  vec3 nk=k*gl*(.72+.28*crack), tk=tint*(.72+.5*exp(-d*d*1.5)+.25*gl*.3); c=mix(c,mix(tk,nk,nacre),m*tx.a); }
 float v=smoothstep(1.25,.35,length((u-.5)*vec2(1.25,1.15))); c*=.42+.58*v; c*=mood; o=vec4(c,1.); }`;

const THEMES = {
  nacre: { name: '자개 옻칠', c0: [.235, .045, .085], c1: [.055, .010, .026], c2: [.10, .018, .03], tint: [1, 1, 1], nacre: 1, back0: [.40, .66, .575], back1: [.17, .40, .36], pan: [.115, .035, .05] },
  moon: { name: '달밤 청화', c0: [.055, .125, .33], c1: [.012, .024, .10], c2: [.03, .07, .13], tint: [.80, .86, .95], nacre: .12, back0: [.80, .25, .17], back1: [.42, .07, .06], pan: [.03, .055, .15] },
  white: { name: '백자', c0: [.90, .895, .87], c1: [.80, .80, .79], c2: [.05, .05, .045], tint: [.16, .27, .56], nacre: 0, back0: [.17, .30, .62], back1: [.06, .11, .32], pan: [.10, .13, .24] }
};
class Stage {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw Error('webgl2');
    this.canvas = canvas; this.N = 1600; this.data = new Float32Array(this.N * 16); this.n = 0; this.light = [0, 0]; this.mood = 1; this.theme = THEMES.nacre; this.setup();
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { this.setup(); if (this.lastAtlas) this.setAtlas(this.lastAtlas); if (this.lastInlay) this.setInlay(this.lastInlay); });
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  setup() {
    const gl = this.gl; this.pt = this.prog(VS, FS); this.pb = this.prog(BV, BF);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    this.ta = gl.createTexture(); this.ti = gl.createTexture(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  upload(tex, c, mip) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  }
  setAtlas(c) { this.lastAtlas = c; this.upload(this.ta, c, true); }
  setInlay(c) { this.lastInlay = c; this.upload(this.ti, c, false); }
  resize(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.ext = Math.min(Math.max(w, h) * 0.55, Math.min(w, h) * 0.95); }
  push(x, y, hw, hh, rot, kind, face, th, r = 1, g = 1, b = 1, a = 0, e0 = 0, e1 = 0, e2 = 0, e3 = 1) {
    if (this.n >= this.N) return; const d = this.data, i = this.n++ * 16;
    d[i] = x; d[i + 1] = y; d[i + 2] = hw; d[i + 3] = hh; d[i + 4] = rot; d[i + 5] = kind; d[i + 6] = face; d[i + 7] = th; d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = a; d[i + 12] = e0; d[i + 13] = e1; d[i + 14] = e2; d[i + 15] = e3;
  }
  draw(time, ox = 0, oy = 0) {
    const gl = this.gl, { pb, pt, light: l } = this; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.bindVertexArray(this.vao);
    gl.useProgram(pb.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ti); gl.uniform1i(pb.u.inlay, 0); gl.uniform2f(pb.u.res, this.w, this.h); gl.uniform2f(pb.u.light, l[0], l[1]); gl.uniform1f(pb.u.ext, this.ext); gl.uniform1f(pb.u.mood, this.mood); const T = this.theme; for (const k of ['c0', 'c1', 'c2', 'tint']) gl.uniform3fv(pb.u[k], T[k]); gl.uniform1f(pb.u.nacre, T.nacre);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 16);
    if (ox || oy) gl.viewport(Math.round(ox * this.dpr), Math.round(-oy * this.dpr), this.canvas.width, this.canvas.height);
    gl.useProgram(pt.p); gl.bindTexture(gl.TEXTURE_2D, this.ta); gl.uniform1i(pt.u.atlas, 0); gl.uniform2f(pt.u.res, this.w, this.h); gl.uniform2f(pt.u.light, l[0], l[1]); gl.uniform1f(pt.u.ext, this.ext); gl.uniform1f(pt.u.time, time); gl.uniform3fv(pt.u.back0, this.theme.back0); gl.uniform3fv(pt.u.back1, this.theme.back1); gl.uniform3fv(pt.u.pan, this.theme.pan); gl.uniform1f(pt.u.dpr, this.dpr);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); this.n = 0;
  }
}

/* 자개 문양을 그린 그림. 빨강 채널이 자개 자리다 */
function inlay(w, h, L) {
  const s = Math.min(1.5, 2048 / Math.max(w, h)), c = document.createElement('canvas'); c.width = w * s; c.height = h * s; const g = c.getContext('2d'); g.scale(s, s);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#f00'; g.lineCap = 'round';
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const flower = (x, y, r, a = rnd() * 6) => { g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.75, -r * 0.4, -r * 0.5, -r * 1.12, 0, -r * 0.92); g.bezierCurveTo(r * 0.5, -r * 1.12, r * 0.75, -r * 0.4, 0, 0); g.fill(); }
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, r * 0.23, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = Math.max(1, r * 0.06); for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.5); g.stroke(); } g.fillStyle = g.strokeStyle = '#f00'; g.beginPath(); g.arc(0, 0, r * 0.12, 0, 7); g.fill(); g.restore(); };
  const leaf = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.5, -r * 0.42, r, 0); g.quadraticCurveTo(r * 0.5, r * 0.42, 0, 0); g.fill(); g.restore(); };
  const branch = (x, y, len, a, sx) => { // 매화 가지
    g.save(); g.translate(x, y); g.scale(sx, 1); let px = 0, py = 0, an = a, wd = len * 0.03;
    for (let i = 0; i < 9; i++) { const l = len / 9, nx = px + Math.cos(an) * l, ny = py + Math.sin(an) * l; g.lineWidth = Math.max(1.4, wd * (1 - i / 10)); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; an += (rnd() - 0.5) * 0.9 + (a - an) * 0.3;
      if (i > 0) { const ta = an + (i % 2 ? 1 : -1) * (0.7 + rnd() * 0.5), tl = len * (0.1 + rnd() * 0.09); g.lineWidth = Math.max(1, wd * 0.45); g.beginPath(); g.moveTo(px, py); const ex = px + Math.cos(ta) * tl, ey = py + Math.sin(ta) * tl; g.lineTo(ex, ey); g.stroke(); if (i % 3) flower(ex, ey, len * (0.045 + rnd() * 0.03)); else { leaf(ex, ey, len * 0.06, ta); g.beginPath(); g.arc(ex, ey, len * 0.016, 0, 7); g.fill(); } } }
    flower(px, py, len * 0.07); g.restore(); };
  const crane = (x, y, r, sx) => { // 나는 학
    g.save(); g.translate(x, y); g.scale(sx * r, r); const f = p => g.fill(new Path2D(p));
    f('M-.1 .05 C.1 -.12 .35 -.12 .5 0 C.35 .12 .1 .16 -.1 .05Z'); f('M.44 -.03 C.66 -.02 .74 -.2 .92 -.2 L1.12 -.15 L.93 -.14 C.8 -.12 .7 .08 .46 .05Z');
    f('M.32 -.05 C.3 -.5 .05 -.85 -.5 -1 C-.4 -.86 -.42 -.8 -.3 -.72 C-.34 -.62 -.3 -.56 -.16 -.5 C-.18 -.4 -.1 -.34 .02 -.3 C.02 -.2 .1 -.1 .2 -.03Z'); f('M.2 .07 C.1 .4 -.2 .62 -.62 .6 C-.5 .52 -.48 .48 -.4 .42 C-.36 .36 -.3 .34 -.2 .3 C-.14 .2 -.06 .14 .04 .08Z');
    f('M-.08 .02 L-.75 -.02 L-.08 .08Z'); f('M-.08 .05 L-.72 .1 L-.06 .1Z'); g.restore(); };
  const cloud = (x, y, r) => { g.save(); g.translate(x, y); g.lineWidth = Math.max(1.3, r * 0.07); g.beginPath(); g.moveTo(-r, r * 0.3); g.bezierCurveTo(-r * 1.2, -r * 0.2, -r * 0.5, -r * 0.4, -r * 0.4, 0); g.bezierCurveTo(-r * 0.4, -r * 0.7, r * 0.5, -r * 0.7, r * 0.35, 0); g.bezierCurveTo(r * 0.7, -r * 0.4, r * 1.2, -r * 0.1, r * 0.9, r * 0.3); g.closePath(); g.stroke(); g.restore(); };
  if (L) { // 상 테두리
    const { cx, cy, u } = L, R = 7.72 * u;
    g.lineWidth = Math.max(1.6, u * 0.07); g.beginPath(); g.roundRect(cx - R, cy - R, R * 2, R * 2, u * 0.5); g.stroke();
    g.lineWidth = Math.max(0.8, u * 0.022); g.beginPath(); g.roundRect(cx - R + u * 0.14, cy - R + u * 0.14, R * 2 - u * 0.28, R * 2 - u * 0.28, u * 0.4); g.stroke();
    const mx = cx - 8.9 * u;
    if (mx > 90) { const k = Math.min(mx * 0.95, 360); branch(6, h * 0.97, k * 1.5, -1.15, 1); branch(w - 6, h * 0.97, k * 1.5, -1.15, -1); crane(mx * 0.45, h * 0.14, k * 0.27, 1); crane(w - mx * 0.4, h * 0.2, k * 0.2, -1); cloud(mx * 0.75, h * 0.26, k * 0.14); cloud(w - mx * 0.72, h * 0.1, k * 0.15); }
    else { const k = Math.max(110, (h - 17 * u) * 0.55); branch(-4, h + 4, k * 1.3, -0.75, 1); branch(w + 4, h + 4, k * 1.1, -0.75, -1); }
  } else { const k = Math.min(w, h); branch(-10, h * 1.0, k * 0.95, -0.95, 1); branch(w + 10, h * 0.55, k * 0.7, -0.6, -1); crane(w * 0.76, h * 0.2, k * 0.13, -1); crane(w * 0.64, h * 0.12, k * 0.08, -1); cloud(w * 0.2, h * 0.14, k * 0.07); cloud(w * 0.88, h * 0.33, k * 0.06); }
  return c;
}
root.Stage = Stage; root.THEMES = THEMES; root.StageKind = K; root.drawInlay = inlay;
})(this);
