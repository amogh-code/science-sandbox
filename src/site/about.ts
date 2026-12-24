import { $, Spring, calm, each, reveal, site, tray } from './site';
import type { Show } from './show';
import { THINGS, type Thing } from '../know/things';
import { WORLDS } from '../know/worlds';
import { drawPic } from '../tray/pics';
import type { Stage } from '../tray/stage';
import './about.css';

// ---- one sentence, three wheels ----
const things = THINGS.filter(t => (t.pic as string) !== 'crate'), worlds = WORLDS.filter(w => w.g > 0), an = (s: string) => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s, wrap = (i: number, n: number) => ((Math.round(i) % n) + n) % n;
const from = (id: string) => things.findIndex(t => t.id === id), wheels = [new Spring(from('piano'), from('piano'), 34, 7), new Spring(from('cat'), from('cat'), 28, 6.2), new Spring(0, 0, 22, 5.4)], cells = [...document.querySelectorAll<HTMLElement>('.wheel')];
const now = () => ({ a: things[wrap(wheels[0].to, things.length)], b: things[wrap(wheels[1].to, things.length)], w: worlds[wrap(wheels[2].to, worlds.length)] });
function picture(c: CanvasRenderingContext2D, t: Thing, x: number, y: number) { const k = Math.min(330 / t.w, 270 / t.h, t.pic === 'feather' || t.pic === 'arrow' ? 9e9 : 9e9); c.save(); c.translate(x, y); drawPic(c, t.pic, Math.max(t.w * k, t.pic === 'arrow' ? 1 : 40), Math.max(t.h * k, 24), t.color, { sh: 9 }); c.restore(); }
function draw(i: number) {
  const cv = cells[i].querySelector('canvas')!, c = cv.getContext('2d')!, x = wheels[i].x, H = cv.height, at = Math.round(x); c.clearRect(0, 0, cv.width, H);
  for (let k = at - 1; k <= at + 1; k++) { const y = H / 2 + (k - x) * H * 0.94; if (i < 2) { picture(c, things[wrap(k, things.length)], cv.width / 2, y); continue; }
    const w = worlds[wrap(k, worlds.length)], g = c.createRadialGradient(cv.width / 2 - 55, y - 62, 12, cv.width / 2, y, 165); g.addColorStop(0, '#fff6e2'); g.addColorStop(0.22, w.id === 'Earth' ? '#4f97cf' : w.sand); g.addColorStop(1, w.id === 'Earth' ? '#12375c' : w.dark); c.save(); c.shadowColor = 'rgba(30,14,2,.55)'; c.shadowBlur = 26; c.shadowOffsetX = 18; c.shadowOffsetY = 18; c.fillStyle = g; c.beginPath(); c.arc(cv.width / 2, y, 145, 0, 7); c.fill(); c.restore(); if (w.id === 'Saturn') { c.save(); c.translate(cv.width / 2, y); c.rotate(-0.3); c.lineWidth = 15; c.strokeStyle = '#c9ad68'; c.beginPath(); c.ellipse(0, 0, 235, 54, 0, -0.35, Math.PI + 0.35); c.stroke(); c.restore(); } }
}
function say() { const { a, b, w } = now(), s = [`Drop ${an(a.id)}`, `and ${an(b.id)}`, `on ${w.ofThe ? 'the ' : ''}${w.id}.`]; cells.forEach((q, i) => { q.querySelector('b')!.textContent = s[i]; }); document.querySelectorAll<HTMLElement>('.wheel:not(:last-child) .frame').forEach(f => { f.style.backgroundColor = w.sand; }); $<HTMLAnchorElement>('see').href = 'play.html#' + encodeURIComponent(s.join(' ')); }
function turn(i: number, by = 1) { wheels[i].to += by; const { a, b } = now(); if (a === b) wheels[i].to += 1; if (calm.matches) wheels[i].x = wheels[i].to; say(); draw(i); }
cells.forEach((q, i) => q.addEventListener('click', () => turn(i))); $('spin').addEventListener('click', () => { const r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a)); turn(0, r(4, 13)); turn(1, r(7, 19)); turn(2, r(3, 11)); });
say(); [0, 1, 2].forEach(draw); each($('wheels'), dt => wheels.forEach((w, i) => { if (w.still) return; w.step(dt); draw(i); }));

// ---- what it says when it can't ----
const asks = $('asks'); let asked = asks.querySelector('button')!.textContent!; const no = tray($('tray'), null, { cap: 40, ready: (s: Show) => { asks.querySelector('button')!.setAttribute('aria-pressed', 'true'); s.no(asked); } });
asks.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; asks.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); asked = b.textContent!; no.show?.no(asked); reveal(no.host); });

// ---- the crater, real and ours, at one scale ----
tray($('crater'), null, { ready: s => { s.free('Earth', (g: Stage) => {
  const b = g.box, k = Math.min(b.w * 0.56, b.h * 0.9) / 1.5, cx = b.x + b.w * 0.36, cy = b.y + b.h / 2, ring = (d: number, w: number, deep: number, tint: number | null) => { const r = d * k / 2; for (let i = 0; i < 72; i++) { const p = i / 72 * Math.PI * 2, q = (i + (tint === null ? 1 : 0.5)) / 72 * Math.PI * 2; g.sand.stroke(cx + r * Math.cos(p), cy + r * Math.sin(p), cx + r * Math.cos(q), cy + r * Math.sin(q), w, deep, tint === null ? null : g.powder(tint), 0.95); } }, z = Math.max(16, b.w * 0.042);
  for (let d = 0.2; d < 1.42; d += 0.12) ring(d, k * 0.05, 3.2, null); ring(1.5, 8, 9, 0); ring(1.2, 6, 6, 1); g.labelPx('ours', b.x + b.w * 0.75, cy - z * 1.5, z, { color: g.hue(0) }); g.labelPx('1.5 km', b.x + b.w * 0.75, cy - z * 0.2, z * 1.2, { color: g.hue(0) }); g.labelPx('real', b.x + b.w * 0.75, cy + z * 1.7, z, { color: g.hue(1) }); g.labelPx('1.2 km', b.x + b.w * 0.75, cy + z * 3, z * 1.2, { color: g.hue(1) }); return { step() { this.done = true; }, draw() { /* all of it is sand */ } }; }); if (calm.matches) { s.dirtyAll(); } } });

// ---- the piano, as drawn and as it is ----
const tower = $<HTMLCanvasElement>('tower'), size = new Spring(1, 1, 60, 9), real = $('true'); let wide = 0, high = 0;
function tall() {
  const d = Math.min(devicePixelRatio || 1, 2), W = tower.clientWidth, H = tower.clientHeight; if (W !== wide || H !== high) { wide = W; high = H; tower.width = W * d; tower.height = H * d; } const c = tower.getContext('2d')!; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  const T = H * 0.9, y0 = H * 0.95, x = W * 0.36, u = T / 330; c.strokeStyle = '#d9b57a'; c.lineCap = 'round'; c.lineJoin = 'round'; const leg = (h: number) => (62 * Math.exp(-h / 78) + 3.2) * u, N = 34; for (const s of [-1, 1]) { c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= N; i++) { const h = 330 * i / N; c.lineTo(x + s * leg(h), y0 - h * u); } c.stroke(); } c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 26; i++) { const a = 300 * i / 26, b = 300 * (i + 1) / 26; c.moveTo(x - leg(a), y0 - a * u); c.lineTo(x + leg(b), y0 - b * u); c.moveTo(x + leg(a), y0 - a * u); c.lineTo(x - leg(b), y0 - b * u); } c.stroke(); c.lineWidth = 5; for (const h of [57, 116, 276]) { c.beginPath(); c.moveTo(x - leg(h) - 4, y0 - h * u); c.lineTo(x + leg(h) + 4, y0 - h * u); c.stroke(); } c.lineWidth = 3; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
  const px = Math.max(1.5 * u, 1.5 * u + (Math.min(W * 0.27, 170) - 1.5 * u) * size.x), X = W * 0.76; c.save(); c.translate(X, y0 - px / 2); c.scale(px / 150, px / 150); drawPic(c, 'piano', 150, 150, undefined, { sh: 10 }); c.restore(); const show = Math.max(0, 1 - size.x * 6); if (show > 0) { c.globalAlpha = show; c.strokeStyle = '#ff7fb2'; c.lineWidth = 3; c.beginPath(); c.arc(X, y0 - 2, 19, Math.PI, 0); c.stroke(); c.font = '700 20px Quicksand, sans-serif'; c.fillStyle = '#ff7fb2'; c.textAlign = 'center'; c.fillText('piano', X, y0 - 32); c.globalAlpha = 1; }
}
real.addEventListener('click', () => { const on = real.getAttribute('aria-pressed') !== 'true'; real.setAttribute('aria-pressed', String(on)); real.textContent = on ? 'Make it big again' : 'Show the true size'; $('how').textContent = on ? 'That speck is a grand piano.' : 'We draw the piano big enough to watch.'; size.to = on ? 0 : 1; if (calm.matches) { size.x = size.to; tall(); } });
each(tower, dt => { if (size.still && tower.clientWidth === wide && tower.clientHeight === high) return; size.step(dt); tall(); });
site();
