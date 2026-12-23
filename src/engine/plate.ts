import { Rng } from '../core/rng';
/** A square metal plate shaking at one pitch. Sand walks away from what moves and stops where the plate is still. */
export class Plate {
  modes: { m: number; n: number; f: number; s: number }[] = []; amp: Float32Array; x: Float32Array; y: Float32Array; g = new Rng('plate'); base: number;
  constructor(public side: number, public thick: number, public E: number, public rho: number, public f: number, public N = 9000, public res = 160) {
    this.base = Math.PI / (2 * side * side) * Math.sqrt(E * thick * thick / (12 * rho * (1 - 0.3 ** 2))); for (let m = 0; m <= 14; m++) for (let n = m; n <= 14; n++) for (const s of m === n ? [1] : [1, -1]) if (m + n > 1) this.modes.push({ m, n, s, f: this.base * (m * m + n * n) }); this.modes.sort((a, b) => a.f - b.f);
    this.amp = new Float32Array(res * res); this.tune(f); this.x = new Float32Array(N); this.y = new Float32Array(N); for (let i = 0; i < N; i++) { this.x[i] = this.g.next(); this.y[i] = this.g.next(); }
  }
  /** Every shape the plate can take answers a little; the ones near the pitch answer most. */
  tune(f: number) {
    this.f = f; const { res, amp } = this; amp.fill(0); const near = this.modes.map(q => ({ q, w: 1 / Math.hypot((q.f / f) ** 2 - 1, 0.012) * (q.s < 0 || (q.m + q.n) % 2 ? 0.55 : 1) })).sort((a, b) => b.w - a.w).slice(0, 4), cs = Array.from({ length: 15 }, (_, k) => Float32Array.from({ length: res }, (_, i) => Math.cos(k * Math.PI * (i + 0.5) / res)));
    for (const { q, w } of near) for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) amp[j * res + i] += w * (cs[q.m][i] * cs[q.n][j] + q.s * cs[q.n][i] * cs[q.m][j]); let top = 0; for (const a of amp) top = Math.max(top, Math.abs(a)); for (let i = 0; i < amp.length; i++) amp[i] /= top;
  }
  best() { return this.modes.reduce((a, q) => Math.abs(q.f - this.f) < Math.abs(a.f - this.f) ? q : a); }
  step(dt: number) { const { x, y, g, res, amp, N } = this, k = 0.55 * Math.sqrt(dt) * 2.449; for (let i = 0; i < N; i++) { const a = Math.abs(amp[Math.min(res - 1, y[i] * res | 0) * res + Math.min(res - 1, x[i] * res | 0)]) * k * 0.35; x[i] += (g.next() + g.next() - 1) * a; y[i] += (g.next() + g.next() - 1) * a; if (x[i] < 0) x[i] = -x[i]; if (x[i] > 1) x[i] = 2 - x[i]; if (y[i] < 0) y[i] = -y[i]; if (y[i] > 1) y[i] = 2 - y[i]; x[i] = Math.min(0.9999, Math.max(0, x[i])); y[i] = Math.min(0.9999, Math.max(0, y[i])); } }
}
