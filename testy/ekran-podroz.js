// „Oglądaj całą podróż”: lot na Księżyc bez przeskoków, z filmową kamerą
const h = require('./pomoc.js');
module.exports = async (p, shot) => {
  await h.found(p, 1); await p.click('[data-a="place:moon"]'); await p.waitForTimeout(150); await p.click('[data-a="fr:moon:1"]'); await p.waitForTimeout(300); await p.click('[data-a="build"]'); await p.click('.lead [data-a="next"]'); await p.click('[data-a="launch"]'); await p.waitForTimeout(600); await p.click('#do-film'); await p.waitForTimeout(300); await shot('1'); await p.click('#do-go');
  console.log(await h.loop(p, 'w.to&&w.to.t-v.t>86400', { sec: 25, click: 1 })); const S = () => p.evaluate(() => { const w = FLY.w; return [w.v.bid, (w.v.h / 1e6).toFixed(1), Math.round(w.rate), VW.cam.mode, w.to ? ((w.v.t - w.to.t0) / (w.to.t - w.to.t0)).toFixed(2) : '-'].join(' '); });
  // jeden odcinek liczony w czasie gry: ile sekund trwa i czy nie skacze
  const step = s => p.evaluate(s => { const U = VW.update; VW.update = () => { }; let r = [], mx = 0, w = FLY.w; for (let i = 0; i < s * 20 && w.to; i++) { const a = w.v.t, L = w.to.t - w.to.t0; FLY.frame(.05); mx = Math.max(mx, (w.v.t - a) / L); if (i % 100 === 0) r.push(Math.round(w.rate)); } VW.update = U; return r.join(' ') + ' | największy krok ' + (mx * 100).toFixed(2) + '%'; }, s);
  await p.evaluate(() => { document.querySelector('#toasts').style.display = 'none'; }); await h.loop(p, 'v.h>3e7', { sec: 10 }); for (let i = 2; i < 7; i++) { await p.evaluate(k => VW.filmShot(k), i - 2); await p.waitForTimeout(700); await shot(String(i)); console.log(i, await S(), await step(9)); }
  console.log(await step(90), await S()); console.log(await h.loop(p, "v.bid==='moon'&&v.h<4e5", { sec: 15, click: 1 })); await p.waitForTimeout(800); await shot('7'); console.log(await S());
};
