const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
`;
const FRAME = `uniform mat4 uVP; uniform vec3 uEye; uniform float uTime;
`;
export const SOLID_VS = (kind: "skin" | "plain" | "inst") => `${HEAD}${FRAME}
${kind === "skin" ? `layout(location=0) in vec3 aPos; layout(location=1) in float aMat; layout(location=2) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=4) in uvec4 aBone; layout(location=5) in vec4 aWt; uniform vec4 uB[51];` : `layout(location=0) in vec3 aPos; layout(location=2) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=1) in float aMat; layout(location=6) in vec3 aRest;`}
${kind === "inst" ? `layout(location=7) in vec4 aI0; layout(location=8) in vec4 aI1; layout(location=9) in vec4 aI2; layout(location=10) in vec4 aI3;` : ""}
uniform mat4 uSh; out vec3 vP; out vec3 vN; out vec3 vR; out vec4 vC; flat out int vM; out vec3 vS; out float vH;
void main(){ vH=0.;
${kind === "skin" ? `vec4 p=vec4(aPos*.01,1.); vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.); for(int i=0;i<4;i++){ int k=int(aBone[i])*3; float w=aWt[i]; a+=uB[k]*w; b+=uB[k+1]*w; c+=uB[k+2]*w; } vec3 P=vec3(dot(a,p),dot(b,p),dot(c,p)); vec3 N=vec3(dot(a.xyz,aNor),dot(b.xyz,aNor),dot(c.xyz,aNor)); vR=p.xyz;` : kind === "inst" ? `vec3 P=aI0.xyz*aPos.x+aI1.xyz*aPos.y+aI2.xyz*aPos.z+vec3(aI0.w,aI1.w,aI2.w); vec3 N=aI0.xyz*aNor.x+aI1.xyz*aNor.y+aI2.xyz*aNor.z; vR=aRest+aI3.yzw; vH=aI3.x;` : `vec3 P=aPos,N=aNor; vR=aRest;`}
${kind === "plain" ? `int k=int(aMat+.5); if(k==27) P.y+=aCol.a*4.*(sin(uTime*(5.+fract(aRest.x*.37)*3.)+aRest.x*2.1)+.6*sin(uTime*2.3+aRest.x)); if(k==28){ float sw=sin(uTime*.9+floor(aRest.x/200.)*1.7)*.035; P.x+=(aCol.a-aPos.y)*sw; }` : ""}
vP=P; vN=normalize(N); vC=aCol; vM=int(aMat+.5); vS=(uSh*vec4(P+vN*1.2,1.)).xyz*.5+.5; gl_Position=uVP*vec4(P,1.); }`;
export const SHADOW_VS = (kind: "skin" | "plain" | "inst") => SOLID_VS(kind);
export const SHADOW_FS = `${HEAD}void main(){}`;
export const SOLID_FS = `${HEAD}${FRAME}
in vec3 vP; in vec3 vN; in vec3 vR; in vec4 vC; flat in int vM; in vec3 vS; in float vH; layout(location=0) out vec4 o;
uniform sampler3D uNoise; uniform sampler2DShadow uShadow; uniform sampler2D uMirror; uniform vec2 uRes; uniform vec3 uKeyD,uKeyC,uTop,uSide,uGround,uFog; uniform vec4 uLP[6]; uniform vec3 uLC[6]; uniform float uFogD,uDark,uFlash,uMir,uWet,uFocus; uniform vec4 uTint,uRim; uniform vec3 uDye;
float n3(vec3 p){ return texture(uNoise,p/32.).r*2.-1.; }
float fb(vec3 p){ return n3(p)*.55+n3(p*2.3+5.)*.28+n3(p*5.1+9.)*.17; }
vec3 grad(vec3 p,float e){ float c=n3(p); return vec3(n3(p+vec3(e,0,0))-c,n3(p+vec3(0,e,0))-c,n3(p+vec3(0,0,e))-c)/e; }
float shadow(){ if(any(lessThan(vS,vec3(.002)))||any(greaterThan(vS,vec3(.998)))) return 1.; float s=0.; vec2 t=vec2(1./2048.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) s+=texture(uShadow,vec3(vS.xy+(vec2(i,j)-1.5)*t*1.4,vS.z-.0012)); return s/16.; }
vec3 env(vec3 r,float rough){ vec3 c=mix(uGround,uSide,smoothstep(-.5,.1,r.y)); c=mix(c,uTop,smoothstep(.05,.9,r.y)); float k=mix(90.,5.,rough); for(int i=0;i<4;i++){ vec3 l=normalize(uLP[i].xyz-vP); c+=uLC[i]*pow(max(dot(r,l),0.),k)*(1.4-rough)*uLP[i].w*uLP[i].w/(uLP[i].w*uLP[i].w+dot(uLP[i].xyz-vP,uLP[i].xyz-vP)); } return c; }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d); }
vec3 lit(vec3 N,vec3 V,vec3 L,vec3 C,vec3 alb,vec3 f0,float rough,vec3 sss,float wrap){ float nl=dot(N,L),d=max((nl+wrap)/(1.+wrap),0.); vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),nv=max(dot(N,V),.05),vh=max(dot(V,H),0.),a=rough*rough,g=.5/mix(2.*max(nl,0.)*nv+.001,max(nl,0.)+nv,a); vec3 F=f0+(1.-f0)*pow(1.-vh,5.); vec3 dif=alb*(d*d*.3+d*.7); dif+=sss*alb*smoothstep(-wrap,.25,nl)*smoothstep(.55,.0,nl); return C*(dif+F*ggx(nh,a)*min(g,4.)*max(nl,0.)); }
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP),alb=pow(vC.rgb,vec3(2.2)),p=vR,sss=vec3(0.),em=vec3(0.); float ao=vC.a,rough=.8,metal=0.,spec=.04,wrap=0.,bl=0.; int m=vM; if(m==1||m==2||m==4||m==6||m==40||m==41||m==42) alb*=uDye;
  if(dot(N,V)<0.&&(m==40||m==41||m==42)) N=-N;
  if(m==0){ float a=n3(p*2.3),b=n3(p*.35); N=normalize(N+grad(p*1.5,1.)*.05+grad(p*.45,1.)*.16); alb*=.66+.2*b+.05*a; rough=.46+.16*b; sss=vec3(.55,.12,.05); wrap=.28; spec=.045; float sweat=smoothstep(.05,.5,n3(p*.18+7.)); rough=mix(rough,.24,sweat*.7); }
  else if(m==1||m==40){ vec3 w=grad(vec3(p.x*3.2+p.z*3.2,p.y*3.2,p.z),.5); float t=sin((p.x+p.z)*9.)*sin(p.y*9.); N=normalize(N+w*.13+t*.05); alb*=.82+.25*n3(p*.5)+.08*t; rough=.88; wrap=.15; }
  else if(m==2||m==41){ N=normalize(N+grad(p*1.7,.5)*.2); float s=smoothstep(.25,.7,n3(p*vec3(1.6,.5,1.6))); alb=mix(alb,alb*1.9+.015,s*.5); rough=.48+.2*n3(p*.6)+.15*s; }
  else if(m==3){ float r=smoothstep(.02,.2,vC.r-vC.b),k=n3(p*1.1); N=normalize(N+grad(p*1.3,.5)*(.12+.3*r)); metal=1.-r*.85; alb*=(1.-r)*1.25+r*(.8+.4*k); rough=mix(.36+.12*k,.9,r); float sc=smoothstep(.55,.75,n3(vec3(p.x*.5+p.y*4.,p.y*.4,p.z*4.))); rough-=sc*.12*(1.-r); alb+=sc*.12*(1.-r); }
  else if(m==4||m==42){ N=normalize(N+grad(p*.9,.5)*.12+grad(p*3.,.5)*.05); rough=.3+.22*n3(p*.25+3.); spec=.05; alb*=.9+.3*n3(p*.4); }
  else if(m==5){ float a=sin(p.y*5.2+n3(p*.6)*2.),b=sin((p.x*.7+p.z)*5.2+n3(p*.7+9.)*2.); N=normalize(N+vec3(b,a,b)*.16+grad(p*.8,.5)*.2); alb*=.7+.22*a*b+.35*n3(p*.6)+.2; rough=.95; wrap=.12; }
  else if(m==6){ float a=sin(p.y*4.6+p.x*1.5); N=normalize(N+vec3(0.,a,0.)*.16+grad(p*2.2,.5)*.15); alb*=.8+.12*a+.3*n3(p*.8); rough=.92; }
  else if(m==7){ float a=n3(vec3(p.x*2.4,p.y*.14,p.z*2.4)); N=normalize(N+grad(vec3(p.x*2.4,p.y*.14,p.z*2.4),.5)*.22); alb*=.75+.6*a; rough=.6; }
  else if(m==8){ em=alb*alb*7.; rough=.15; }
  else if(m==9){ N=normalize(N+grad(p*1.4,.5)*.1); metal=1.; float r=smoothstep(.1,.3,vC.r-vC.b); metal-=r*.7; rough=.26+.14*n3(p*.9)+r*.4; }
  else if(m==10){ float k=n3(p*1.3+vH*3.); float r=smoothstep(.0,.6,n3(p*.35+1.)+.12); N=normalize(N+grad(p*1.2,.5)*.22); metal=1.-r*.6; alb=mix(vec3(.42,.42,.44),vec3(.2,.075,.03),r)*(.8+.4*k); rough=mix(.3,.8,r); float h=vH; alb=mix(alb,vec3(.55),clamp(h,0.,1.)*.4); em=vec3(2.6,.42,.05)*pow(max(h-1.,0.),1.5)*2.2; }
  else if(m==20){ vec2 q=vP.xz; float a=n3(vec3(q*.035,1.)),b=n3(vec3(q*.21,4.)),c=n3(vec3(q*1.3,8.)); float cr=smoothstep(.035,.0,abs(n3(vec3(q*.03,20.))+.12*b)); alb*=.72+.35*a+.22*b+.16*c-.4*cr; float stain=smoothstep(.18,.5,n3(vec3(q*.016,30.))+.2*b); alb=mix(alb,vec3(.045,.009,.006),stain*.6*vC.a); float wet=smoothstep(.0,.28,n3(vec3(q*.012,12.))+.25*a+uWet-.35); rough=mix(.82,.07,wet); vec3 g=grad(vec3(q*.3,8.),.5); N=normalize(vec3(g.x,6.,g.y)*vec3(mix(.9,.05,wet),1.,mix(.9,.05,wet))); alb*=mix(1.,.45,wet); ao=1.; if(uMir>.5){ vec2 uv=gl_FragCoord.xy/uRes; float d=mix(.02,.003,wet); vec3 r=vec3(0.); for(int i=0;i<4;i++){ vec2 o2=vec2(n3(vec3(q*.7,float(i)*9.)),n3(vec3(q*.7,float(i)*9.+50.)))*d; r+=texture(uMirror,vec2(uv.x,uv.y)+o2+N.xz*.02).rgb; } em+=r*.25*mix(.05,.75,wet)*(.25+.75*pow(1.-max(dot(vec3(0,1,0),V),0.),2.)); } }
  else if(m==21){ vec3 q=vR; float row=floor(q.y/14.); vec2 u=vec2(q.x+q.z+mod(row,2.)*17.,q.y); vec2 f=abs(fract(u/vec2(34.,14.))-.5)*vec2(34.,14.); float mo=smoothstep(1.4,.5,min(17.-f.x,7.-f.y)); float id=n3(vec3(floor(u.x/34.)*3.7,row*5.1,2.)); alb*=.8+.4*id+.3*n3(q*.08)+.2*n3(q*.5); alb=mix(alb,vec3(.07,.065,.06),mo); N=normalize(N+grad(q*.4,.5)*.25+vec3(0.,mo*.25,0.)); float drip=smoothstep(.1,.6,n3(vec3(q.x*.05,q.y*.006,q.z*.05))); alb*=1.-.55*drip; rough=.85-.45*drip; }
  else if(m==22){ vec3 q=vR; vec2 u=vec2(q.x+q.z,q.y); vec2 f=abs(fract(u/20.)-.5)*20.; float mo=smoothstep(1.1,.3,min(10.-f.x,10.-f.y)); float id=n3(vec3(floor(u/20.)*4.3,6.)); alb*=.86+.16*id; alb=mix(alb,vec3(.03),mo); float dr=smoothstep(.0,.55,n3(vec3(q.x*.03,q.y*.007,q.z*.03))+.1*n3(q*.2)); alb=mix(alb,alb*vec3(.28,.17,.12),dr); rough=mix(.16,.7,max(mo,dr)); N=normalize(N+vec3(id*.03,n3(vec3(floor(u/20.)*7.,1.))*.03,0.)+grad(q*.3,.5)*.06); }
  else if(m==23){ float r=smoothstep(-.35,.55,fb(p*vec3(.21,.09,.21))+.25*fb(p*.9)); N=normalize(N+grad(p*.5,.5)*.2*r); metal=.8*(1.-r); alb=mix(alb,vec3(.1,.042,.022)*(1.+.6*n3(p*.7)),r*.8); rough=mix(.42,.9,r); }
  else if(m==24){ em=alb*vC.a*14.; alb=vec3(0.); ao=1.; }
  else if(m==26){ vec2 u=vec2(p.x+p.z,p.y)*.075,a=abs(fract(vec2(u.x+u.y,u.x-u.y))-.5); if(max(a.x,a.y)<.455) discard; metal=.9; rough=.45; alb=vec3(.3); ao=1.; }
  else if(m==27){ ao=1.; em=vec3(.35,.2,.1)*pow(1.-max(dot(N,V),0.),3.)*.5*max(N.y+.3,0.); alb*=.7+.5*n3(p*.5); rough=.9; wrap=.2; }
  else if(m==28){ ao=1.; N=normalize(N+grad(p*.22,.5)*.35); alb*=.7+.5*n3(p*.09)+.25*n3(p*.6); rough=.8; }
  if(m<20) em+=uFlash*vec3(.0);
  vec3 f0=mix(vec3(spec),alb,metal),dif=alb*(1.-metal); rough=clamp(rough,.06,1.); float sh=shadow();
  vec3 c=lit(N,V,uKeyD,uKeyC*sh*(m<20?1.55:.85),dif,f0,rough,sss,wrap);
  for(int i=0;i<6;i++){ vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),r2=uLP[i].w*uLP[i].w; c+=lit(N,V,normalize(l),uLC[i]*r2/(r2+d2*4.),dif,f0,rough,sss,wrap)*mix(1.,ao,.6); }
  float nv=max(dot(N,V),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.); vec3 amb=mix(uGround,uTop,N.y*.5+.5)*.7+uSide*.3; c+=dif*amb*ao+env(reflect(-V,N),rough)*F*ao*(1.-rough*.45);
  if(m<20) c*=1.-uDark*.0; else c*=1.-uDark*.86; if(uRim.a>0.) c+=uRim.rgb*uRim.a*pow(1.-nv,3.6)*(.6+.4*N.y); c+=em*(m<20||m==24?1.:1.-uDark*.7); c=mix(c,uTint.rgb,uTint.a*(m<20?1.:0.));
  float z=length(uEye-vP),fog=1.-exp(-max(z-uFocus-60.,0.)*uFogD*(1.+.5*exp(-max(vP.y,0.)*.012))); c=mix(c,uFog*(1.-uDark*.8),fog); bl=smoothstep(60.,420.,abs(z-uFocus)-150.); o=vec4(min(c,vec3(60.)),bl); }`;
export const SPRAY_VS = `${HEAD}${FRAME}layout(location=0) in vec3 aPos; layout(location=1) in vec3 aUv; layout(location=2) in vec4 aCol; out vec3 vU; out vec4 vC; void main(){ vU=aUv; vC=aCol; gl_Position=uVP*vec4(aPos,1.); }`;
export const SPRAY_FS = `${HEAD}${FRAME}in vec3 vU; in vec4 vC; layout(location=0) out vec4 o; uniform sampler3D uNoise; void main(){ vec2 p=vU.xy; float r=length(p),a=1.; int k=int(vU.z); float seed=fract(vU.z);
 if(k==0) a=pow(max(1.-r,0.),2.2);
 else if(k==1){ float n=texture(uNoise,vec3(p*.09+seed*7.,seed*5.+uTime*.03)).r*.65+texture(uNoise,vec3(p*.2+seed*3.,seed*9.)).r*.35; a=smoothstep(1.,.2,r+(.5-n)*1.5)*smoothstep(.22,.75,n); }
 else if(k==2){ a=smoothstep(1.,.0,abs(p.y))*smoothstep(1.,.3,abs(p.x)); }
 else if(k==3){ float w=.12; a=smoothstep(w,0.,abs(r-.86))*(.6+.8*texture(uNoise,vec3(p*.3,seed)).r); }
 else if(k==4){ float g=atan(p.y,p.x),q=texture(uNoise,vec3(cos(g)*.35+seed*3.,sin(g)*.35,seed*8.)).r; a=smoothstep(q*1.5-.15,q*.3,r)*smoothstep(0.,.12,r)+pow(max(1.-r*2.6,0.),2.)*1.5; }
 else if(k==5){ a=pow(max(1.-abs(p.x),0.),1.5)*smoothstep(1.,.0,p.y)*smoothstep(-1.,-.8,p.y)*(.6+.5*texture(uNoise,vec3(p.x*.1+uTime*.004,p.y*.2-uTime*.006,seed)).r); }
 else a=smoothstep(1.,.85,r);
 if(a<.004) discard; o=vec4(vC.rgb*a,vC.a*a); }`;
export const FULL_VS = `${HEAD}out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
export const DOWN_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec4 c=texture(uT,vU+(vec2(i,j)-1.5)*uPx); if(uFirst>.5) c.rgb/=1.+max(c.r,max(c.g,c.b))*.12; s+=c; } o=s/16.; }`;
export const UP_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK; void main(){ vec4 s=texture(uT,vU)*4.; for(int i=0;i<4;i++){ vec2 a=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); s+=texture(uT,vU+a*uPx)*1.+texture(uT,vU+vec2(a.x*(i<2?1.:1.),0.)*uPx*1.4*((i&1)==0?1.:0.)+vec2(0.,a.y)*uPx*1.4*((i&1)==1?1.:0.))*2.; } o=vec4(s.rgb/16.*uK,uK); }`;
export const POST_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT,uB,uS; uniform sampler3D uNoise; uniform vec2 uRes; uniform vec3 uLift,uGain; uniform float uTime,uDark,uKick,uInv,uBlur; uniform vec2 uC;
vec3 pick(vec2 u){ vec4 a=texture(uT,u); vec3 b=texture(uS,u).rgb; return mix(a.rgb,b,a.a*uBlur); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vU,d=u-uC; float e=dot(vU-.5,vU-.5); vec3 c; if(uKick>.01){ c=vec3(0.); float jt=texture(uNoise,vec3(vU*uRes/32.,.13)).r; for(int i=0;i<12;i++){ float k=(float(i)+jt)/12.; vec2 q=u-d*uKick*.05*k; c+=vec3(pick(q+d*uKick*.008).r,pick(q).g,pick(q-d*uKick*.008).b); } c/=12.; } else { vec2 s=(vU-.5)*e*.006; c=vec3(pick(u+s).r,pick(u).g,pick(u-s).b); }
 c+=texture(uB,u).rgb*.085; c*=1.-smoothstep(.12,.62,e)*.55; c=aces(c*.92); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.92); c=c*uGain+uLift*(1.-c)*(1.-l); c=mix(c,smoothstep(0.,1.,c),.35);
 if(uInv>.5){ float k=smoothstep(.2,.36,l+.12*c.r); c=mix(vec3(.02,.0,.0),mix(vec3(.75,.04,.02),vec3(1.,.95,.88),smoothstep(.36,.62,l)),k); }
 float g=texture(uNoise,vec3(vU*uRes/90.+fract(uTime*7.13)*31.,fract(uTime*3.7))).r-.5; c+=g*.045*(1.-l*.6); o=vec4(c,1.); }`;
export const FLAT_VS = `${HEAD}layout(location=0) in vec2 aPos; layout(location=1) in vec3 aCol; uniform vec4 uBox; out vec3 vC; out vec2 vQ; void main(){ vC=aCol; vec2 q=(aPos-uBox.xy)/uBox.zw; vQ=q; gl_Position=vec4(q,0.,1.); }`;
export const FLAT_FS = `${HEAD}in vec3 vC; in vec2 vQ; out vec4 o; uniform sampler3D uNoise; uniform float uAsp; void main(){ vec2 p=vQ*vec2(uAsp,1.); float n=texture(uNoise,vec3(p*2.2,.31)).r*.6+texture(uNoise,vec3(p*7.,.7)).r*.4; o=vec4(vC*(.86+.28*n),1.); if(n<.27) o=vec4(vC*.55,.85); }`;
