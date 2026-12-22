import { STRIDE, type Mesh } from "./geo.ts";
const VS = `#version 300 es
layout(location=0) in vec4 a0; layout(location=1) in vec2 a1; layout(location=2) in vec3 a2; layout(location=3) in vec3 a3;
uniform vec4 cam; uniform vec2 shake; out vec2 p; out vec2 n; out vec2 uv; out vec3 c; flat out float mat; out float k; flat out float dep;
void main(){ vec2 w=a0.xy; float d=a3.z; w.x+=(cam.x-850.0)*(1.0-d); p=w; n=a0.zw; uv=a1; c=a2; mat=a3.x; k=a3.y; dep=d;
 vec2 q=(w-cam.xy-shake*mix(.4,1.,min(d,1.)))/cam.zw; gl_Position=vec4(q,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 p; in vec2 n; in vec2 uv; in vec3 c; flat in float mat; in float k; flat in float dep; out vec4 o;
uniform vec2 lamp; uniform float dark; uniform float time; uniform vec3 ink; uniform vec3 paper; uniform vec3 glow; uniform vec4 cam; uniform float flash;
float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float tri(float x){ return abs(fract(x)-.5)*2.; }
void main(){
 int m=int(mat+.5); vec2 L=lamp-p; float d=length(L); vec2 l=L/max(d,1.); float aa=cam.z*2./1600.;
 vec3 r=c;
 if(m==1){
  float nz=sqrt(max(0.,1.-dot(n,n))); float df=dot(n,l)*.92+nz*.30;
  df=mix(df, dot(n,vec2(-.35,.9))*.8+nz*.1-.25, dark);
  float reach=clamp((d-260.)/900.,0.,.55); df-=reach*.45;
  float comb=tri(uv.x/8.5+ns(p*.05)*.9); float w=.5+.5*ns(vec2(uv.x*.12,3.));
  float t=-.36+comb*.40*w; float s=smoothstep(t-.05,t+.05,df);
  vec3 sh=c*vec3(.62,.56,.56); float mid=smoothstep(.06,.14,df+(comb-.5)*.18);
  r=mix(sh,c,mid); r=mix(ink,r,s);
  float hi=smoothstep(.86,.9,df+ns(p*.2)*.05)*(1.-dark); r=mix(r,mix(c,paper,.62),hi);
  if(dark>0.){ vec3 dk=mix(c*.30+ink*.35,c*.60+ink*.25,smoothstep(-.15,.25,df)); r=mix(r,dk,dark); }
  r=mix(r,paper,flash*k);
 } else if(m==2){ r=mix(c, mix(c,paper,.86), dark*step(length(c-ink),.2)); }
 else if(m==3||m==6||m==7){
  vec2 q=p-lamp; float an=atan(q.y,q.x); float far=clamp((d-120.)/980.,0.,1.);
  float jag=ns(vec2(an*60.,d*.02))*.5; float ray=tri(an*46.+jag);
  float hatch= m==7 ? tri((p.y+ns(vec2(p.x*.012,p.y*.2))*10.)/9.) : ray;
  float lum=mix(.98,.12,pow(far,.85)); if(m==6) lum=mix(.9,.3,far); if(m==7) lum=mix(1.05,.34,pow(far,1.05));
  lum+=k; float s=smoothstep(-.12,.12,lum-hatch*.92);
  vec3 lo=mix(c,ink,m==7?.26:mix(.15,.30,far)), hi=mix(c,paper,.20);
  float pool=smoothstep(.62,.0,far)*(m==6?.45:1.); hi=mix(hi,glow,pool*.32);
  r=mix(lo,hi,s);
  if(m!=7){ vec3 haze=mix(mix(paper,glow,.18),c,m==6?.8:.3)*mix(.96,.64,far); float inky=1.-smoothstep(.0,.35,length(c-ink)); r=mix(r,haze,clamp((1.-dep)*.42+.12+inky*.26,0.,.72)); }
  vec3 dk=mix(ink*1.0,c*.36,smoothstep(.25,.75,tri(p.y/11.+ns(p*.03)))*.6); r=mix(r,dk,dark);
 } else if(m==4){ float e=tri((p.x+p.y*2.)/7.); r=c*mix(.85,1.15,e*.4); o=vec4(r,1.-dark); return; }
 else if(m==5){ float a=uv.y; float j=tri(atan(uv.x,uv.y)*0.+k*24.); r=c; o=vec4(r,(1.-dark)); return; }
 else if(m==8){ o=vec4(r,1.-k); if(h(floor(p*.6))<k*1.0) discard; return; }
 o=vec4(r,1.);
}`;
const PV = `#version 300 es
out vec2 u; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=q; gl_Position=vec4(q*2.-1.,0,1); }`;
const PF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec2 res; uniform vec4 cam; uniform vec3 ink; uniform vec3 paper; uniform float boil; uniform float dark; uniform float tone;
float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float S=res.y/720.; vec2 px=u*res/S; vec2 w=vec2(ns(px*.14+boil*7.),ns(px*.14+31.+boil*5.))-.5; vec2 q=u+w*1.5*S/res; vec3 a=texture(t,q).rgb;
 vec3 b=texture(t,q+vec2(1.1,-.8)*S/res).rgb; a=vec3(a.r,mix(a.g,b.g,.5),mix(a.b,b.b,.5));
 float lum=dot(a,vec3(.3,.59,.11)); float fib=ns(vec2(px.x*.9,px.y*.12))*.5+ns(px*1.3)*.5; float inkm=1.-smoothstep(.1,.32,lum);
 float salt=step(.80,ns(px*.62)*.55+ns(px*1.9)*.5); a=mix(a,mix(a,paper,.30),salt*inkm*(1.-dark*.5));
 a*=.955+.075*fib; a=mix(a,a*vec3(1.02,.99,.93),.6); o=vec4(a*tone,1.); }`;
const prog = (g: WebGL2RenderingContext, v: string, f: string) => { const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x) ?? "shader"); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? "link"); const u: Record<string, WebGLUniformLocation> = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i)!; u[a.name] = g.getUniformLocation(p, a.name)!; } return { p, u }; };
export type Look = { cam: [number, number, number, number]; shake: [number, number]; lamp: [number, number]; dark: number; time: number; flash: number; boil: number; tone: number };
import { INK, LAMP_C, PAPER } from "./palette.ts";
export class Gpu {
  g: WebGL2RenderingContext; main; post; msaa: WebGLFramebuffer; flat: WebGLFramebuffer; tex: WebGLTexture; rb: WebGLRenderbuffer; w = 0; h = 0; bufs = new Map<Mesh, { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; size: number; sent: number }>();
  constructor(public canvas: HTMLCanvasElement) {
    const g = canvas.getContext("webgl2", { antialias: false, alpha: false, desynchronized: true, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!g) throw new Error("WebGL2 が使えません"); this.g = g;
    this.main = prog(g, VS, FS); this.post = prog(g, PV, PF); this.msaa = g.createFramebuffer()!; this.flat = g.createFramebuffer()!; this.tex = g.createTexture()!; this.rb = g.createRenderbuffer()!;
  }
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return; const g = this.g; this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    g.bindTexture(g.TEXTURE_2D, this.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.LINEAR); for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE);
    g.bindRenderbuffer(g.RENDERBUFFER, this.rb); g.renderbufferStorageMultisample(g.RENDERBUFFER, Math.min(4, g.getParameter(g.MAX_SAMPLES) as number), g.RGBA8, w, h);
    g.bindFramebuffer(g.FRAMEBUFFER, this.msaa); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rb);
    g.bindFramebuffer(g.FRAMEBUFFER, this.flat); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tex, 0);
  }
  drop(m: Mesh) { const b = this.bufs.get(m); if (b) { this.g.deleteBuffer(b.vbo); this.g.deleteVertexArray(b.vao); this.bufs.delete(m); } }
  private buf(m: Mesh, live: boolean) {
    const g = this.g; let b = this.bufs.get(m);
    if (!b) { b = { vao: g.createVertexArray()!, vbo: g.createBuffer()!, size: 0, sent: -1 }; this.bufs.set(m, b); g.bindVertexArray(b.vao); g.bindBuffer(g.ARRAY_BUFFER, b.vbo); [[0, 4, 0], [1, 2, 4], [2, 3, 6], [3, 3, 9]].forEach(([l, s, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, s, g.FLOAT, false, STRIDE * 4, o * 4); }); }
    g.bindVertexArray(b.vao);
    if (live || b.sent !== m.n) { g.bindBuffer(g.ARRAY_BUFFER, b.vbo); if (m.data.byteLength !== b.size) { g.bufferData(g.ARRAY_BUFFER, m.data.byteLength, live ? g.DYNAMIC_DRAW : g.STATIC_DRAW); b.size = m.data.byteLength; } g.bufferSubData(g.ARRAY_BUFFER, 0, m.data, 0, m.n * STRIDE); b.sent = m.n; }
  }
  draw(fixed: Mesh[], live: Mesh[], k: Look) {
    const g = this.g, u = this.main.u, q = this.post.u; g.bindFramebuffer(g.FRAMEBUFFER, this.msaa); g.viewport(0, 0, this.w, this.h); g.clearColor(INK[0], INK[1], INK[2], 1); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE);
    g.useProgram(this.main.p); g.uniform4f(u.cam, ...k.cam); g.uniform2f(u.shake, ...k.shake); g.uniform2f(u.lamp, ...k.lamp); g.uniform1f(u.dark, k.dark); if (u.time) g.uniform1f(u.time, k.time); g.uniform1f(u.flash, k.flash); g.uniform3f(u.ink, ...INK); g.uniform3f(u.paper, ...PAPER); g.uniform3f(u.glow, ...LAMP_C);
    for (const m of fixed) { if (!m.n) continue; this.buf(m, false); g.drawArrays(g.TRIANGLES, 0, m.n); }
    for (const m of live) { if (!m.n) continue; this.buf(m, true); g.drawArrays(g.TRIANGLES, 0, m.n); }
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.msaa); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.flat); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND); g.useProgram(this.post.p); g.bindVertexArray(null); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex); g.uniform1i(q.t, 0); g.uniform2f(q.res, this.w, this.h); g.uniform3f(q.paper, ...PAPER); g.uniform1f(q.boil, k.boil); g.uniform1f(q.dark, k.dark); g.uniform1f(q.tone, k.tone); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
