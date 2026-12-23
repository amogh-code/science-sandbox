export const G = 6.6743e-11, AU = 1.495978707e11, C = 299792458;
export interface Mass { m: number; x: number; y: number; vx: number; vy: number; r?: number; name?: string; tint?: string; dead?: boolean }
const c1 = 0.6756035959798289, c2 = -0.1756035959798288, d1 = 1.3512071919596578, d2 = -1.7024143839193155;

/** Bodies pulling on each other. Fourth-order symplectic steps (Yoshida 1990), so orbits stay closed for thousands of turns. */
export class NBody {
  t = 0; ax: Float64Array; ay: Float64Array;
  constructor(public b: Mass[], public soft = 0, public g = G) { this.ax = new Float64Array(b.length); this.ay = new Float64Array(b.length); }
  private pull() {
    const { b, ax, ay } = this, e2 = this.soft ** 2; ax.fill(0); ay.fill(0);
    for (let i = 0; i < b.length; i++) if (!b[i].dead) for (let j = i + 1; j < b.length; j++) { if (b[j].dead || (!b[i].m && !b[j].m)) continue; const dx = b[j].x - b[i].x, dy = b[j].y - b[i].y, r2 = dx * dx + dy * dy + e2, k = this.g / (r2 * Math.sqrt(r2)); ax[i] += k * b[j].m * dx; ay[i] += k * b[j].m * dy; ax[j] -= k * b[i].m * dx; ay[j] -= k * b[i].m * dy; }
  }
  private drift(h: number) { for (const p of this.b) if (!p.dead) { p.x += p.vx * h; p.y += p.vy * h; } }
  private kick(h: number) { this.pull(); this.b.forEach((p, i) => { if (!p.dead) { p.vx += this.ax[i] * h; p.vy += this.ay[i] * h; } }); }
  step(h: number) { this.drift(c1 * h); this.kick(d1 * h); this.drift(c2 * h); this.kick(d2 * h); this.drift(c2 * h); this.kick(d1 * h); this.drift(c1 * h); this.t += h; }
  energy() { const { b } = this; let e = 0; for (let i = 0; i < b.length; i++) { e += 0.5 * b[i].m * (b[i].vx ** 2 + b[i].vy ** 2); for (let j = i + 1; j < b.length; j++) e -= this.g * b[i].m * b[j].m / Math.hypot(b[i].x - b[j].x, b[i].y - b[j].y); } return e; }
}

// JPL approximate elements for J2000: a (AU), e, mean longitude, longitude of perihelion (deg), longitude rate (deg/century); then mass (kg), colour, drawn size.
export const PLANETS: [string, number, number, number, number, number, number, string, number][] = [
  ['Mercury', 0.38709927, 0.20563593, 252.2503235, 77.45779628, 149472.67411175, 3.301e23, '#a99a8c', 5], ['Venus', 0.72333566, 0.00677672, 181.9790995, 131.60246718, 58517.81538729, 4.867e24, '#e6c878', 8],
  ['Earth', 1.00000261, 0.01671123, 100.46457166, 102.93768193, 35999.37244981, 5.972e24, '#3f86c9', 9], ['Mars', 1.52371034, 0.0933941, -4.55343205, -23.94362959, 19140.30268499, 6.417e23, '#c1583a', 7],
  ['Jupiter', 5.202887, 0.04838624, 34.39644051, 14.72847983, 3034.74612775, 1.898e27, '#d9b48a', 17], ['Saturn', 9.53667594, 0.05386179, 49.95424423, 92.59887831, 1222.49362201, 5.683e26, '#e6d3a0', 15],
  ['Uranus', 19.18916464, 0.04725744, 313.23810451, 170.9542763, 428.48202785, 8.681e25, '#9fd4d6', 12], ['Neptune', 30.06992276, 0.00859048, -55.12002969, 44.96476227, 218.45945325, 1.024e26, '#5b83d6', 12],
];
export const SUN = 1.98892e30;
/** Position and speed of a planet, seen from above the solar system. T is centuries after J2000. */
export function planet(i: number, T = 0, sun = SUN): Mass {
  const [name, a0, e, L, w, rate, m, tint] = PLANETS[i], a = a0 * AU, rad = Math.PI / 180, M = ((L + rate * T - w) % 360) * rad, W = w * rad; let E = M; for (let k = 0; k < 20; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const q = Math.sqrt(1 - e * e), px = a * (Math.cos(E) - e), py = a * q * Math.sin(E), n = Math.sqrt(G * (sun + m) / a ** 3), rd = 1 - e * Math.cos(E), vx = -a * n * Math.sin(E) / rd, vy = a * n * q * Math.cos(E) / rd, c = Math.cos(W), s = Math.sin(W);
  return { name, m, tint, x: c * px - s * py, y: s * px + c * py, vx: c * vx - s * vy, vy: s * vx + c * vy };
}

/** Light passing a mass that bends space. Lengths in units where the black hole's edge is at 1. Returns the path as x,y pairs and whether it fell in. */
export function lightPath(b: number, start = 30, dphi = 0.01) {
  const M = 0.5, pts: number[] = []; const r0 = Math.hypot(start, b); let phi = Math.atan2(b, start), u = 1 / r0, du = Math.sqrt(Math.max(0, 1 / (b * b) - u * u * (1 - 2 * M * u))); let caught = false;
  const f = (q: number) => 3 * M * q * q - q; pts.push(start, b);
  for (let i = 0; i < 6000; i++) {
    const k1u = du, k1v = f(u), k2u = du + dphi / 2 * k1v, k2v = f(u + dphi / 2 * k1u), k3u = du + dphi / 2 * k2v, k3v = f(u + dphi / 2 * k2u), k4u = du + dphi * k3v, k4v = f(u + dphi * k3u);
    u += dphi / 6 * (k1u + 2 * k2u + 2 * k3u + k4u); du += dphi / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); phi += dphi; if (u >= 1) { caught = true; pts.push(Math.cos(phi), Math.sin(phi)); break; } if (u <= 1 / (start * 1.6)) break; pts.push(Math.cos(phi) / u, Math.sin(phi) / u);
  }
  const n = pts.length; return { pts, caught, bend: caught ? Infinity : Math.PI - Math.abs(Math.atan2(pts[n - 1] - pts[n - 3], pts[n - 2] - pts[n - 4])) };
}
/** Exact bending angle of light with closest approach r0 (same units), by integrating the orbit equation from the turning point. */
export function bending(r0: number) { const M = 0.5, u0 = 1 / r0; let u = u0, du = 0, phi = 0; const h = 1e-4, f = (q: number) => 3 * M * q * q - q; while (u > 0) { const k1u = du, k1v = f(u), k2u = du + h / 2 * k1v, k2v = f(u + h / 2 * k1u), k3u = du + h / 2 * k2v, k3v = f(u + h / 2 * k2u), k4u = du + h * k3v, k4v = f(u + h * k3u); const pu = u; u += h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u); du += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); phi += u > 0 ? h : h * pu / (pu - u); } return 2 * phi - Math.PI; }

// The Earth in shells (after PREM): outer radius (km), density at bottom and top (kg/m³).
const SHELLS = [[1221.5, 13088, 12763], [3480, 12166, 9903], [5701, 5566, 4380], [6346.6, 3992, 3380], [6371, 2900, 2600]];
/** Pull of gravity at depth inside the real Earth or an even one. r in m. */
export function insideEarth(r: number, even = false) { const R = 6.371e6, M = 5.972e24; r = Math.abs(r); if (r >= R) return G * M / r ** 2; if (even) return 9.8195 * r / R; let m = 0, a = 0; for (const [km, lo, hi] of SHELLS) { const b = Math.min(r, km * 1e3), top = km * 1e3; if (b > a) { const k = (hi - lo) / (top - a), c = lo - k * a; m += 4 * Math.PI * (c * (b ** 3 - a ** 3) / 3 + k * (b ** 4 - a ** 4) / 4); } a = top; if (r <= a) break; } return r ? G * m / r ** 2 : 0; }
