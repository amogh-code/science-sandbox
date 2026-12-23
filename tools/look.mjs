// node tools/look.mjs base outdir w h "sentence|seconds" ... : pictures of the tray at a chosen moment, run faster than life
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [base, dir, w, h, ...list] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const n = Math.min(3, list.length); let at = 0;
await Promise.all(Array.from({ length: n }, async () => {
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); }); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300)));
  await p.goto(base); await p.waitForFunction(() => window.sandbox, null, { timeout: 60000 }); await p.evaluate(() => { sandbox.still = true; });
  while (at < list.length) { const i = at++, [t, s] = list[i].split('|'), t0 = Date.now(); const r = await p.evaluate(([t, s]) => { try { sandbox.hold = false; const [a, q] = t.split(' ~ '); if (q) sandbox.show(q, false, a); else sandbox.show(a, false); const t0 = performance.now(); sandbox.skip(+s); return `${sandbox.built?.kind.id ?? 'study'} ${sandbox.done ? 'done' : 'running'} ${(performance.now() - t0).toFixed(0)}ms`; } catch (e) { return 'FAIL ' + e.stack.slice(0, 400); } }, [t, s ?? 6]); await p.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png`, clip: { x: 0, y: 0, width: +w, height: +h } }); console.log(i, t, r, Date.now() - t0 + 'ms'); }
}));
await b.close();
