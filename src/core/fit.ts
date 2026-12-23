/** Look at trials and say what the rule is. */
export type Law = { kind: 'none' } | { kind: 'power'; p: number; k: number } | { kind: 'peak'; x: number; y: number } | { kind: 'dip'; x: number; y: number } | { kind: 'line'; a: number; b: number } | { kind: 'up' | 'down' };
const NICE = [-4, -3, -2, -1.5, -1, -2 / 3, -0.5, -1 / 3, 1 / 3, 0.5, 2 / 3, 1, 1.5, 2, 3, 4];
export function law(xs: number[], ys: number[]): Law {
  const p = xs.map((x, i) => [x, ys[i]]).filter(q => isFinite(q[1])); if (p.length < 4) return { kind: 'none' }; const Y = p.map(q => q[1]), hi = Math.max(...Y), lo = Math.min(...Y), mid = (Math.abs(hi) + Math.abs(lo)) / 2; if (hi - lo <= 0.004 * mid || hi === lo) return { kind: 'none' };
  const iMax = Y.indexOf(hi), iMin = Y.indexOf(lo), n = p.length, span = hi - lo;
  if (iMax > 0 && iMax < n - 1 && hi - Y[0] > 0.06 * span && hi - Y[n - 1] > 0.06 * span) { const [a, b, c] = [iMax - 1, iMax, iMax + 1].map(i => p[i]), d = (a[0] - b[0]) * (a[0] - c[0]) * (b[0] - c[0]), A = (c[0] * (b[1] - a[1]) + b[0] * (a[1] - c[1]) + a[0] * (c[1] - b[1])) / d, B = (c[0] ** 2 * (a[1] - b[1]) + b[0] ** 2 * (c[1] - a[1]) + a[0] ** 2 * (b[1] - c[1])) / d; return { kind: 'peak', x: A ? -B / (2 * A) : b[0], y: hi }; }
  if (iMin > 0 && iMin < n - 1 && Y[0] - lo > 0.06 * span && Y[n - 1] - lo > 0.06 * span) return { kind: 'dip', x: p[iMin][0], y: lo };
  if (p.every(q => q[0] > 0 && q[1] > 0)) { const X = p.map(q => Math.log(q[0])), Z = Y.map(Math.log), mx = X.reduce((a, b) => a + b) / n, mz = Z.reduce((a, b) => a + b) / n; let sxz = 0, sxx = 0, szz = 0; for (let i = 0; i < n; i++) { sxz += (X[i] - mx) * (Z[i] - mz); sxx += (X[i] - mx) ** 2; szz += (Z[i] - mz) ** 2; } const e = sxz / sxx, worst = Math.max(...X.map((x, i) => Math.abs(Z[i] - mz - e * (x - mx)))); if (worst < 0.012 && Math.abs(e) > 0.02) { const near = NICE.find(q => Math.abs(q - e) < 0.012); return { kind: 'power', p: near ?? e, k: Math.exp(mz - e * mx) }; } }
  { const mx = p.reduce((a, q) => a + q[0], 0) / n, my = Y.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; for (const q of p) { sxy += (q[0] - mx) * (q[1] - my); sxx += (q[0] - mx) ** 2; } const b = sxy / sxx, a = my - b * mx; if (Math.max(...p.map(q => Math.abs(q[1] - a - b * q[0]))) < 0.01 * span) return { kind: 'line', a, b }; }
  return { kind: Y[n - 1] > Y[0] ? 'up' : 'down' };
}
