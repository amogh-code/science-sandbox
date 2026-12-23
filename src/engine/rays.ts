/** Refractive index against wavelength in µm (Sellmeier fits). */
const S: Record<string, [number, number][]> = {
  glass: [[1.03961212, 0.00600069867], [0.231792344, 0.0200179144], [1.01046945, 103.560653]],
  'flint glass': [[1.73759695, 0.013188707], [0.313747346, 0.0623068142], [1.89878101, 155.23629]],
  water: [[0.5684027565, 0.005101829712], [0.1726177391, 0.01821153936], [0.02086189578, 0.02620722293], [0.1130748688, 10.69792721]],
  diamond: [[0.3306, 0.030625], [4.3356, 0.011236]],
};
export function index(mat: string, um: number) { if (mat === 'air') return 1.0003; const s = S[mat] ?? S.glass, l2 = um * um; return Math.sqrt(1 + s.reduce((a, [b, c]) => a + b * l2 / (l2 - c), 0)); }

/** Colour of light at a wavelength in nm, as linear RGB (Wyman, Sloan and Shirley 2013). */
export function light(nm: number): [number, number, number] {
  const g = (m: number, a: number, b: number) => { const t = (nm - m) * (nm < m ? a : b); return Math.exp(-0.5 * t * t); };
  const x = 0.362 * g(442, 0.0624, 0.0374) + 1.056 * g(599.8, 0.0264, 0.0323) - 0.065 * g(501.1, 0.049, 0.0382), y = 0.821 * g(568.8, 0.0213, 0.0247) + 0.286 * g(530.9, 0.0613, 0.0322), z = 1.217 * g(437, 0.0845, 0.0278) + 0.681 * g(459, 0.0385, 0.0725);
  const c = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z].map(v => Math.max(0, v)); const top = Math.max(...c, 1e-6); return c.map(v => v / top * Math.min(1, 0.35 + 1.1 * (x + y + z))) as [number, number, number];
}

export type Edge = { a: [number, number]; b: [number, number] } | { c: [number, number]; r: number; from: number; to: number };
export interface Glass { edges: Edge[]; mat: string }
export interface Path { pts: number[]; nm: number; out: number }

/** Follow one ray through glass. Snell's law at each face, mirror when it cannot get out. */
export function trace(x: number, y: number, ang: number, nm: number, g: Glass[], o: { bounce?: number; reach?: number; keep?: (hit: number) => 'in' | 'mirror' } = {}): Path {
  const pts = [x, y]; let dx = Math.cos(ang), dy = Math.sin(ang), inside: Glass | null = null; const reach = o.reach ?? 10;
  for (let hit = 0; hit < (o.bounce ?? 8); hit++) {
    let best = Infinity, nx = 0, ny = 0, on: Glass | null = null;
    for (const q of g) for (const e of q.edges) {
      if ('a' in e) { const ex = e.b[0] - e.a[0], ey = e.b[1] - e.a[1], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-12) continue; const t = ((e.a[0] - x) * ey - (e.a[1] - y) * ex) / det, s = ((e.a[0] - x) * dy - (e.a[1] - y) * dx) / det; if (t > 1e-9 && t < best && s >= 0 && s <= 1) { best = t; const l = Math.hypot(ex, ey); nx = ey / l; ny = -ex / l; on = q; } }
      else { const fx = x - e.c[0], fy = y - e.c[1], b = fx * dx + fy * dy, c = fx * fx + fy * fy - e.r * e.r, d = b * b - c; if (d < 0) continue; for (const t of [-b - Math.sqrt(d), -b + Math.sqrt(d)]) { if (t < 1e-9 || t >= best) continue; const px = x + t * dx - e.c[0], py = y + t * dy - e.c[1]; let a = Math.atan2(py, px); while (a < e.from) a += 2 * Math.PI; if (a > e.to) continue; best = t; nx = px / e.r; ny = py / e.r; on = q; } }
    }
    if (!on) break; x += best * dx; y += best * dy; pts.push(x, y); let cos = dx * nx + dy * ny; if (cos > 0) { nx = -nx; ny = -ny; } else cos = -cos;
    const n = index(on.mat, nm / 1000), r = inside ? n : 1 / n, s2 = r * r * (1 - cos * cos), forced = o.keep?.(hit);
    if (s2 > 1 || forced === 'mirror') { dx += 2 * cos * nx; dy += 2 * cos * ny; } else { const k = r * cos - Math.sqrt(1 - s2); dx = r * dx + k * nx; dy = r * dy + k * ny; inside = inside ? null : on; }
  }
  pts.push(x + dx * reach, y + dy * reach); return { pts, nm, out: Math.atan2(dy, dx) };
}
