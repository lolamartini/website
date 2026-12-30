// Copper pour: samples the exact clearance field, drops slivers and unconnected islands, then traces smooth contours.
import { boardPads, DEFAULT_RULES } from '../core/model.js';
import { padShape, ptShape, bbox, ptSeg, inPoly, outline, trackShape, viaShape } from './geom.js';
const INF = 1e9;
export function fillZones(b, { g = 0.1 } = {}) {
  const R = { ...DEFAULT_RULES, ...b.rules }, W = Math.round(b.w / g) + 3, H = Math.round(b.h / g) + 3, x0 = -b.w / 2 - g, y0 = -b.h / 2 - g, N = W * H, out = [], pads = boardPads(b), o = outline(b);
  const edge = new Float32Array(N); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + i * g, y = y0 + j * g; let d = INF; for (let q = 0, p = o.length - 1; q < o.length; p = q++) d = Math.min(d, ptSeg(x, y, o[p][0], o[p][1], o[q][0], o[q][1])); edge[j * W + i] = (inPoly(x, y, o) ? d : -d) - R.edge; }
  const zones = b.zones || []; const prio = zones.map((z, i) => ({ z, i })).sort((a, c) => (a.z.pour ? 1 : 0) - (c.z.pour ? 1 : 0)); const done = [];
  for (const { z, i: zi } of prio) {
    const f = Float32Array.from(edge), poly = z.poly || o;
    if (z.poly) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (f[k] < -0.5) continue; const x = x0 + i * g, y = y0 + j * g; let d = INF; for (let q = 0, p = poly.length - 1; q < poly.length; p = q++) d = Math.min(d, ptSeg(x, y, poly[p][0], poly[p][1], poly[q][0], poly[q][1])); f[k] = Math.min(f[k], inPoly(x, y, poly) ? d : -d); }
    const cut = (s, clr) => { const bb = bbox(s), m = clr + 0.45, i0 = Math.max(0, Math.floor((bb[0] - m - x0) / g)), i1 = Math.min(W - 1, Math.ceil((bb[2] + m - x0) / g)), j0 = Math.max(0, Math.floor((bb[1] - m - y0) / g)), j1 = Math.min(H - 1, Math.ceil((bb[3] + m - y0) / g)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i, d = ptShape(x0 + i * g, y0 + j * g, s) - clr; if (d < f[k]) f[k] = d; } };
    const clr = Math.max(R.clear, z.clear || 0.18), inner = z.layer.startsWith('In'), own = [], spokes = [];
    for (const p of pads) {
      if (inner && !p.d) continue; if (!inner && p.layer !== '*' && p.layer !== z.layer) continue; const s = padShape(p); if (p.np) { cut(s, R.hole); continue; } if (p.net !== z.net) { cut(s, clr); continue; }
      own.push(s); const big = p.w * p.h > 3 || z.solid; if (!big) { cut(s, 0.2); spokes.push(p); }
    }
    for (const t of b.tracks) if (t.layer === z.layer) { if (t.net === z.net) own.push(trackShape(t)); else cut(trackShape(t), clr); }
    for (const v of b.vias) if (v.net === z.net) own.push(viaShape(v)); else cut(viaShape(v), clr);
    for (const d of done) if (d.layer === z.layer && d.net !== z.net) for (let k = 0; k < N; k++) { const v = -d.f[k] - clr; if (v < f[k]) f[k] = v; }
    // Thermal spokes: four bridges that keep small pads solderable.
    for (const p of spokes) { const a = p.a * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a); for (const [ux, uy, l] of [[1, 0, p.w / 2], [-1, 0, p.w / 2], [0, 1, p.h / 2], [0, -1, p.h / 2]]) { const e = l + 0.32, dx = ux * cs - uy * sn, dy = ux * sn + uy * cs, /* a bridge lying between two grid lines would be thinner than the opening below keeps, so it moves onto the nearest one */ px = Math.abs(dx) < 1e-6 ? x0 + Math.round((p.x - x0) / g) * g : p.x, py = Math.abs(dy) < 1e-6 ? y0 + Math.round((p.y - y0) / g) * g : p.y, s = { c: [[px, py], [px + dx * e, py + dy * e]], r: 0 }, bb = bbox(s); for (let j = Math.max(0, Math.floor((bb[1] - 0.2 - y0) / g)); j <= Math.min(H - 1, Math.ceil((bb[3] + 0.2 - y0) / g)); j++) for (let i = Math.max(0, Math.floor((bb[0] - 0.2 - x0) / g)); i <= Math.min(W - 1, Math.ceil((bb[2] + 0.2 - x0) / g)); i++) { const k = j * W + i, d = 0.125 - ptShape(x0 + i * g, y0 + j * g, s); if (d > f[k]) { // never bridge into foreign copper
            if (edge[k] > 0 && d > 0 && foreignClear(b, pads, z, x0 + i * g, y0 + j * g, clr) > d) f[k] = d; } } } }
    // Opening: keep only copper at least minW wide, then grow it back to its exact edge.
    const half = 0.1, E = new Float32Array(N); for (let k = 0; k < N; k++) E[k] = f[k] >= half ? 0 : INF; edt(E, W, H);
    for (let k = 0; k < N; k++) { const d = half + 0.6 * g - Math.sqrt(E[k]) * g; if (d < f[k]) f[k] = d; }
    const lab = new Int32Array(N), st = []; let n = 0; const keep = [false];
    for (let k0 = 0; k0 < N; k0++) if (f[k0] > 0 && !lab[k0]) { lab[k0] = ++n; keep.push(false); st.push(k0); while (st.length) { const k = st.pop(), i = k % W; for (const q of [k - 1, k + 1, k - W, k + W]) if (q >= 0 && q < N && Math.abs(q % W - i) < 2 && f[q] > 0 && !lab[q]) { lab[q] = n; st.push(q); } } }
    for (const s of own) { const bb = bbox(s); for (let j = Math.max(0, Math.floor((bb[1] - g - y0) / g)); j <= Math.min(H - 1, Math.ceil((bb[3] + g - y0) / g)); j++) for (let i = Math.max(0, Math.floor((bb[0] - g - x0) / g)); i <= Math.min(W - 1, Math.ceil((bb[2] + g - x0) / g)); i++) { const k = j * W + i; if (lab[k] && ptShape(x0 + i * g, y0 + j * g, s) < 0) keep[lab[k]] = true; } }
    let area = 0; for (let k = 0; k < N; k++) { if (lab[k] && !keep[lab[k]]) f[k] = -g; if (f[k] > 0) area += g * g; }
    done.push({ layer: z.layer, net: z.net, f }); out[zi] = { net: z.net, layer: z.layer, loops: contours(f, W, H, x0, y0, g), area, grid: { f, lab, W, H, x0, y0, g } };
  } return out;
}
function foreignClear(b, pads, z, x, y, clr) { let d = INF; for (const p of pads) if (p.net !== z.net && (p.layer === '*' || p.layer === z.layer) && Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4) d = Math.min(d, ptShape(x, y, padShape(p)) - clr); for (const t of b.tracks) if (t.net !== z.net && t.layer === z.layer) d = Math.min(d, ptSeg(x, y, t.x1, t.y1, t.x2, t.y2) - t.w / 2 - clr); for (const v of b.vias) if (v.net !== z.net) d = Math.min(d, Math.hypot(v.x - x, v.y - y) - v.d / 2 - clr); return d; }
/** Exact squared Euclidean distance transform (Felzenszwalb and Huttenlocher). */
export function edt(a, W, H) {
  const n = Math.max(W, H), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const one = (get, set, m) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 0; q < m; q++) f[q] = get(q); for (let q = 1; q < m; q++) { let s; do { s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + f[v[k]]); } };
  for (let i = 0; i < W; i++) one(q => a[q * W + i], (q, x) => { a[q * W + i] = x; }, H); for (let j = 0; j < H; j++) one(q => a[j * W + q], (q, x) => { a[j * W + q] = x; }, W);
}
/** Marching squares with linear interpolation. Returns closed loops; outer loops and holes wind oppositely. */
export function contours(f, W, H, x0, y0, g) {
  const seg = new Map(), key = (i, j, h) => (j * W + i) * 2 + h, P = new Map();
  const pt = (i, j, h) => { const k = key(i, j, h); if (!P.has(k)) { const a = f[j * W + i], b = h ? f[(j + 1) * W + i] : f[j * W + i + 1], t = a / (a - b); P.set(k, h ? [x0 + i * g, y0 + (j + t) * g] : [x0 + (i + t) * g, y0 + j * g]); } return k; };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = f[j * W + i] > 0, b = f[j * W + i + 1] > 0, c = f[(j + 1) * W + i + 1] > 0, d = f[(j + 1) * W + i] > 0, m = a | b << 1 | c << 2 | d << 3; if (m === 0 || m === 15) continue;
    const T = () => pt(i, j, 0), R = () => pt(i + 1, j, 1), B = () => pt(i, j + 1, 0), L = () => pt(i, j, 1), e = (p, q) => seg.set(p, q);
    switch (m) { case 1: e(L(), T()); break; case 2: e(T(), R()); break; case 3: e(L(), R()); break; case 4: e(R(), B()); break; case 5: e(L(), T()); e(R(), B()); break; case 6: e(T(), B()); break; case 7: e(L(), B()); break; case 8: e(B(), L()); break; case 9: e(B(), T()); break; case 10: e(T(), R()); e(B(), L()); break; case 11: e(B(), R()); break; case 12: e(R(), L()); break; case 13: e(R(), T()); break; case 14: e(T(), L()); break; }
  }
  const loops = []; while (seg.size) { const s = seg.keys().next().value; let k = s; const l = []; do { l.push(P.get(k)); const n = seg.get(k); seg.delete(k); k = n; } while (k !== undefined && k !== s); if (l.length > 3) loops.push(simplify(l, 0.006)); } return loops.filter(l => l.length > 2);
}
function simplify(p, tol) { const n = p.length, keep = new Uint8Array(n); let far = 0, fd = -1; for (let i = 0; i < n; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > fd) { fd = d; far = i; } } keep[0] = keep[far] = 1; const st = [[0, far], [far, n]]; while (st.length) { const [a, b] = st.pop(), A = p[a], B = p[b % n]; let m = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = ptSeg(p[i][0], p[i][1], A[0], A[1], B[0], B[1]); if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } } return p.filter((_, i) => keep[i]); }
export const loopArea = l => { let a = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) a += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return a / 2; };
