import { scatter } from '../engine/charge';
import { outbreak } from '../engine/life';
import { Flight } from '../engine/flight';
import { NBody, PLANETS, SUN, planet } from '../engine/orbit';
import { WORLD } from './worlds';

export interface Proof { id: string; world: string; say: string; xs: number[]; ys: number[]; line: [number, number][]; logx?: boolean; logy?: boolean; lo: string; hi: string; caption: string; tint: number; off: string }
/** Geiger and Marsden, 1913: flashes counted at each angle behind a gold foil. */
export const GOLD: [number, number][] = [[150, 33.1], [135, 43], [120, 51.9], [105, 69.5], [75, 211], [60, 477], [45, 1435], [30, 7800], [15, 132000]];
/** Boys in bed at an English boarding school, 22 January to 4 February 1978, out of 763. */
export const FLU = [3, 8, 26, 76, 225, 298, 258, 233, 189, 128, 68, 29, 14, 4];
/** Gunn and Kinzer, 1949: falling speed of water drops in still air. Width in mm, speed in m/s. */
export const RAIN: [number, number][] = [[0.2, 0.72], [0.3, 1.17], [0.4, 1.62], [0.5, 2.06], [0.6, 2.47], [0.7, 2.87], [0.8, 3.27], [0.9, 3.67], [1, 4.03], [1.2, 4.64], [1.4, 5.17], [1.6, 5.65], [1.8, 6.09], [2, 6.49]];
/** Length of each planet's year in days. */
export const YEARS = [87.969, 224.701, 365.256, 686.98, 4332.589, 10759.22, 30685.4, 60189];

/** How many particles the engine sends to each angle, scaled to the count at 60°. */
export function gold() {
  const pts: [number, number][] = []; for (let b = 1; b < 260; b *= 1.03) pts.push([b, Math.abs(scatter(b, 5.5, 79, 3000).left)]);
  const rate = (deg: number) => { const th = deg * Math.PI / 180, i = pts.findIndex(p => p[1] < th); if (i < 1) return NaN; const [b0, a0] = pts[i - 1], [b1, a1] = pts[i], b = b0 + (th - a0) / (a1 - a0) * (b1 - b0); return b * (b1 - b0) / Math.abs(a1 - a0) / Math.sin(th); }; const k = 477 / rate(60); return (deg: number) => rate(deg) * k;
}
export function flu() { let best = Infinity, at = [3, 2]; for (let R = 2.5; R < 5; R += 0.05) for (let d = 1.6; d < 3; d += 0.05) { const o = outbreak(763, 3, R, d, 0, 13, 1), e = FLU.reduce((a, r, i) => a + (r - (o[i]?.[1] ?? 0)) ** 2, 0); if (e < best) { best = e; at = [R, d]; } } return { R: at[0], days: at[1], miss: Math.sqrt(best / FLU.length) }; }
export const rain = (mm: number) => { const d = mm / 1000; return new Flight({ ...WORLD.Earth }, { m: Math.PI / 6 * d ** 3 * 998, cda: 0, d, round: true }, { y: 100, medium: { rho: 1.2, mu: 1.82e-5 } }).finish().hitV; };
/** Let one planet go round the Sun and time the lap, in days. */
export function year(i: number) { const T = 2 * Math.PI * Math.sqrt((PLANETS[i][1] * 1.495978707e11) ** 3 / (6.6743e-11 * SUN)), n = new NBody([{ m: SUN, x: 0, y: 0, vx: 0, vy: 0 }, planet(i)]), h = T / 1500; let turned = 0, last = Math.atan2(n.b[1].y - n.b[0].y, n.b[1].x - n.b[0].x); while (turned < 2 * Math.PI) { n.step(h); const a = Math.atan2(n.b[1].y - n.b[0].y, n.b[1].x - n.b[0].x); let d = a - last; if (d < -Math.PI) d += 2 * Math.PI; turned += d; last = a; if (turned >= 2 * Math.PI) return (n.t - h * (turned - 2 * Math.PI) / d) / 86400; } return n.t / 86400; }

export const PROOFS: Record<string, () => Proof> = {
  gold: () => { const f = gold(); return { id: 'gold', world: 'space', say: 'Bouncing off gold, 1913', xs: GOLD.map(g => g[0]), ys: GOLD.map(g => g[1]), line: Array.from({ length: 80 }, (_, i) => 15 + i * 135 / 79).map(a => [a, f(a)] as [number, number]).filter(p => isFinite(p[1])), logy: true, lo: '15°', hi: '150°', caption: 'flashes at each angle', tint: 2, off: '' }; },
  flu: () => { const q = flu(), o = outbreak(763, 3, q.R, q.days, 0, 13, 0.25); return { id: 'flu', world: 'Earth', say: 'Flu in a boarding school, 1978', xs: FLU.map((_, i) => i), ys: FLU, line: o.map(p => [p[0], p[1]]), lo: 'day 1', hi: 'day 14', caption: 'boys in bed', tint: 0, off: `${Math.round(q.miss)} boys` }; },
  rain: () => ({ id: 'rain', world: 'Earth', say: 'Falling raindrops, 1949', xs: RAIN.map(r => r[0]), ys: RAIN.map(r => r[1]), line: Array.from({ length: 40 }, (_, i) => 0.2 + i * 1.8 / 39).map(d => [d, rain(d)]), y0: true, lo: '0.2 mm drop', hi: '2 mm drop', caption: 'falling speed', tint: 1, off: '' } as Proof),
  years: () => { const a = PLANETS.map(p => p[1]); return { id: 'years', world: 'Moon', say: 'The year on eight planets', xs: a, ys: YEARS, line: PLANETS.map((_, i) => [a[i], year(i)]), logx: true, logy: true, lo: 'Mercury', hi: 'Neptune', caption: 'length of the year', tint: 3, off: '' }; },
};
