// stacja: moduł główny, potem Orlik z dokowaniem
const h=require('./pomoc.js');const go=async(p,pl,sel)=>{await p.click('[data-a="place:'+pl+'"]');await p.click('[data-a="'+sel+'"]');await p.waitForTimeout(300);await p.click('[data-a="build"]');await p.click('.lead [data-a="next"]');await p.click('[data-a="launch"]');await p.waitForTimeout(500);await p.click('#do-go');};
module.exports=async(p,shot)=>{await h.found(p,1);await go(p,'station','job:stcore');console.log(await h.loop(p,"S.acts.some(a=>a.id==='end'&&a.main)",{sec:15}));await p.waitForTimeout(700);await shot('1');await p.click('#do-end');await p.waitForTimeout(200);await p.click('[data-a="f:res:ok"]');await p.waitForTimeout(500);
await p.click('[data-a="place:station"]');console.log(await h.tx(p,'#body'));await shot('2');await p.click('[data-a="back"]');
await go(p,'station',await p.evaluate(()=>CO.jobs().some(q=>q.j.id==='stcrew')?'job:stcrew':'fr:station:0'));console.log(await h.loop(p,"v.ap&&v.ap.mode==='dock'&&w.rng<120",{sec:20}));await p.waitForTimeout(900);await shot('3');
console.log(await h.loop(p,"v.dk",{sec:10}));await p.waitForTimeout(1200);await shot('4');console.log(await h.tx(p,'#act'));await p.click('[data-a="f:map"]');await p.waitForTimeout(700);await shot('5');await p.click('[data-a="f:map"]');
const M=JSON.stringify(await p.evaluate(()=>({b:CO.S.base,l:CO.S.live&&CO.S.live.snap.v.dk})));console.log(M.slice(0,300));
console.log(await h.loop(p,"v.landed",{sec:20,click:1}));await p.waitForTimeout(400);await shot('6');};
