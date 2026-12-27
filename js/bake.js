// Generator powierzchni planet z gry „Kreator układów słonecznych”: szum i wypiekanie map kolorów.
(function (G) {
const NOISE = `
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec3 p){return vec3(pcg(uvec3(ivec3(floor(p))+20000)))*(1./4294967296.);}
float gn(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
#define G(o) dot(h3(i+o)*2.-1.,f-o)
return mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*gn(p);p=p.yzx*2.03+vec3(17.3,5.1,9.7);a*=.5;}return s;}
float ridge(vec3 p,int o){float a=.5,s=0.,w=1.;for(int i=0;i<o;i++){float n=1.-abs(gn(p))*2.;n*=n;s+=a*n*w;w=clamp(n*1.4,0.,1.);p=p.yzx*2.07+vec3(3.3,15.1,7.7);a*=.5;}return s;}
vec3 vn(vec3 p){return vec3(gn(p),gn(p+31.4),gn(p+57.9));}
`;
const QUADV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Wypieka mapy planety: przebieg 0 = kolor + chmury, przebieg 1 = nachylenia + woda + światła
const BAKEF = `
varying vec2 vUv;uniform int uPass,uT,uPh;uniform vec3 uS,uC[5];uniform float uSea,uPx,uCity,uCr;uniform sampler2D tP,tK,tG;
${NOISE}
#define PI 3.14159265
vec3 dir(vec2 u){float t=(1.-u.y)*PI,f=u.x*2.*PI;return vec3(-cos(f)*sin(t),cos(t),sin(f)*sin(t));}
float crat(vec3 p,float dens){vec3 b=floor(p-.5);float s=0.;for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,i>>2),r=h3(c+uS*7.);if(r.x>dens)continue;
 vec3 q=c+.5+(h3(c+91.)-.5)*.5;float R=mix(.12,.5,r.y*r.y),d=length(p-q)/R;
 s+=R*(d<1.?max(d*d-1.,-.72)*.5+.12*exp(-d*d*40.)*step(.3,R):0.)+R*.2*exp(-abs(d-1.)*(d<1.?9.:4.5));}return s;}
float craters(vec3 p){float s=0.,f=1.7;for(int i=0;i<6;i++){s+=crat(p*f+uS,.62)/f*.42;f*=2.05;}return s;}
vec3 swirl(vec3 p,float n,float rad,float k){for(float i=0.;i<n;i++){vec3 r=h3(uS+vec3(i*3.,7.,2.));float y=(r.x-.5)*1.5,a=r.y*6.283;vec3 s=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y));
 float d=distance(p,s),R=rad*(.5+r.z),w=k*sign(y)*exp(-d*d/(R*R));float c=cos(w),e=sin(w);p=p*c+cross(s,p)*e+s*dot(s,p)*(1.-c);}return p;}
float land(vec3 p){vec3 q=p+.35*vn(p*1.6+uS)+.09*vn(p*6.+uS);return fbm(q*1.45+uS,8)*1.7-mix(-.42,.42,uSea);}
float H(vec3 p){
 if(uT==0)return fbm(p*2.+uS,8)*.06*uCr+craters(p)*uCr+.018*fbm(p*19.+uS,4);
 if(uT==1){vec3 q=p+.25*vn(p*1.5+uS);float m=fbm(q*1.4+uS,8);float c=smoothstep(.09,.0,abs(gn(q*1.9+uS+9.)))*smoothstep(-.05,.15,gn(p*1.2+uS+40.));
  return m*.09+ridge(q*4.+uS,6)*.016*smoothstep(-.1,.2,m)-c*.022*(.8+.5*fbm(p*20.,3))+crat(p*2.6+uS,.35)*.1+crat(p*7.+uS,.4)*.045+crat(p*17.+uS,.4)*.018;}
 if(uT==2){float l=land(p);if(l<0.)return 0.;float r=ridge(p*3.4+uS+.3*vn(p*3.),8);return l*.035+r*.05*smoothstep(.02,.35,l)+fbm(p*26.,4)*.008;}
 if(uT==4){vec3 q=p+.12*vn(p*3.+uS);float r=0.,f=2.2;for(int i=0;i<4;i++){r+=smoothstep(.035,.0,abs(gn(q*f+uS+float(i)*13.)))/f;f*=1.75;}return fbm(p*3.+uS,8)*.045+r*.011+crat(p*8.+uS,.12)*.05;}
 if(uT==5){vec3 q=p+.2*vn(p*2.+uS);return fbm(q*2.6+uS,8)*.09+ridge(q*3.+uS,7)*.03+crat(p*5.+uS,.2)*.09;}
 return 0.;}
float lavaE(vec3 p,float h){vec3 q=p+.16*vn(p*2.7+uS)+.05*vn(p*9.+uS);float c=smoothstep(.075,.0,abs(gn(q*2.4+uS)))*.9+smoothstep(.06,.0,abs(gn(q*5.7+uS+4.)))*.55+smoothstep(.07,.0,abs(gn(q*13.+uS)))*.28;
 float sea=smoothstep(.02,-.035,h-mix(-.03,.012,uSea));return clamp(c*(.35+.9*smoothstep(.0,.3,fbm(p*2.+uS+80.,3)+.15))+sea*(.55+.8*fbm(q*22.,4)),0.,1.);}
vec3 ramp(float t){t=clamp(t,0.,1.)*4.;return t<1.?mix(uC[0],uC[1],t):t<2.?mix(uC[1],uC[2],t-1.):t<3.?mix(uC[2],uC[3],t-2.):mix(uC[3],uC[4],t-3.);}
vec3 gas(vec3 p){
 float A=uT==6?1.:uT==7?.45:2.6,k=uT==8?.45:1.;
 float bigY=-.32+.2*h3(uS+5.).x,ba=h3(uS+6.).x*6.283;vec3 bs=vec3(cos(ba)*sqrt(1.-bigY*bigY),bigY,sin(ba)*sqrt(1.-bigY*bigY));vec3 dd=p-bs;dd.y*=1.9;float bd=length(dd)/.21;
 vec3 p0=p;if(uT==6){float w=3.4*exp(-bd*bd*1.3);float c=cos(w),e=sin(w);p=p*c+cross(bs,p)*e+bs*dot(bs,p)*(1.-c);}
 p=swirl(p,uT==6?14.:6.,uT==6?.085:.12,uT==7?1.2:3.4);
 vec3 q=p;float a=.05*A,f=2.4*k;for(int i=0;i<5;i++){vec3 v=vn(q*vec3(f,f*2.2,f)+uS+float(i)*9.);q+=a*vec3(v.x*1.8,v.y*.55,v.z*1.8);a*=.6;f*=1.95;}
 float y=q.y;float b=gn(vec3(y*4.2,1.,1.)+uS)+.65*gn(vec3(y*10.,3.,1.)+uS)+.35*gn(vec3(y*24.,5.,1.)+uS);
 float st=fbm(vec3(q.x*2.2,q.y*24.,q.z*2.2)+uS,6),fi=fbm(q*vec3(9.,26.,9.)+uS,5);
 float t=uT==7?.5+b*.42+st*.1:uT==8?.5+fbm(q*vec3(1.4,3.,1.4)+uS,7)*1.05+.12*st:.5+b*.85+st*.34+fi*.2;
 vec3 c=ramp(t);if(uT==6){c*=1.+fi*.22;float pol=smoothstep(.72,.98,abs(p0.y));c=mix(c,mix(uC[0],uC[1],.5+fbm(p*8.+uS,5)),pol*.65);
  float sp=smoothstep(1.02,.72,bd);c=mix(c,uC[4]*1.05,smoothstep(1.25,1.,bd)*(1.-sp)*.7);c=mix(c,mix(uC[0],uC[1],.55+.5*st+fi)*vec3(1.12,.88,.78),sp*.85);}
 if(uT==7){float w=smoothstep(.12,.42,fbm(q*vec3(3.,22.,3.)+uS+60.,6))*smoothstep(.1,.35,gn(p*2.3+uS));c=mix(c,vec3(.93,.96,1.),w*.5);}
 return c;}
float clouds(vec3 p){vec3 p0=p;p=swirl(p,11.,.15,2.1);vec3 q=p+.2*vn(p*2.1+uS+7.)+.08*vn(p*6.+uS)+.03*vn(p0*17.+uS);float b=.10*cos(p.y*9.4)+.05;return clamp(.5+fbm(q*vec3(2.2,3.6,2.2)+uS+30.,8)*1.05+.55*fbm(q*vec3(8.,12.,8.)+uS,7)+.28*fbm(p0*34.+uS,5)+b,0.,1.);}
vec3 color(vec3 p,float h,out float cl){cl=0.;
 if(uT==0){float m=fbm(p*1.3+.4*vn(p*2.)+uS,7),d=fbm(p*17.+uS,5);cl=.0;return ramp(.5+m*1.1+d*.45+h*3.2);}
 if(uT==1){cl=clouds(p);vec3 q=p+.3*vn(p*2.+uS);float m=fbm(q*1.7+uS+20.,8),d=fbm(p*vec3(14.,30.,14.)+uS,5);vec3 c=ramp(.55+m*1.5+d*.3+h*2.);
  float cap=abs(p.y)+.05*fbm(p*7.+uS,5)+(p.y>0.?.0:.02);return mix(c,vec3(.93,.92,.9)*(.95+.2*d),smoothstep(.945,.965,cap));}
 if(uT==2){cl=clouds(p);float l=land(p),lat=abs(p.y),n=fbm(p*5.+uS,6),wet=.5+fbm(p*2.1+uS+50.,6)*1.5+.35*cos(lat*7.2),tmp=1.05-lat*lat*1.22-max(l,0.)*.5+n*.22;
  if(l<0.){vec3 c=mix(uC[1],uC[0],smoothstep(0.,-.13,l));return mix(c,vec3(.86,.9,.93),smoothstep(.075,.03,tmp+n*.12));}
  float d=fbm(p*24.+uS,5);vec3 veg=mix(uC[2]*.72,uC[2]*1.25,.5+d+n*.5),dry=mix(uC[3]*.82,uC[3]*1.1,.5+d+n);vec3 c=mix(dry,veg,smoothstep(.42,.62,wet+d*.3));
  c=mix(c,mix(uC[4],uC[2],.35),smoothstep(.42,.24,tmp)*.75);c=mix(c,uC[4]*(.9+d*.5),smoothstep(.033,.05,h)*.85);
  return mix(c,vec3(.93,.95,.97),smoothstep(.2,.1,tmp+d*.12-h*1.2));}
 if(uT==4){float n=fbm(p*2.+uS,7);vec3 q=p+.12*vn(p*3.+uS);float r=0.,f=2.2;for(int i=0;i<4;i++){r=max(r,smoothstep(.05,.0,abs(gn(q*f+uS+float(i)*13.)))*(1.-float(i)*.18));f*=1.75;}
  vec3 c=ramp(.62+n*.9+.25*fbm(p*15.,4));return mix(c,uC[0],r*(.35+.6*smoothstep(-.2,.25,gn(p*1.4+uS))));}
 if(uT==5){float n=fbm(p*4.+uS,7);return ramp(.35+n*1.1+h*3.);}
 cl=clouds(p);return gas(p);}
float lum(vec2 u){return dot(texture2D(tP,vec2(fract(u.x),clamp(u.y,.001,.999))).rgb,vec3(.3,.6,.1));}
vec4 enc(vec2 s,float a,float b){s=clamp(s,-1.,1.);return vec4(sign(s)*sqrt(abs(s))*.5+.5,a,b);}
void main(){vec3 p=dir(vUv);float dz=(h3(vec3(gl_FragCoord.xy,3.)).x-.5)/255.;
 if(uPh>0){vec3 c=texture2D(tP,vUv).rgb;
  if(uPh==2){vec4 k=texture2D(tK,vUv);float w=smoothstep(.45,.6,k.g)*smoothstep(.75,.5,c.r);
   if(uPass==0){c=mix(c,mix(vec3(.012,.075,.17),vec3(.02,.16,.25),smoothstep(.0,.2,c.g-.21)),w*.93);gl_FragColor=vec4(c,k.r);}
   else{vec2 e=vec2(1./2048.,0.);float x=texture2D(tK,vUv+e.xy).b-texture2D(tK,vUv-e.xy).b,y=texture2D(tK,vUv+e.yx*2.).b-texture2D(tK,vUv-e.yx*2.).b;
    vec3 g=texture2D(tG,vUv).rgb;float L=max(0.,(g.r+g.g)*.5-g.b*.75-.02)*2.4;gl_FragColor=enc(vec2(x,y)*1.8*(1.-w),w,clamp(L,0.,1.));}
   return;}
  if(uPass==0)gl_FragColor=vec4(c,0.);else if(uPh==3)gl_FragColor=enc(vec2(0.),0.,0.);
  else{vec2 e=vec2(1./2048.,0.);float x=lum(vUv+e.xy)-lum(vUv-e.xy),y=lum(vUv+e.yx*2.)-lum(vUv-e.yx*2.);gl_FragColor=enc(vec2(x,y)*.95*smoothstep(1.,.93,abs(p.y)),0.,0.);}
  return;}
 float h=H(p);
 if(uPass==0){float cl;vec3 c=color(p,h,cl);gl_FragColor=vec4(c+dz,cl);return;}
 float f=vUv.x*2.*PI,t=(1.-vUv.y)*PI;vec3 E=vec3(sin(f),0.,cos(f)),N=-vec3(-cos(f)*cos(t),-sin(t),sin(f)*cos(t));
 vec2 s=uT<6?vec2(H(p+E*uPx)-h,H(p+N*uPx)-h)/uPx:vec2(0.);float w=0.,em=0.;
 if(uT==2){float l=land(p);w=smoothstep(0.002,-.004,l);if(uCity>0.){float cx=smoothstep(.08,.3,gn(p*4.+uS+3.)+.25*gn(p*11.))*smoothstep(.3,.02,l)*step(0.,l)*smoothstep(.85,.6,abs(p.y));vec3 g=h3(p*210.);
   em=cx*(smoothstep(.62,1.,g.x)*.8+.35*smoothstep(.05,.3,gn(p*60.)));}}
 if(uT==5)em=lavaE(p,h);
 gl_FragColor=enc(s,w,em);}
`;

G.GLSL = { NOISE, QUADV, BAKEF };
})(window);
