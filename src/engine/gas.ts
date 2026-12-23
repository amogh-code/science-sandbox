import { Rng } from '../core/rng';
/** Hard round particles bouncing in a box. Pressure is counted from what they do to the walls. */
export class Gas {
  x: Float64Array; y: Float64Array; vx: Float64Array; vy: Float64Array; t = 0; push = 0; private grid = new Map<number, number[]>(); kind: Uint8Array;
  constructor(public n: number, public w: number, public h: number, public r: number, public T: number, seed = 'gas') {
    const g = new Rng(seed); this.x = new Float64Array(n); this.y = new Float64Array(n); this.vx = new Float64Array(n); this.vy = new Float64Array(n); this.kind = new Uint8Array(n); const cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols), s = Math.sqrt(T); let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { this.x[i] = (i % cols + 0.5) / cols * w; this.y[i] = (Math.floor(i / cols) + 0.5) / rows * h; mx += this.vx[i] = g.gauss() * s; my += this.vy[i] = g.gauss() * s; } let k = 0; for (let i = 0; i < n; i++) { this.vx[i] -= mx / n; this.vy[i] -= my / n; k += this.vx[i] ** 2 + this.vy[i] ** 2; } k = Math.sqrt(2 * n * T / k); for (let i = 0; i < n; i++) { this.vx[i] *= k; this.vy[i] *= k; }
  }
  temp() { let k = 0; for (let i = 0; i < this.n; i++) k += this.vx[i] ** 2 + this.vy[i] ** 2; return k / 2 / this.n; }
  heat(k: number) { for (let i = 0; i < this.n; i++) { this.vx[i] *= k; this.vy[i] *= k; } }
  /** wall: speed of the right-hand wall, so squeezing really does warm the gas. */
  step(dt: number, wall = 0) {
    const { n, x, y, vx, vy, r } = this; this.w += wall * dt; this.t += dt; const cell = Math.max(2.2 * r, Math.sqrt(this.w * this.h / n) * 0.9), C = Math.ceil(this.w / cell) + 2; this.grid.clear();
    for (let i = 0; i < n; i++) {
      x[i] += vx[i] * dt; y[i] += vy[i] * dt; if (x[i] < r) { x[i] = 2 * r - x[i]; this.push += 2 * Math.abs(vx[i]); vx[i] = Math.abs(vx[i]); } if (y[i] < r) { y[i] = 2 * r - y[i]; this.push += 2 * Math.abs(vy[i]); vy[i] = Math.abs(vy[i]); } if (y[i] > this.h - r) { y[i] = 2 * (this.h - r) - y[i]; this.push += 2 * Math.abs(vy[i]); vy[i] = -Math.abs(vy[i]); }
      if (x[i] > this.w - r) { x[i] = Math.min(this.w - r, 2 * (this.w - r) - x[i]); const u = vx[i] - wall; if (u > 0) { this.push += 2 * u; vx[i] = wall - u; } } const c = Math.floor(x[i] / cell) + C * Math.floor(y[i] / cell), l = this.grid.get(c); if (l) l.push(i); else this.grid.set(c, [i]);
    }
    const near = [0, 1, C - 1, C, C + 1]; for (const [c, l] of this.grid) for (const d of near) { const o = d ? this.grid.get(c + d) : l; if (!o) continue; for (let a = 0; a < l.length; a++) for (let b = d ? 0 : a + 1; b < o.length; b++) { const i = l[a], j = o[b], dx = x[j] - x[i], dy = y[j] - y[i], q = dx * dx + dy * dy; if (q > 4 * r * r || q === 0) continue; const v = ((vx[j] - vx[i]) * dx + (vy[j] - vy[i]) * dy) / q; if (v < 0) { vx[i] += v * dx; vy[i] += v * dy; vx[j] -= v * dx; vy[j] -= v * dy; } } }
  }
}
