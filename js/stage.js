/* 1인칭 WebGL2 무대. 단위: 패 너비 = 1. x 오른쪽, y 위, z 나에게 가까운 쪽. */
(function (root) {
'use strict';
const TW = 1, TH = 1.34, TD = 0.78;
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
/* 열 우선 4x4 행렬 */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const look = (e, t, u) => { const z = nrm(sub(e, t)), x = nrm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
const ortho = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
/* 모서리가 둥근 상자 */
function rbox(w, h, d, r, n = 5) {
  const V = [], I = [], H = [w / 2, h / 2, d / 2], ax = a => { const o = []; for (let i = 0; i <= n; i++) o.push(-H[a] + r * (1 - Math.cos(i / n * Math.PI / 2)) * 1); return o.concat(o.slice().reverse().map(v => -v)); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, B = ax(b), C = ax(c), o = V.length / 6;
    for (const y of C) for (const x of B) { const p = []; p[a] = s * H[a]; p[b] = x; p[c] = y; const q = p.map((v, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, v))), m = nrm(sub(p, q)); V.push(...q.map((v, i) => v + m[i] * r), ...m); }
    for (let j = 0; j < C.length - 1; j++) for (let i = 0; i < B.length - 1; i++) { const k = o + j * B.length + i, l = k + B.length; s > 0 ? I.push(k, k + 1, l, k + 1, l + 1, l) : I.push(k, l, k + 1, k + 1, l, l + 1); }
  }
  return { v: new Float32Array(V), i: new Uint16Array(I) };
}
const COMMON = `
uniform vec3 eye, L, keyC, far; uniform float amb, keyI, gloss; uniform sampler2D occ; uniform highp sampler2DShadow sh; uniform mat4 lvp;
const vec2 PD[12]=vec2[12](vec2(-.33,-.41),vec2(-.84,-.07),vec2(-.69,.46),vec2(-.20,.62),vec2(.96,-.19),vec2(.47,-.48),vec2(.52,.77),vec2(.18,-.89),vec2(.51,.06),vec2(.90,.41),vec2(-.32,-.93),vec2(-.79,-.60));
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float shadow(vec3 w, vec3 n, float rad){ vec4 p=lvp*vec4(w+n*.05,1.); vec3 s=p.xyz*.5+.5; float a=hash(gl_FragCoord.xy)*6.283, c=cos(a), d=sin(a), o=0.; for(int i=0;i<12;i++) o+=texture(sh,vec3(s.xy+mat2(c,d,-d,c)*PD[i]*rad,s.z-.0018)); return o/12.; }
float occl(vec2 xz, float l){ return textureLod(occ,xz/32.+.5,l).r; }
float softbox(vec3 r, vec3 c, vec2 h, float s){ vec3 z=normalize(c), x=normalize(cross(vec3(0,1,0),z)), y=cross(z,x); float d=dot(r,z); if(d<=0.) return 0.; vec2 p=abs(vec2(dot(r,x),dot(r,y))/d)-h; return smoothstep(s,-s,p.x)*smoothstep(s,-s,p.y); }
vec3 env(vec3 r, float s){ vec3 c=mix(far*.55,far*1.1,smoothstep(-.3,.9,r.y))*(.35+.65*amb); c+=vec3(1.9)*softbox(r,vec3(-.55,1.,-.35),vec2(.55,.34),s); c+=vec3(.9)*softbox(r,vec3(.9,.7,.35),vec2(.16,.7),s); c+=vec3(.55)*softbox(r,vec3(-.1,.65,1.),vec2(1.1,.12),s); return c; }
vec3 outc(vec3 c){ c=mix(c,c/(1.+c)*1.75,smoothstep(.75,1.6,max(c.r,max(c.g,c.b)))); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;
const TVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 k;
uniform mat4 vp; uniform float mir; out vec3 W,N,P; flat out vec4 KK; flat out vec3 X,Y;
void main(){ vec3 q=p; W=vec3(dot(m0.xyz,q)+m0.w,dot(m1.xyz,q)+m1.w,dot(m2.xyz,q)+m2.w); N=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n)); X=vec3(m0.x,m1.x,m2.x); Y=vec3(m0.y,m1.y,m2.y); P=p; KK=k; gl_Position=vp*vec4(W.x,W.y*mir,W.z,1.); }`;
const TFS = `#version 300 es
precision highp float; in vec3 W,N,P; flat in vec4 KK; flat in vec3 X,Y; out vec4 o; uniform sampler2D atlas; uniform vec3 body, back, stick; uniform float low;` + COMMON + `
void main(){ if(W.y<-.01) discard; vec3 n=normalize(N), v=normalize(eye-W); float kind=KK.y; vec3 alb=body; float cut=0.;
 if(kind<.5){ float z=P.z+${(TD / 2).toFixed(3)}; float e=fwidth(z); float b=1.-smoothstep(${(TD * .40).toFixed(3)}-e,${(TD * .40).toFixed(3)}+e,z); alb=mix(body,back,b);
  float seam=1.-smoothstep(0.,.012+e,abs(z-${(TD * .40).toFixed(3)})); alb*=1.-.22*seam;
  alb=mix(alb,alb*1.12+.05,b*pow(1.-abs(dot(n,v)),2.));
  if(P.z>${(TD / 2 - .02).toFixed(3)}&&KK.x>=0.){ vec2 u=vec2(P.x/.90,-P.y/1.20)+.5; if(all(greaterThan(u,vec2(.004)))&&all(lessThan(u,vec2(.996)))){ vec2 c=vec2(mod(KK.x,8.),floor(KK.x/8.)); vec2 q=(c+u)/vec2(8.,5.); vec2 dx=dFdx(P.xy)*vec2(1./.9,-1./1.2)/vec2(8.,5.), dy=dFdy(P.xy)*vec2(1./.9,-1./1.2)/vec2(8.,5.); vec4 t=textureGrad(atlas,q,dx*.7,dy*.7); cut=t.a; if(t.a>.001) alb=mix(alb,pow(t.rgb/t.a,vec3(2.2)),t.a);
    vec2 s=vec2(1.5/2048.,1.5/1700.); float gx=textureGrad(atlas,q+vec2(s.x,0),dx,dy).a-textureGrad(atlas,q-vec2(s.x,0),dx,dy).a, gy=textureGrad(atlas,q+vec2(0,s.y),dx,dy).a-textureGrad(atlas,q-vec2(0,s.y),dx,dy).a; n=normalize(n+(X*gx-Y*gy)*.35*(1.-low)); } } }
 else { alb=stick; alb=mix(alb,back,1.-smoothstep(.8,1.,length(vec2(P.x,P.z))/.075)); }
 if(KK.z<0.) alb*=1.+KK.z*.42; if(KK.w>0.) alb=mix(alb,alb*vec3(.62,.90,.60),KK.w); if(KK.w<0.) alb=mix(alb,alb*vec3(1.,.80,.36),-KK.w);
 float s=low>.5?1.:shadow(W,n,.0032), nl=dot(n,L), df=max(0.,nl*.85+.15);
 float ao=mix(.68,1.,smoothstep(-.05,.75,W.y)); ao=mix(1.,ao,.55+.45*max(0.,-n.y+.4)); float oc=occl(W.xz+n.xz*.55,2.5); ao*=1.-.42*oc*(1.-clamp(W.y/1.5,0.,1.))*(1.-max(0.,n.y));
 vec3 am=mix(vec3(.72),vec3(1.),n.y*.5+.5)*amb*.62; vec3 c=alb*(am*ao+keyC*keyI*df*mix(.25,1.,s)+.34*max(0.,n.z)*(1.-max(0.,n.y))*(.4+.6*amb));
 vec3 r=reflect(-v,n); float f=.04+.96*pow(1.-max(dot(n,v),0.),5.); float hor=smoothstep(-.35,.15,r.y); c+=env(r,.05+cut*.1)*f*gloss*mix(.25,1.,hor)*ao*(1.-cut*.85)*1.35;
 vec3 h=normalize(L+v); c+=keyC*pow(max(dot(n,h),0.),220.)*.75*s*gloss*(1.-cut);
 if(KK.z>0.) c+=KK.z*mix(back,vec3(1.),.6)*(.10+.5*pow(1.-max(dot(n,v),0.),2.));
 o=vec4(low>.5?pow(clamp(c,0.,1.),vec3(1./2.2)):outc(c),1.); }`;
/* 화면 위에 얹는 납작한 종잇조각과 고리 */
const XVS = `#version 300 es
layout(location=0) in vec2 c; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 d; uniform vec2 res; out vec2 p; flat out vec4 B,D; flat out vec2 H;
void main(){ p=c*(a.zw+1.); float k=cos(b.x), s=sin(b.x); vec2 q=(a.xy+vec2(k*p.x-s*p.y,s*p.x+k*p.y))/res*2.-1.; H=a.zw; B=b; D=d; gl_Position=vec4(q.x,-q.y,0.,1.); }`;
const XFS = `#version 300 es
precision highp float; in vec2 p; flat in vec4 B,D; flat in vec2 H; out vec4 o;
void main(){ float a; if(B.y<.5){ float r=min(H.x,H.y); vec2 q=abs(p)-H+r; a=clamp(.5-(length(max(q,0.))-r),0.,1.); } else { float l=length(p/H), e=fwidth(l); a=smoothstep(B.z+e,B.z-e,abs(l-1.+B.z)); } a*=D.a; o=vec4(D.rgb*a,a); }`;
const DVS = TVS.replace('W.y*mir', 'W.y'), DFS = `#version 300 es
precision mediump float; in vec3 W; out vec4 o; void main(){ if(W.y<-.01) discard; o=vec4(clamp(1.-W.y*.35,.0,1.)); }`;
const PVS = `#version 300 es
layout(location=0) in vec2 c; uniform mat4 vp; out vec3 W; void main(){ W=vec3(c.x*90.,0.,c.y*90.); gl_Position=vp*vec4(W,1.); }`;
const PFS = `#version 300 es
precision highp float; in vec3 W; out vec4 o; uniform sampler2D mirt, decal; uniform vec3 table; uniform vec2 res; uniform float refl, time; uniform vec4 ray;` + COMMON + `
void main(){ vec3 v=normalize(eye-W), n=vec3(0,1,0); float d=length(W.xz*vec2(.85,1.)); vec3 alb=mix(table,far,smoothstep(9.,30.,d));
 if(ray.a>0.){ float t=atan(W.z,W.x)*9./3.14159+time*.5, w=fwidth(t); w=w>.5?.02:w; alb=mix(alb,ray.rgb,smoothstep(-w,w,abs(fract(t)-.5)-.25)*ray.a*smoothstep(34.,6.,d)); }
 float s=abs(W.x)<15.&&abs(W.z)<15.?shadow(W,n,.0075):1.; float oc=0.; if(d<15.) oc=occl(W.xz,3.)*.42+occl(W.xz,4.6)*.4+occl(W.xz,6.)*.18;
 vec4 dc=vec4(0); if(max(abs(W.x),abs(W.z))<3.35) dc=texture(decal,W.xz/6.8+.5);
 float ao=1.-.62*oc; vec3 c=alb*(amb*.62*ao+keyC*keyI*L.y*mix(.35,1.,s)*1.0); c=mix(c,pow(dc.rgb/max(dc.a,.001),vec3(2.2))*(amb*.62+keyI*.5*mix(.6,1.,s)),dc.a);
 vec2 uv=gl_FragCoord.xy/res; vec4 m=vec4(0); float l=2.2; for(int i=0;i<8;i++) m+=textureLod(mirt,uv+PD[i]*vec2(.0045,.009),l); m/=8.; float f=refl*(.16+.84*pow(1.-max(v.y,0.),2.6)); vec3 mc=pow(m.rgb/max(m.a,.001),vec3(2.2));
 vec3 r=reflect(-v,n); float sb=softbox(r,vec3(-.1,.42,-1.),vec2(.95,.2),.35); c+=sb*.10*refl*(1.-m.a); c=mix(c,mc,m.a*f);
 float fade=smoothstep(22.,46.,length(W.xz-vec2(0.,6.))); c=mix(c,far*(amb*.62+keyI*.8),fade); o=vec4(outc(c),1.); }`;

class Stage3 {
  constructor(cv) {
    this.cv = cv; this.init(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { this.mt = null; this.init(); this.setLook(this.L, this.at0); this.setDecal(this.dc0); this.resize(this.w, this.h, this.dpr); });
  }
  init() {
    const cv = this.cv, gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('webgl2'); this.MAX = 220;
    this.pT = this.prog(TVS, TFS); this.pD = this.prog(DVS, DFS); this.pP = this.prog(PVS, PFS); this.pX = this.prog(XVS, XFS);
    this.tile = this.mesh(rbox(TW * .985, TH, TD, .115)); this.stick = this.mesh(rbox(3.0, .13, .24, .06, 3));
    this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.xd = new Float32Array(700 * 12); this.xc = 0; this.xv = gl.createVertexArray(); gl.bindVertexArray(this.xv); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.xb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.xb); gl.bufferData(gl.ARRAY_BUFFER, this.xd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    this.S = 2048; this.sh = this.tex(gl.DEPTH_COMPONENT24, this.S, this.S, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sh, 0); gl.drawBuffers([gl.NONE]);
    this.oc = this.tex(gl.RGBA8, 512, 512, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR); this.fo = this.fbo(this.oc, 512, 512); this.at = gl.createTexture(); this.dc = gl.createTexture(); this.top ??= .13; this.near ??= [7.7, .7, 9.9, 10.3]; this.gl.enable(gl.DEPTH_TEST);
    this.light = nrm([-.42, 1, -.18]); this.lvp = mul(ortho(15.5, -30, 30), look(this.light.map(v => v * 5), [0, 0, 0], [0, 0, -1])); this.ovp = mul(ortho(16, -10, 10), new Float32Array([1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1]));
  }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; }
  tex(f, w, h, a, t, min) { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, t, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; }
  fbo(t, w, h) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); return f; }
  mesh(m) {
    const gl = this.gl, o = { n: m.i.length, d: new Float32Array(this.MAX * 16), c: 0, va: gl.createVertexArray(), ib: gl.createBuffer() }; gl.bindVertexArray(o.va); let b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, o.ib); gl.bufferData(gl.ARRAY_BUFFER, o.d.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(2 + i, 1); } return o;
  }
  image(t, c) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  setLook(L, atlas) { this.L = L; this.at0 = atlas; this.col = Object.fromEntries(['body', 'back', 'table', 'far', 'stick'].map(k => [k, lin(L[k] || L.body)])); this.image(this.at, atlas); }
  setDecal(c) { this.dc0 = c; this.image(this.dc, c); }
  resize(w, h, dpr) {
    const gl = this.gl; this.w = w; this.h = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); const mw = this.mw = this.cv.width >> 1, mh = this.mh = this.cv.height >> 1; if (this.mt) { gl.deleteTexture(this.mt); gl.deleteFramebuffer(this.fm); } this.mt = this.tex(gl.RGBA8, mw, mh, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR); this.fm = this.fbo(this.mt, mw, mh); this.camera();
  }
  /* 앉은 자리의 눈. 손패 전체와 맞은편 패가 들어오는 가장 가까운 자리를 찾는다. free가 있으면 그 자리를 쓴다 */
  camera(sx = 0, sy = 0, zoom = 0) {
    const a = this.w / this.h, F = this.free, fov = F ? .62 : a > 1.05 ? .72 : .8, pitch = F ? F.pitch : a > 1.05 ? .64 : a > .7 ? .78 : 1.0, P = persp(fov, a, 1, 160), [nx, ny, nz, nb] = this.near, key = [a, this.top, this.near, !!F].join();
    const set = (d, z, x = 0, y = 0) => { this.eye = [x * .6, Math.sin(pitch) * d + y * .4, z + Math.cos(pitch) * d]; this.vp = mul(P, look(this.eye, [0, 0, z], [0, 1, 0])); };
    if (!F && this.fit?.key !== key) for (let d = 11; d < 90; d += .3) {
      let lo = -14, hi = 16; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; set(d, m); this.project(0, -.1, nb)[2] > 1 && this.project(0, -.1, nb)[1] / this.h < .97 ? hi = m : lo = m; }
      set(d, hi); this.fit = { key, d, z: hi }; const t = this.project(0, 1.4, -9.9)[1] / this.h; if (t >= this.top && this.project(nx, ny, nz)[0] / this.w <= .985) { set(d, hi + (t - this.top) * d * .22); if (t - this.top > .06) this.fit.z = hi + (t - this.top) * d * .22; break; }
    }
    const f = F || this.fit; set(f.d * (1 - zoom), f.z, sx, sy);
  }
  ground(px, py) { // 화면의 점이 닿는 상 위의 자리
    const m = this.vp, X = px / this.w * 2 - 1, Y = 1 - py / this.h * 2, a = m[0] - X * m[3], b = m[8] - X * m[11], c = X * m[15] - m[12], d = m[1] - Y * m[3], e = m[9] - Y * m[11], f = Y * m[15] - m[13], D = a * e - b * d; return [(c * e - b * f) / D, (a * f - c * d) / D];
  }
  fx(x, y, hw, hh, rot, kind, w, col, a) { if (this.xc >= 700) return; this.xd.set([x, y, hw, hh, rot, kind, w, 0, col[0], col[1], col[2], a], this.xc++ * 12); }
  project(x, y, z) { if (!this.vp) return [-1e3, -1e3, 1]; const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.w, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.h, w]; }
  /* rx: 눕힘(-90도면 앞면이 위), ry: 자리 방향, rz: 앞면을 보며 돌린 각 */
  put(m, x, y, z, rx, ry, rz, s, face, kind, glow, tint = 0) {
    if (m.c >= this.MAX) return; const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz), q = m.d, i = m.c++ * 16;
    q[i] = (c * e + d * b * f) * s; q[i + 1] = (-c * f + d * b * e) * s; q[i + 2] = d * a * s; q[i + 3] = x; q[i + 4] = a * f * s; q[i + 5] = a * e * s; q[i + 6] = -b * s; q[i + 7] = y; q[i + 8] = (-d * e + c * b * f) * s; q[i + 9] = (d * f + c * b * e) * s; q[i + 10] = c * a * s; q[i + 11] = z; q[i + 12] = face; q[i + 13] = kind; q[i + 14] = glow; q[i + 15] = tint;
  }
  drawTiles(p) { const gl = this.gl; for (const m of [this.tile, this.stick]) if (m.c) { gl.bindVertexArray(m.va); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.c); } }
  uni({ u }) {
    const gl = this.gl, L = this.L, c = this.col, bind = (n, t, i) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); }; bind('atlas', this.at, 0); bind('occ', this.oc, 1); bind('sh', this.sh, 2); bind('mirt', this.mt, 3); bind('decal', this.dc, 4);
    for (const k of ['body', 'back', 'table', 'far', 'stick']) if (u[k]) gl.uniform3fv(u[k], c[k]); gl.uniform3fv(u.L, this.light); gl.uniform3fv(u.keyC, L.key); gl.uniformMatrix4fv(u.lvp, false, this.lvp); for (const [k, v] of [['amb', L.amb], ['keyI', L.keyI], ['gloss', L.gloss], ['refl', L.refl]]) if (u[k]) gl.uniform1f(u[k], v);
  }
  draw(time) {
    const gl = this.gl, { pT, pD, pP } = this; for (const m of [this.tile, this.stick]) { gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d, 0, m.c * 16); }
    gl.useProgram(pD.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.viewport(0, 0, this.S, this.S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(pD.u.vp, false, this.lvp); this.drawTiles();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fo); gl.viewport(0, 0, 512, 512); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(pD.u.vp, false, this.ovp); this.drawTiles(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.oc); gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(pT.p); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); this.uni(pT); gl.uniformMatrix4fv(pT.u.vp, false, this.vp);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fm); gl.viewport(0, 0, this.mw, this.mh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(pT.u.mir, -1); gl.uniform1f(pT.u.low, 1); gl.uniform3f(pT.u.eye, this.eye[0], -this.eye[1], this.eye[2]); this.drawTiles(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.mt); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); const F = this.col.far.map(v => Math.min(1, v * (this.L.amb * .62 + this.L.keyI * .8)) ** (1 / 2.2)); gl.clearColor(...F, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(pT.u.mir, 1); gl.uniform1f(pT.u.low, 0); gl.uniform3fv(pT.u.eye, this.eye); this.drawTiles();
    gl.useProgram(pP.p); this.uni(pP); gl.uniformMatrix4fv(pP.u.vp, false, this.vp); gl.uniform3fv(pP.u.eye, this.eye); gl.uniform2f(pP.u.res, this.cv.width, this.cv.height); gl.uniform1f(pP.u.time, time); gl.uniform4fv(pP.u.ray, this.ray || [0, 0, 0, 0]); gl.bindVertexArray(this.pv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); 
    if (this.xc) { const p = this.pX; gl.useProgram(p.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform2f(p.u.res, this.w, this.h); gl.bindVertexArray(this.xv); gl.bindBuffer(gl.ARRAY_BUFFER, this.xb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.xd, 0, this.xc * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.xc); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    this.tile.c = this.stick.c = this.xc = 0;
  }
}
Object.assign(root, { Stage3, TILE3: { TW, TH, TD } });
})(this);
