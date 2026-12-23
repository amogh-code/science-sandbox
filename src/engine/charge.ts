import { Adaptive } from '../core/ode';
const K = 8.9875517923e9, Q = 1.602176634e-19;
/** An alpha particle flying at a nucleus of charge Z. b is how far off-centre it aims. Lengths in fm. Returns the path and the angle it leaves at. */
export function scatter(b: number, MeV: number, Z = 79, reach = 400) {
  const m = 6.6446573e-27, E = MeV * 1e6 * Q, v = Math.sqrt(2 * E / m), k = K * 2 * Z * Q * Q / m, F = 1e-15, T = F / v, y = new Float64Array([-reach, b, 1, 0]), kk = k / (v * v * F), pts: number[] = [-reach, b]; let near = Infinity;
  const o = new Adaptive((_, y, d) => { const r = Math.hypot(y[0], y[1]), a = kk / r ** 3; d[0] = y[2]; d[1] = y[3]; d[2] = a * y[0]; d[3] = a * y[1]; }, 0, y, 1e-7, 0.1, new Float64Array([1, 1, 1e-2, 1e-2]));
  for (let i = 0; i < 4000; i++) { const r = Math.hypot(y[0], y[1]); near = Math.min(near, r); o.to(o.t + Math.max(1.5, r * 0.05)); pts.push(y[0], y[1]); if (Math.hypot(y[0], y[1]) > reach * 1.05 && y[0] * y[2] + y[1] * y[3] > 0) break; }
  return { pts, near, left: Math.atan2(y[3], y[2]), T };
}
/** Radius of the circle a charged particle makes in a magnetic field. */
export const curl = (m: number, v: number, q: number, B: number) => { const g = 1 / Math.sqrt(1 - (v / 299792458) ** 2); return g * m * v / (Math.abs(q) * B); };
