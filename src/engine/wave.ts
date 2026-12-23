/** Ripples on a grid: the wave equation stepped in time, with soft edges that swallow what leaves. */
export class Waves {
  u: Float32Array; private p: Float32Array; private q: Float32Array; damp: Float32Array; k: Float32Array; wall: Uint8Array; t = 0; c = 0.5;
  constructor(public n: number, public m: number, edge = 22) {
    const s = n * m; this.u = new Float32Array(s); this.p = new Float32Array(s); this.q = new Float32Array(s); this.damp = new Float32Array(s); this.k = new Float32Array(s).fill(this.c ** 2); this.wall = new Uint8Array(s);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const d = Math.min(i, j, n - 1 - i, m - 1 - j), e = Math.max(0, 1 - d / edge); this.damp[j * n + i] = 0.22 * e ** 2.5; }
  }
  /** One step. Nine-point Laplacian, so circles stay round. */
  step() {
    const { n, m, u, p, q, damp, k, wall } = this;
    for (let j = 1; j < m - 1; j++) for (let i = j * n + 1, e = i + n - 2; i < e; i++) {
      if (wall[i]) { q[i] = 0; continue; }
      const lap = (4 * (u[i - 1] + u[i + 1] + u[i - n] + u[i + n]) + u[i - n - 1] + u[i - n + 1] + u[i + n - 1] + u[i + n + 1] - 20 * u[i]) / 6, d = damp[i];
      q[i] = (2 * u[i] - (1 - d) * p[i] + k[i] * lap) / (1 + d);
    }
    const old = this.p; this.p = this.u; this.u = this.q; this.q = old; this.t++;
  }
  /** Wavelength in cells to angular frequency per step, exact for this grid's own rules. */
  omega(cells: number) { const kk = 2 * Math.PI / cells; return 2 * Math.asin(this.c * Math.sin(kk / 2)); }
  poke(x: number, y: number, r: number, a: number) { const { n, m, u } = this; for (let j = Math.max(1, y - 3 * r | 0); j < Math.min(m - 1, y + 3 * r); j++) for (let i = Math.max(1, x - 3 * r | 0); i < Math.min(n - 1, x + 3 * r); i++) { const d = ((i - x) ** 2 + (j - y) ** 2) / (r * r); u[j * n + i] += a * (Math.exp(-d) - 0.390625 * Math.exp(-d * 0.390625)); } }
}

/** Brightness behind two slits, added up path by path (Huygens). Lengths in metres. */
export function slits(y: number, wave: number, gap: number, width: number, far: number, count = 2) {
  const b = Math.PI * width * y / (wave * Math.hypot(far, y)), a = Math.PI * gap * y / (wave * Math.hypot(far, y)), one = b ? (Math.sin(b) / b) ** 2 : 1;
  const s = Math.sin(a); const many = Math.abs(s) < 1e-9 ? 1 : (Math.sin(count * a) / (count * s)) ** 2; return one * many;
}
