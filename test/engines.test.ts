import { describe, expect, test } from 'vitest';
import { Flight, atmosphere, ballDrag } from '../src/engine/flight';
import { WORLD } from '../src/know/worlds';
import { AU, G, NBody, PLANETS, SUN, bending, insideEarth, lightPath, planet } from '../src/engine/orbit';
import { Waves, slits } from '../src/engine/wave';
import { index, trace } from '../src/engine/rays';
import { scatter } from '../src/engine/charge';
import { Gas } from '../src/engine/gas';
import { GOLD, RAIN, YEARS, flu, gold, rain, year } from '../src/know/proof';
import { Crowd, outbreak } from '../src/engine/life';
import { crater } from '../src/engine/crater';
import { Rigid, box, disc } from '../src/engine/rigid';
import { ellipticK, rk4 } from '../src/core/ode';

const off = (a: number, b: number) => Math.abs(a / b - 1);
const drop = (w: string, y: number, b = { m: 1, cda: 0, d: 0.1 }) => new Flight(WORLD[w], b, { y }).finish();

describe('against textbook answers', () => {
  test('free fall with no air', () => { expect(off(drop('Moon', 1.6).t, Math.sqrt(2 * 1.6 / 1.62))).toBeLessThan(1e-5); expect(off(drop('Moon', 100).hitV, Math.sqrt(2 * 1.62 * 100))).toBeLessThan(1e-3); });
  test('throw range at 45°', () => { const f = new Flight(WORLD.Moon, { m: 1, cda: 0, d: 0.1 }, { y: 0.0001, vx: 10, vy: 10 }).finish(); expect(off(f.x, 200 / 1.62)).toBeLessThan(1e-3); });
  test('top speed is where drag meets weight', () => { const b = { m: 0.1, cda: 0.02, d: 0.1 }, f = new Flight({ ...WORLD.Mars, H: 1e12 }, b, { y: 3000 }).finish(); expect(off(f.hitV, Math.sqrt(2 * 0.1 * 3.71 / (0.02 * 0.02)))).toBeLessThan(2e-3); });
  test('a tiny ball in honey sinks at the Stokes speed', () => { const d = 0.002, rho = 7850, m = Math.PI / 6 * d ** 3 * rho, f = new Flight(WORLD.Earth, { m, cda: 0, d, round: true, vol: Math.PI / 6 * d ** 3 }, { y: 0.02, medium: { rho: 1420, mu: 10 } }); f.step(1); expect(off(-f.s[3], (rho - 1420) * 9.81 * d * d / (18 * 10))).toBeLessThan(0.01); });
  test('orbit of the Earth takes a year and keeps its energy', () => { const n = new NBody([{ m: SUN, x: 0, y: 0, vx: 0, vy: 0 }, { ...planet(2), m: 1 }]); const e0 = n.energy(), a0 = Math.atan2(n.b[1].y, n.b[1].x); let turned = 0, last = a0; const h = 86400; let t = 0; while (turned < 2 * Math.PI) { n.step(h); const a = Math.atan2(n.b[1].y, n.b[1].x); let d = a - last; if (d < -Math.PI) d += 2 * Math.PI; turned += d; last = a; t += h; } expect(off(t, 365.256 * 86400)).toBeLessThan(0.005); expect(Math.abs(n.energy() / e0 - 1)).toBeLessThan(1e-7); });
  test('two slits: bright bands sit wavelength × distance ÷ gap apart', () => { let best = 0, at = 0; for (let y = 0.004; y < 0.02; y += 1e-5) { const v = slits(y, 633e-9, 1e-4, 1e-5, 2); if (v > best) { best = v; at = y; } } expect(off(at, 633e-9 * 2 / 1e-4)).toBeLessThan(0.02); });
  test('ripples travel at the right speed', () => { const w = new Waves(400, 60, 5), L = 20, om = w.omega(L); for (let s = 0; s < 500; s++) { for (let j = 0; j < 60; j++) w.u[j * 400 + 40] = Math.sin(om * s); w.step(); } let a = -1, b = -1; for (let i = 120; i < 300; i++) { const p = w.u[30 * 400 + i], q = w.u[30 * 400 + i + 1]; if (p < 0 && q >= 0) { const z = i + p / (p - q); if (a < 0) a = z; b = z; } } const n = Math.round((b - a) / L); expect(off((b - a) / n, L)).toBeLessThan(0.02); });
  test('prism bends yellow light by the smallest-angle formula', () => { const n = index('glass', 0.5876), A = Math.PI / 3, s = 1, tri = [[0, 0], [s, 0], [s / 2, s * Math.sin(A)]] as [number, number][], g = [{ mat: 'glass', edges: tri.map((p, i) => ({ a: p, b: tri[(i + 1) % 3] })) }]; const inn = Math.asin(n * Math.sin(A / 2)), dir = inn - Math.PI / 6, p = trace(0.25 - Math.cos(dir), 0.4 - Math.sin(dir) + 0.0, dir, 587.6, g); expect(off(n, 1.5168)).toBeLessThan(1e-4); expect(Math.abs(Math.abs(p.out - dir) - (2 * inn - A))).toBeLessThan(2e-3); });
  test('gas pressure follows particles × temperature ÷ space', () => { const g = new Gas(400, 100, 60, 0.35, 1); for (let i = 0; i < 300; i++) g.step(0.05); g.push = 0; const t0 = g.t; for (let i = 0; i < 3000; i++) g.step(0.05); const P = g.push / (g.t - t0) / (2 * (g.w + g.h)), eta = 400 * Math.PI * 0.35 ** 2 / 6000, Z = (1 + eta * eta / 8) / (1 - eta) ** 2; expect(off(P * 6000 / (400 * g.temp()), Z)).toBeLessThan(0.04); });
  test('a slope block slides at g(sin − μ cos)', () => { const w = new Rigid(), a = 0.5, mu = 0.3; w.add(box(0, 0, 40, 1, 0, -a, mu)); w.add(box(0, 0, 0.4, 0.4, 1, -a, mu)); w.solids[1].x = Math.sin(a) * 0.7 - 5 * Math.cos(a); w.solids[1].y = Math.cos(a) * 0.7 + 5 * Math.sin(a); const x0 = w.solids[1].x; for (let i = 0; i < 240; i++) w.step(1 / 240); expect(off((w.solids[1].x - x0) / Math.cos(a), 0.5 * 9.81 * (Math.sin(a) - mu * Math.cos(a)))).toBeLessThan(0.02); });
  test('a stack of ten boxes stands still', () => { const w = new Rigid(); w.add(box(0, -0.5, 20, 1, 0)); for (let i = 0; i < 10; i++) w.add(box(0, 0.25 + i * 0.5, 0.5, 0.5, 1)); for (let i = 0; i < 480; i++) w.step(1 / 240); expect(Math.abs(w.solids[10].y - 4.75)).toBeLessThan(0.06); expect(Math.abs(w.solids[10].x)).toBeLessThan(0.02); });
  test('a rolling ball gets five sevenths of the slope', () => { const w = new Rigid(), a = 0.3; w.add(box(0, 0, 40, 1, 0, -a, 1)); w.add(disc(Math.sin(a) * 0.7 - 5 * Math.cos(a), Math.cos(a) * 0.7 + 5 * Math.sin(a), 0.2, 1, 1, 0)); const x0 = w.solids[1].x; for (let i = 0; i < 240; i++) w.step(1 / 240); expect(off((w.solids[1].x - x0) / Math.cos(a), 0.5 * 9.81 * Math.sin(a) * 5 / 7)).toBeLessThan(0.02); });
  test('a big swing takes longer, by the exact amount', () => { const y = new Float64Array([1.5, 0]); let t = 0; const h = 1e-3; while (y[1] <= 0) { rk4((_, y, d) => { d[0] = y[1]; d[1] = -9.81 * Math.sin(y[0]); }, t, y, h); t += h; } expect(off(2 * t, 4 * Math.sqrt(1 / 9.81) * ellipticK(Math.sin(0.75)))).toBeLessThan(2e-3); });
  test('light is caught inside 2.6 radii and escapes outside', () => { expect(lightPath(2.5).caught).toBe(true); expect(lightPath(2.7).caught).toBe(false); expect(off(bending(1e4), 2e-4)).toBeLessThan(1e-3); });
});

describe('against real measurements', () => {
  test('Baumgartner, 2012: top speed 377 m/s, free fall 260 s', () => { const f = new Flight(WORLD.Earth, { m: 118, cda: 0.75, d: 0.5 }, { y: 38969, floor: 2567 }).finish(); expect(off(f.vMax, 377.1)).toBeLessThan(0.05); expect(off(f.t, 260)).toBeLessThan(0.02); });
  test('raindrops, Gunn and Kinzer 1949', () => { for (const [mm, v] of RAIN) expect(off(rain(mm), v), `${mm} mm`).toBeLessThan(0.06); });
  test('gold foil, Geiger and Marsden 1913', () => { const f = gold(); for (const [a, n] of GOLD) expect(off(f(a), n), `${a} degrees`).toBeLessThan(0.27); });
  test('boarding school flu, 1978', () => { expect(flu().miss).toBeLessThan(20); });
  test('starlight at the edge of the Sun bends 1.75 arcseconds', () => { const rs = 2 * G * SUN / 299792458 ** 2; expect(off(2 * rs / 6.957e8 * 206264.8, 1.75)).toBeLessThan(0.01); });
  test('planet years, timed lap by lap', () => { YEARS.forEach((d, i) => expect(off(year(i), d), PLANETS[i][0]).toBeLessThan(0.006)); });
  test('a hole through the Earth takes 38 minutes', () => { const y = new Float64Array([6.371e6 - 1, 0]); let t = 0; while (y[0] > 0) { rk4((_, y, d) => { d[0] = y[1]; d[1] = -Math.sign(y[0]) * insideEarth(y[0]); }, t, y, 1); t++; } expect(Math.abs(2 * t / 60 - 38.2)).toBeLessThan(0.4); });
  test('Meteor Crater: 50 m of iron at 12.8 km/s leaves 1.2 km', () => { const c = crater({ d: 50, rho: 7800, v: 12800, g: 9.81, ground: 2500, angle: Math.PI / 4 }); expect(off(c.final, 1200)).toBeLessThan(0.35); });
  test('sea-level air', () => { expect(off(atmosphere(0).rho, 1.225)).toBeLessThan(1e-3); expect(off(atmosphere(30000).rho, 0.01841)).toBeLessThan(0.02); expect(ballDrag(1e4)).toBeGreaterThan(0.38); expect(ballDrag(1e4)).toBeLessThan(0.45); });
  test('a crowd that all mixes follows the average outbreak', () => { const c = new Crowd(1500, 1.5, { reach: 0.03, rate: 0.6, far: 1, days: 5, shots: 0, first: 12 }); while (c.count(1) && c.t < 200) c.step(0.05); expect(off(c.caught, outbreak(1500, 12, 3, 5).at(-1)![2])).toBeLessThan(0.04); });
});
