import { expect, test } from 'vitest';
import { Flow } from '../src/engine/lbm';

const off = (a: number, b: number) => Math.abs(a / b - 1);
test('wind behind a post beats at the measured rate (Williamson 1989)', () => { const D = 16, U = 0.08, Re = 100, n = 300, m = 200, f = new Flow(n, m, U, U * D / Re, (x, y) => (x - 70) ** 2 + (y - 100.3) ** 2 < (D / 2) ** 2), p: number[] = []; for (let i = 0; i < 14000; i++) { f.step(); if (i > 7000) p.push(f.uy[100 * n + 130]); } const z: number[] = []; for (let i = 1; i < p.length; i++) if (p[i - 1] < 0 && p[i] >= 0) z.push(i); const T = (z.at(-1)! - z[0]) / (z.length - 1), St = D / (U * T); console.log('strouhal', St); expect(off(St, 0.164)).toBeLessThan(0.1); });
