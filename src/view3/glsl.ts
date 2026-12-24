const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
`;
const FRAME = `uniform mat4 uVP; uniform vec3 uEye; uniform float uTime;
`;
export const SOLID_VS = (kind: "plain" | "inst") => `${HEAD}${FRAME}
layout(location=0) in vec3 aPos; layout(location=2) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=1) in float aMat; layout(location=6) in vec3 aRest;
${kind === "inst" ? `layout(location=7) in vec4 aI0; layout(location=8) in vec4 aI1; layout(location=9) in vec4 aI2; layout(location=10) in vec4 aI3;` : ""}
uniform mat4 uSh; uniform float uSway,uCheer; out vec3 vP; out vec3 vN; out vec3 vR; out vec4 vC; flat out int vM; out vec3 vS; out float vH;
void main(){ vH=0.;
${kind === "inst" ? `vec3 P=aI0.xyz*aPos.x+aI1.xyz*aPos.y+aI2.xyz*aPos.z+vec3(aI0.w,aI1.w,aI2.w); vec3 N=aI0.xyz*aNor.x+aI1.xyz*aNor.y+aI2.xyz*aNor.z; vR=aRest+aI3.yzw; vH=aI3.x;` : `vec3 P=aPos,N=aNor; vR=aRest;`}
vec4 C=aCol; ${kind === "inst" ? `int k=int(aMat+.5); if(k==27){ float q=fract(sin(aI3.x*12.9)*437.5),b=sin(uTime*(4.5+q*3.)+aI3.x*2.1); P.y+=(2.2+uCheer*13.)*(b*.7+.5*sin(uTime*2.3+aI3.x)); P.x+=(P.y-aI1.w+80.)*.05*sin(uTime*(1.7+q)+aI3.x)*(.6+uCheer); C.rgb*=.55+.9*q; } else if(k!=10){ float sw=(sin(uTime*.9+aI3.x)+uSway*6.*sin(uTime*4.1+aI3.x))*aI3.w; P.x+=(aI1.w-P.y)*sw; }` : ""}
vP=P; vN=normalize(N); vC=C; vM=int(aMat+.5); vS=(uSh*vec4(P+vN*1.2,1.)).xyz*.5+.5; gl_Position=uVP*vec4(P,1.); }`;
export const SHADOW_FS = `${HEAD}void main(){}`;
const COMMON = `uniform sampler3D uNoise; uniform sampler2DShadow uShadow; uniform sampler2D uMirror; uniform vec2 uRes; uniform vec3 uKeyD,uKeyC,uTop,uSide,uGround,uFog; uniform vec4 uLP[6]; uniform vec3 uLC[6]; uniform float uFogD,uDark,uFlash,uMir,uWet,uFocus,uCheer;
float n3(vec3 p){ return texture(uNoise,p/32.+.0117).r*2.-1.; }
float fb(vec3 p){ return n3(p)*.55+n3(p*2.3+5.)*.28+n3(p*5.1+9.)*.17; }
vec3 grad(vec3 p,float e){ float c=n3(p); return vec3(n3(p+vec3(e,0,0))-c,n3(p+vec3(0,e,0))-c,n3(p+vec3(0,0,e))-c)/e; }
float shadow(){ if(any(lessThan(vS,vec3(.002)))||any(greaterThan(vS,vec3(.998)))) return 1.; float s=0.; vec2 t=vec2(1./2048.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) s+=texture(uShadow,vec3(vS.xy+(vec2(i,j)-1.5)*t*1.4,vS.z-.0012)); return s/16.; }
vec3 env(vec3 r,float rough){ vec3 c=mix(uGround,uSide,smoothstep(-.5,.1,r.y)); c=mix(c,uTop,smoothstep(.05,.9,r.y)); float k=mix(90.,5.,rough); for(int i=0;i<4;i++){ vec3 l=normalize(uLP[i].xyz-vP); c+=uLC[i]*pow(max(dot(r,l),0.),k)*(1.4-rough)*uLP[i].w*uLP[i].w/(uLP[i].w*uLP[i].w+dot(uLP[i].xyz-vP,uLP[i].xyz-vP)); } return c; }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d); }
vec3 lit(vec3 N,vec3 V,vec3 L,vec3 C,vec3 alb,vec3 f0,float rough,vec3 sss,float wrap){ float nl=dot(N,L),d=max((nl+wrap)/(1.+wrap),0.); vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),nv=max(dot(N,V),.05),vh=max(dot(V,H),0.),a=rough*rough,g=.5/mix(2.*max(nl,0.)*nv+.001,max(nl,0.)+nv,a); vec3 F=f0+(1.-f0)*pow(1.-vh,5.); vec3 dif=alb*(d*d*.3+d*.7); dif+=sss*alb*smoothstep(-wrap,.25,nl)*smoothstep(.55,.0,nl); return C*(dif+F*ggx(nh,a)*min(g,4.)*max(nl,0.)); }`;
export const SOLID_FS = `${HEAD}${FRAME}
in vec3 vP; in vec3 vN; in vec3 vR; in vec4 vC; flat in int vM; in vec3 vS; in float vH; layout(location=0) out vec4 o; uniform float uMark;
${COMMON}
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP),alb=pow(max(vC.rgb,0.),vec3(2.2)),p=vR,sss=vec3(0.),em=vec3(0.); float ao=vC.a,rough=.8,metal=0.,spec=.04,wrap=0.,bl=0.; int m=vM%100;
  if(m==10){ float k=n3(p*1.3+vH*3.); float r=smoothstep(.0,.6,n3(p*.35+1.)+.12); N=normalize(N+grad(p*1.2,.5)*.22); metal=1.-r*.6; alb=mix(vec3(.42,.42,.44),vec3(.2,.075,.03),r)*(.8+.4*k); rough=mix(.3,.8,r); float h=vH; alb=mix(alb,vec3(.55),clamp(h,0.,1.)*.4); float hh=clamp((h-1.)/1.7,0.,1.),fc=max(dot(N,V),0.); em=mix(vec3(1.5,.11,.012),vec3(4.4,1.05,.1),hh*hh)*smoothstep(0.,.3,h-1.)*(.1+.9*pow(fc,1.7))*(.45+.55*smoothstep(-.35,.3,n3(p*.8+2.))); if(h<0.){ float w=min(-h,2.); alb=mix(alb,vec3(.8,.84,.9),min(w,1.)); rough=mix(rough,.22,min(w,1.)); em=vec3(1.,1.1,1.25)*w*w*.5; } }
  else if(m==20){ vec2 q=vP.xz; float a=n3(vec3(q*.035,1.)),b=n3(vec3(q*.21,4.)),c=n3(vec3(q*1.3,8.)); float cr=smoothstep(.035,.0,abs(n3(vec3(q*.03,20.))+.12*b)); alb*=.72+.35*a+.22*b+.16*c-.4*cr; float stain=smoothstep(.18,.5,n3(vec3(q*.016,30.))+.2*b); alb=mix(alb,vec3(.045,.009,.006),stain*.6*vC.a); if(vC.r>vC.b*1.8){ float pw=smoothstep(-.55,.15,n3(vec3(q*.09,40.))+.6*n3(vec3(q*.6,44.))+.25*n3(vec3(q*1.9,47.))); alb=mix(vec3(.034,.033,.032),alb*.8,pw*.85); } float wet=smoothstep(.0,.28,n3(vec3(q*.012,12.))+.25*a+uWet-.35); rough=mix(.82,.07,wet); vec3 g=grad(vec3(q*.3,8.),.5); N=normalize(vec3(g.x,6.,g.y)*vec3(mix(.9,.05,wet),1.,mix(.9,.05,wet))); alb*=mix(1.,.45,wet); ao=1.; if(uMir>.5){ vec2 uv=gl_FragCoord.xy/uRes; float d=mix(.02,.003,wet); vec3 r=vec3(0.); for(int i=0;i<4;i++){ vec2 o2=vec2(n3(vec3(q*.7,float(i)*9.)),n3(vec3(q*.7,float(i)*9.+50.)))*d; r+=texture(uMirror,vec2(uv.x,uv.y)+o2+N.xz*.02).rgb; } em+=r*.25*mix(.05,.75,wet)*(.25+.75*pow(1.-max(dot(vec3(0,1,0),V),0.),2.)); } }
  else if(m==21){ vec3 q=vR; float row=floor(q.y/14.); vec2 u=vec2(q.x+q.z+mod(row,2.)*17.,q.y); vec2 f=abs(fract(u/vec2(34.,14.))-.5)*vec2(34.,14.); float mo=smoothstep(1.4,.5,min(17.-f.x,7.-f.y)); float id=n3(vec3(floor(u.x/34.)*3.7,row*5.1,2.)); alb*=.8+.4*id+.3*n3(q*.08)+.2*n3(q*.5); alb=mix(alb,vec3(.07,.065,.06),mo); N=normalize(N+grad(q*.4,.5)*.25+vec3(0.,mo*.25,0.)); float drip=smoothstep(.1,.6,n3(vec3(q.x*.05,q.y*.006,q.z*.05))); alb*=1.-.55*drip; rough=.85-.45*drip; }
  else if(m==22){ vec3 q=vR; vec2 u=vec2(q.x+q.z,q.y); vec2 f=abs(fract(u/20.)-.5)*20.; float mo=smoothstep(1.1,.3,min(10.-f.x,10.-f.y)); float id=n3(vec3(floor(u/20.)*4.3,6.)); alb*=.86+.16*id; alb=mix(alb,vec3(.03),mo); float dr=smoothstep(.0,.55,n3(vec3(q.x*.03,q.y*.007,q.z*.03))+.1*n3(q*.2)); alb=mix(alb,alb*vec3(.28,.17,.12),dr); rough=mix(.16,.7,max(mo,dr)); N=normalize(N+vec3(id*.03,n3(vec3(floor(u/20.)*7.,1.))*.03,0.)+grad(q*.3,.5)*.06); }
  else if(m==23){ float r=smoothstep(-.3,.6,fb(p*vec3(.07,.022,.07))*.8+.35*fb(p*vec3(.3,.1,.3))+.12*fb(p*1.1)); N=normalize(N+grad(p*.5,.5)*.13*(.4+r)); metal=.6*(1.-r*.8); alb=mix(alb*1.15,vec3(.075,.04,.027)*(1.+.35*n3(p*.5)),r*.75); rough=mix(.4,.78,r); }
  else if(m==24){ em=alb*vC.a*14.; alb=vec3(0.); ao=1.; }
  else if(m==26){ vec2 u=vec2(p.x+p.z,p.y)*.075,a=abs(fract(vec2(u.x+u.y,u.x-u.y))-.5); if(max(a.x,a.y)<.455) discard; metal=.9; rough=.45; alb=vec3(.3); ao=1.; }
  else if(m==27){ em=vec3(.35,.2,.1)*pow(1.-max(dot(N,V),0.),3.)*.5*max(N.y+.3,0.)*vC.a; alb*=.7+.5*n3(p*.5); rough=.85; wrap=.2; }
  else if(m==28){ ao=1.; N=normalize(N+grad(p*.22,.5)*.35); alb*=.7+.5*n3(p*.09)+.25*n3(p*.6); rough=.8; }
  else if(m==29){ vec3 q=vec3(vP.x*.0016+uTime*.012,vP.y*.0062,3.); float h=(vP.y-165.)/1100.,a=n3(q)*.5+n3(q*2.3+4.)*.32+n3(q*vec3(5.1,5.7,1.)+9.)*.18,s=exp(-pow((vP.x-2300.)/1500.,2.)),b=exp(-pow(max(h+a*.05,0.)*7.5,1.2)); em=mix(vec3(.17,.15,.165),vec3(.03,.042,.066),smoothstep(.0,.6,h)); em*=1.-.62*smoothstep(-.12,.35,a)*(1.-b*.6); em+=vec3(2.7,.82,.15)*b*(.2+1.1*s)*(1.-.8*smoothstep(-.02,.28,a)); em+=vec3(.62,.2,.07)*smoothstep(.1,-.2,a)*s*exp(-h*3.); alb=vec3(0.); ao=0.; }
  else if(m==30&&vC.a<.9){ vec2 q=vec2(p.x*.021-uTime*.05,p.z*.05+p.y*.06); float a=n3(vec3(q,2.))*.62+n3(vec3(q*2.7,uTime*.03))*.38,cr=1.-smoothstep(.0,.075,abs(n3(vec3(q*1.6+4.,7.))+.4*n3(vec3(q*4.7,3.)))),hot=smoothstep(.12,.5,a),near=exp(-min(abs(p.x-728.),abs(p.x-2134.))/130.); em=vec3(.1,.014,.004)+vec3(1.5,.32,.035)*cr*(.35+.65*smoothstep(-.35,.2,a))+vec3(2.7,.95,.14)*hot; em*=.62+1.3*near; alb=vec3(.045,.035,.03); rough=.75; ao=1.; }
  else if(m==30){ vec3 q=vec3(p.x*.05-uTime*.55,p.y*.026+uTime*1.5,p.z*.06); float a=n3(q)*.6+n3(q*2.7+3.)*.4,k=smoothstep(.02,.42,a); em=mix(vec3(4.6,1.9,.42),vec3(.8,.1,.01),k)*vC.a; alb=vec3(.05); rough=.6; ao=1.; }
  else if(m==31){ vec3 q=vec3(p.x*1.1,p.y*.13,p.z*1.1); float f=n3(q),a=smoothstep(.08,.35,vC.g-vC.r*.45); alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.74)*(.4+.17*f*(1.-a)+.1*n3(p*.16+3.)); N=normalize(N+grad(q,.5)*.2*(1.-a)+grad(p*.4,.5)*.12); rough=mix(.42,.62,a)+.14*f; sss=vec3(.16,.05,.04); wrap=.22; spec=.04; }
  else if(m==32){ vec2 u=vec2(p.x+p.z,p.y),c=vec2(15.,19.),i=floor(u/c),f=fract(u/c); float w=step(.2,f.x)*step(.28,f.y)*step(abs(N.y),.5),r=n3(vec3(i*3.71,vC.a*90.)); alb*=.8+.3*n3(vec3(u*.02,2.))-.25*w; rough=mix(.85,.25,w); em=vec3(1.5,.8,.34)*w*smoothstep(.46,.5,r)*.8; ao=1.; }
  vec3 f0=mix(vec3(spec),alb,metal),dif=alb*(1.-metal); rough=clamp(rough,.06,1.); float sh=shadow();
  vec3 c=lit(N,V,uKeyD,uKeyC*sh*(m<20?1.55:.85),dif,f0,rough,sss,wrap);
  for(int i=0;i<6;i++){ vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),r2=uLP[i].w*uLP[i].w; c+=lit(N,V,normalize(l),uLC[i]*r2/(r2+d2*4.),dif,f0,rough,sss,wrap)*mix(1.,ao,.6); }
  float nv=max(dot(N,V),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.); vec3 amb=mix(uGround,uTop,N.y*.5+.5)*.7+uSide*.3; c+=dif*amb*ao+env(reflect(-V,N),rough)*F*ao*(1.-rough*.45);
  if(m<20) c*=1.-uDark*.0; else c*=1.-uDark*.86; c+=em*(m<20||m==24?1.:1.-uDark*.7);
  if(m==27) c+=vC.rgb*vec3(.5,.32,.2)*uCheer*.22; float z=length(uEye-vP),fog=m==29?0.:1.-exp(-max(z-uFocus-60.,0.)*uFogD*(1.+.5*exp(-max(vP.y,0.)*.012))); c=mix(c,uFog*(1.-uDark*.8),fog); bl=smoothstep(60.,420.,abs(z-uFocus)-150.); float mark=uMark+float(vM/100); o=vec4(min(c,vec3(60.)),mark>.5?-mark:bl); }`;
const DETAIL = `vec2 h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract(vec2((p.x+p.y)*p.x,(p.x+p.y)*p.y)+vec2(p.x*7.13,p.y*3.71)); }
float vn(vec2 p,vec2 n){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); float a=h2(mod(i,n)).x,b=h2(mod(i+vec2(1,0),n)).x,c=h2(mod(i+vec2(0,1),n)).x,d=h2(mod(i+1.,n)).x; return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fv(vec2 p,vec2 n){ return vn(p,n)*.5+vn(p*2.+3.,n*2.)*.27+vn(p*4.+7.,n*4.)*.15+vn(p*8.+1.,n*8.)*.08; }
vec2 wo(vec2 p,vec2 n){ vec2 i=floor(p),f=p-i; vec2 d=vec2(9.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),q=g+.15+.7*h2(mod(i+g,n))-f; float r=dot(q,q); if(r<d.x) d=vec2(r,d.x); else if(r<d.y) d.y=r; } return sqrt(d); }
float weave(vec2 p,float w){ vec2 c=floor(p),f=fract(p)-.5; float o=mod(c.x+c.y,2.); vec2 t=max(1.-abs(f)*2./w,0.); t=sqrt(t); float a=t.x*(.62+.38*cos(f.y*3.1416)*(o*2.-1.)),b=t.y*(.62-.38*cos(f.x*3.1416)*(o*2.-1.)); return max(a,b); }
float hgt(int L,vec2 u){
 if(L==0){ vec2 a=wo(u*34.,vec2(34.)),b=wo(u*13.+.3,vec2(13.)); return .55*smoothstep(0.,.32,a.y-a.x)+.2*smoothstep(.0,.2,b.y-b.x)+.3*smoothstep(.0,.3,a.x)+.35*fv(u*9.,vec2(9.)); }
 if(L==1){ vec2 p=u*44.; float d=fract((p.x+p.y)*.5); return .8*sin(d*3.1416)+.24*abs(sin(p.y*3.1416*2.))+.3*fv(u*24.,vec2(24.)); }
 if(L==2){ vec2 q=u+.012*(vec2(vn(u*12.,vec2(12.)),vn(u*12.+5.,vec2(12.)))-.5),a=wo(q*30.,vec2(30.)),b=wo(q*6.,vec2(6.)); return .75*smoothstep(.0,.42,a.y-a.x)+.7*smoothstep(.0,.07,b.y-b.x+.05*vn(u*40.,vec2(40.)))+.3*fv(u*10.,vec2(10.)); }
 if(L==3){ float s=0.; s+=pow(vn(vec2(u.x*3.,u.y*170.),vec2(3.,170.)),9.)*1.5; s+=pow(vn(vec2((u.x+u.y)*4.,(u.x-u.y)*150.)+3.,vec2(4.,150.)),10.)*1.6; s+=pow(vn(vec2((u.x*2.+u.y)*3.,(u.y*2.-u.x)*90.)+9.,vec2(3.,90.)),11.)*1.8; float d=wo(u*7.,vec2(7.)).x; return .5-s*.6+.5*smoothstep(.0,.5,d)+.25*fv(u*16.,vec2(16.)); }
 if(L==4){ vec2 q=u+.03*(vec2(fv(u*7.,vec2(7.)),fv(u*7.+4.,vec2(7.)))-.5),a=wo(q*9.,vec2(9.)); return .2*smoothstep(.0,.2,a.y-a.x)*step(.5,vn(u*5.,vec2(5.)))+.6*fv(u*13.,vec2(13.))+.3*fv(u*vec2(40.,9.),vec2(40.,9.))+.42*weave(u*78.,.95); }
 if(L==5){ vec2 q=u+.006*(vec2(vn(u*vec2(10.,30.),vec2(10.,30.)),vn(u*vec2(30.,10.)+5.,vec2(30.,10.)))-.5); return .95*weave(q*22.,.84+.3*(vn(u*22.,vec2(22.))-.5))+.24*fv(u*vec2(44.),vec2(44.)); }
 if(L==6){ vec2 q=u+.004*(vec2(vn(u*vec2(8.,30.),vec2(8.,30.)),vn(u*vec2(30.,8.)+5.,vec2(30.,8.)))-.5); return .7*weave(q*40.,.66)+.35*fv(u*8.,vec2(8.)); }
 if(L==7){ return .6*fv(vec2(u.x*46.,u.y*3.),vec2(46.,3.))+.5*fv(vec2(u.x*12.,u.y*2.)+4.,vec2(12.,2.))-.4*smoothstep(.62,.7,vn(vec2(u.x*70.,u.y*4.),vec2(70.,4.))); }
 if(L==8){ return .8*weave(u*42.,.98)+.35*fv(u*18.,vec2(18.)); }
 if(L==9){ vec2 p=u*vec2(26.,34.); float f=fract(p.x)-.5,y=p.y-abs(f)*.9; float a=abs(sin(y*3.1416)),b=sqrt(max(0.,1.-pow(abs(abs(f)-.25)*4.,2.))); return .85*a*b+.35*fv(u*20.,vec2(20.)); }
 if(L==10){ float a=vn(vec2(u.x*90.,u.y*11.),vec2(90.,11.)),b=vn(vec2((u.x+u.y)*60.,(u.x-u.y)*9.)+7.,vec2(60.,9.)),c=vn(vec2(u.x*10.,u.y*84.)+3.,vec2(10.,84.)); return .4*(a+b+c)*.8+.5*fv(u*22.,vec2(22.)); }
 if(L==12){ vec2 q=u+.022*(vec2(fv(u*8.,vec2(8.)),fv(u*8.+4.,vec2(8.)))-.5); float a=abs(vn(q*vec2(26.,11.),vec2(26.,11.))-.5)*2.,b=abs(vn(q*vec2(12.,27.)+3.,vec2(12.,27.))-.5)*2.,c=wo(u*24.,vec2(24.)).x; return .3*smoothstep(0.,.5,a)+.3*smoothstep(0.,.5,b)+.22*smoothstep(.04,.34,c)+.55*fv(u*11.,vec2(11.)); }
 return .8*wo(u*20.,vec2(20.)).x+.4*fv(u*20.,vec2(20.)); }`;
export const DETAILS = 13, GRAIN = 512;
export const DETAIL_FS = `${HEAD}in vec2 vU; out vec4 o; uniform int uL; ${DETAIL}
void main(){ vec2 e=vec2(1./${GRAIN}.,0.); float a=hgt(uL,vU),b=hgt(uL,vU+e),c=hgt(uL,vU+e.yx); vec2 g=vec2(a-b,a-c)*9.; g/=sqrt(1.+dot(g,g)); o=vec4(g*.5+.5,clamp(a*.7,0.,1.),fv(vU*6.+11.,vec2(6.))); }`;
export const SKIN_VS = (deep: boolean) => `${HEAD}${FRAME}precision highp sampler2D;
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aMat; layout(location=2) in vec2 aNor; layout(location=3) in vec4 aCol; layout(location=4) in uvec4 aBone; layout(location=5) in vec4 aWt; uniform highp sampler2D uBones; uniform int uRow; uniform mat4 uSh;
out vec3 vP; ${deep ? "" : "centroid out vec3 vN; out vec3 vR; centroid out vec4 vC; flat out int vM; out vec3 vS; centroid out vec2 vX; out vec3 vNR; out vec3 vAx; out vec3 vAy;"}
void main(){ vec4 p=vec4(aPos*.01,1.),a=vec4(0.),b=vec4(0.),c=vec4(0.); vec4 W=vec4(aWt.xyz,1.-aWt.x-aWt.y-aWt.z); for(int i=0;i<4;i++){ int k=int(aBone[i])*3; float w=W[i]; if(w<=0.) continue; a+=texelFetch(uBones,ivec2(k,uRow),0)*w; b+=texelFetch(uBones,ivec2(k+1,uRow),0)*w; c+=texelFetch(uBones,ivec2(k+2,uRow),0)*w; }
 vP=vec3(dot(a,p),dot(b,p),dot(c,p)); ${deep ? "" : `vec3 n=vec3(aNor,1.-abs(aNor.x)-abs(aNor.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.); n=normalize(n); vNR=n; vN=normalize(vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n))); vAx=vec3(a.x,b.x,c.x); vAy=vec3(a.y,b.y,c.y); vR=p.xyz; vC=aCol; vM=int(aMat.x+.5); vX=vec2(aMat.y/255.,aWt.w); vS=(uSh*vec4(vP+vN*1.1,1.)).xyz*.5+.5;`} gl_Position=uVP*vec4(vP,1.); }`;
export const SKIN_FS = `${HEAD}${FRAME}precision highp sampler2DArray;
in vec3 vP; centroid in vec3 vN; in vec3 vR; centroid in vec4 vC; flat in int vM; in vec3 vS; centroid in vec2 vX; in vec3 vNR; in vec3 vAx; in vec3 vAy; layout(location=0) out vec4 o;
uniform sampler2DArray uDet; uniform vec4 uTint,uEyeC,uGaze; uniform vec3 uDye,uIris,uRim; uniform float uMark,uHand,uSweat;
${COMMON}
vec3 dg; vec4 dt;
void detail(float L,float s){ vec3 n=pow(abs(normalize(vNR)),vec3(5.)); n/=n.x+n.y+n.z; vec3 q=vR*s; vec4 a=texture(uDet,vec3(q.zy,L)),b=texture(uDet,vec3(q.xz,L)),c=texture(uDet,vec3(q.xy,L)); vec2 A=a.xy*2.-1.,B=b.xy*2.-1.,C=c.xy*2.-1.; dg=vec3(0.,A.y,A.x)*n.x+vec3(B.x,0.,B.y)*n.y+vec3(C,0.)*n.z; dt=a*n.x+b*n.y+c*n.z; }
vec3 turn(vec3 g){ return vAx*g.x+vAy*g.y+cross(vAx,vAy)*g.z*uHand; }
vec3 bend(vec3 N,float k){ return normalize(N+turn(dg)*k); }
vec3 strand(vec3 T,vec3 V,vec3 L,vec3 C,vec3 alb,vec3 N){ float tl=dot(T,L),d=sqrt(max(0.,1.-tl*tl)); vec3 H=normalize(L+V); float th=dot(T,H),s=sqrt(max(0.,1.-th*th)),front=smoothstep(-.35,.55,dot(N,L)); return C*(alb*d*.55+(vec3(.022)*pow(s,90.)+alb*.55*pow(s,18.))*smoothstep(-1.,0.,tl+.7))*front; }
void main(){
 vec3 N=normalize(vN),V=normalize(uEye-vP),p=vR,sss=vec3(0.),em=vec3(0.),fuzz=vec3(0.); vec3 alb=pow(max(vC.rgb,0.),vec3(2.2)); float ao=clamp(vC.a,0.,1.),rough=.8,metal=0.,spec=.04,wrap=0.,seam=clamp(vX.x,0.,1.),gl=clamp(vX.y,0.,1.)-.5; int m=vM&63; if((vM&64)!=0) alb*=uDye; if(m!=12&&dot(N,V)<0.) N=-N; bool hair=m==12;
 if(m==0){ alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.84); float b=n3(p*.31),e=n3(p*.9+4.); detail(12.,.062); vec4 k2=dt; N=bend(N,.24); detail(0.,.21); vec4 k0=dt; N=bend(N,.26); detail(0.,.62); N=bend(N,.16); float pit=k2.z*.5+k0.z*.5; alb*=mix(.62,1.06,pit)*mix(.9,1.06,dt.z)*(1.+.14*b+.09*e)*.8; alb=mix(alb,alb*vec3(1.08,.76,.68),smoothstep(.0,.55,n3(p*.23+9.)+.25*k2.w-.1)*.45); alb=mix(alb,alb*vec3(.62,.5,.44),smoothstep(.5,.72,n3(p*1.7+21.)+.2*b)*.55); sss=vec3(.2,.045,.02); wrap=.09; spec=.036*mix(.35,1.5,pit*pit*1.4); rough=.5-gl*.5+.2*(k0.w-.5)+.1*(1.-pit)-.18*uSweat*smoothstep(.25,.6,n3(p*.2+7.)+.3*k0.z); }
 else if(m==1||m==11||m==13||m==19){ float L=m==1?1.:m==11?8.:m==13?9.:10.,k=m==1?.13:m==11?.12:m==13?.1:.09; detail(L,k); alb*=mix(.7,1.2,dt.z)*(.9+.24*(dt.w-.5)); N=bend(N,m==13?.42:.3); rough=.88-gl*.35; fuzz=alb*(m==19?.5:.9)+.012; wrap=.12; }
 else if(m==2){ detail(2.,.1); float r=smoothstep(.45,.8,dt.w); alb*=mix(.72,1.16,dt.z); N=bend(N,.36); rough=.5-gl*.5+.2*r; spec=.045; }
 else if(m==3){ detail(3.,.055); float r=clamp(smoothstep(.02,.16,vC.r-vC.b)+.35*smoothstep(.55,.75,dt.w),0.,1.); vec4 k=dt; vec3 g=dg; detail(11.,.16); dg=mix(g,dg*1.7,r); N=bend(N,.22+.3*r); metal=1.-r*.9; alb=mix(alb*mix(.8,1.25,k.z),alb*mix(.55,1.3,dt.z),r); rough=mix(.34+.22*(1.-k.z)-gl*.2,.92,r); }
 else if(m==4){ detail(4.,.075); alb*=mix(.74,1.22,dt.z); N=bend(N,.3); rough=.56-gl*.5+.2*(dt.w-.5); spec=.042; fuzz=alb*.25; }
 else if(m==5){ detail(5.,.115); float h=dt.z; alb*=mix(.32,1.32,smoothstep(.05,.75,h))*(.9+.3*(dt.w-.5)); N=bend(N,.62); rough=.95; fuzz=alb*.5; wrap=.1; ao*=mix(.75,1.,h); }
 else if(m==6){ detail(6.,.12); alb*=mix(.55,1.18,smoothstep(.05,.7,dt.z)); N=bend(N,.46); rough=.93; fuzz=alb*.4; wrap=.14; }
 else if(m==7){ detail(7.,.05); alb*=mix(.6,1.35,dt.z); N=bend(N,.34); rough=.52-gl*.5; }
 else if(m==9){ detail(3.,.075); metal=1.; alb*=mix(.85,1.15,dt.z); N=bend(N,.14); float r=smoothstep(.1,.3,vC.r-vC.b); metal-=r*.7; rough=.27+.16*(1.-dt.z)+r*.4-gl*.2; }
 else if(m==14){ rough=.22; spec=.05; sss=vec3(.3,.2,.12); wrap=.2; }
 else if(m==15){ rough=.16; spec=.05; sss=vec3(.4,.05,.04); wrap=.1; detail(0.,.2); N=bend(N,.25); }
 else if(m==16){ detail(1.,.16); alb*=mix(.85,1.1,dt.z); N=bend(N,.1); rough=.36-gl*.3; spec=.06; fuzz=alb*.6+.01; }
 else if(m==17){ detail(6.,.16); alb*=mix(.55,1.2,dt.z); N=bend(N,.5); rough=.94; fuzz=alb*.5; }
 else if(m==18){ detail(2.,.14); alb*=mix(.82,1.1,dt.z); N=bend(N,.16); rough=.62-gl*.4; }
 else if(m==8){ vec3 q=(p-vec3(uEyeC.x,uEyeC.y,sign(p.z)*uEyeC.z))/uEyeC.w; q=normalize(q); vec3 g=normalize(vec3(1.,uGaze.y,uGaze.x)); float c=dot(q,g),r=length(q-g*c)/.47; r=c<0.?9.:r; vec3 w=normalize(q-g*c+1e-5); float fib=n3(vec3(w.y*5.,w.z*5.,r*1.4+3.)),vein=smoothstep(.09,.0,abs(n3(vec3(q.y*9.,q.z*9.,3.))+.3*n3(q*23.)))*smoothstep(1.1,2.,r);
  vec3 white=mix(vec3(.6,.55,.5),vec3(.5,.2,.15),vein*.6+.35*smoothstep(1.4,2.2,r)),ir=uIris*(.55+.75*smoothstep(1.,.35,r)+.5*fib)+uIris.gbr*0.; ir=mix(ir,vec3(.004),smoothstep(.72,1.,r)*.8); ir=mix(vec3(.002),ir,smoothstep(.3,.37,r)); alb=mix(ir,white,smoothstep(.94,1.06,r)); float lid=smoothstep(uGaze.z+.02,uGaze.z-.34,q.y)*smoothstep(uGaze.w-.05,uGaze.w+.2,q.y); ao*=.25+.75*lid; rough=.07; spec=.05; vec3 lg=normalize(turn(g)); N=normalize(mix(N,lg,smoothstep(1.1,.7,r)*.35)); em+=vec3(1.5,1.55,1.6)*smoothstep(.9945,.9975,dot(q,normalize(g+vec3(0.,.17,.13))))*smoothstep(.2,.7,lid); }
 if(m!=8&&!hair){ float s=smoothstep(.0,.2,seam),t=smoothstep(.3,.33,seam)*smoothstep(.44,.41,seam); alb*=mix(.42,1.,s); float cloth=float(m==1||m==4||m==11||m==13||m==16||m==2||m==5); float da=smoothstep(.25,.4,abs(fract(dot(p,vec3(1.31,1.53,1.42)))-.5)*1.); alb=mix(alb,alb*1.5+.012,t*da*cloth*.6); }
 vec3 f0=mix(vec3(spec),alb,metal),dif=alb*(1.-metal); rough=clamp(rough,.06,1.); float sh=shadow(); vec3 kc=uKeyC*sh; if(m==0||m==8||hair){ kc=uKeyC*mix(.24,1.,sh); kc=mix(kc,vec3(dot(kc,vec3(.3,.59,.11))),.5)*.86; } vec3 c; float nv=max(dot(N,V),0.);
 if(hair){ vec3 T=normalize(vN),Q=normalize(V-T*dot(T,V)); Q=normalize(Q*.8+vec3(0.,.35,0.)); c=strand(T,V,uKeyD,kc*1.05,alb,Q); for(int i=0;i<6;i++){ vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),r2=uLP[i].w*uLP[i].w; c+=strand(T,V,normalize(l),uLC[i]*r2/(r2+d2*4.),alb,Q)*mix(1.,ao,.6); } c+=alb*(uTop*.7+uSide*.6)*ao; }
 else { c=lit(N,V,uKeyD,kc*1.05,dif,f0,rough,sss,wrap)*mix(1.,ao,.45); float sheen=pow(1.-nv,4.); c+=fuzz*kc*sheen*max(dot(N,uKeyD)*.6+.4,0.)*.6;
  for(int i=0;i<6;i++){ vec3 l=uLP[i].xyz-vP; float d2=dot(l,l),r2=uLP[i].w*uLP[i].w; vec3 C=uLC[i]*r2/(r2+d2*4.); l=normalize(l); c+=(lit(N,V,l,C,dif,f0,rough,sss,wrap)+fuzz*C*sheen*max(dot(N,l)*.6+.4,0.)*.5)*mix(1.,ao,.65); }
  vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.); vec3 amb=mix(uGround,uTop,N.y*.5+.5)*.7+uSide*.3; c+=dif*amb*ao+sss*alb*amb*.25*ao+env(reflect(-V,N),rough)*F*ao*ao*(1.-rough*.45)+uRim*pow(1.-nv,3.)*(.3+.7*smoothstep(-.5,.7,N.y))*mix(.35,1.,ao); }
 c+=em; c=c*(1.+uTint.a*2.)+uTint.rgb*uTint.a*.16;
 float z=length(uEye-vP),fog=1.-exp(-max(z-uFocus-60.,0.)*uFogD); c=mix(c,uFog*(1.-uDark*.8),fog); float bl=smoothstep(60.,420.,abs(z-uFocus)-150.); o=vec4(min(c,vec3(60.)),uMark>.5?-uMark:bl); }`;
export const SPRAY_VS = `${HEAD}${FRAME}layout(location=0) in vec3 aPos; layout(location=1) in vec3 aUv; layout(location=2) in vec4 aCol; out vec3 vU; out vec4 vC; void main(){ vU=aUv; vC=aCol; gl_Position=uVP*vec4(aPos,1.); }`;
export const SPRAY_FS = `${HEAD}${FRAME}in vec3 vU; in vec4 vC; layout(location=0) out vec4 o; uniform sampler3D uNoise; void main(){ vec2 p=vU.xy; float r=length(p),a=1.,shade=1.; int k=int(vU.z+.001); float seed=max(vU.z-float(int(vU.z+.001)),0.);
 if(k==0) a=pow(max(1.-r,0.),2.2);
 else if(k==1){ float n=texture(uNoise,vec3(p*.09+seed*7.,seed*5.+uTime*.03)).r*.65+texture(uNoise,vec3(p*.2+seed*3.,seed*9.)).r*.35; a=smoothstep(1.,.2,r+(.5-n)*1.5)*smoothstep(.22,.75,n); }
 else if(k==2){ a=smoothstep(1.,.0,abs(p.y))*smoothstep(1.,.3,abs(p.x)); }
 else if(k==3){ float d=(r-.14-seed*.74)/(.1-seed*.035),e=(r-.05-seed*.4)/.07; a=exp(-d*d)+exp(-e*e)*.45*seed; }
 else if(k==4){ float g=atan(p.y,p.x),q=texture(uNoise,vec3(cos(g)*.35+seed*3.,sin(g)*.35,seed*8.)).r; q=clamp(.5+(q-.5)*1.7,.2,.92); a=(1.-smoothstep(q*.3,q*1.25-.12,r))*smoothstep(0.,.12,r)+pow(max(1.-r*2.6,0.),2.)*1.5; }
 else if(k==5){ a=pow(max(1.-abs(p.x),0.),1.5)*smoothstep(1.,.0,p.y)*smoothstep(-1.,-.8,p.y)*(.6+.5*texture(uNoise,vec3(p.x*.1+uTime*.004,p.y*.2-uTime*.006,seed)).r); }
 else if(k==7){ float q=max(0.,1.-p.x),n=texture(uNoise,vec3(p.y*.5+seed*9.,p.x*.05+seed,seed*3.)).r; a=smoothstep(0.,.6,p.y)*smoothstep(1.,.94,p.y)*q*q*(.04+.72*smoothstep(.4,.72,n))+smoothstep(.8,.94,p.y)*smoothstep(1.,.95,p.y)*q*sqrt(q)*1.4; }
 else if(k==8) a=(1.-p.x)*(1.-p.x)*pow(max(1.-abs(p.y*2.-1.),0.),1.4);
 else if(k==9){ vec2 q=vec2(p.x*(1.+seed),p.y*(1.2-seed*.2)); float n=4.+floor(fract(seed*7.3)*3.),w=6.2832/n,g=atan(q.y,q.x)+seed*9.,e=cos(floor(.5+g/w)*w-g)*length(q); a=smoothstep(.86,.72,e); shade=dot(q,vec2(cos(seed*31.),sin(seed*31.)))>.1-seed*.2?1.25:.42; }
 else a=smoothstep(1.,.85,r);
 if(a<.004) discard; o=vec4(vC.rgb*a*shade,vC.a*a); }`;
export const FULL_VS = `${HEAD}out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
export const DOWN_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec4 c=texture(uT,vU+(vec2(i,j)-1.5)*uPx); if(uFirst>.5) c.rgb/=1.+max(c.r,max(c.g,c.b))*.12; s+=c; } o=s/16.; }`;
export const UP_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK; void main(){ vec4 s=texture(uT,vU)*4.; for(int i=0;i<4;i++){ vec2 a=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); s+=texture(uT,vU+a*uPx)*1.+texture(uT,vU+vec2(a.x*(i<2?1.:1.),0.)*uPx*1.4*((i&1)==0?1.:0.)+vec2(0.,a.y)*uPx*1.4*((i&1)==1?1.:0.))*2.; } o=vec4(s.rgb/16.*uK,uK); }`;
export const POST_FS = `${HEAD}in vec2 vU; out vec4 o; uniform sampler2D uT,uB,uS; uniform sampler3D uNoise; uniform vec2 uRes; uniform vec3 uLift,uGain; uniform float uTime,uDark,uKick,uInv,uBlur,uVeil; uniform vec2 uC,uEdge; uniform vec3 uCall;
vec3 pick(vec2 u){ vec4 a=texture(uT,u); vec3 b=texture(uS,u).rgb; return mix(a.rgb,b,clamp(a.a,0.,1.)*uBlur); }
float mk(vec2 u){ return min(texture(uT,u).a,0.); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vU,d=u-uC; float e=dot(vU-.5,vU-.5); vec3 c; float own=mk(u); if(own<-.5) c=pick(u); else if(uKick>.01){ c=vec3(0.); float n=0.,jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<12;i++){ vec2 q=u-d*uKick*.05*(float(i)+jt)/12.; if(mk(q)<-.2) continue; c+=min(pick(q),vec3(3.5)); n+=1.; } c=n>0.?c/n:pick(u); } else { vec2 s=(vU-.5)*e*.006; c=vec3(pick(u+s).r,pick(u).g,pick(u-s).b); }
 if(uEdge.x+uEdge.y>.01){ float me=mk(u),k=me<-.5&&me>-1.5?uEdge.x:me<=-1.5&&me>-2.4?uEdge.y:0.; if(k>.01){ float s=0.,w=uRes.y/300.,lo=0.; for(int i=0;i<12;i++){ float g=float(i)*.5236,q=mk(u+vec2(cos(g),sin(g))*w*((i&1)==0?1.:.5)/uRes); lo=min(lo,q); s+=(1.-smoothstep(.25,.75,abs(min(q,0.))))*((i&1)==0?.8:1.2); } if(lo>-2.4) c+=uCall*k*smoothstep(0.,7.,s); } }
 c+=texture(uB,u).rgb*.085; c*=1.-smoothstep(.12,.62,e)*.55; c=aces(c*.92); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.92); c=c*uGain+uLift*(1.-c)*(1.-l); c=mix(c,smoothstep(0.,1.,c),.35);
 if(uVeil>.01){ float bg=1.-smoothstep(.2,.7,-mk(u)); c=mix(c,vec3(l*l*1.3)*vec3(.62,.12,.08),bg*uVeil*.85); }
 if(uInv>.5){ float w=uRes.y/260.,me=mk(u),lo=me,hi=me; for(int i=0;i<12;i++){ float g=float(i)*.5236,q=mk(u+vec2(cos(g),sin(g))*w/uRes); lo=min(lo,q); hi=max(hi,q); }
  vec3 flat2=mix(vec3(.015,.0,.0),vec3(.5,.03,.018),smoothstep(.1,.34,l+.1*c.r)); float bg=1.-smoothstep(.2,.7,-me); c=mix(min(c*1.12+.012,1.),flat2,bg); if(me>-.5&&lo<-.5&&lo>-2.4) c=mix(c,vec3(1.,.93,.84),.85); }
 float g=texture(uNoise,vec3(vU*uRes/90.+fract(uTime*7.13)*31.,fract(uTime*3.7))).r-.5; c+=g*.045*(1.-l*.6); o=vec4(c,1.); }`;
export const FLAT_VS = `${HEAD}layout(location=0) in vec2 aPos; layout(location=1) in vec3 aCol; uniform vec4 uBox; out vec3 vC; out vec2 vQ; void main(){ vC=aCol; vec2 q=(aPos-uBox.xy)/uBox.zw; vQ=q; gl_Position=vec4(q,0.,1.); }`;
export const FLAT_FS = `${HEAD}in vec3 vC; in vec2 vQ; out vec4 o; uniform sampler3D uNoise; uniform float uAsp; void main(){ vec2 p=vQ*vec2(uAsp,1.); float n=texture(uNoise,vec3(p*2.2,.31)).r*.6+texture(uNoise,vec3(p*7.,.7)).r*.4; o=vec4(vC*(.86+.28*n),1.); if(n<.27) o=vec4(vC*.55,.85); }`;
