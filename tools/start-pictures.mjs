// The still pictures behind the start page's running trays, taken from the trays themselves.
// node tools/start-pictures.mjs http://localhost:5199/
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const base = process.argv[2], b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); mkdirSync('public/start', { recursive: true });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(base); await p.waitForFunction(() => window.start?.trays.every(t => t.show), null, { timeout: 30000 });
// Stop the clock, then wind each tray to its best moment.
await p.evaluate(() => { start.trays.forEach(t => { t.seen = false; t.show.restart(); }); const wind = (s, t) => { const r = s.sand.render; s.sand.render = () => {}; for (let i = 0; i < t * 60; i++) s.frame(1 / 60); s.sand.render = r; s.dirty = true; s.frame(1 / 60); }; [4.05, 5.3, 9.6].forEach((t, i) => wind(start.trays[i].show, t)); });
const snap = async (sel, out) => { await p.evaluate(s => { const f = document.querySelector(s); f.style.border = '0'; }, sel); await p.locator(sel).screenshot({ path: out, type: 'jpeg', quality: 82 }); console.log(out); };
for (const n of ['write', 'change', 'ask']) await snap(`[data-play=${n}] canvas >> nth=0 >> xpath=..`.replace(' canvas >> nth=0 >> xpath=..', ''), `public/start/${n}.jpg`);
const q = await b.newPage({ viewport: { width: 900, height: 560 } }); await q.goto(base + 'play.html'); await q.waitForFunction(() => window.sandbox, null, { timeout: 30000 }); await q.evaluate(() => { sandbox.still = true; sandbox.bare = true; const s = document.createElement('style'); s.textContent = '.top,.stones,body>:not(main),main>:not(.tray){display:none!important} .tray{height:100vh!important;min-height:0!important}'; document.head.append(s); dispatchEvent(new Event('resize')); sandbox.show('Watch the planets go round the Sun.', false); sandbox.skip(8); }); await q.screenshot({ path: 'public/start/sun.jpg', type: 'jpeg', quality: 82 }); await b.close();
