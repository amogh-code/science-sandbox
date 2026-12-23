import type { Sand } from '../tray/sand';
export interface Ink { text: string; x: number; y: number; size: number; color: string; align?: CanvasTextAlign; a?: number; dots?: [number, number]; bar?: [number, number]; weight?: number }

/** Everything that gets pressed into the sand as words: how deep is how solid, and the colour is the powder in the groove. */
export class Board {
  el = document.createElement('canvas'); private c = this.el.getContext('2d')!; private s = 1;
  size(w: number, h: number, scale: number) { this.s = Math.min(scale, 1.5); this.el.width = Math.round(w * this.s); this.el.height = Math.round(h * this.s); }
  put(sand: Sand, list: Ink[]) {
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.el.width, this.el.height); c.setTransform(this.s, 0, 0, this.s, 0, 0); c.textBaseline = 'alphabetic';
    for (const t of list) { c.globalAlpha = t.a ?? 1; c.fillStyle = t.color; c.font = `${t.weight ?? 700} ${t.size}px Quicksand, sans-serif`; c.textAlign = t.align ?? 'left'; c.fillText(t.text, t.x, t.y); const y = t.y + t.size * 0.2, r = Math.max(1.5, t.size * 0.036);
      if (t.dots) { const [a, b] = t.dots, n = Math.max(3, Math.round((b - a) / (r * 4.6))); c.beginPath(); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); }
      if (t.bar) { c.beginPath(); c.roundRect(t.bar[0], y - r * 0.8, t.bar[1] - t.bar[0], r * 1.6, r); c.fill(); } }
    sand.press(this.el);
  }
}
