// How long our own code takes for one frame of every experiment, with the processor slowed four times.
// node tools/pace.mjs http://localhost:5199/play.html [slow=4] [width] [height]
import { chromium } from 'playwright-core';
const [base, slow = 4, w = 390, h = 844] = process.argv.slice(2), b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const n = 4, rows = []; let tour;
await Promise.all(Array.from({ length: n }, async (_, me) => {
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); await p.goto(base); await p.waitForFunction(() => window.sandbox, null, { timeout: 60000 }); await p.evaluate(() => { sandbox.still = true; }); tour ??= await p.evaluate(() => sandbox.tour);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +slow });
  for (let i = me; i < tour.length; i += n) rows.push(await p.evaluate(async t => {
    sandbox.hold = false; const a = performance.now(); sandbox.show(t, false); const start = performance.now() - a; if (sandbox.scene) sandbox.scene.wait = false; const ms = []; const s = sandbox.sand, real = s.render, press = s.press; s.render = () => { s.n = 0; }; s.press = () => {};
    for (let i = 0; i < 180 && !sandbox.done; i++) { const t0 = performance.now(); sandbox.frame(1 / 60, true); ms.push(performance.now() - t0); if (i % 30 === 0) await new Promise(r => setTimeout(r)); } s.render = real; s.press = press; ms.sort((a, b) => a - b); return { t, start: +start.toFixed(0), mid: +ms[ms.length >> 1].toFixed(1), p95: +ms[Math.floor(ms.length * 0.95)].toFixed(1), max: +ms.at(-1).toFixed(0) };
  }, tour[i]));
}));
rows.sort((a, b) => b.p95 - a.p95); for (const r of rows) console.log(String(r.p95).padStart(6), 'p95', String(r.mid).padStart(6), 'mid', String(r.max).padStart(5), 'max', String(r.start).padStart(5), 'to set up ', r.t.slice(0, 60)); await b.close();
