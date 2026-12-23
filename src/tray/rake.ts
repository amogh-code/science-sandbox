import type { Sand } from './sand';
/** The wooden rake that clears the tray, drawn with its left edge at x. */
export function wood(c: CanvasRenderingContext2D, x: number, h: number, wide = 44) {
  const k = wide / 44; c.save(); c.shadowColor = 'rgba(22,12,2,.5)'; c.shadowBlur = 22 * k; c.shadowOffsetX = 18 * k; c.shadowOffsetY = 14 * k;
  const g = c.createLinearGradient(x, 0, x + wide, 0); g.addColorStop(0, '#c08a52'); g.addColorStop(0.5, '#9a6634'); g.addColorStop(1, '#6d4320'); c.fillStyle = g; c.beginPath(); c.roundRect(x, -30, wide, h + 60, 8 * k); c.fill();
  c.shadowBlur = 5 * k; c.shadowOffsetX = 5 * k; const n = Math.round(h / (26 * k)) | 1; for (let i = 0; i < n; i++) { c.beginPath(); c.roundRect(x - 20 * k, h * (i + 0.5) / n - 4 * k, 26 * k, 8 * k, 4 * k); c.fill(); }
  c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(60,30,8,.35)'; c.lineWidth = 1.2; for (let i = 0; i < 4; i++) { c.beginPath(); for (let y = -20; y < h + 20; y += 20) c.lineTo(x + (9 + i * 9) * k + Math.sin(y * 0.013 + i * 2) * 3, y); c.stroke(); } c.restore();
}
/** Clear the sand from x0 to x1 and leave the teeth marks. */
export function comb(sand: Sand, x0: number, x1: number, deep: number, k = 1) {
  sand.rub(Math.max(0, x0 - 40 * k), Math.max(0, x1)); const n = Math.max(4, Math.round(sand.h / (72 * k))); for (let i = 0; i < n && x1 > x0; i++) { const y = sand.h * (i + 0.5) / n; for (const d of [-22, 0, 22]) sand.stroke(x0, y + d * k, x1, y + d * k, 4 * k, deep * k); } sand.sweep = x1;
}
