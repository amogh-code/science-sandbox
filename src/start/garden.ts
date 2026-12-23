import { Sand } from '../tray/sand';
import { Stage } from '../tray/stage';
import { Board, type Ink } from '../ui/board';
import { WORLD } from '../know/worlds';

export interface Island { x: number; y: number; w: number; h: number; r: number; rings: number }
/** How far a point is from an island's edge. Inside is negative. */
const away = (a: Island, x: number, y: number) => { const qx = Math.abs(x - a.x - a.w / 2) - a.w / 2 + a.r, qy = Math.abs(y - a.y - a.h / 2) - a.h / 2 + a.r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - a.r; };

/** The floor of the start page: sand raked in rings round everything that stands on it. */
export class Garden {
  sand: Sand; private board = new Board(); private last: [number, number] | null = null; private queued = false; islands: Island[] = [];
  constructor(public canvas: HTMLCanvasElement) { const w = WORLD.Earth; this.sand = new Sand(canvas, Stage.look(w)); this.sand.pressDepth = 5; }
  lay(w: number, h: number, islands: Island[], words: Ink[], gap: number) {
    this.islands = islands; const s = this.sand; s.resize(w, h, Math.min(devicePixelRatio || 1, 1.5)); this.board.size(w, h, 1.5); s.sweep = -1e6;
    const wide = gap * 0.3, deep = gap * 0.25, near = (x: number, y: number) => { let d = 1e9, n = 0; for (const a of islands) { const v = away(a, x, y) - a.rings * gap; if (v < d) { d = v; n = 1; } } void n; return d; };
    for (let y = gap / 2; y < h + gap; y += gap) { let from: number | null = null; const at = (x: number) => y + Math.sin(x * 0.006 + y * 0.01) * gap * 0.16; for (let x = -10; x <= w + 14; x += 7) { const free = near(x, y) > gap * 0.55; if (free && from === null) from = x; if (from !== null && (!free || x - from > 56 || x + 7 > w + 14)) { s.stroke(from, at(from), x, at(x), wide, deep, null, 0, 0.55); from = free ? x : null; } } }
    for (const a of islands) for (let i = 1; i <= a.rings; i++) { const d = i * gap, pts = ring(a, d, 7); let was: [number, number] | null = null; for (const p of pts) { const ok = p[1] < h + 20 && !islands.some(b => b !== a && away(b, p[0], p[1]) < Math.min(d, b.rings * gap + gap * 0.5) - 0.5); if (ok && was) s.stroke(was[0], was[1], p[0], p[1], wide, deep, null, 0, 0.55); was = ok ? p : null; } }
    this.board.put(s, words); this.draw();
  }
  draw() { if (this.queued) return; this.queued = true; requestAnimationFrame(() => { this.queued = false; this.sand.render(0); }); }
  /** A finger or the mouse, pulled through the sand. */
  touch(x: number, y: number, down: boolean) { if (!down) { this.last = null; return; } if (this.last) { this.sand.stroke(this.last[0], this.last[1], x, y, 9, 6); this.draw(); } this.last = [x, y]; }
}
function ring(a: Island, d: number, step: number): [number, number][] {
  const r = a.r + d, x0 = a.x - d, y0 = a.y - d, x1 = a.x + a.w + d, y1 = a.y + a.h + d, out: [number, number][] = []; const line = (ax: number, ay: number, bx: number, by: number) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step)); for (let i = 0; i < n; i++) out.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); }, arc = (cx: number, cy: number, from: number) => { const n = Math.max(2, Math.ceil(r * 1.571 / step)); for (let i = 0; i < n; i++) { const t = from + 1.5708 * i / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  line(x0 + r, y0, x1 - r, y0); arc(x1 - r, y0 + r, -1.5708); line(x1, y0 + r, x1, y1 - r); arc(x1 - r, y1 - r, 0); line(x1 - r, y1, x0 + r, y1); arc(x0 + r, y1 - r, 1.5708); line(x0, y1 - r, x0, y0 + r); arc(x0 + r, y0 + r, 3.14159); out.push(out[0]); return out;
}
