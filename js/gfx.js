// Grafika: HDR, niebo i planety liczone promień po promieniu, gwiazdy, teren, poświata.
(function (G) {
'use strict';
const T = THREE, { V, B, clamp } = PH, { NOISE, QUADV, BAKEF } = GLSL;
const GFX = {}; let R, cam, far, near, terS, rtMain, post = {}, W = 2, H = 2, scale = 1, dprMax = 1.5, quad, quadS, quadC, isMob = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const v3 = a => new T.Vector3(a[0], a[1], a[2]);
// ---------- atmosfery do grafiki: współczynniki na km ----------
const ATM = {
  earth: { k: 1, top: 100, bR: [5.8e-3, 13.5e-3, 33.1e-3], hR: 8, bM: [3.2e-3, 3.2e-3, 3.2e-3], eM: [3.6e-3, 3.6e-3, 3.6e-3], hM: 1.25, g: .78, oz: 1, ms: 1 },
  mars: { k: 2, top: 80, bR: [.1e-3, .2e-3, .4e-3], hR: 11, bM: [15e-3, 10.4e-3, 6.2e-3], eM: [16e-3, 14e-3, 12.5e-3], hM: 11, g: .62, oz: 0, ms: 1.2 },
  venus: { k: 2, top: 110, bR: [2e-3, 3e-3, 5e-3], hR: 14, bM: [70e-3, 58e-3, 34e-3], eM: [71e-3, 63e-3, 48e-3], hM: 13, g: .7, oz: 0, ms: 2.2 },
  titan: { k: 2, top: 420, bR: [.6e-3, .9e-3, 1.8e-3], hR: 40, bM: [14e-3, 8.6e-3, 2.6e-3], eM: [14.5e-3, 10.5e-3, 6.5e-3], hM: 48, g: .5, oz: 0, ms: 2 },
  jupiter: { k: 3, top: 300, bR: [.5e-3, .8e-3, 1.3e-3], hR: 35, bM: [.6e-3, .5e-3, .4e-3], eM: [.7e-3, .7e-3, .7e-3], hM: 40, g: .5, oz: 0, ms: 1 },
  saturn: { k: 3, top: 500, bR: [.5e-3, .7e-3, 1e-3], hR: 60, bM: [.5e-3, .45e-3, .3e-3], eM: [.6e-3, .6e-3, .6e-3], hM: 70, g: .5, oz: 0, ms: 1 },
  uranus: { k: 3, top: 300, bR: [.5e-3, 1.3e-3, 1.9e-3], hR: 35, bM: [.1e-3, .2e-3, .2e-3], eM: [.3e-3, .3e-3, .3e-3], hM: 40, g: .5, oz: 0, ms: 1 },
  neptune: { k: 3, top: 300, bR: [.4e-3, 1e-3, 2.3e-3], hR: 30, bM: [.1e-3, .2e-3, .3e-3], eM: [.3e-3, .3e-3, .3e-3], hM: 40, g: .5, oz: 0, ms: 1 }
};
const chap = (X, h, c) => { const q = 1.2533 * Math.sqrt(X + h); if (c >= 0) return q / (q * c + 1) * Math.exp(-h); const x0 = Math.sqrt(1 - c * c) * (X + h); return 2 * 1.2533 * Math.sqrt(x0) * Math.exp(Math.min(50, X - x0)) - q / (1 - q * c) * Math.exp(-h); };
// kolor słońca dla obiektu na wysokości h [m], c = cos kąta zenitalnego
function sunAt(b, h, c) { const a = ATM[b.id], Rk = b.R / 1e3, hk = Math.max(h, 0) / 1e3; if (!a) { const dip = -Math.sqrt(Math.max(0, 1 - (Rk / (Rk + hk)) ** 2)); const s = clamp((c - dip) * 60 + .5, 0, 1); return [s, s, s]; } const oR = chap(Rk / a.hR, hk / a.hR, c) * a.hR, oM = chap(Rk / a.hM, hk / a.hM, c) * a.hM, oO = a.oz ? 6 / Math.max(.15, Math.abs(c) + .12) * Math.exp(-hk / 40) : 0; const z = [.65e-3, 1.88e-3, .085e-3]; return [0, 1, 2].map(i => Math.exp(-Math.min(60, a.bR[i] * oR + a.eM[i] * oM + z[i] * oO))); }

// ---------- shader świata ----------
const SKY = `
varying vec2 vUv;
uniform vec3 uX,uY,uZ,uUp,uSun,uBR,uBM,uEM,uSiteP,uSunC;uniform float uH,uR,uC,uPix,uT,uAt,uHR,uHM,uG,uOz,uMs,uKind,uSunR,uCov,uSite,uTexW,uNone,uSeed,uRing,uNight,uFlat,uHc,uLamp,uFire;
uniform mat3 uFix,uSt;uniform sampler2D tA,tK,tN,tR;uniform vec2 uRg;uniform float uSteps;uniform vec3 uTint;uniform float uExpo;
${NOISE}
#define PI 3.14159265
float h2(vec2 p){return h3(vec3(p,3.)).x;}
float vn2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb2(vec2 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float ch(float X,float h,float c){float q=1.2533*sqrt(X+h);if(c>=0.)return q/(q*c+1.)*exp(-h);float x0=sqrt(max(0.,1.-c*c))*(X+h);return 2.*1.2533*sqrt(x0)*exp(min(50.,X-x0))-q/(1.-q*c)*exp(-h);}
vec3 sunT(float h,float c){vec3 o=uBR*uHR*ch(uR/uHR,h/uHR,c)+uEM*uHM*ch(uR/uHM,h/uHM,c);if(uOz>.5)o+=vec3(.65e-3,1.88e-3,.085e-3)*6./max(.15,abs(c)+.12)*exp(-h/40.);return exp(-min(o,vec3(60.)));}
float lod(float t,float g){return max(0.,log2(t*uPix*uTexW/(6.2832*uR)/max(g,.12)));}
vec2 uvOf(vec3 q){return vec2(atan(q.z,q.x)/(2.*PI)+.5,.5+asin(clamp(q.y,-1.,1.))/PI);}
// chmury nad kosmodromem i nad całą Ziemią
float cloud(vec3 q,vec2 p,float t,float loc){float px=t*uPix;vec2 uv=uvOf(q);float L=max(0.,log2(px*2048./(6.2832*uR)));float g=textureLod(tK,uv,L).r;float s=0.;
 if(px<30.){vec3 w=q*uR/42.;s=fbm(w,px<3.?5:3)*1.1;}
 float glob=clamp(pow(g,1.25)*1.55-.10+s*smoothstep(.05,.5,g)*.75,0.,1.);
 if(loc>0.){vec2 w=p+vec2(uT*.006,uSeed*37.);float b=fb2(w/7.,3),d=fb2(w/1.7+b*2.,px<.02?6:px<.1?5:3);float c=smoothstep(1.06-uCov*.85,1.42-uCov*.85,b*.95+d*.62);float ci=smoothstep(.45,.95,fb2(vec2(w.x*.05+b*.12,w.y*.16),5))*.22;glob=mix(glob,max(c,ci*(1.-uCov*.5)),loc);}
 return glob;}
// teren wokół kosmodromu. p: km (x wschód, y południe). zwraca kolor, w = woda
vec4 siteCol(vec2 p,float px,float gz){float co=1.35+.5*fb2(vec2(p.y*.11,4.),4)-.25+.08*fb2(vec2(p.y*1.7,1.),2)+.0012*p.y*p.y*.25;float x=co-p.x;
 float n=fb2(p*.55,4),m=fb2(p*2.7+3.,px<.04?4:2),f=px<.012?fb2(p*46.,4):.5,ff=px<.0016?fb2(p*420.,3):.5;
 float lag=smoothstep(.0,.05,abs(p.x+7.2+1.6*(fb2(vec2(p.y*.09,9.),3)-.5)*4.)-1.5-.8*fb2(vec2(p.y*.2,2.),3));lag*=smoothstep(0.,.03,.17+m*.12-.5*smoothstep(.62,.7,n)+.5*smoothstep(6.,3.,length(p))+.2);
 vec3 gr=mix(vec3(.052,.066,.026),vec3(.115,.112,.058),smoothstep(.35,.65,m));gr=mix(gr,vec3(.028,.043,.018),smoothstep(.5,.62,n)*.85);gr=mix(gr,vec3(dot(gr,vec3(.33)))*vec3(1.05,1.,.8),.35);float bu=px<.03?smoothstep(.52,.66,fb2(p*23.+2.,3)+.25*(m-.5)):.25;gr*=mix(1.,.52,bu);gr*=.55+.55*f+.42*ff;
 vec3 c=mix(gr,vec3(.42,.37,.28)*(.8+.3*f),smoothstep(.16,.02,x));float w=1.-smoothstep(-.008,.008,x);w=max(w,1.-lag);
 float r=length(p),ar=max(abs(p.x),abs(p.y));vec3 con=vec3(.30,.29,.27)*(.72+.35*f+.18*ff);float q=max(px*.7/max(gz,.06),.0015);
 float pad=1.-smoothstep(.20,.20+q,r);float road=1.-smoothstep(.017,.017+q,abs(p.y))+0.;road*=step(p.x,-.05)*step(-4.6,p.x);road=max(road,(1.-smoothstep(.006,.006+q,abs(p.x+.42)))*step(abs(p.y),2.6)*.9);road=max(road,(1.-smoothstep(.006,.006+q,abs(abs(p.y)-1.7)))*step(abs(p.x+.1),.35));
 float yard=(1.-smoothstep(.16,.16+q,abs(p.x+.62)))*(1.-smoothstep(.12,.12+q,abs(p.y-.0)));float lz=1.-smoothstep(.06,.06+q,length(p-vec2(.32,1.7)));lz=max(lz,1.-smoothstep(.06,.06+q,length(p-vec2(.32,2.05))));
 float man=clamp(max(max(pad,road),max(yard,lz)),0.,1.);c=mix(c,con*(1.-.35*smoothstep(.1,.0,r)),man);w*=1.-man;
 float ln=0.;for(int i=0;i<2;i++){float d=length(p-vec2(.32,1.7+.35*float(i)));ln=max(ln,smoothstep(q+.0012,q*.5,abs(d-.045)));ln=max(ln,smoothstep(q+.0012,q*.4,abs(abs(p.x-.32)-abs(p.y-1.7-.35*float(i))))*step(d,.03));}c=mix(c,vec3(.7),ln*.8*man);
 return vec4(c,w);}
void main(){vec2 pp=vUv*2.-1.;vec3 d=normalize(uZ+pp.x*uX+pp.y*uY),sun=uSun;float cs=dot(d,sun);vec3 L=vec3(0.);float A=1.;
 float dith=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float sd=acos(clamp(cs,-1.,1.));vec3 disc=uSunC*(420.*smoothstep(uSunR*1.03,uSunR*.95,sd)*(.55+.45*sqrt(max(0.,1.-pow(sd/uSunR,2.))))+ .9*exp(-sd/uSunR*.55)+.05*exp(-sd*9.));
 if(uNone>.5){gl_FragColor=vec4(disc,1.);return;}
 float mu=dot(d,uUp),r0=uR+uH,b=r0*mu,D=b*b-uC;bool hit=D>0.&&b<0.;float sq=sqrt(max(D,0.)),t=hit?uC/(-b+sq):1e9;
 vec3 surf=vec3(0.);vec3 P=vec3(0.);
 if(hit){P=normalize(uUp*r0+d*t);float nl=dot(P,sun),nv=max(dot(P,-d),.001);vec3 q=uFix*P;vec2 uv=uvOf(q);float lo=lod(t,sqrt(nv));vec3 N=P;vec3 sc=uAt>0.?sunT(0.,nl):vec3(1.);float day=smoothstep(-.12,.25,nl);
  vec3 alb=textureLod(tA,uv,lo).rgb*uTint;
  if(uKind==1.){vec3 k=textureLod(tK,uv,lo).rgb;float w=smoothstep(.45,.6,k.g)*smoothstep(.75,.5,alb.r*2.);float px=t*uPix;vec3 sp=uSiteP+uSt*d*t;float sr=length(sp.xz);float loc=uSite*smoothstep(95.,26.,sr);
   alb=mix(alb*.92,vec3(.006,.02,.045),w);if(px<8.){float dn=fbm(q*uR/6.,4)+.5*fbm(q*uR/1.1,px<.3?4:1)*smoothstep(1.,.1,px);alb*=1.+dn*.5*(1.-w);}
   if(loc>0.){vec4 s=siteCol(sp.xz,px,nv);alb=mix(alb,mix(s.rgb,vec3(.008,.03,.045),s.a),loc);w=mix(w,s.a,loc);}
   vec3 amb=mix(vec3(.004,.006,.012),vec3(.20,.30,.48),day)*max(sqrt(day),.05);
   if(w>.01){float wf=px<.03?1.:.0;vec3 wn=vec3(0.);if(px<.06){vec2 wp=(uSite>.5?sp.xz:q.xz*uR)*1000.;float a=1.-smoothstep(.01,.06,px);wn.x=(vn2(wp/9.+uT*.35)-.5)*.16+(vn2(wp/2.3-uT*.6)-.5)*.10*smoothstep(.004,.0005,px);wn.z=(vn2(wp/8.+40.-uT*.3)-.5)*.16+(vn2(wp/2.1+9.+uT*.5)-.5)*.10*smoothstep(.004,.0005,px);wn*=a;}
    vec3 n=normalize(P+wn-P*dot(wn,P));vec3 hh=normalize(sun-d);float nh=max(dot(n,hh),0.),ro=mix(.17,.09,smoothstep(.06,.0,px)),a2=ro*ro*ro*ro;float ds=nh*nh*(a2-1.)+1.;float F=.02+.98*pow(1.-max(dot(-d,n),0.),5.);
    vec3 spc=sc*min(a2/(PI*ds*ds),160.)*(.02+.5*pow(1.-max(dot(hh,-d),0.),5.))*.9*max(nl,0.);surf+=w*(spc*3.+F*amb*1.5);}
   surf+=alb*(sc*max(nl,0.)*3.+amb*1.2);
   // cień chmur
   float cc=0.;if(px<60.){vec3 qs=uFix*normalize(P+sun*(uHc/uR)/max(nl,.2));vec2 cp=sp.xz+(uSt*sun).xz*uHc/max(nl,.2);cc=cloud(qs,cp,t,loc);surf*=1.-.6*cc*step(0.,nl);}
   vec3 nt=textureLod(tN,uv,max(0.,lo-1.)).rgb;float li=max(0.,(nt.r+nt.g)*.5-nt.b*.8-.015);surf+=vec3(1.,.62,.28)*li*2.2*smoothstep(.04,-.12,nl)*uNight*(1.-loc);if(loc>0.&&day<.6){float pr=length(sp.xz);surf+=alb*vec3(1.,.93,.8)*uLamp*(1.6*exp(-pr*pr/.004)+.22*exp(-pr*pr/.03)+.5*exp(-dot(sp.xz+vec2(.56,.0),sp.xz+vec2(.56,.0))/.006)+uFire*(1.2*exp(-pr*pr/.02)+.25*exp(-pr*pr/.5)));}else if(loc>0.)surf+=alb*vec3(1.,.8,.5)*uFire*.7*exp(-dot(sp.xz,sp.xz)/.02);}
  else if(uKind==3.){surf=alb*(sc*(max(nl,0.)*2.8)*mix(.7,1.,pow(nv,.4))+.004);}
  else{float px=t*uPix;if(px<20.&&uKind<3.){float dn=fbm(q*uR/14.,5)+.6*fbm(q*uR/2.2,px<.8?4:1)*smoothstep(3.,.3,px);alb*=1.+dn*.55;}float dif=mix(1.35*max(nl,0.)/(max(nl,0.)+nv+.1),max(nl,0.),uKind>1.?1.:.45);surf=alb*(sc*dif*3.+vec3(.0025));if(uKind==2.)surf+=alb*uBM/uBM.r*day*.25;}
  if(uRing>.5){vec3 rl=uFix*sun,rp=q;if(rl.y*rp.y<0.){float s=-rp.y/rl.y;float rr=length((rp+rl*s).xz)*uR;float u=(rr-uRg.x)/(uRg.y-uRg.x);if(u>0.&&u<1.)surf*=1.-.85*texture2D(tR,vec2(u,.5)).a;}}
  A=0.;}
 if(uAt>0.){float cA=(uH-uAt)*(2.*uR+uH+uAt),DA=b*b-cA;if(DA>0.){float sA=sqrt(DA),t0=max(0.,-b-sA),t1=min(-b+sA,t);if(t1>t0){
   float n=uSteps;vec3 sR=vec3(0.),sM=vec3(0.),mS=vec3(0.);float oR=0.,oM=0.,oO=0.;bool in_=uH<uAt;float tc=1e9;vec3 Sc=vec3(0.),Tc=vec3(1.);
   if(uKind==1.){float cC=(uH-uHc)*(2.*uR+uH+uHc),DC=b*b-cC;if(DC>0.){float s=sqrt(DC);tc=cC<0.?-b+s:(b<0.?cC/(-b+s):1e9);if(tc>t)tc=1e9;if(tc<0.)tc=1e9;}}
   float phR=.0597*(1.+cs*cs),g=uG,phM=.1194*(1.-g*g)*(1.+cs*cs)/((2.+g*g)*pow(max(1e-3,1.+g*g-2.*g*cs),1.5));bool got=false;float pt=t0;
   for(float i=0.;i<n;i++){float u=(i+1.)/n;float te=in_?t0+(t1-t0)*u*u:mix(t0,t1,u);float dt=te-pt,tm=pt+dt*(.35+.3*dith);
    if(!got&&te>tc){got=true;Sc=(sR*uBR*phR+sM*uBM*phM+mS*.0796);Tc=exp(-(uBR*oR+uEM*oM));}
    float s2=uC+2.*b*tm+tm*tm,h=max(0.,s2/(sqrt(uR*uR+s2)+uR));vec3 Q=(uUp*r0+d*tm)/(uR+h);float c=dot(Q,sun);
    float dR=exp(-h/uHR)*dt,dM=exp(-h/uHM)*dt,dO=uOz>.5?max(0.,1.-abs(h-25.)/15.)*dt:0.;oR+=dR*.5;oM+=dM*.5;oO+=dO*.5;
    vec3 vT=exp(-(uBR*oR+uEM*oM+vec3(.65e-3,1.88e-3,.085e-3)*oO)),lT=sunT(h,c)*vT;sR+=dR*lT;sM+=dM*lT;mS+=(dR*uBR+dM*uBM)*vT*uMs*mix(vec3(.55,.75,1.),vec3(1.),smoothstep(.0,.4,c))*smoothstep(-.18,.35,c)*.75;
    oR+=dR*.5;oM+=dM*.5;oO+=dO*.5;pt=te;}
   vec3 T=exp(-(uBR*oR+uEM*oM+vec3(.65e-3,1.88e-3,.085e-3)*oO));L=(sR*uBR*phR+sM*uBM*phM+mS*.0796)*13.;
   vec3 bg=hit?surf:disc;L+=bg*T;A*=dot(T,vec3(.33));
   if(tc<1e8){vec3 Cq=normalize(uUp*r0+d*tc);vec3 q=uFix*Cq;vec3 cp=uSiteP+uSt*d*tc;float loc=uSite*smoothstep(150.,50.,length(cp.xz));float c=cloud(q,cp.xz,tc,loc);float nr=smoothstep(.2,2.2,tc);c*=nr;
    if(c>.002){float nl=dot(Cq,sun);vec3 so=uFix*normalize(Cq+sun*.0009);float c2=cloud(so,cp.xz+(uSt*sun).xz*.5,tc,loc);bool und=uH<uHc;vec3 cS=sunT(uHc,nl);float dn=clamp(c,0.,1.);
     float lit=und?mix(1.05,.33,dn*dn)+.9*pow(max(cs,0.),12.)*(1.-dn):.92+.35*(c-c2);vec3 cl=cS*max(nl*.8+.2,0.)*smoothstep(-.08,.1,nl)*lit*2.5+vec3(.18,.25,.38)*smoothstep(-.15,.3,nl)*(und?.55:.5)+vec3(.0012,.0016,.0025);
     vec3 lc=got?Sc*13.+Tc*cl:L*0.+cl;c*=mix(1.,.0,smoothstep(130.,420.,und?tc:0.));L=mix(L,lc,c);A*=1.-c;}}
  }else if(hit)L=surf;else L=disc;}else L=hit?surf:disc;}
 else L=hit?surf:disc;
 gl_FragColor=vec4(max(L,0.)+(dith-.5)*.0006,clamp(A,0.,1.));}
`;
const STV = `attribute float mag;attribute vec3 col;varying vec3 vC;uniform mat3 uM;uniform float uI,uS;void main(){vec3 d=uM*position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d*100.,1.);float b=pow(2.512,1.4-mag);gl_PointSize=uS*clamp(1.3+b*.75,1.3,3.4);vC=col*uI*min(b*.55+.03,3.5);}`;
const STF = `varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*max(0.,1.-r*r),1.);}`;
const MWF = `varying vec3 vP;uniform float uI;uniform vec3 uN,uK;${NOISE}
void main(){vec3 p=normalize(vP);float d=dot(p,uN),a=dot(p,uK)*.5+.5;vec3 q=p+.12*vn(p*3.);float w=mix(.09,.2,a*a*a),bd=exp(-d*d/(w*w))*(.3+.9*pow(a,2.5));float cl=.65+1.1*fbm(q*4.,5),du=smoothstep(.12,.62,ridge(q*2.6+4.,5)+.3*fbm(p*9.,4))*exp(-d*d/(w*w*.3));
 vec3 c=mix(vec3(.42,.5,.72),vec3(1.,.8,.58),clamp(a*1.2-.2,0.,1.))*bd*cl*.3*(1.-.88*du);gl_FragColor=vec4(max(c,0.)*uI*.075,1.);}`;
const BDV = `varying vec3 vN,vP;varying vec2 vU;void main(){vN=normalize(position);vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const BDF = `varying vec3 vN,vP;varying vec2 vU;uniform sampler2D tA,tR,tK;uniform vec3 uL,uRim,uTint;uniform mat3 uM;uniform float uAt,uRing,uK,uFl;uniform vec2 uRg;void main(){vec3 n=normalize(uM*vN),v=normalize(-vP);float nl=dot(n,uL),nv=max(dot(n,v),0.);vec3 a=texture2D(tA,vec2(atan(vN.z,vN.x)/6.2831853+.5,.5+asin(clamp(vN.y,-1.,1.))/3.14159265)).rgb*uTint;
 float s=max(nl,0.);if(uK>.5){vec3 k=texture2D(tK,vec2(atan(vN.z,vN.x)/6.2831853+.5,.5+asin(clamp(vN.y,-1.,1.))/3.14159265)).rgb;a=mix(a,vec3(.006,.02,.045),smoothstep(.45,.6,k.g));a=mix(a,vec3(.8),clamp(pow(k.r,1.25)*1.5-.1,0.,1.));}float dif=mix(1.35*s/(s+nv+.12),s,uAt>0.?1.:uFl);if(uRing>.5){vec3 l=transpose(uM)*uL;if(l.y*vN.y<0.){float r=length((vN-l*vN.y/l.y).xz),u=(r-uRg.x)/(uRg.y-uRg.x);if(u>0.&&u<1.)dif*=1.-.85*texture2D(tR,vec2(u,.5)).a;}}
 vec3 c=a*dif*3.;c+=uRim*uAt*pow(1.-nv,3.)*smoothstep(-.2,.4,nl)*1.3;gl_FragColor=vec4(c,1.);}`;
// Księżyc w lunecie: kolor ze zdjęć sondy Clementine, nachylenia i wysokości z lasera LOLA. Cienie liczone po mapie wysokości.
const MNF = `varying vec3 vN,vP;uniform sampler2D tC,tR;uniform vec3 uL,uTint;uniform mat3 uM;uniform float uPx,uPh;
vec2 uvN(vec3 n){return vec2(atan(n.z,n.x)/3.4906585+.5,.5+asin(clamp(n.y,-1.,1.))/3.14159265);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 pit(vec2 p){vec2 i=floor(p),g=vec2(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b);if(h2(c+91.)>.6)continue;vec2 o=c+.5+.5*(vec2(h2(c+5.),h2(c+17.))-.5),d=p-o;float R=.08+.3*pow(h2(c+31.),2.),l=length(d)/R;if(l<1.)g+=d/R*.5*smoothstep(1.,.75,l);else g-=d/R*.32*exp(-(l-1.)*5.);}return g;}
void main(){vec3 n=normalize(vN),l=transpose(uM)*uL,v=transpose(uM)*normalize(-vP),e=normalize(vec3(-n.z,1e-5,n.x)),o=cross(e,n);vec2 uv=uvN(n);vec3 rl=texture2D(tR,uv).rgb;float c=texture2D(tC,uv).r;
 vec2 g=(rl.rg-.498)*1.2;float cl=max(.05,length(n.xz));vec2 q=vec2(atan(n.z,n.x)*cl,asin(clamp(n.y,-1.,1.)))*1737.4;
 float k=1.-smoothstep(.5,2.2,uPx);if(k>0.)g+=(pit(q/9.)*.35+pit(q/3.7+40.)*.4*(1.-smoothstep(.2,.9,uPx)))*k*(.35+.65*smoothstep(.12,.34,c));
 vec3 N=normalize(n-(e*g.x+o*g.y)*1.15);float se=dot(n,l),s=max(dot(N,l),0.),nv=max(dot(n,v),0.),sh=1.;
 if(se>-.03&&se<.42){vec3 h=normalize(l-n*se);float h0=(textureLod(tR,uv,max(0.,log2(uPx/1.5))).b-.5)*16.,ta=se/sqrt(max(1e-4,1.-se*se)),lo=max(0.,log2(uPx/1.5)),d=max(2.6,uPx*1.4);for(int i=0;i<22;i++){vec3 m=normalize(n+h*d/1737.4);float z=(textureLod(tR,uvN(m),lo).b-.5)*16.,y=h0+d*ta+d*d/3474.8;sh=min(sh,1.-smoothstep(.06,.18+d*.012+uPx*.06,z-y));d*=1.19;}}
 sh*=smoothstep(-.03,.012,se);vec3 a=mix(vec3(.96,.98,1.04),vec3(1.04,1.,.94),smoothstep(.1,.4,c))*c*.5;
 vec3 col=a*uTint*(1.5*s/(s+nv+.14)*sh*3.+vec3(.0032,.004,.0055)*uPh);gl_FragColor=vec4(col,1.);}`;
const RGF = `varying vec3 vN,vP;varying vec2 vU;varying vec3 vO;uniform sampler2D tR;uniform vec3 uL,uC;uniform mat3 uM;uniform vec2 uRg;uniform float uRk;
void main(){float r=length(vO.xz),u=(r-uRg.x)/(uRg.y-uRg.x);if(u<0.||u>1.)discard;vec3 d=normalize(vP);float b=dot(uC,d),q=b*b-dot(uC,uC)+uRk*uRk;if(q>0.&&b>0.&&length(vP)>b-sqrt(q))discard;
 vec4 t=texture2D(tR,vec2(u,.5));vec3 l=transpose(uM)*uL;float sb=dot(vO,l),sh=1.;if(sb<0.)sh=smoothstep(.985,1.02,length(vO-l*sb));vec3 vl=transpose(uM)*(-d);float same=step(0.,vl.y*l.y);float mu=max(dot(d,uL),0.);
 float li=mix(.25+.4*(1.-t.a),1.,same)*(.55+.45*smoothstep(0.,.25,abs(l.y)))+pow(mu,6.)*.8*(1.-t.a*.6);gl_FragColor=vec4(t.rgb*li*sh*2.1,clamp(t.a/mix(1.,.5+abs(vl.y),.5),0.,1.));}`;

// ---------- tekstury ----------
const TX = {}, texL = new T.TextureLoader(); let baked = {};
function load(n, cb, lin) { if (TX[n]) return TX[n]; const t = texL.load('tex/' + n + '.jpg', () => { GFX.loaded = (GFX.loaded || 0) + 1; cb && cb(); }, undefined, () => { GFX.loaded = (GFX.loaded || 0) + 1; GFX.miss = 1; }); if (!lin) t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; TX[n] = t; GFX.asked = (GFX.asked || 0) + 1; return t; }
GFX.surf = id => { const n = MAPS[id]; if (!n) return null; const i = load(n).image; return i && i.complete && i.width ? i : null; };
const MAPS = { earth: 'earth_4k', moon: 'moon_2k', mars: 'mars_4k', mercury: 'mercury_2k', venus: 'venus_2k', jupiter: 'jupiter_4k', saturn: 'saturn_2k', uranus: 'uranus_2k', neptune: 'neptune_2k' };
const PROC = { io: [4, 12, '#5a3a1c #a8803a #d3b45c #e6d68c #f3ecc4', 0], europa: [4, 3, '#6b4434 #a18c80 #b9bec1 #d6dcde #f0f3f3', 0], ganymede: [0, 21, '#3b352f #5d544a #83786b #a89d8f #d8d2c8', 0], callisto: [0, 33, '#1f1b18 #37302a #4f463d #6d6256 #a89d90', 0], titan: [1, 2, '#4a3218 #7a5626 #a87a3a #c89a56 #dcb878', 0], enceladus: [4, 6, '#7ba0b0 #b8ced6 #dce8ec #edf4f5 #ffffff', 0], triton: [4, 17, '#6e5a55 #a18d86 #c4b4ac #dcd1ca #f0eae6', 0] };
const TINT = { moon: [.62, .60, .57], mars: [.80, .98, 1.12], mercury: [.72, .69, .65], venus: [.95, .9, .8], neptune: [.75, 1.05, 1.0], earth: [1, 1, 1] };
let bakeM, bakeS;
function bake(o, w) { // o: {type,seed,pal,sea,city} -> tekstura koloru
  if (!bakeM) { bakeM = new T.ShaderMaterial({ vertexShader: QUADV, fragmentShader: BAKEF, uniforms: { uPass: { value: 0 }, uT: { value: 0 }, uPh: { value: 0 }, uS: { value: new T.Vector3() }, uC: { value: [0, 1, 2, 3, 4].map(() => new T.Vector3()) }, uSea: { value: .5 }, uPx: { value: .003 }, uCity: { value: 0 }, uCr: { value: 1 }, tP: { value: null }, tK: { value: null }, tG: { value: null } }, depthTest: false, depthWrite: false }); bakeS = new T.Scene(); bakeS.add(new T.Mesh(new T.PlaneGeometry(2, 2), bakeM)); bakeS.children[0].frustumCulled = false; }
  const u = bakeM.uniforms; u.uT.value = o.type; const s = o.seed; u.uS.value.set((s * 12.9898) % 53, (s * 78.233) % 47, (s * 37.719) % 59); o.pal.split(' ').forEach((h, i) => { const c = new T.Color(h); c.convertLinearToSRGB(); u.uC.value[i].set(c.r, c.g, c.b); }); u.uSea.value = o.sea === undefined ? .55 : o.sea;
  const t = new T.WebGLRenderTarget(w, w / 2, { type: T.UnsignedByteType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false, wrapS: T.RepeatWrapping, anisotropy: 8 }); const pr = R.getRenderTarget(); R.setRenderTarget(t); R.render(bakeS, quadC); R.setRenderTarget(pr); return t.texture;
}
function mapOf(id) { if (MAPS[id]) return load(MAPS[id]); if (!baked[id]) { const p = PROC[id]; baked[id] = bake({ type: p[0], seed: p[1], pal: p[2] }, isMob ? 1024 : 2048); baked[id].isBaked = 1; } return baked[id]; }
let ringT; function ringTex() { if (ringT) return ringT; const w = 1024, d = new Uint8Array(w * 4); for (let i = 0; i < w; i++) { const r = 74.5 + (140.2 - 74.5) * i / w; let a = 0; const n = TER.fbm(i * .09, 1, 1, 5, 3), f = TER.fbm(i * .6, 4, 1, 3, 9); if (r < 92) a = .12 + .12 * (r - 74.5) / 17 + .15 * n; else if (r < 117.6) a = .82 + .25 * n + .1 * f; else if (r < 122.2) a = .06 + .06 * f; else if (r < 136.8) a = .58 + .16 * n; if (Math.abs(r - 133.6) < .25) a = .03; if (r > 139.9) a = .15; const c = 1 + n * .35, m = r < 92 ? .55 : r < 117.6 ? .95 : .8; d[i * 4] = Math.min(255, 225 * m * c); d[i * 4 + 1] = Math.min(255, 205 * m * c); d[i * 4 + 2] = Math.min(255, 172 * m * c); d[i * 4 + 3] = clamp(a, 0, 1) * 255; } ringT = new T.DataTexture(d, w, 1, T.RGBAFormat); ringT.colorSpace = T.SRGBColorSpace; ringT.magFilter = ringT.minFilter = T.LinearFilter; ringT.needsUpdate = true; return ringT; }

// ---------- post ----------
const PQ = (f, u) => new T.ShaderMaterial({ vertexShader: QUADV, fragmentShader: 'varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
function initPost() {
  post.down = PQ(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=min(texture2D(t,vUv+o*px).rgb,vec3(60.))*.1875;}if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.6,l);}gl_FragColor=vec4(min(c,vec3(60.)),1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
  post.up = PQ(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(t,vUv+vec2(i,j)*px).rgb*float((2-abs(i))*(2-abs(j)))/16.;gl_FragColor=vec4(c*k+texture2D(b,vUv).rgb,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: .9 } });
  post.fin = PQ(`uniform sampler2D t,b;uniform float e,bl,fade,sat;uniform vec2 px;uniform vec3 g;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*bl;vec2 q=vUv-.5;c*=1.-dot(q,q)*.45;c*=e;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=aces(c*.82);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c*fade+(n-.5)/255.,1.);}`, { t: { value: null }, b: { value: null }, e: { value: 1 }, bl: { value: .05 }, fade: { value: 1 }, sat: { value: 1.05 }, px: { value: new T.Vector2() }, g: { value: new T.Vector3() } });
  post.eye = PQ(`uniform sampler2D t,b;uniform float e,bl,fade,asp,rad,dof,see,tm,two,glow;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 q=(vUv-.5)*vec2(asp,1.);vec2 a=q-vec2(two,0.),d=q+vec2(two,0.);float r=min(length(a),length(d))/rad;vec3 c=vec3(0.);
    vec2 w=see*vec2(sin(q.y*31.+tm*9.)+.6*sin(q.x*53.-tm*13.+1.)+.5*sin(q.y*97.+tm*21.),cos(q.x*29.+tm*8.)+.6*sin(q.y*47.+tm*15.)+.5*cos(q.x*89.-tm*19.)),u=vUv+w/vec2(asp,1.),k=q/vec2(asp,1.);float f=.0011*r*r;
    if(r<1.02){for(int i=0;i<20;i++){float n=float(i)+.5,z=sqrt(n/20.)*dof,g=n*2.399963;vec2 o=vec2(cos(g),sin(g))*z/vec2(asp,1.);c+=vec3(texture2D(t,u+o+k*f).r,texture2D(t,u+o).g,texture2D(t,u+o-k*f).b);}c/=20.;c+=texture2D(b,u).rgb*bl;}
    c=c*e+vec3(.0042,.0054,.0078)*glow;c*=1.-.35*r*r;c=aces(c*.82);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);c=c*smoothstep(1.,.982,r)+vec3(.012,.011,.010)*smoothstep(1.25,1.,r)*step(1.,r);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c*fade+(n-.5)/255.,1.);}`, { t: { value: null }, b: { value: null }, e: { value: 1 }, bl: { value: .03 }, fade: { value: 1 }, asp: { value: 1 }, rad: { value: .47 }, dof: { value: 0 }, see: { value: 0 }, tm: { value: 0 }, two: { value: 0 }, glow: { value: 1 } });
  post.rt = [];
}
function resize() {
  const c = R.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, dprMax) * scale, nw = Math.max(16, Math.round(w * d)), nh = Math.max(16, Math.round(h * d)); if (nw === W && nh === H && rtMain) return; W = nw; H = nh; R.setPixelRatio(1); R.setSize(W, H, false);
  if (rtMain) rtMain.dispose(); post.rt.forEach(r => r.dispose()); rtMain = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: GFX.aa === undefined ? (isMob ? 2 : 4) : GFX.aa, depthBuffer: true }); post.rt = []; let a = W, b = H; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); const o = { type: T.HalfFloatType, depthBuffer: false }; post.rt.push(new T.WebGLRenderTarget(a, b, o)); post.rt.push(new T.WebGLRenderTarget(a, b, o)); }
  cam.aspect = W / H; cam.updateProjectionMatrix();
}
function pass(m, rt) { quad.material = m; R.setRenderTarget(rt); R.render(quadS, quadC); }
function finish(e) {
  let s = rtMain.texture, w = W, h = H; const n = 6; for (let i = 0; i < n; i++) { const u = post.down.uniforms; u.t.value = s; u.px.value.set(1 / w, 1 / h); u.th.value = i ? 0 : 1.6 / e.expo; pass(post.down, post.rt[i * 2]); s = post.rt[i * 2].texture; w = post.rt[i * 2].width; h = post.rt[i * 2].height; }
  for (let i = n - 2; i >= 0; i--) { const u = post.up.uniforms; u.t.value = s; u.b.value = post.rt[i * 2].texture; u.px.value.set(1 / post.rt[i * 2 + 2].width, 1 / post.rt[i * 2 + 2].height); pass(post.up, post.rt[i * 2 + 1]); s = post.rt[i * 2 + 1].texture; }
  if (e.eye) { const u = post.eye.uniforms, q = e.eye; u.t.value = rtMain.texture; u.b.value = s; u.e.value = e.expo; u.fade.value = e.fade === undefined ? 1 : e.fade; u.asp.value = W / H; u.rad.value = q.rad; u.dof.value = q.dof; u.see.value = q.see; u.tm.value = q.t; u.two.value = q.two || 0; u.glow.value = q.glow || 0; pass(post.eye, null); return; }
  const u = post.fin.uniforms; u.t.value = rtMain.texture; u.b.value = s; u.e.value = e.expo; u.fade.value = e.fade === undefined ? 1 : e.fade; u.bl.value = .055; pass(post.fin, null);
}

// ---------- inicjalizacja ----------
let sky, stars, mw, bodies = {}, ring, env = {}, hemi, sunL, ptL, spots = [];
GFX.init = function (canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); R.autoClear = false; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; T.ColorManagement.enabled = true;
  if (isMob) dprMax = 1.25; cam = new T.PerspectiveCamera(50, 1, .3, 1e5); far = new T.Scene(); near = new T.Scene(); terS = new T.Scene(); quadC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadS = new T.Scene(); quadS.add(quad); initPost();
  const wt = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); wt.needsUpdate = true; const bt = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); bt.needsUpdate = true; GFX.white = wt;
  const U = {}; for (const k of 'uX uY uZ uUp uSun uBR uBM uEM uSiteP uSunC uTint'.split(' ')) U[k] = { value: new T.Vector3(1, 1, 1) }; for (const k of 'uH uR uC uPix uT uAt uHR uHM uG uOz uMs uKind uSunR uCov uSite uTexW uNone uSeed uRing uNight uFlat uHc uLamp uFire uSteps uExpo'.split(' ')) U[k] = { value: 1 }; U.uFix = { value: new T.Matrix3() }; U.uSt = { value: new T.Matrix3() }; U.uRg = { value: new T.Vector2() }; U.tA = { value: wt }; U.tK = { value: bt }; U.tN = { value: bt }; U.tR = { value: bt };
  sky = new T.ShaderMaterial({ vertexShader: QUADV, fragmentShader: SKY, uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor });
  // gwiazdy
  const N = 16000, p = new Float32Array(N * 3), c = new Float32Array(N * 3), m = new Float32Array(N); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const gn = v3([.42, .8, -.35]).normalize(); for (let i = 0; i < N; i++) { let a; do { a = new T.Vector3(rn() * 2 - 1, rn() * 2 - 1, rn() * 2 - 1); } while (a.lengthSq() > 1 || a.lengthSq() < .01 || (a.normalize(), rn() > .45 + .55 * Math.exp(-((a.dot(gn) / .3) ** 2)))); p.set([a.x, a.y, a.z], i * 3); m[i] = 6.4 - Math.pow(-Math.log(1 - rn() * .9999), .95) * 1.05; if (i < 16) m[i] = -.6 + i * .12; const t = rn(); const k = t < .25 ? [.7, .8, 1] : t < .6 ? [1, .98, .95] : t < .85 ? [1, .88, .7] : [1, .72, .5]; c.set(k, i * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('col', new T.BufferAttribute(c, 3)); g.setAttribute('mag', new T.BufferAttribute(m, 1)); stars = new T.Points(g, new T.ShaderMaterial({ vertexShader: STV, fragmentShader: STF, uniforms: { uM: { value: new T.Matrix3() }, uI: { value: 1 }, uS: { value: 1 } }, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -10; far.add(stars);
  mw = new T.Mesh(new T.SphereGeometry(500, 32, 16), new T.ShaderMaterial({ vertexShader: 'varying vec3 vP;uniform mat3 uM;void main(){vP=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(uM*position),1.);}', fragmentShader: MWF, uniforms: { uM: stars.material.uniforms.uM, uI: { value: 1 }, uN: { value: gn }, uK: { value: v3([.9, -.45, .05]).normalize() } }, side: T.BackSide, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); mw.frustumCulled = false; mw.renderOrder = -11; far.add(mw);
  const sg = new T.SphereGeometry(1, 96, 64); for (const id in B) { if (id === 'sun') continue; const a = ATM[id], b = B[id]; const u = { tA: { value: wt }, tK: { value: bt }, tR: { value: bt }, uL: { value: new T.Vector3() }, uRim: { value: new T.Vector3(...(a ? [0, 1, 2].map(i => Math.min(1, (a.bR[i] * a.hR + a.bM[i] * a.hM) * 3.2)) : [0, 0, 0])) }, uTint: { value: new T.Vector3(...(TINT[id] || [1, 1, 1])) }, uM: { value: new T.Matrix3() }, uAt: { value: a ? 1 : 0 }, uRing: { value: b.ring ? 1 : 0 }, uK: { value: id === 'earth' ? 1 : 0 }, uFl: { value: .4 }, uRg: { value: new T.Vector2(b.ring ? b.ring[0] / b.R : 0, b.ring ? b.ring[1] / b.R : 1) } }; const me = new T.Mesh(sg, new T.ShaderMaterial({ vertexShader: BDV, fragmentShader: BDF, uniforms: u, depthTest: false, depthWrite: false })); me.frustumCulled = false; me.visible = false; far.add(me); bodies[id] = me; }
  { const b = B.saturn; ring = new T.Mesh(new T.RingGeometry(b.ring[0] / b.R, b.ring[1] / b.R, 180, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ vertexShader: `varying vec3 vN,vP,vO;varying vec2 vU;void main(){vO=position;vN=normal;vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: RGF, uniforms: { tR: { value: ringTex() }, uL: { value: new T.Vector3() }, uC: { value: new T.Vector3() }, uM: { value: new T.Matrix3() }, uRg: { value: new T.Vector2(b.ring[0] / b.R, b.ring[1] / b.R) }, uRk: { value: 1 } }, side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false })); ring.frustumCulled = false; ring.visible = false; far.add(ring); bodies.saturn.material.uniforms.tR.value = ringTex(); }
  // światła sceny bliskiej
  sunL = new T.DirectionalLight(0xffffff, 3); sunL.castShadow = true; sunL.shadow.mapSize.set(isMob ? 1024 : 2048, isMob ? 1024 : 2048); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .06; near.add(sunL, sunL.target); hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); near.add(hemi); ptL = new T.PointLight(0xffaa55, 0, 0, 1.6); near.add(ptL); GFX.spots = [[48, 20], [38, -38], [-34, 44]].map(([x, z]) => { const l = new T.SpotLight(0xffeccc, 0, 0, .6, .7, 1.2); l.position.set(x, 25, z); l.target.position.set(0, 34, 0); near.add(l, l.target); return l; });
  const pm = new T.PMREMGenerator(R); const mk = (top, hor, bot, sun) => { const s = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(50, 48, 32), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;void main(){vec3 d=normalize(p);float y=d.y;vec3 c=y>0.?mix(vec3(${hor}),vec3(${top}),pow(y,.45)):mix(vec3(${hor})*.8,vec3(${bot}),smoothstep(0.,-.18,y));c+=vec3(${sun})*pow(max(0.,dot(d,normalize(vec3(.6,.35,.7)))),90.)*6.;gl_FragColor=vec4(c,1.);}` })); s.add(m); return pm.fromScene(s, 0, .1, 100).texture; };
  env.day = mk('.16,.30,.62', '.75,.85,1.', '.22,.22,.18', '1.,.95,.85'); env.space = mk('.0,.0,.002', '.002,.003,.006', '.16,.24,.38', '1.,1.,1.'); env.night = mk('.004,.007,.016', '.012,.016,.028', '.02,.018,.014', '.0,.0,.0'); env.dusk = mk('.02,.035,.09', '.55,.28,.14', '.03,.03,.03', '1.,.5,.2'); near.environment = env.day; pm.dispose();
  load('earth_4k'); load('earth_pack', null, 1); load('earth_night'); load('moon_2k');
  Object.assign(GFX, { R, cam, near, far, terS, sunL, hemi, ptL, env, sky, isMob, TX }); addEventListener('resize', () => { resize(); }); resize(); GFX.resize = resize;
};
let mnHi = null, mnLo = null;
GFX.moonHi = on => { const me = bodies.moon; if (!mnLo) mnLo = me.material; if (on && !mnHi) { const t = n => { const q = texL.load('tex/' + n + '.jpg', () => { mnHi.rdy = (mnHi.rdy || 0) + 1; }); q.anisotropy = 8; return q; }; mnHi = new T.ShaderMaterial({ vertexShader: BDV, fragmentShader: MNF, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tR: { value: null }, tA: { value: null }, uL: { value: new T.Vector3() }, uTint: { value: new T.Vector3(1, 1, 1) }, uM: { value: new T.Matrix3() }, uPx: { value: 9 }, uPh: { value: 1 } } }); mnHi.uniforms.tC.value = t('moon_near'); mnHi.uniforms.tR.value = t('moon_relief'); } me.material = on && mnHi.rdy > 1 ? mnHi : mnLo; if (mnHi) mnHi.uniforms.uTint.value.set(1, 1, 1); return me.material === mnHi ? mnHi : null; };
GFX.setScale = s => { if (Math.abs(s - scale) < .01) return; scale = s; resize(); };
GFX.getScale = () => scale;

// ---------- klatka ----------
const m3 = (m, a, b, c) => m.set(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); // wiersze
// f: {X,Y,Z osie sceny w układzie bezwładnym}, b: ciało główne, rc: pozycja kamery względem ciała [m, bezwładny], t, site:{P,E,N...}
GFX.frame = function (o) {
  const { F, b, rc, t } = o, S = a => [V.dot(a, F.X), V.dot(a, F.Y), V.dot(a, F.Z)], U = sky.uniforms; const e = cam.matrixWorld.elements; const absB = PH.bodyAbs(b, t), sunV = V.mul(V.add(absB.r, rc), -1), sd = V.len(sunV), sunD = V.mul(sunV, 1 / sd), Ls = S(sunD);
  const tn = Math.tan(cam.fov * Math.PI / 360); U.uX.value.set(e[0], e[1], e[2]).multiplyScalar(tn * cam.aspect); U.uY.value.set(e[4], e[5], e[6]).multiplyScalar(tn); U.uZ.value.set(-e[8], -e[9], -e[10]);
  const Rk = b.R / 1e3, rl = V.len(rc), h = (rl - b.R) / 1e3, up = V.mul(rc, 1 / rl), a = ATM[b.id]; const space = b.id === 'sun'; U.uNone.value = space ? 1 : 0; U.uUp.value.set(...S(up)); U.uSun.value.set(...Ls); U.uH.value = h; U.uR.value = Rk; U.uC.value = h * (2 * Rk + h); U.uPix.value = 2 * tn / H; U.uT.value = o.wt || 0; U.uSunR.value = Math.max(6.957e8 / sd, 1.6 * 2 * tn / H); U.uSunC.value.set(1, .96, .9).multiplyScalar(Math.min(1, Math.pow(PH.AU / sd, .5)));
  U.uAt.value = a && !space ? a.top : 0; U.uKind.value = a ? a.k : 0; if (a) { U.uBR.value.set(...a.bR); U.uBM.value.set(...a.bM); U.uEM.value.set(...a.eM); U.uHR.value = a.hR; U.uHM.value = a.hM; U.uG.value = a.g; U.uOz.value = a.oz; U.uMs.value = a.ms; } U.uSteps.value = isMob ? 10 : GFX.steps || 14; U.uHc.value = 3.2; U.uCov.value = o.cov === undefined ? .35 : o.cov; U.uSeed.value = o.seed || 0; U.uNight.value = 1; U.uLamp.value = 1; U.uFire.value = o.fire || 0; U.uRing.value = b.ring ? 1 : 0; if (b.ring) { U.tR.value = ringTex(); U.uRg.value.set(b.ring[0] / 1e3, b.ring[1] / 1e3); }
  const fr = PH.frame(b, t); if (!space) { m3(U.uFix.value, S(fr.A), S(fr.P), S(fr.B)); const tx = mapOf(b.id); U.tA.value = tx; U.uTexW.value = tx.image ? tx.image.width || 2048 : 2048; const tt = TINT[b.id] || [1, 1, 1]; U.uTint.value.set(...tt); } if (b.id === 'earth') { U.tK.value = TX.earth_pack; U.tN.value = TX.earth_night; }
  if (o.site) { const s = o.site; U.uSite.value = 1; m3(U.uSt.value, S(s.E), S(s.U), S(s.S)); const q = V.sub(rc, s.r); U.uSiteP.value.set(V.dot(q, s.E) / 1e3, V.dot(q, s.U) / 1e3, V.dot(q, s.S) / 1e3); } else U.uSite.value = 0;
  // gwiazdy i inne ciała
  const cz = V.dot(up, sunD), sunc = sunAt(b, h * 1e3, cz), lum = a && !space && b.id !== 'x' ? Math.exp(-h / (a.k === 1 ? 26 : a.hM * 1.6)) * clamp((cz + .13) * 5, 0, 1) : 0; const si = clamp(1 - lum * 1.6, 0, 1) ** 2 * (o.starK === undefined ? 2.4 : o.starK); m3(stars.material.uniforms.uM.value, [F.X[0], F.X[1], F.X[2]], F.Y, F.Z); stars.material.uniforms.uI.value = si; stars.material.uniforms.uS.value = Math.max(1, H / 900); mw.material.uniforms.uI.value = si; stars.visible = mw.visible = si > .01;
  const list = []; for (const id in bodies) { const k = B[id], me = bodies[id]; me.visible = false; if (k === b) continue; const p = V.sub(V.sub(PH.bodyAbs(k, t).r, absB.r), rc), d = V.len(p), ang = k.R / d; if (ang < 2e-6 && k.parent !== B.sun) continue; list.push({ k, me, p, d, ang }); }
  list.sort((x, y) => y.d - x.d); ring.visible = false; list.forEach((q, i) => { const { k, me, p, d } = q; let ang = q.ang; const mn = 1.1 * 2 * tn / H, D = 1000, dim = ang < mn ? Math.max(.15, Math.sqrt(ang / mn)) : 1; ang = Math.max(ang, mn); if (V.dot(S(V.norm(p)), [-e[8], -e[9], -e[10]]) < -.2 && ang < .3) return; me.visible = true; const s = S(p); me.position.set(s[0] / d * D, s[1] / d * D, s[2] / d * D); me.scale.setScalar(D * ang / Math.sqrt(Math.max(.02, 1 - ang * ang))); if (ang > .9) me.scale.setScalar(D * k.R / d); me.renderOrder = i; const u = me.material.uniforms, f = PH.frame(k, t); u.uM.value.set(S(f.A)[0], S(f.P)[0], S(f.B)[0], S(f.A)[1], S(f.P)[1], S(f.B)[1], S(f.A)[2], S(f.P)[2], S(f.B)[2]); setM(me, u.uM.value); if (q.ang > 4e-4 || MAPS[k.id] && TX[MAPS[k.id]]) u.tA.value = mapOf(k.id); if (k.id === 'earth') u.tK.value = TX.earth_pack; const kl = V.norm(V.mul(PH.bodyAbs(k, t).r, -1)); u.uL.value.set(...S(kl)); const tt = u.tC ? [1, 1, 1] : TINT[k.id] || [1, 1, 1]; u.uTint.value.set(...tt).multiplyScalar(dim); if (k.id === 'saturn' && q.ang > 3e-4) ringAt(me.position, D * k.R / d, u.uM.value, S(kl), i + .5); });
  if (b.id === 'saturn') { const s = S(V.mul(rc, -1)), k = 1 / 1e5; const mm = new T.Matrix3().set(S(fr.A)[0], S(fr.P)[0], S(fr.B)[0], S(fr.A)[1], S(fr.P)[1], S(fr.B)[1], S(fr.A)[2], S(fr.P)[2], S(fr.B)[2]); ringAt(new T.Vector3(s[0] * k, s[1] * k, s[2] * k), b.R * k, mm, Ls, 2000); }
  // światło na obiekty
  const E = 3.3; sunL.color.setRGB(sunc[0], sunc[1], sunc[2]); sunL.intensity = E * (o.ecl === undefined ? 1 : o.ecl); GFX.Ls = Ls; GFX.sunc = sunc; GFX.cz = cz; const air = a ? Math.exp(-Math.max(0, h) / (a.hR * 1.1)) : 0, dl = clamp((cz + .12) * 3.2, 0, 1), near0 = clamp(1.4 - h / Rk * 1.6, 0, 1); hemi.color.setRGB(...(a && a.k === 2 ? [.95, .7, .5] : [.5, .68, 1])); hemi.intensity = .02 + 1.5 * air * dl; const al = b.id === 'moon' ? [.16, .155, .15] : b.id === 'mars' ? [.32, .19, .11] : a ? [.24, .29, .36] : [.3, .3, .3]; hemi.groundColor.setRGB(...al); if (air < .2) { hemi.color.setRGB(.01, .012, .02); hemi.intensity = Math.max(hemi.intensity, near0 * 2.4 * clamp(cz + .1, 0, 1)); } if (o.lamp) { const k = o.lamp; hemi.color.setRGB(.5, .54, .6); hemi.groundColor.setRGB(.42, .45, .5); hemi.intensity = Math.max(hemi.intensity, .75 * k); } const u = S(up); hemi.position.set(...u); near.environment = air > .25 ? (cz > .12 ? env.day : cz > -.09 ? env.dusk : env.night) : env.space; GFX.envI = air > .25 ? (cz > -.09 ? clamp(cz * 4 + .3, .12, .9) : 1) : .55 * near0 * clamp(cz * 2 + .3, .02, 1) + .06; GFX.air = air; GFX.day = dl;
};
const setM = (o, m) => { o.matrixAutoUpdate = false; const q = m.elements, s = o.scale.x, p = o.position; o.matrix.set(q[0] * s, q[3] * s, q[6] * s, p.x, q[1] * s, q[4] * s, q[7] * s, p.y, q[2] * s, q[5] * s, q[8] * s, p.z, 0, 0, 0, 1); };
function ringAt(pos, s, m, L, ro) { ring.visible = true; ring.position.copy(pos); ring.scale.setScalar(s); ring.renderOrder = ro; setM(ring, m); const u = ring.material.uniforms; u.uM.value.copy(m); u.uL.value.set(...L); u.uC.value.copy(pos); u.uRk.value = s; }
GFX.render = function (o) {
  resize(); R.setRenderTarget(rtMain); R.setClearColor(0, 1); R.clear(); const p = cam.position.clone(), n0 = cam.near, f0 = cam.far;
  if (o.world !== false) { cam.position.set(0, 0, 0); cam.near = .5; cam.far = 1e5; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const rv = ring.visible, ro = ring.renderOrder; if (rv && ro >= 1000) ring.visible = false; R.render(far, cam); pass(sky, rtMain); if (rv && ro >= 1000) { const hid = far.children.filter(c => c.visible); hid.forEach(c => c.visible = false); ring.visible = true; cam.near = .001; cam.updateProjectionMatrix(); R.render(far, cam); hid.forEach(c => c.visible = true); } }
  cam.position.copy(p); cam.updateMatrixWorld();
  if (o.terrain && terS.children.length) { R.setRenderTarget(rtMain); cam.near = 400; cam.far = 1.5e6; cam.updateProjectionMatrix(); R.clearDepth(); R.shadowMap.autoUpdate = false; R.render(terS, cam); cam.near = o.near || .3; cam.far = o.far || 3e4; cam.updateProjectionMatrix(); R.clearDepth(); R.render(terS, cam); R.shadowMap.autoUpdate = true; }
  R.setRenderTarget(rtMain); if (!o.terrain) R.clearDepth(); cam.near = o.near || .3; cam.far = o.far || 3e4; cam.updateProjectionMatrix(); R.render(near, cam); cam.near = n0; cam.far = f0; if (GFX.over) GFX.over(rtMain); finish(o);
};
GFX.renderPlain = function (scene, c, o) { resize(); if (c.isPerspectiveCamera) { c.aspect = W / H; c.updateProjectionMatrix(); } R.setRenderTarget(rtMain); R.setClearColor(o.bg === undefined ? 0 : o.bg, 1); R.clear(); R.render(scene, c); finish(o); };
Object.assign(GFX, { bake, mapOf, ringTex, sunAt, ATM, TINT, size: () => [W, H], v3 });
G.GFX = GFX;
})(window);
