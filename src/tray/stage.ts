import { Sand, rgb, type FieldLook, type RGB, type SandLook } from './sand';
import { drawPic } from './pics';
import type { Body } from '../lang/knobs';
import type { World } from '../know/worlds';
import type { Pic } from '../know/things';

export interface Rect { x: number; y: number; w: number; h: number }
const LIGHT = ['#b3134f', '#08706c', '#c98a00', '#33379b', '#4f7d12', '#7a3b1e'], DARK = ['#ff5c9d', '#35cfc3', '#ffd04a', '#93a0ff', '#a9df55', '#ff9a6b'];

/** The tray as the experiments see it: metres in, sand out. y points up. */
export class Stage {
  c: CanvasRenderingContext2D; box: Rect = { x: 0, y: 0, w: 1, h: 1 }; k = 1; ox = 0; oy = 0; now = 0; dark = false; world!: World;
  labels: { text: string; x: number; y: number; size: number; align?: CanvasTextAlign; color?: string; wait?: number }[] = []; labelled = 0;
  private pens = new Map<string, [number, number]>(); shake = 0;
  constructor(public sand: Sand, public over: HTMLCanvasElement) { this.c = over.getContext('2d')!; }
  get small() { return this.sand.w < 700 || this.sand.h < 480; }
  static look(w: World): SandLook { return { sand: rgb(w.sand), dark: rgb(w.dark), ink: rgb(w.ink), spark: w.spark }; }

  /** Choose the scale so the world rectangle fills the free part of the tray. */
  fit(x0: number, y0: number, x1: number, y1: number, o: { box?: Rect; ax?: number; ay?: number; stretch?: boolean } = {}) {
    const b = o.box ?? this.box; this.k = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)); this.ox = b.x + (b.w - (x1 - x0) * this.k) * (o.ax ?? 0.5) - x0 * this.k; this.oy = b.y + b.h - (b.h - (y1 - y0) * this.k) * (o.ay ?? 0.5) + y0 * this.k;
  }
  X(x: number) { return this.ox + x * this.k; } Y(y: number) { return this.oy - y * this.k; }
  wx(px: number) { return (px - this.ox) / this.k; } wy(py: number) { return (this.oy - py) / this.k; }
  hue(i: number) { const p = this.dark ? DARK : LIGHT; return p[((i % p.length) + p.length) % p.length]; }
  powder(i: number): RGB { return rgb(this.hue(i)); }

  /** Drag a groove along behind something. */
  trail(id: string, x: number, y: number, tint: number | string | null, width = 5, depth = 5, alpha = 0.92) {
    const X = this.X(x), Y = this.Y(y), p = this.pens.get(id); if (this.clip && (Y < this.box.y - 6 || Y > this.box.y + this.box.h + 26)) { this.pens.delete(id); return; } if (p && (Math.abs(p[0] - X) > 0.4 || Math.abs(p[1] - Y) > 0.4)) { this.sand.stroke(p[0], p[1], X, Y, width, depth, tint === null ? null : typeof tint === 'string' ? rgb(tint) : this.powder(tint), alpha); this.pens.set(id, [X, Y]); } else if (!p) this.pens.set(id, [X, Y]);
  }
  lift(id?: string) { if (id) this.pens.delete(id); else this.pens.clear(); }
  dent(x: number, y: number, r: number, depth = 6, tint: number | string | null = null, alpha = 0.5) { this.sand.stroke(this.X(x), this.Y(y), this.X(x), this.Y(y) + 0.01, r, depth, tint === null ? null : typeof tint === 'string' ? rgb(tint) : this.powder(tint), alpha); }
  /** Keep powder off the words. */
  clip = false;
  /** A small tray: no extra strokes under the ground. */
  bare = false;
  line(x0: number, y0: number, x1: number, y1: number, width = 4, depth = 5, tint: number | string | null = null, alpha = 0.9) { if (this.clip) { const lo = this.wy(this.box.y + this.box.h + 26), hi = this.wy(this.box.y - 6), d = y1 - y0; if (Math.max(y0, y1) < lo || Math.min(y0, y1) > hi) return; if (d) { const at = (y: number) => x0 + (x1 - x0) * (y - y0) / d, a = Math.min(hi, Math.max(lo, y0)), b = Math.min(hi, Math.max(lo, y1)); [x0, x1, y0, y1] = [at(a), at(b), a, b]; } } this.sand.stroke(this.X(x0), this.Y(y0), this.X(x1), this.Y(y1), width, depth, tint === null ? null : typeof tint === 'string' ? rgb(tint) : this.powder(tint), alpha); }
  /** The ground: a deep raked line across the tray with a few strokes under it. */
  ground(y: number, x0?: number, x1?: number) {
    const Y = this.Y(y), a = x0 === undefined ? -20 : this.X(x0), b = x1 === undefined ? this.sand.w + 20 : this.X(x1); this.sand.stroke(a, Y + 5, b, Y + 5, 5, 8, null, 0, 0.7);
    if (!this.bare) for (let i = 1; i < 4; i++) this.sand.stroke(a + i * 9, Y + 5 + i * 9, b - i * 9, Y + 5 + i * 9, 2.4, 3 - i * 0.75, null, 0, 0.8);
  }
  field(data: Float32Array, n: number, m: number, r: Rect, amp: number, look?: FieldLook) { this.sand.field(data, n, m, [r.x, r.y, r.x + r.w, r.y + r.h], amp, look); }

  /** Draw a thing at its real size, or big enough to see. Returns its drawn size in pixels. */
  thing(b: Body, x: number, y: number, a = 0, o: { min?: number; max?: number; stand?: boolean; alpha?: number } = {}) {
    const big = Math.max(b.w, b.h), min = o.min ?? (this.small ? 56 : 92), px = Math.min(o.max ?? 1e9, Math.max(min, big * this.k)), s = px / big; return this.pic(b.it.pic, x, y, b.w * s, b.h * s, a, b.color, { stand: o.stand, label: b.unknown || b.it.pic === 'crate' ? b.said : undefined, alpha: o.alpha });
  }
  sizeOf(b: Body, min?: number, max?: number): [number, number] { const big = Math.max(b.w, b.h), px = Math.min(Math.max(8, max ?? 1e9), Math.max(min ?? (this.small ? 56 : 92), big * this.k)), s = px / big; return [b.w * s, b.h * s]; }
  pic(pic: Pic, x: number, y: number, w: number, h: number, a = 0, color?: string, o: { stand?: boolean; label?: string; alpha?: number; sh?: number } = {}): [number, number] {
    if (pic === 'feather') w = Math.max(w, h * 0.3); const c = this.c; c.save(); c.globalAlpha = o.alpha ?? 1; c.translate(this.X(x), this.Y(y) - (o.stand ? h / 2 : 0)); c.rotate(-a); drawPic(c, pic, w, h, color, { label: o.label, sh: o.sh }); c.restore(); return [w, h];
  }
  /** Lines that hang above the sand: strings, rods, light. */
  cord(pts: number[], color: string, width = 2, shadow = true) { const c = this.c; c.save(); c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(this.X(pts[i]), this.Y(pts[i + 1])); c.lineCap = c.lineJoin = 'round'; c.lineWidth = width; c.strokeStyle = color; if (shadow) { c.shadowColor = 'rgba(22,12,2,.42)'; c.shadowBlur = 5; c.shadowOffsetX = 9; c.shadowOffsetY = 8; } c.stroke(); c.restore(); }
  /** Loose grains lying on top. xy in pixels. */
  grains(xy: Float32Array | number[], n: number, r: number, color: string) { const c = this.c; c.fillStyle = color; c.beginPath(); for (let i = 0; i < n; i++) { c.moveTo(xy[i * 2] + r, xy[i * 2 + 1]); c.arc(xy[i * 2], xy[i * 2 + 1], r, 0, 6.3); } c.fill(); }
  label(text: string, x: number, y: number, size = 20, o: { align?: CanvasTextAlign; color?: string; wait?: number } = {}) { this.labels.push({ text, x: this.X(x), y: this.Y(y), size, ...o }); this.labelled++; }
  labelPx(text: string, x: number, y: number, size = 20, o: { align?: CanvasTextAlign; color?: string; wait?: number } = {}) { this.labels.push({ text, x, y, size, ...o }); this.labelled++; }
  thump(k: number) { this.shake = Math.min(1, this.shake + k); }
  clear() { this.clip = false; this.pens.clear(); this.labels = []; this.labelled++; this.sand.flat(); }
}
