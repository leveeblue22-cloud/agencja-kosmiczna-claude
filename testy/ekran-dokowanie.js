// wygląd: stacja z modułami i zadokowanym statkiem w dzień i w nocy, dokowanie ręczne
const h=require('./pomoc.js');module.exports=async(p,shot)=>{await h.found(p,1);
await p.evaluate(()=>{const s=CO.S,{V,B}=PH;s.t=PH.fromDate(Date.UTC(2028,5,1));const R=B.earth.R+410e3,i=51.6*PH.DEG,sp=Math.sqrt(B.earth.mu/R),P=B.earth.pole,x=V.norm(V.cross(P,[1,0,0])),y=V.norm(V.cross(P,x)),t=V.add(V.mul(y,Math.cos(i)),V.mul(P,Math.sin(i)));CO.newBase({r:V.mul(x,R),v:V.mul(t,sp),t:s.t});CO.addMod('mlab',1);CO.addMod('mhab',2);CO.setFree(CO.FREE.station[0]);s.flights=[];
const v=SIM.onPad(CO.design(),s.t,{safeSim:1,crew:['Jan']});v.landed=null;v.sas='hold';v.fa=null;while(v.st.length>1)SIM.drop(v);const sta=CO.sta(),g=sta.at(s.t);v.r=V.mad(g.r,sta.f,60);v.v=g.v.slice();v.t=s.t;v.f=V.mul(sta.f,-1);v.s=sta.s.slice();v.met=9000;v.T=9000;v.fa=null;v.ev=[];v.away=0;
const w=new WLD.World(v,{sta,goSta:true,tech:s.tech});w.flags.orb=1;v.sas='hold';const f={name:'T',snap:w.snapshot(),jb:null,apS:null};f.snap.v.landed=null;s.free=s.want=null;const g0=sta.at(v.t);console.log('przed',V.dist(g0.r,v.r),'snap',V.dist(g0.r,f.snap.v.r));FLY.resume(f,1);const W=FLY.w;console.log('po',V.dist(W.sta.at(W.v.t).r,W.v.r),W.v.t-v.t);W.tick(.01);console.log('tick',V.dist(W.sta.at(W.v.t).r,W.v.r));});if(process.env.Q)return;
await p.waitForTimeout(900);console.log(await h.tx(p,'#act'));
const seek=async day=>p.evaluate(day=>{const w=FLY.w,v=w.v,{V,B}=PH;const T=5560;let best=0,bt=v.t;for(let k=0;k<60;k++){const t=v.t+k*T/60,g=w.sta.at(t),sd=V.norm(V.mul(PH.bodyAbs(B.earth,t).r,-1)),c=V.dot(V.norm(g.r),sd)*(day?1:-1),e=day?-Math.abs(c-.35):c;if(!k||e>best){best=e;bt=t;}}const q=V.sub(v.r,w.sta.at(v.t).r);v.t=bt;const g=w.sta.at(bt);v.r=V.add(g.r,q);v.v=g.v.slice();w.t=bt;CO.S.t=bt;},day);
await p.evaluate(()=>{CO.S.set.auto=0;});
await seek(1);await p.click('#do-dock');await p.waitForTimeout(1500);await shot('1');
await p.click('#do-apoff');await p.waitForTimeout(900);await shot('2');console.log(await h.tx(p,'#dkp'));
await seek(0);await p.waitForTimeout(900);await shot('3');
// ręcznie: do przodu i wyhamowanie
const st=()=>p.evaluate(()=>{const w=FLY.w,q=STA.rel(w.sta,w.v,w.md);return [q.d.toFixed(2),q.l.toFixed(2),q.vc.toFixed(2),!!w.v.dk,document.querySelector('#dT')&&document.querySelector('#dT').textContent].join(' ')});
const hold=(k,s)=>p.evaluate(([k,s])=>{const U=VW.update;VW.update=()=>{};FLY.hold(k,1);for(let i=0;i<s*10;i++)FLY.frame(.1);FLY.hold(k,0);VW.update=U;},[k,s]);
await hold('tr',2);console.log('w prawo',await st());await hold('none',5);console.log('puszczone',await st());await hold('tl',2);await hold('none',5);console.log('z powrotem',await st());await hold('tf',3);console.log('do przodu',await st());await p.evaluate(()=>{VW.cam.dist=60;});await hold('none',60);await p.waitForTimeout(700);await shot('3b');await hold('none',90);console.log(await st());
await p.waitForTimeout(900);await p.click('#toasts',{timeout:1}).catch(()=>{});await seek(1);await p.waitForTimeout(900);await shot('4');await p.evaluate(()=>{VW.cam.dist=62;VW.cam.yaw+=1.9;VW.cam.pitch=.5;});await p.waitForTimeout(700);await shot('5');await seek(0);await p.waitForTimeout(700);await shot('6');};
