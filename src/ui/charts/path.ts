export interface XY { x: number; y: number }

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * Smooth path through points with monotone cubic interpolation (Fritsch-Carlson):
 * it never overshoots, so a 0 stays on the floor and a 100 never pokes above the grid.
 */
export function smoothPath(pts: XY[]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${r(pts[0].x)} ${r(pts[0].y)}`;
  if (n === 2) return `M${r(pts[0].x)} ${r(pts[0].y)}L${r(pts[1].x)} ${r(pts[1].y)}`;
  const dx: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x || 1e-6);
    m.push((pts[i + 1].y - pts[i].y) / dx[i]);
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${r(pts[0].x)} ${r(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${r(pts[i].x + h)} ${r(pts[i].y + t[i] * h)} ${r(pts[i + 1].x - h)} ${r(pts[i + 1].y - t[i + 1] * h)} ${r(pts[i + 1].x)} ${r(pts[i + 1].y)}`;
  }
  return d;
}

/** Split into runs of consecutive non-null values so gaps stay gaps. */
export function runs<T extends { y: number | null }>(pts: T[]): (T & { y: number })[][] {
  const out: (T & { y: number })[][] = [];
  let cur: (T & { y: number })[] = [];
  for (const p of pts) {
    if (p.y === null || !Number.isFinite(p.y)) { if (cur.length) out.push(cur); cur = []; } else cur.push(p as T & { y: number });
  }
  if (cur.length) out.push(cur);
  return out;
}
