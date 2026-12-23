/** Flowing air or water as streams of particles on a grid (lattice Boltzmann, two relaxation times). */
export class Flow {
  private f: Float32Array[]; private g: Float32Array[]; ux: Float32Array; uy: Float32Array; wall: Uint8Array; t = 0; fx = 0; fy = 0; private wp: number; private wm: number;
  constructor(public n: number, public m: number, public U: number, public nu: number, solid: (x: number, y: number) => boolean, nudge = 0.05) {
    const s = n * m, W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36], X = [0, 1, 0, -1, 0, 1, -1, -1, 1], Y = [0, 0, 1, 0, -1, 1, 1, -1, -1];
    const eq = (k: number, u: number, v: number) => { const c = 3 * (X[k] * u + Y[k] * v); return W[k] * (1 + c + 0.5 * c * c - 1.5 * (u * u + v * v)); };
    this.f = X.map(() => new Float32Array(s)); this.wall = new Uint8Array(s); this.ux = new Float32Array(s).fill(U); this.uy = new Float32Array(s);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const q = j * n + i, kick = i > 1 && i < n - 2 && j > 1 && j < m - 2 ? nudge * U * Math.sin(j / m * 9) * Math.exp(-((i - n * 0.35) ** 2) / 400) : 0; if (solid(i, j)) this.wall[q] = 1; for (let k = 0; k < 9; k++) this.f[k][q] = eq(k, this.wall[q] ? 0 : U, kick); }
    this.g = this.f.map(a => a.slice()); const tp = 3 * nu + 0.5; this.wp = 1 / tp; this.wm = 1 / (0.25 / (tp - 0.5) + 0.5);
  }
  step() {
    const { n, m, wall, ux, uy, wp, wm } = this, [f0, f1, f2, f3, f4, f5, f6, f7, f8] = this.f, [g0, g1, g2, g3, g4, g5, g6, g7, g8] = this.g, hp = wp / 2, hm = wm / 2; let Fx = 0, Fy = 0;
    for (let j = 1; j < m - 1; j++) for (let q = j * n + 1, e = q + n - 2; q < e; q++) {
      if (wall[q]) continue; const a0 = f0[q]; let a1 = f1[q - 1], a2 = f2[q - n], a3 = f3[q + 1], a4 = f4[q + n], a5 = f5[q - 1 - n], a6 = f6[q + 1 - n], a7 = f7[q + 1 + n], a8 = f8[q - 1 + n];
      // A stream coming out of something solid is the one that went in, turned round.
      if (wall[q - 1]) { a1 = f3[q]; Fx -= 2 * a1; } if (wall[q + 1]) { a3 = f1[q]; Fx += 2 * a3; } if (wall[q - n]) { a2 = f4[q]; Fy -= 2 * a2; } if (wall[q + n]) { a4 = f2[q]; Fy += 2 * a4; }
      if (wall[q - 1 - n]) { a5 = f7[q]; Fx -= 2 * a5; Fy -= 2 * a5; } if (wall[q + 1 - n]) { a6 = f8[q]; Fx += 2 * a6; Fy -= 2 * a6; } if (wall[q + 1 + n]) { a7 = f5[q]; Fx += 2 * a7; Fy += 2 * a7; } if (wall[q - 1 + n]) { a8 = f6[q]; Fx -= 2 * a8; Fy += 2 * a8; }
      const r = a0 + a1 + a2 + a3 + a4 + a5 + a6 + a7 + a8, u = (a1 + a5 + a8 - a3 - a6 - a7) / r, v = (a2 + a5 + a6 - a4 - a7 - a8) / r; ux[q] = u; uy[q] = v;
      const s = 1 - 1.5 * (u * u + v * v), A = r / 9, B = r / 36, p = u + v, d = u - v; g0[q] = a0 - wp * (a0 - 4 * A * s);
      let E = A * (s + 4.5 * u * u), O = 3 * A * u, P = hp * (a1 + a3 - 2 * E), M = hm * (a1 - a3 - 2 * O); g1[q] = a1 - P - M; g3[q] = a3 - P + M;
      E = A * (s + 4.5 * v * v); O = 3 * A * v; P = hp * (a2 + a4 - 2 * E); M = hm * (a2 - a4 - 2 * O); g2[q] = a2 - P - M; g4[q] = a4 - P + M;
      E = B * (s + 4.5 * p * p); O = 3 * B * p; P = hp * (a5 + a7 - 2 * E); M = hm * (a5 - a7 - 2 * O); g5[q] = a5 - P - M; g7[q] = a7 - P + M;
      E = B * (s + 4.5 * d * d); O = 3 * B * d; P = hp * (a8 + a6 - 2 * E); M = hm * (a8 - a6 - 2 * O); g8[q] = a8 - P - M; g6[q] = a6 - P + M;
    }
    for (const g of this.g) for (let j = 1; j < m - 1; j++) g[j * n + n - 1] = g[j * n + n - 2]; const t = this.f; this.f = this.g; this.g = t; this.t++; this.fx = Fx; this.fy = Fy;
  }
  /** How fast the flow is turning at each cell. */
  spin(out: Float32Array) { const { n, m, ux, uy, wall } = this; for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i; out[q] = wall[q] ? 0 : uy[q + 1] - uy[q - 1] - ux[q + n] + ux[q - n]; } }
}
