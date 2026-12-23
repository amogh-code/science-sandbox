import { Adaptive } from '../core/ode';
import type { World } from '../know/worlds';

/** US Standard Atmosphere 1976 up to 71 km, then a gentle fade. Density in kg/m³ and temperature in K. */
const LAYERS = [[0, 288.15, -0.0065, 101325], [11000, 216.65, 0, 22632.1], [20000, 216.65, 0.001, 5474.89], [32000, 228.65, 0.0028, 868.019], [47000, 270.65, 0, 110.906], [51000, 270.65, -0.0028, 66.9389], [71000, 214.65, -0.002, 3.95642]];
export function atmosphere(alt: number) {
  const h = 6356766 * alt / (6356766 + alt); let i = LAYERS.length - 1; while (i > 0 && h < LAYERS[i][0]) i--;
  const [h0, T0, L, P0] = LAYERS[i], T = Math.max(180, T0 + L * (h - h0)), P = L ? P0 * (T / T0) ** (-9.80665 * 0.0289644 / (8.31447 * L)) : P0 * Math.exp(-9.80665 * 0.0289644 * (h - h0) / (8.31447 * T0));
  return { rho: P * 0.0289644 / (8.31447 * T), T, sound: Math.sqrt(1.4 * 287.053 * T) };
}
export function airAt(w: World, alt: number) { if (!w.air) return 0; if (w.id === 'Earth') return atmosphere(Math.max(0, alt)).rho; return w.air * Math.exp(-Math.max(0, alt) / (w.H ?? 8500)); }

/** Drag of a smooth ball from creeping flow to a fast throw. Morrison 2013. */
export function ballDrag(Re: number) {
  if (Re < 1e-9) return 0; const a = Re / 5, b = Re / 263000, c = Math.min(Re, 1e6) / 1e6;
  return 24 / Re + 2.6 * a / (1 + a ** 1.52) + 0.411 * b ** -7.94 / (1 + b ** -8) + 0.25 * c / (1 + c);
}

export interface Flyer { m: number; cda: number; d: number; round?: boolean; vol?: number; exact?: boolean }
export interface Medium { rho?: number; mu?: number; none?: boolean }
export interface FlightOpt { x?: number; y: number; vx?: number; vy?: number; chuteAt?: number; medium?: Medium; tMax?: number; floor?: number }

/** One thing moving through gravity and air. y is height above the ground. */
export class Flight {
  t = 0; s: Float64Array; private ode: Adaptive; landed = false; chute = false; vMax = 0; tMax = 0; topY: number; speedOfSound = false; hitV = 0; private limit: number; floor: number;
  constructor(public w: World, public b: Flyer, public o: FlightOpt) {
    this.s = new Float64Array([o.x ?? 0, o.y, o.vx ?? 0, o.vy ?? 0]); this.topY = o.y; this.limit = o.tMax ?? 1e5; this.floor = o.floor ?? 0;
    this.ode = new Adaptive((_, y, d) => this.push(y, d), 0, this.s, 1e-8, 1e-3, new Float64Array([1e-3, 1e-3, 1e-3, 1e-3]));
  }
  private push(y: Float64Array, d: Float64Array) {
    const { w, b, o } = this, v = Math.hypot(y[2], y[3]), g = w.R ? w.g * (w.R / (w.R + Math.max(0, y[1]))) ** 2 : w.g; d[0] = y[2]; d[1] = y[3]; let ax = 0, ay = -g;
    if (!o.medium?.none) {
      const rho = o.medium?.rho ?? airAt(w, y[1]), mu = o.medium?.mu ?? 1.81e-5; let k = b.cda, added = 0;
      if (b.round && b.exact !== false) k = ballDrag(rho * v * b.d / mu) * Math.PI / 4 * b.d ** 2; if (this.chute) k = 45;
      if (rho > 0 && b.vol) { ay += rho * b.vol * g / b.m; if (rho > 50) added = 0.5 * rho * b.vol / b.m; }
      const f = 0.5 * rho * v * k / b.m; ax -= f * y[2]; ay -= f * y[3]; ax /= 1 + added; ay /= 1 + added;
    }
    d[2] = ax; d[3] = ay;
  }
  get x() { return this.s[0]; } get y() { return this.s[1]; } get v() { return Math.hypot(this.s[2], this.s[3]); }
  step(dt: number) {
    if (this.landed) return; const px = this.s[0], py = this.s[1], pt = this.t; this.ode.to(pt + dt); this.t = this.ode.t; const v = this.v; if (v > this.vMax) { this.vMax = v; this.tMax = this.t; } this.topY = Math.max(this.topY, this.y);
    if (this.o.chuteAt !== undefined && !this.chute && this.y < this.o.chuteAt && this.s[3] < 0) { this.chute = true; this.ode = new Adaptive((_, y, d) => this.push(y, d), this.t, this.s, 1e-7, 1e-4, new Float64Array([1e-3, 1e-3, 1e-3, 1e-3])); }
    if (this.y <= this.floor && this.s[3] < 0) { const f = (py - this.floor) / (py - this.y || 1); this.t = pt + f * dt; this.s[0] = px + f * (this.s[0] - px); this.s[1] = this.floor; this.hitV = v; this.landed = true; }
    if (this.t > this.limit) this.landed = true;
  }
  /** Run to the ground without drawing. */
  finish() { let h = 1e-3; const start = Math.max(this.o.y - this.floor, 0.01); while (!this.landed) { h = Math.min(0.25, 2e-3 * Math.max(1, start / Math.max(0.5, this.v) / 4)); this.step(h); } return this; }
}
