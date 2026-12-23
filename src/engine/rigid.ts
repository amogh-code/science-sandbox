/** Solid bodies in two dimensions: boxes, balls, a floor, and rods that hold them. */
export interface Solid { x: number; y: number; a: number; vx: number; vy: number; w: number; im: number; iI: number; m: number; r: number; v: number[]; mu: number; e: number; rad: number; tag?: string; tint?: number; asleep?: boolean; /** Where it was when this step began. */ px?: number; py?: number; pa?: number }
interface Contact { A: Solid; B: Solid; nx: number; ny: number; px: number; py: number; sep: number; pn: number; pt: number; ra: number[]; rb: number[]; mn: number; mt: number; vn: number; key: number }
export interface Rod { A: Solid; ax: number; ay: number; B?: Solid; bx: number; by: number; len: number; rope?: boolean; p: number }

export const box = (x: number, y: number, w: number, h: number, m: number, a = 0, mu = 0.5, e = 0.1): Solid => ({ x, y, a, vx: 0, vy: 0, w: 0, m, im: m ? 1 / m : 0, iI: m ? 12 / (m * (w * w + h * h)) : 0, r: 0, v: [-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2], mu, e, rad: Math.hypot(w, h) / 2 });
export const disc = (x: number, y: number, r: number, m: number, mu = 0.5, e = 0.3, shape = 0.4): Solid => ({ x, y, a: 0, vx: 0, vy: 0, w: 0, m, im: m ? 1 / m : 0, iI: m ? 1 / (shape * m * r * r) : 0, r, v: [], mu, e, rad: r });

export class Rigid {
  solids: Solid[] = []; rods: Rod[] = []; t = 0; g = 9.81; sub = 8; private old = new Map<number, Contact>(); hits: { x: number; y: number; v: number }[] = [];
  add(...s: Solid[]) { this.solids.push(...s); return s[0]; }
  private verts(s: Solid) { const c = Math.cos(s.a), n = Math.sin(s.a), o: number[] = []; for (let i = 0; i < s.v.length; i += 2) o.push(s.x + c * s.v[i] - n * s.v[i + 1], s.y + n * s.v[i] + c * s.v[i + 1]); return o; }
  private touch(A: Solid, B: Solid, out: Contact[], key: number, slop: number) {
    const put = (nx: number, ny: number, px: number, py: number, sep: number, k: number) => out.push({ A, B, nx, ny, px, py, sep, pn: 0, pt: 0, ra: [], rb: [], mn: 0, mt: 0, vn: 0, key: key * 8 + k });
    if (A.r && B.r) { const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-9, s = d - A.r - B.r; if (s < slop) put(dx / d, dy / d, A.x + dx / d * A.r, A.y + dy / d * A.r, s, 0); return; }
    if (A.r || B.r) {
      const P = A.r ? B : A, c = A.r ? A : B, v = this.verts(P), n = v.length / 2; let best = -Infinity, bi = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = v[j * 2] - v[i * 2], ey = v[j * 2 + 1] - v[i * 2 + 1], l = Math.hypot(ex, ey), s = ((c.x - v[i * 2]) * ey - (c.y - v[i * 2 + 1]) * ex) / l; if (s > best) { best = s; bi = i; } }
      if (best > c.r + slop) return; const j = (bi + 1) % n, ax = v[bi * 2], ay = v[bi * 2 + 1], ex = v[j * 2] - ax, ey = v[j * 2 + 1] - ay, t = Math.max(0, Math.min(1, ((c.x - ax) * ex + (c.y - ay) * ey) / (ex * ex + ey * ey))); let qx = ax + t * ex, qy = ay + t * ey, nx = c.x - qx, ny = c.y - qy, d = Math.hypot(nx, ny);
      if (best < 0) { const l = Math.hypot(ex, ey); nx = ey / l; ny = -ex / l; d = best; } else { if (d > c.r + slop) return; nx /= d || 1; ny /= d || 1; } const s = d - c.r; if (P === A) put(nx, ny, qx, qy, s, 0); else put(-nx, -ny, qx, qy, s, 0); return;
    }
    const va = this.verts(A), vb = this.verts(B); const face = (p: number[], q: number[]) => { let s = -Infinity, k = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, ex = p[j] - p[i], ey = p[j + 1] - p[i + 1], l = Math.hypot(ex, ey), nx = ey / l, ny = -ex / l; let lo = Infinity; for (let z = 0; z < q.length; z += 2) lo = Math.min(lo, (q[z] - p[i]) * nx + (q[z + 1] - p[i + 1]) * ny); if (lo > s) { s = lo; k = i; } } return [s, k]; };
    const [sa, ia] = face(va, vb), [sb, ib] = face(vb, va); if (sa > slop || sb > slop) return; const flip = sb > sa + 1e-4 * A.rad, p = flip ? vb : va, q = flip ? va : vb, i = flip ? ib : ia, j = (i + 2) % p.length;
    const l = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]), tx = (p[j] - p[i]) / l, ty = (p[j + 1] - p[i + 1]) / l, nx = ty, ny = -tx; let lo = Infinity, k = 0; for (let z = 0; z < q.length; z += 2) { const y = (z + 2) % q.length, ex = q[y] - q[z], ey = q[y + 1] - q[z + 1], d = (ey * nx - ex * ny) / Math.hypot(ex, ey); if (d < lo) { lo = d; k = z; } }
    const e = (k + 2) % q.length; let a = [q[k], q[k + 1]], b = [q[e], q[e + 1]]; const clip = (s: number, off: number) => { const da = s * (a[0] * tx + a[1] * ty) - off, db = s * (b[0] * tx + b[1] * ty) - off; if (da > 0 && db > 0) return false; if (da > 0) a = [a[0] + (b[0] - a[0]) * da / (da - db), a[1] + (b[1] - a[1]) * da / (da - db)]; else if (db > 0) b = [b[0] + (a[0] - b[0]) * db / (db - da), b[1] + (a[1] - b[1]) * db / (db - da)]; return true; };
    if (!clip(-1, -(p[i] * tx + p[i + 1] * ty)) || !clip(1, p[j] * tx + p[j + 1] * ty)) return;
    [a, b].forEach((c, z) => { const s = (c[0] - p[i]) * nx + (c[1] - p[i + 1]) * ny; if (s < slop) put(flip ? -nx : nx, flip ? -ny : ny, c[0] - nx * s / 2, c[1] - ny * s / 2, s, (flip ? 4 : 0) + z); });
  }
  step(dt: number) {
    const S = this.solids, cs: Contact[] = []; this.hits = []; const size = S.reduce((a, s) => s.im ? Math.min(a, s.rad) : a, Infinity), slop = 0.02 * size;
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const A = S[i], B = S[j]; if (!A.im && !B.im) continue; if (A.im && B.im && Math.hypot(A.x - B.x, A.y - B.y) > A.rad + B.rad + slop) continue; this.touch(A, B, cs, i * 512 + j, slop + 0.5 * dt * (Math.hypot(A.vx - B.vx, A.vy - B.vy))); }
    for (const c of cs) { const { A, B, nx, ny } = c; c.ra = [c.px - A.x, c.py - A.y]; c.rb = [c.px - B.x, c.py - B.y]; const an = c.ra[0] * ny - c.ra[1] * nx, bn = c.rb[0] * ny - c.rb[1] * nx, at = -c.ra[0] * nx - c.ra[1] * ny, bt = -c.rb[0] * nx - c.rb[1] * ny; c.mn = 1 / (A.im + B.im + A.iI * an * an + B.iI * bn * bn); c.mt = 1 / (A.im + B.im + A.iI * at * at + B.iI * bt * bt); c.vn = this.rel(c)[0]; const o = this.old.get(c.key); if (o) { c.pn = o.pn; c.pt = o.pt; } }
    const h = dt / this.sub; for (const s of S) { s.px = s.x; s.py = s.y; s.pa = s.a; }
    for (let k = 0; k < this.sub; k++) {
      for (const s of S) if (s.im) s.vy -= this.g * h; for (const c of cs) this.push(c, c.pn, c.pt); for (const r of this.rods) this.pull(r, h, true, r.p);
      for (let it = 0; it < 3; it++) { for (const r of this.rods) this.pull(r, h, true); this.solve(cs, h, true); } for (const s of S) if (s.im) { s.x += s.vx * h; s.y += s.vy * h; s.a += s.w * h; } for (const r of this.rods) this.pull(r, h, false); this.solve(cs, h, false);
    }
    for (const c of cs) if (c.vn < -0.25 * Math.sqrt(this.g * size) && c.pn > 0) { const e = Math.max(c.A.e, c.B.e), [vn] = this.rel(c), p = Math.max(0, -c.mn * (vn + e * c.vn)); this.push(c, p, 0); this.hits.push({ x: c.px, y: c.py, v: -c.vn }); }
    this.old = new Map(cs.map(c => [c.key, c])); this.t += dt;
  }
  private rel(c: Contact) { const { A, B, ra, rb, nx, ny } = c, dx = B.vx - B.w * rb[1] - A.vx + A.w * ra[1], dy = B.vy + B.w * rb[0] - A.vy - A.w * ra[0]; return [dx * nx + dy * ny, -dx * ny + dy * nx]; }
  private push(c: Contact, pn: number, pt: number) { const { A, B, ra, rb } = c, x = pn * c.nx - pt * c.ny, y = pn * c.ny + pt * c.nx; A.vx -= A.im * x; A.vy -= A.im * y; A.w -= A.iI * (ra[0] * y - ra[1] * x); B.vx += B.im * x; B.vy += B.im * y; B.w += B.iI * (rb[0] * y - rb[1] * x); }
  /** One pass over every contact. Written out flat: this is where the time goes. */
  private solve(cs: Contact[], h: number, bias: boolean) {
    const zeta = 10, om = 2 * Math.PI * Math.min(30, 0.25 / h), a1 = 2 * zeta + h * om, a2 = h * om * a1, a3 = 1 / (1 + a2), rate = om / a1, soft = a2 * a3;
    for (const c of cs) {
      const { A, B, nx, ny } = c, ax = c.ra[0], ay = c.ra[1], bx = c.rb[0], by = c.rb[1], da = A.a - A.pa!, db = B.a - B.pa!, sep = c.sep + ((B.x - B.px!) - db * by - (A.x - A.px!) + da * ay) * nx + ((B.y - B.py!) + db * bx - (A.y - A.py!) - da * ax) * ny; let b = 0, m = 1, i = 0; if (sep > 0) b = sep / h; else if (bias) { b = Math.max(rate * (sep + 0.004 * B.rad), -4); m = soft; i = a3; }
      const vn = (B.vx - B.w * by - A.vx + A.w * ay) * nx + (B.vy + B.w * bx - A.vy - A.w * ax) * ny, pn = Math.max(0, c.pn - c.mn * m * (vn + b) - i * c.pn), d = pn - c.pn; c.pn = pn; let x = d * nx, y = d * ny; A.vx -= A.im * x; A.vy -= A.im * y; A.w -= A.iI * (ax * y - ay * x); B.vx += B.im * x; B.vy += B.im * y; B.w += B.iI * (bx * y - by * x);
      const vt = (B.vy + B.w * bx - A.vy - A.w * ax) * nx - (B.vx - B.w * by - A.vx + A.w * ay) * ny, lim = Math.sqrt(A.mu * B.mu) * pn, pt = Math.max(-lim, Math.min(lim, c.pt - c.mt * vt)), e = pt - c.pt; c.pt = pt; x = -e * ny; y = e * nx; A.vx -= A.im * x; A.vy -= A.im * y; A.w -= A.iI * (ax * y - ay * x); B.vx += B.im * x; B.vy += B.im * y; B.w += B.iI * (bx * y - by * x);
    }
  }
  private pull(r: Rod, h: number, bias: boolean, warm?: number) {
    const { A, B } = r, ca = Math.cos(A.a), sa = Math.sin(A.a), ax = ca * r.ax - sa * r.ay, ay = sa * r.ax + ca * r.ay, bx = B ? Math.cos(B.a) * r.bx - Math.sin(B.a) * r.by : 0, by = B ? Math.sin(B.a) * r.bx + Math.cos(B.a) * r.by : 0, dx = (B ? B.x + bx : r.bx) - A.x - ax, dy = (B ? B.y + by : r.by) - A.y - ay, L = Math.hypot(dx, dy) || 1e-9, nx = dx / L, ny = dy / L, C = L - r.len;
    const hit = (p: number) => { A.vx -= A.im * p * nx; A.vy -= A.im * p * ny; A.w -= A.iI * p * (ax * ny - ay * nx); if (B) { B.vx += B.im * p * nx; B.vy += B.im * p * ny; B.w += B.iI * p * (bx * ny - by * nx); } }; if (warm !== undefined) return hit(warm);
    const v = ((B ? B.vx - B.w * by : 0) - A.vx + A.w * ay) * nx + ((B ? B.vy + B.w * bx : 0) - A.vy - A.w * ax) * ny, an = ax * ny - ay * nx, bn = bx * ny - by * nx, m = 1 / (A.im + (B?.im ?? 0) + A.iI * an * an + (B?.iI ?? 0) * bn * bn); let p = -m * (v + (r.rope && C < 0 ? C / h : bias ? 0.2 * C / h : 0)); if (r.rope) { const q = Math.min(0, r.p + p); p = q - r.p; } r.p += p; hit(p);
  }
}
