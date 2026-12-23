import { Rng } from '../core/rng';
import { Adaptive } from '../core/ode';

/** People wandering about, passing something on. 0 can catch it, 1 has it, 2 is over it, 3 was protected. */
export class Crowd {
  x: Float32Array; y: Float32Array; a: Float32Array; s: Uint8Array; left: Float32Array; t = 0; g: Rng; caught = 0; spread: number[] = [];
  constructor(public n: number, public asp: number, public o: { reach: number; rate: number; far: number; days: number; shots: number; first: number }, seed = 'crowd') {
    const g = this.g = new Rng(seed); this.x = new Float32Array(n); this.y = new Float32Array(n); this.a = new Float32Array(n); this.s = new Uint8Array(n); this.left = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = g.next() * asp; this.y[i] = g.next(); this.a[i] = g.next() * 6.283; if (g.next() < o.shots) this.s[i] = 3; } let k = 0; while (k < o.first) { const i = g.int(n); if (this.s[i] !== 1) { this.s[i] = 1; this.left[i] = this.ill(); k++; this.caught++; } }
  }
  private ill() { return -Math.log(1 - this.g.next()) * this.o.days; }
  count(k: number) { let c = 0; for (const s of this.s) if (s === k) c++; return c; }
  step(dt: number) {
    const { n, x, y, a, s, g, o, asp } = this, v = 0.16; const cell = o.reach, C = Math.ceil(asp / cell) + 1, R = Math.ceil(1 / cell) + 1, grid = new Map<number, number[]>(); this.t += dt;
    for (let i = 0; i < n; i++) { a[i] += g.gauss() * 1.6 * Math.sqrt(dt); x[i] += Math.cos(a[i]) * v * dt; y[i] += Math.sin(a[i]) * v * dt; if (x[i] < 0) { x[i] = 0; a[i] = Math.PI - a[i]; } if (x[i] > asp) { x[i] = asp; a[i] = Math.PI - a[i]; } if (y[i] < 0) { y[i] = 0; a[i] = -a[i]; } if (y[i] > 1) { y[i] = 1; a[i] = -a[i]; } const c = Math.floor(x[i] / cell) + C * Math.floor(y[i] / cell), l = grid.get(c); if (l) l.push(i); else grid.set(c, [i]); }
    // An ill person meets others at a steady rate: mostly someone close by, sometimes anyone at all (a bus, a train, a party).
    for (let i = 0; i < n; i++) if (s[i] === 1) {
      if (g.next() < 1 - Math.exp(-o.rate * dt)) { let j = -1; if (g.next() < o.far) j = g.int(n); else { const near: number[] = [], cx = Math.floor(x[i] / cell), cy = Math.floor(y[i] / cell); for (let q = Math.max(0, cy - 1); q <= cy + 1 && q < R; q++) for (let p = Math.max(0, cx - 1); p <= cx + 1; p++) for (const k of grid.get(p + C * q) ?? []) if (k !== i && (x[k] - x[i]) ** 2 + (y[k] - y[i]) ** 2 < o.reach ** 2) near.push(k); if (near.length) j = near[g.int(near.length)]; } if (j >= 0 && s[j] === 0) { s[j] = 4; this.left[j] = this.ill(); this.caught++; } }
      this.left[i] -= dt; if (this.left[i] <= 0) s[i] = 2;
    }
    for (let i = 0; i < n; i++) if (s[i] === 4) s[i] = 1;
  }
}

/** The same outbreak as an average: S, I, R as flows. Returns [day, ill, everCaught] rows. */
export function outbreak(N: number, first: number, R0: number, days: number, shots = 0, tMax = 400, every = 1) {
  const y = new Float64Array([N * (1 - shots) - first, first, 0]), b = R0 / days / N, o = new Adaptive((_, y, d) => { const n = b * y[0] * y[1]; d[0] = -n; d[1] = n - y[1] / days; d[2] = y[1] / days; }, 0, y, 1e-8, 0.01), out: number[][] = [[0, first, first]]; const s0 = y[0]; for (let t = every; t <= tMax; t += every) { o.to(t); out.push([t, y[1], first + s0 - y[0]]); if (y[1] < 0.5) break; } return out;
}

/** Rabbits and foxes on a wrapped field. Rabbits breed; foxes breed when fed and starve when not. */
export class Hunt {
  ani: { x: number; y: number; a: number; fox: boolean; food: number; dead?: boolean }[] = []; g: Rng; t = 0; rabbits = 0; foxes = 0;
  constructor(r: number, f: number, public asp: number, public o = { breed: 0.42, cap: 900, reach: 0.032, meal: 1, starve: 0.42, litter: 2.6 }, seed = 'hunt') { const g = this.g = new Rng(seed); for (let i = 0; i < r + f; i++) this.ani.push({ x: g.next() * asp, y: g.next(), a: g.next() * 6.283, fox: i >= r, food: 1 + g.next() }); this.rabbits = r; this.foxes = f; }
  step(dt: number) {
    const { g, asp, o } = this, cell = o.reach, C = Math.ceil(asp / cell), grid = new Map<number, typeof this.ani>(), born: typeof this.ani = []; this.t += dt; const crowd = 1 - this.rabbits / o.cap;
    for (const p of this.ani) { const v = p.fox ? 0.17 : 0.07; p.a += g.gauss() * 2 * Math.sqrt(dt); p.x = (p.x + Math.cos(p.a) * v * dt + asp) % asp; p.y = (p.y + Math.sin(p.a) * v * dt + 1) % 1; if (!p.fox) { if (g.next() < o.breed * crowd * dt) born.push({ ...p, a: g.next() * 6.283 }); const c = Math.floor(p.x / cell) + C * Math.floor(p.y / cell), l = grid.get(c); if (l) l.push(p); else grid.set(c, [p]); } }
    for (const p of this.ani) if (p.fox) { p.food -= o.starve * dt; if (p.food < 0) { p.dead = true; continue; } if (p.food > 2.4) continue; const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell); eat: for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const r of grid.get(cx + i + C * (cy + j)) ?? []) if (!r.dead && (r.x - p.x) ** 2 + (r.y - p.y) ** 2 < o.reach ** 2) { r.dead = true; p.food += o.meal; if (p.food > o.litter) { p.food /= 2; born.push({ ...p, a: g.next() * 6.283 }); } break eat; } }
    this.ani = this.ani.filter(p => !p.dead).concat(born); this.foxes = this.ani.reduce((a, p) => a + (p.fox ? 1 : 0), 0); this.rabbits = this.ani.length - this.foxes;
  }
}

/** Two chemicals, one feeding on the other. Spots and stripes come out by themselves (Turing 1952, Gray and Scott 1984). */
export class Spots {
  a: Float32Array; b: Float32Array; private c: Float32Array; private d: Float32Array;
  constructor(public n: number, public m: number, public feed = 0.035, public kill = 0.0625, seed = 'spots') { const s = n * m, g = new Rng(seed); this.a = new Float32Array(s).fill(1); this.b = new Float32Array(s); this.c = new Float32Array(s); this.d = new Float32Array(s); for (let k = 0; k < 14; k++) this.seed(g.range(0.1, 0.9) * n, g.range(0.1, 0.9) * m); }
  seed(x: number, y: number, r = 4) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) { const q = ((y + j + this.m) % this.m | 0) * this.n + ((x + i + this.n) % this.n | 0); this.b[q] = 0.9; this.a[q] = 0.3; } }
  step() {
    const { n, m, a, b, c, d, feed, kill } = this, lose = kill + feed;
    for (let j = 0; j < m; j++) {
      // Slide a window of three along the row, so each cell is looked up once, and the edges join up.
      const u = (j ? j - 1 : m - 1) * n, v = (j < m - 1 ? j + 1 : 0) * n, w = j * n; let e = n - 1;
      let al = a[w + e], as = a[u + e] + a[v + e], a0 = a[w], at = a[u] + a[v], bl = b[w + e], bs = b[u + e] + b[v + e], b0 = b[w], bt = b[u] + b[v];
      for (let i = 0; i < n; i++) { e = i < n - 1 ? i + 1 : 0; const ar = a[w + e], au = a[u + e] + a[v + e], br = b[w + e], bu = b[u + e] + b[v + e], k = a0 * b0 * b0; c[w + i] = a0 + 0.2 * (al + ar + at) + 0.05 * (as + au) - a0 - k + feed * (1 - a0); d[w + i] = b0 + 0.5 * (0.2 * (bl + br + bt) + 0.05 * (bs + bu) - b0) + k - lose * b0; al = a0; a0 = ar; as = at; at = au; bl = b0; b0 = br; bs = bt; bt = bu; }
    } this.a = c; this.b = d; this.c = a; this.d = b;
  }
}
