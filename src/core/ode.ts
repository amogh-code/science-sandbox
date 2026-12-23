export type Deriv = (t: number, y: Float64Array, d: Float64Array) => void;

/** One classical fourth-order Runge-Kutta step, in place. */
export function rk4(f: Deriv, t: number, y: Float64Array, h: number) {
  const n = y.length, k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n), z = new Float64Array(n);
  f(t, y, k1); for (let i = 0; i < n; i++) z[i] = y[i] + h / 2 * k1[i];
  f(t + h / 2, z, k2); for (let i = 0; i < n; i++) z[i] = y[i] + h / 2 * k2[i];
  f(t + h / 2, z, k3); for (let i = 0; i < n; i++) z[i] = y[i] + h * k3[i];
  f(t + h, z, k4); for (let i = 0; i < n; i++) y[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}

const A = [[1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
const C = [1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1], E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];

/** Dormand-Prince 5(4): picks its own step so the error stays under tol. */
export class Adaptive {
  h: number; private k: Float64Array[]; private z: Float64Array;
  constructor(public f: Deriv, public t: number, public y: Float64Array, public tol = 1e-9, h = 1e-3, public scale?: Float64Array) {
    this.h = h; this.k = Array.from({ length: 7 }, () => new Float64Array(y.length)); this.z = new Float64Array(y.length); f(t, y, this.k[0]);
  }
  /** Advance exactly to time t1. */
  to(t1: number) {
    let guard = 0;
    while (this.t < t1 - 1e-14 * Math.max(1, Math.abs(t1))) {
      if (guard++ > 2e6) throw new Error('step limit');
      const h = Math.min(this.h, t1 - this.t), { y, k, z, f } = this, n = y.length;
      for (let s = 0; s < 6; s++) { for (let i = 0; i < n; i++) { let q = 0; for (let j = 0; j <= s; j++) q += A[s][j] * k[j][i]; z[i] = y[i] + h * q; } f(this.t + C[s] * h, z, k[s + 1]); }
      let err = 0; for (let i = 0; i < n; i++) { let q = 0; for (let j = 0; j < 7; j++) q += E[j] * k[j][i]; const sc = (this.scale ? this.scale[i] : 1e-6) + Math.max(Math.abs(y[i]), Math.abs(z[i])); err = Math.max(err, Math.abs(h * q) / sc); }
      const r = err / this.tol;
      if (r <= 1) { this.t += h; y.set(z); k[0].set(k[6]); }
      const grow = Math.min(5, Math.max(0.2, 0.9 * Math.pow(r || 1e-10, -0.2)));
      if (r > 1 || h === this.h) this.h = h * grow;
    }
    return this.y;
  }
}

/** Complete elliptic integral of the first kind, for the exact swing time of a pendulum. */
export function ellipticK(k: number) { let a = 1, b = Math.sqrt(1 - k * k); for (let i = 0; i < 30; i++) { const c = (a + b) / 2; b = Math.sqrt(a * b); a = c; } return Math.PI / 2 / a; }
