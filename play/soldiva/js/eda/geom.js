// Every copper shape is a convex core (point, segment, or polygon) swept by a radius, so one distance routine serves all.
export function ptSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l > 0 ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
export function segSeg(a, b, c, d) {
  const o1 = cross(a[0], a[1], b[0], b[1], c[0], c[1]), o2 = cross(a[0], a[1], b[0], b[1], d[0], d[1]), o3 = cross(c[0], c[1], d[0], d[1], a[0], a[1]), o4 = cross(c[0], c[1], d[0], d[1], b[0], b[1]);
  if (((o1 > 0) !== (o2 > 0)) && ((o3 > 0) !== (o4 > 0)) && o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0) return 0;
  return Math.min(ptSeg(a[0], a[1], c[0], c[1], d[0], d[1]), ptSeg(b[0], b[1], c[0], c[1], d[0], d[1]), ptSeg(c[0], c[1], a[0], a[1], b[0], b[1]), ptSeg(d[0], d[1], a[0], a[1], b[0], b[1]));
}
export function inPoly(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
/** Signed-ish distance from a point to a shape edge: negative inside. */
export function ptShape(x, y, s) {
  const c = s.c; if (c.length === 1) return Math.hypot(x - c[0][0], y - c[0][1]) - s.r; if (c.length === 2) return ptSeg(x, y, c[0][0], c[0][1], c[1][0], c[1][1]) - s.r;
  let d = Infinity; for (let i = 0, j = c.length - 1; i < c.length; j = i++) d = Math.min(d, ptSeg(x, y, c[j][0], c[j][1], c[i][0], c[i][1])); return (inPoly(x, y, c) ? -d : d) - s.r;
}
export function shapeDist(A, B) {
  const a = A.c, b = B.c; let d = Infinity;
  if (a.length > 2 && inPoly(b[0][0], b[0][1], a)) return -A.r - B.r; if (b.length > 2 && inPoly(a[0][0], a[0][1], b)) return -A.r - B.r;
  const na = a.length === 1 ? 1 : a.length === 2 ? 1 : a.length, nb = b.length === 1 ? 1 : b.length === 2 ? 1 : b.length;
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) d = Math.min(d, segSeg(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])); return d - A.r - B.r;
}
export function bbox(s) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of s.c) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - s.r, y0 - s.r, x1 + s.r, y1 + s.r]; }
export const rrRadius = (w, h) => Math.min(0.25, Math.min(w, h) * 0.25);
export function padShape(p) {
  const a = p.a * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), T = (x, y) => [p.x + x * cs - y * sn, p.y + x * sn + y * cs];
  if (p.s === 'round') { const r = Math.min(p.w, p.h) / 2, ex = p.w / 2 - r, ey = p.h / 2 - r; return { c: ex + ey < 1e-6 ? [[p.x, p.y]] : [T(-ex, -ey), T(ex, ey)], r }; }
  const r = p.s === 'rr' ? rrRadius(p.w, p.h) : 0, x = p.w / 2 - r, y = p.h / 2 - r; return { c: [T(-x, -y), T(x, -y), T(x, y), T(-x, y)], r };
}
export const trackShape = t => ({ c: [[t.x1, t.y1], [t.x2, t.y2]], r: t.w / 2 });
export const viaShape = v => ({ c: [[v.x, v.y]], r: v.d / 2 });
/** Board outline as a polygon: rounded rectangle centered on the origin, or a supplied polygon. */
export function outline(b, inset = 0) {
  if (b.poly) return b.poly; const w = b.w / 2 - inset, h = b.h / 2 - inset, r = Math.max(0.01, (b.r || 0) - inset), o = [];
  for (const [cx, cy, a0] of [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i * 11.25) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o;
}
export class Hash {
  constructor(cell = 2) { this.s = cell; this.m = new Map(); }
  add(item, bb) { item.bb = bb; for (let i = Math.floor(bb[0] / this.s); i <= Math.floor(bb[2] / this.s); i++) for (let j = Math.floor(bb[1] / this.s); j <= Math.floor(bb[3] / this.s); j++) { const k = i * 4099 + j; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(item); } }
  near(bb, pad = 0) { const out = new Set(); for (let i = Math.floor((bb[0] - pad) / this.s); i <= Math.floor((bb[2] + pad) / this.s); i++) for (let j = Math.floor((bb[1] - pad) / this.s); j <= Math.floor((bb[3] + pad) / this.s); j++) { const l = this.m.get(i * 4099 + j); if (l) for (const it of l) if (it.bb[0] <= bb[2] + pad && it.bb[2] >= bb[0] - pad && it.bb[1] <= bb[3] + pad && it.bb[3] >= bb[1] - pad) out.add(it); } return out; }
}
export class DSU { constructor(n) { this.p = Int32Array.from({ length: n }, (_, i) => i); } find(a) { const p = this.p; while (p[a] !== a) { p[a] = p[p[a]]; a = p[a]; } return a; } join(a, b) { a = this.find(a); b = this.find(b); if (a !== b) this.p[a] = b; return a !== b; } }
