import './site.css';
import { Garden, type Island } from './garden';
import { Show, type Play } from './show';
import type { Ink } from '../ui/board';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- the raked floor under the first screen ----
const HUES: Record<string, string> = { EM: '#b3134f', B: '#08706c' };
/** Every word on its own, so the sand can press it exactly where it fell. */
function words(h: HTMLElement) { for (const n of [...h.childNodes]) { const color = HUES[(n as HTMLElement).tagName] ?? '#42250c', t = n.textContent ?? ''; if (n.nodeName === 'BR' || !t.trim()) continue; const f = document.createDocumentFragment(); for (const p of t.split(/(\s+)/)) if (p.trim()) { const s = document.createElement('span'); s.className = 'w'; s.style.color = color; s.dataset.c = color; s.textContent = p; f.append(s); } else f.append(p); n.replaceWith(f); } }
let garden: Garden | null = null;
function rake(yard: HTMLElement) {
  if (!garden) return; const Y = yard.getBoundingClientRect(), small = Y.width < 700, at = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left - Y.left, y: r.top - Y.top, w: r.width, h: r.height }; }, isles: Island[] = [];
  yard.querySelectorAll<HTMLElement>('[data-isle]').forEach(el => { const [pad, r, rings] = ((small && el.dataset.isleS) || el.dataset.isle!).split(' ').map(Number), b = at(el); if (b.w && b.h && rings >= 0) isles.push({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2, r, rings }); });
  if (!small) isles.push({ x: -30, y: Math.min(Y.height, innerHeight) - 84, w: 260, h: 130, r: 30, rings: 1 });
  const ink: Ink[] = [], c = document.createElement('canvas').getContext('2d')!; yard.querySelectorAll<HTMLElement>('.w').forEach(el => { const size = parseFloat(getComputedStyle(el).fontSize), b = at(el); c.font = `700 ${size}px Quicksand, sans-serif`; ink.push({ text: el.textContent!, x: b.x, y: b.y + (b.h - size * 1.25) / 2 + c.measureText('H').fontBoundingBoxAscent, size, color: el.dataset.c!, align: 'left' }); });
  garden.lay(Y.width, Y.height, isles, ink, small ? 13 : 15); document.documentElement.classList.add('raked');
}

// ---- trays that run real experiments, only while someone can see them ----
export interface Tray { show: Show | null; host: HTMLElement; play: Play | null; seen: boolean; /** Called once the tray can be used, and again if its size changes. */ ready?: (s: Show) => void }
const trays: Tray[] = [], ticks: { seen: boolean; f: (dt: number) => void }[] = [];
const eye = new IntersectionObserver(es => es.forEach(e => { const t = trays.find(t => t.host === e.target); if (!t) return; t.seen = e.isIntersecting; if (t.seen) wake(t); }), { threshold: 0.15 });
const look = new Map<Tray, { first: string; cap: number }>();
function wake(t: Tray) { if (t.show || (calm.matches && t.play)) return; const o = look.get(t)!; try { t.show = new Show(t.host, t.play, o.first); t.show.cap = o.cap; if (t.play) t.show.restart(); t.ready?.(t.show); } catch { t.show = null; } }
/** After a press, bring the tray it changes into sight. */
export const reveal = (e: Element) => e.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
/** Someone who asked for less motion pressed for a picture: make the tray, without the play. */
export function rouse(t: Tray) { t.play = null; wake(t); return t.show; }
/** Put a running tray in this frame. With a play it runs by itself, without one the page tells it what to do. */
export function tray(host: HTMLElement, play: Play | null, o: { first?: string; cap?: number; ready?: (s: Show) => void } = {}): Tray { const t: Tray = { show: null, host, play, seen: false, ready: o.ready }; look.set(t, { first: o.first ?? 'Earth', cap: o.cap ?? 30 }); trays.push(t); return t; }
/** Run something on every frame while this element is in view. */
export function each(el: Element, f: (dt: number) => void) { const k = { seen: false, f }; ticks.push(k); new IntersectionObserver(e => { k.seen = e[0].isIntersecting; }).observe(el); return k; }
/** A value that lags, overshoots and settles. */
export class Spring { v = 0; constructor(public x: number, public to = x, private stiff = 170, private damp = 15) {} step(dt: number) { if (calm.matches) { this.x = this.to; return; } for (let i = 0; i < 4; i++) { this.v += ((this.to - this.x) * this.stiff - this.v * this.damp) * dt / 4; this.x += this.v * dt / 4; } } get still() { return Math.abs(this.v) < 1e-3 * (1 + Math.abs(this.to)) && Math.abs(this.x - this.to) < 1e-3 * (1 + Math.abs(this.to)); } }

export async function site(after?: () => void) {
  const yard = document.querySelector<HTMLElement>('.yard')!, head = yard.querySelector<HTMLElement>('[data-press]'); if (head) words(head);
  addEventListener('keydown', e => { if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const on = document.activeElement; if (on && on !== document.body) return; e.preventDefault(); location.href = document.querySelector<HTMLAnchorElement>('.go')!.href; });
  await Promise.race([Promise.all(['700 60px Quicksand', '600 16px Quicksand'].map(f => document.fonts.load(f, 'Write'))), new Promise(r => setTimeout(r, 2500))]);
  const floor = yard.querySelector<HTMLCanvasElement>('.floor'); if (floor) { try { garden = new Garden(floor); rake(yard); } catch { garden = null; } let down = false; const pull = (e: PointerEvent) => { const r = floor.getBoundingClientRect(); garden?.touch(e.clientX - r.left, e.clientY - r.top, down); }; floor.addEventListener('pointerdown', e => { down = true; pull(e); }); floor.addEventListener('pointermove', e => { if (down) pull(e); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) floor.addEventListener(n, e => { down = false; pull(e); }); }
  let w = innerWidth, h = innerHeight, wait = 0; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 140) return; w = innerWidth; h = innerHeight; clearTimeout(wait); wait = window.setTimeout(() => { rake(yard); for (const t of trays) if (t.show) { const a = t.show.w, b = t.show.h; t.show.size(); if (a !== t.show.w || b !== t.show.h) t.ready?.(t.show); } }, 120); });
  after?.(); trays.forEach(t => eye.observe(t.host)); Object.assign(window, { site: { trays, garden } });
  let was = performance.now(); const tick = (now: number) => { requestAnimationFrame(tick); const dt = Math.min((now - was) / 1000, 0.034); was = now; if (document.hidden) return; for (const k of ticks) if (k.seen) k.f(dt); if (calm.matches) return; for (const t of trays) if (t.seen) t.show?.frame(dt); }; requestAnimationFrame(tick);
}
