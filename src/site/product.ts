import { $, Spring, each, reveal, site, tray } from './site';
import { ASK, CHANGE, WRITE, type Play, type Show } from './show';
import { build } from '../kinds/index';
import { TOUR, slug } from '../ui/tour';
import './product.css';

// ---- the same question, asked of paper and of sand ----
let thing = '', world = ''; const line = () => `Drop a ${thing || 'ball'} from 10 m${world ? ` on ${world === 'Moon' ? 'the ' : ''}${world}` : ''}.`;
const run = (s: Show) => s.once(line()), toy = tray($('toy'), null, { cap: 40, ready: run }), paper = $('paper'), tilt = new Spring(0, 0, 320, 7);
$('ifs').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; if (b.dataset.thing) thing = on ? b.dataset.thing : ''; else world = on ? b.dataset.world! : '';
  document.querySelectorAll<HTMLElement>('#ifs button').forEach(q => q.setAttribute('aria-pressed', String((q.dataset.thing ?? q.dataset.world) === (q.dataset.thing ? thing : world))));
  const stuck = $(b.dataset.thing ? 'ball' : 'earth'); if (on) { stuck.classList.add('stuck'); setTimeout(() => stuck.classList.remove('stuck'), 1500); tilt.v = 60; } $('reply').textContent = !on ? 'What if it was…' : b.dataset.thing ? 'The page still says ball.' : 'The page still says Earth.'; if (toy.show) run(toy.show); reveal(toy.host);
});
each(paper, dt => { if (tilt.still && !paper.style.transform) return; tilt.step(dt); paper.style.transform = tilt.still ? '' : `rotate(${tilt.x.toFixed(3)}deg)`; });
/** The figure on the page: a ball, a ruler and the ground, in one ink. */
{ const c = $<HTMLCanvasElement>('plate').getContext('2d')!; c.strokeStyle = '#1d1d22'; c.lineWidth = 4; c.beginPath(); c.moveTo(90, 478); c.lineTo(640, 478); for (let i = 0; i < 18; i++) { c.moveTo(110 + i * 30, 478); c.lineTo(92 + i * 30, 502); } c.moveTo(180, 60); c.lineTo(180, 478); for (let i = 0; i <= 10; i++) { c.moveTo(180, 60 + i * 41.8); c.lineTo(i % 5 ? 198 : 212, 60 + i * 41.8); } c.stroke(); c.setLineDash([4, 14]); c.beginPath(); c.moveTo(420, 120); c.lineTo(420, 440); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(408, 424); c.lineTo(420, 446); c.lineTo(432, 424); c.stroke(); c.save(); c.translate(420, 76); c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fillStyle = '#fbf9f2'; c.fill(); c.stroke(); c.lineWidth = 2.5; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(0, 0, 34 - i * 5, 0.1, 1.5); c.stroke(); } c.restore(); c.fillStyle = '#1d1d22'; c.font = 'italic 40px Georgia, serif'; c.textAlign = 'right'; c.fillText('10 m', 164, 284); }

// ---- the three things you do ----
const PLAYS: Record<string, Play> = { write: WRITE, change: CHANGE, ask: ASK }; document.querySelectorAll<HTMLElement>('[data-play]').forEach(h => tray(h, PLAYS[h.dataset.play!], { cap: 34 }));
const rail = $('rail'), dots = [...$('dots').children]; rail.addEventListener('scroll', () => { const i = Math.round(rail.scrollLeft / Math.max(1, rail.scrollWidth - rail.clientWidth) * 2); dots.forEach((d, j) => d.classList.toggle('on', i === j)); }, { passive: true });

// ---- all forty, on nine shelves ----
const NAMES: Record<string, string> = { 'Falling and flying': 'Falling', 'Swinging and springing': 'Swinging', 'Waves and light': 'Light and waves', 'Very small': 'Tiny things', 'Living things': 'Alive', Water: 'Air and water' }, shelves = new Map<string, string[]>();
const fields = $('fields'), kinds = $('kinds'); let filled = false;
const pick = (f: string) => { fields.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.f === f))); kinds.replaceChildren(...shelves.get(f)!.map(t => { const li = document.createElement('li'), a = document.createElement('a'), i = document.createElement('img'), w = document.createElement('span'), s = document.createElement('span'); a.href = 'play.html#' + encodeURIComponent(t); w.className = 'frame'; i.src = `trays/${slug(t)}.jpg`; i.alt = ''; i.width = 800; i.height = 500; s.textContent = t; w.append(i); a.append(w, s); li.append(a); return li; })); kinds.scrollLeft = 0; };
new IntersectionObserver((e, io) => { if (!e[0].isIntersecting || filled) return; filled = true; io.disconnect(); for (const t of TOUR) { const f = build(t)!.kind.field; shelves.set(f, [...(shelves.get(f) ?? []), t]); } for (const f of [...shelves.keys()].sort((a, b) => shelves.get(b)!.length - shelves.get(a)!.length)) { const b = document.createElement('button'); b.className = 'peb'; b.dataset.touch = ''; b.dataset.f = f; b.setAttribute('role', 'tab'); b.textContent = NAMES[f] ?? f; b.onclick = () => pick(f); fields.append(b); } pick('Space'); }, { rootMargin: '900px' }).observe($('fields').parentElement!);

// ---- the sentence is the link ----
const SAY = ['Drop a cat on Mars.', 'Throw a watermelon at 30 m/s at 60°.', 'Swing an elephant on a 20 m rope.', 'Float an anvil in honey.', 'Drop a phone from a plane.']; let at = 0; const url = () => new URL('play.html#' + encodeURIComponent(SAY[at]), location.href).href, copy = $<HTMLButtonElement>('copy');
$('other').addEventListener('click', () => { at = (at + 1) % SAY.length; $('said').textContent = SAY[at]; $<HTMLAnchorElement>('open').href = url(); copy.textContent = 'Copy it'; });
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url()); copy.textContent = 'Copied'; } catch { copy.textContent = 'Press Open it'; } setTimeout(() => { copy.textContent = 'Copy it'; }, 1800); });
site();
