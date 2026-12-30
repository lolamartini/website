// Does it all fit? Finds parts that occupy the same space, and the smallest gap around each propeller, from the solids that go to mechanical CAD.
import { inPoly } from '../eda/geom.js';
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pathPts = s => s.r ? Array.from({ length: 32 }, (_, i) => [s.c[0] + s.r * Math.cos(i * Math.PI / 16), s.c[1] + s.r * Math.sin(i * Math.PI / 16)]) : s.path.flatMap((q, i) => { if (!q.arc) return [q.p]; const n = s.path[(i + 1) % s.path.length].p, [cx, cy] = q.arc.c, a = Math.atan2(q.p[1] - cy, q.p[0] - cx); let b = Math.atan2(n[1] - cy, n[0] - cx); while (b <= a) b += 2 * Math.PI; return Array.from({ length: 6 }, (_, j) => [cx + q.arc.r * Math.cos(a + (b - a) * j / 6), cy + q.arc.r * Math.sin(a + (b - a) * j / 6)]); });
const within = (s, x, y) => s.r ? (x - s.c[0]) ** 2 + (y - s.c[1]) ** 2 < s.r * s.r : inPoly(x, y, s.pts);
/** Flatten an assembly into solids with world frames. group is the top-level item each belongs to. */
export function flatten(root) {
  const out = []; (function walk(n, M, names) { for (const s of n.solids || []) { const q = { ...s, pts: pathPts(s), holes: (s.holes || []).map(h => ({ ...h, pts: pathPts(h) })), M, name: names.at(-1) || n.name, group: names[0] || n.name }; const P = q.pts.flatMap(([x, y]) => [s.z0, s.z1].map(z => M.f([x, y, z]))); q.lo = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))); q.hi = [0, 1, 2].map(k => Math.max(...P.map(p => p[k]))); out.push(q); } for (const k of n.kids || []) { const Z = k.at.z || [0, 0, 1], X = k.at.x || [1, 0, 0], Y = cross(Z, X), o = k.at.o, f = p => M.f([0, 1, 2].map(i => o[i] + X[i] * p[0] + Y[i] * p[1] + Z[i] * p[2])), g = p => { const w = M.g(p).map((v, i) => v - o[i]), d = a => a[0] * w[0] + a[1] * w[1] + a[2] * w[2]; return [d(X), d(Y), d(Z)]; }; walk(k.node, { f, g }, [...names, k.name || k.node.name]); } })(root, { f: p => p, g: p => p }, []); return out;
}
export function inside(s, p) { const [x, y, z] = s.M.g(p); return z > s.z0 && z < s.z1 && within(s, x, y) && !s.holes.some(h => within(h, x, y)); }
/** Pairs from different top-level items that share more than `least` mm³. */
export function clashes(root, least = 4) {
  const S = flatten(root), out = new Map(); for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j]; if (a.group === b.group) continue; const lo = a.lo.map((v, k) => Math.max(v, b.lo[k])), hi = a.hi.map((v, k) => Math.min(v, b.hi[k])), d = hi.map((v, k) => v - lo[k]); if (d.some(v => v < 0.05)) continue;
    const box = d[0] * d[1] * d[2]; if (box < least) continue; const n = d.map(v => Math.min(24, Math.max(4, Math.ceil(v / 0.5)))); let hit = 0, c = [0, 0, 0]; for (let u = 0; u < n[0]; u++) for (let v = 0; v < n[1]; v++) for (let w = 0; w < n[2]; w++) { const p = [lo[0] + d[0] * (u + 0.5) / n[0], lo[1] + d[1] * (v + 0.5) / n[1], lo[2] + d[2] * (w + 0.5) / n[2]]; if (inside(a, p) && inside(b, p)) { hit++; c = c.map((q, k) => q + p[k]); } }
    const vol = box * hit / (n[0] * n[1] * n[2]); if (vol < least) continue; const k = [a.group, b.group].join('|'), o = out.get(k) || { a: a.group, b: b.group, parts: [], vol: 0, at: c.map(q => q / hit), deep: 0 }; o.vol += vol; o.deep = Math.max(o.deep, Math.min(...d)); o.parts.push([a.name, b.name]); out.set(k, o);
  } return [...out.values()].sort((a, b) => b.vol - a.vol);
}
/** Smallest sideways gap between a propeller's swept disc and anything level with it, in mm. */
export function propGap(root, band = 3) {
  const S = flatten(root), discs = S.filter(s => /^Propeller/.test(s.group)); let best = null; for (const d of discs) { const c = [(d.lo[0] + d.hi[0]) / 2, (d.lo[1] + d.hi[1]) / 2]; for (const s of S) { if (s.group === d.group || s.lo[2] > d.hi[2] + band || s.hi[2] < d.lo[2] - band || s.group.replace('Motor', 'Propeller') === d.group) continue; const P = s.pts.map(([x, y]) => s.M.f([x, y, (s.z0 + s.z1) / 2])); let m = Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / l)) : 0; m = Math.min(m, Math.hypot(a[0] + dx * t - c[0], a[1] + dy * t - c[1])); } const g = m - d.r; if (!best || g < best.gap) best = { gap: g, prop: d.group, to: s.group }; } } return best;
}
