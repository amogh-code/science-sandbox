import './start.css';
import { Garden, type Island } from './garden';
import { ASK, CHANGE, Show, WRITE, type Play } from './show';
import type { Ink } from '../ui/board';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, calm = matchMedia('(prefers-reduced-motion: reduce)');
const PLAYS: Record<string, Play> = { write: WRITE, change: CHANGE, ask: ASK };

// ---- coming back ----
let last = ''; try { last = localStorage.getItem('sandbox:last') ?? ''; } catch { /* private window */ }
const skip = $<HTMLAnchorElement>('skip'); if (last) { skip.textContent = 'Welcome back. Carry on'; skip.href = 'play.html#' + encodeURIComponent(last); }

// ---- the raked floor ----
let garden: Garden | null = null; const yard = $('yard');
function rake() {
  if (!garden) return; const Y = yard.getBoundingClientRect(), small = Y.width < 700, at = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left - Y.left, y: r.top - Y.top, w: r.width, h: r.height }; };
  const isle = (el: Element | null, pad: number, r: number, rings: number): Island[] => { if (!el) return []; const b = at(el); return b.w ? [{ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2, r, rings }] : []; }, gap = small ? 13 : 15;
  const isles = [...isle(yard.querySelector('.name'), 10, 14, 1), ...isle($('skip'), 0, 22, 1), ...isle(yard.querySelector('.say'), small ? 8 : 12, 28, 2), ...isle(yard.querySelector('.take'), 12, 26, 1), ...isle(yard.querySelector('.keep'), 12, 26, 1), { x: -30, y: Math.min(Y.height, innerHeight) - 84, w: 290, h: small ? 0 : 130, r: 30, rings: small ? 0 : 1 }].filter(a => a.h > 0);
  if (!small) { yard.querySelectorAll('.rail li').forEach(li => isles.push(...isle(li, 3, 16, 3))); isles.push(...isle($('go'), 3, 60, 4), ...isle(yard.querySelector('.keys'), 6, 14, 0)); } else { const b = at($('rail')); isles.push({ x: -40, y: b.y - 8, w: Y.width + 80, h: b.h + 34, r: 10, rings: 1 }); }
  const words: Ink[] = [], c = document.createElement('canvas').getContext('2d')!; document.querySelectorAll<HTMLElement>('#big span').forEach(el => { const size = parseFloat(getComputedStyle(el).fontSize), b = at(el), h = el.dataset.hue; c.font = `700 ${size}px Quicksand, sans-serif`; words.push({ text: el.textContent!, x: b.x, y: b.y + (b.h - size * 1.25) / 2 + c.measureText('H').fontBoundingBoxAscent, size, color: h === '0' ? '#b3134f' : h === '1' ? '#08706c' : '#42250c', align: 'left' }); });
  garden.lay(Y.width, Y.height, isles, words, gap); document.documentElement.classList.add('raked');
}

// ---- the running trays ----
const trays: { show: Show | null; host: HTMLElement; play: Play; seen: boolean }[] = [...document.querySelectorAll<HTMLElement>('.frame[data-play]')].map(host => ({ show: null, host, play: PLAYS[host.dataset.play!], seen: false }));
let sun: Show | null = null, sunSeen = false, sunTime = 0; let was = 0;
const tick = (now: number) => {
  requestAnimationFrame(tick); const dt = Math.min((now - was) / 1000, 0.034); was = now; if (document.hidden || calm.matches) return;
  for (const t of trays) if (t.seen) t.show?.frame(dt); if (sun && sunSeen && sunTime > 0) { sunTime -= dt; sun.frame(dt); }
};
const make = (host: HTMLElement, play: Play | null, world?: string) => { try { return new Show(host, play, world); } catch { return null; } };

function go(e: Event, href: string) {
  if (e instanceof MouseEvent && (e.metaKey || e.ctrlKey || e.shiftKey || e.button)) return; e.preventDefault(); location.href = href;
}
for (const id of ['go', 'go2']) $(id).addEventListener('click', e => go(e, 'play.html'));
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const on = document.activeElement; if (e.key === 'Escape' || (e.key === 'Enter' && !(on && on.matches('a,button')))) { e.preventDefault(); location.href = skip.href; } });

// ---- the guess ----
const back = $<HTMLButtonElement>('back'); let gone = false;
function play(away: boolean) {
  gone = away; back.hidden = false; back.textContent = away ? 'Put the Sun back' : 'Take it away again'; if (calm.matches) { $('sun').classList.toggle('away', away); return; }
  sun ??= make($('sun'), null, 'space'); if (!sun) return; sun.play = function* (s) { s.put(away ? 'Remove the Sun from the solar system.' : 'Watch the planets go round the Sun.'); s.run(); yield 60; }; sun.restart(); sunTime = 9;
}
back.addEventListener('click', () => play(!gone));
const picks = $('picks'), answer = $('answer'); let told = false;
picks.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return; const mine = b.dataset.a!; if (!told) { told = true; b.classList.add('mine'); picks.classList.add('told'); picks.querySelector('[data-a=straight]')!.classList.add('right'); answer.textContent = (mine === 'straight' ? 'Yes. ' : mine === 'falls' ? 'There is nothing left to fall to. ' : 'Only the Sun was turning it. ') + 'It sails straight on, at 30 km a second.'; }
play(true);
});
new IntersectionObserver(e => { sunSeen = e[0].isIntersecting; }).observe($('sun'));

// ---- swiping the trays on a phone ----
const rail = $('rail'), dots = [...$('dots').children]; rail.addEventListener('scroll', () => { const step = rail.scrollWidth / 3, i = Math.min(2, Math.max(0, Math.round(rail.scrollLeft / (step * 0.92)))); dots.forEach((d, j) => d.classList.toggle('on', i === j)); }, { passive: true });

const start = async () => {
  await Promise.race([Promise.all([document.fonts.load('700 60px Quicksand', 'Write'), document.fonts.load('600 16px Quicksand', 'Most')]), new Promise(r => setTimeout(r, 2500))]);
  try { garden = new Garden($<HTMLCanvasElement>('garden')); rake(); } catch { garden = null; }
  let w = innerWidth, h = innerHeight, wait = 0; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 140) return; w = innerWidth; h = innerHeight; clearTimeout(wait); wait = window.setTimeout(() => { rake(); trays.forEach(t => t.show?.size()); sun?.size(); }, 120); });
  const g = $('garden'); let down = false; const pull = (e: PointerEvent) => { const r = g.getBoundingClientRect(); garden?.touch(e.clientX - r.left, e.clientY - r.top, down); }; g.addEventListener('pointerdown', e => { down = true; pull(e); }); g.addEventListener('pointermove', e => { if (down) pull(e); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) g.addEventListener(n, e => { down = false; pull(e); });
  if (!calm.matches) { const io = new IntersectionObserver(es => es.forEach(e => { const t = trays.find(t => t.host === e.target)!; t.seen = e.isIntersecting; if (t.seen && !t.show) t.show = make(t.host, t.play); }), { threshold: 0.25 }); trays.forEach(t => io.observe(t.host)); }
  (window as unknown as { start: unknown }).start = { trays, garden, get sun() { return sun; } }; requestAnimationFrame(t => { was = t; tick(t); });
};
start();
