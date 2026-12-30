// Autorouter: grid A* with negotiated congestion. Nets may overlap early on, then pay a rising price until nobody does.
// Tracks run wide where they can and neck down only where a fine-pitch pad forces it.
import { boardPads, netNames, DEFAULT_RULES } from '../core/model.js';
import { padShape, ptShape, bbox, ptSeg, inPoly, outline, trackShape, viaShape } from './geom.js';

export const netWidth = (b, n) => { const R = { ...DEFAULT_RULES, ...b.rules }; for (const c of b.classes || []) if (new RegExp(c.match).test(n)) return c.w; return R.track; };
class Heap {
  constructor(n = 1 << 16) { this.k = new Float32Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(k, v) { if (this.n === this.k.length) { const a = new Float32Array(this.n * 2); a.set(this.k); this.k = a; const b = new Int32Array(this.n * 2); b.set(this.v); this.v = b; } let i = this.n++; const K = this.k, V = this.v; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v, r = V[0]; this.key = K[0]; const k = K[--this.n], v = V[this.n], n = this.n; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; return r; }
}
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];

export class Router {
  constructor(b, opt = {}) {
    this.b = b; const L = this.L = b.routeLayers || ['F', 'B'], NL = this.NL = L.length, all = L.map((_, i) => i); const R = this.R = { ...DEFAULT_RULES, ...b.rules }; const g = this.g = opt.grid || 0.1; this.maxIter = opt.maxIter || 60;
    this.x0 = -Math.floor(b.w / 2 / g) * g; this.y0 = -Math.floor(b.h / 2 / g) * g; const W = this.W = 2 * Math.floor(b.w / 2 / g) + 1, H = this.H = 2 * Math.floor(b.h / 2 / g) + 1, N = this.N = W * H;
    this.nets = netNames(b); this.id = new Map(this.nets.map((n, i) => [n, i + 1])); this.pads = [...boardPads(b), ...(opt.fixed?.tracks || []).map(t => ({ x: (t.x1 + t.x2) / 2, y: (t.y1 + t.y2) / 2, w: Math.abs(t.x1 - t.x2) + t.w, h: Math.abs(t.y1 - t.y2) + t.w, net: t.net, layer: t.layer, fx: 1, fs: trackShape(t) })), ...(opt.fixed?.vias || []).map(v => ({ x: v.x, y: v.y, w: v.d, h: v.d, d: [v.drill, v.drill], net: v.net, layer: '*', fx: 1, fs: viaShape(v) }))]; this.skip = opt.skip || new Set(); this.planes = new Set(Object.values(b.planes || {}));
    const ws = [...new Set([R.track, ...this.nets.map(n => netWidth(b, n))])].sort((a, c) => a - c); this.ws = ws; this.cls = new Map(this.nets.map(n => [n, ws.indexOf(netWidth(b, n))]));
    const mk = T => () => L.map(() => new T(N)); this.hard = ws.map(mk(Int16Array)); this.hv = new Int16Array(N); this.occ = ws.map(mk(Uint8Array)); this.ov = new Uint8Array(N); this.hist = mk(Float32Array)(); this.zoneCost = mk(Int16Array)();
    const o = outline(b);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = this.x0 + i * g, y = this.y0 + j * g, c = j * W + i; let d = Infinity; const near = Math.min(b.w / 2 - Math.abs(x), b.h / 2 - Math.abs(y));
      if (near > 6 && !b.poly) d = near; else { for (let q = 0, p = o.length - 1; q < o.length; p = q++) d = Math.min(d, ptSeg(x, y, o[p][0], o[p][1], o[q][0], o[q][1])); if (!inPoly(x, y, o)) d = -d; }
      ws.forEach((w, k) => { if (d < R.edge + w / 2) for (const l of all) this.hard[k][l][c] = -1; }); if (d < R.edge + R.via / 2) this.hv[c] = -1;
    }
    for (const p of this.pads) {
      const s = p.fs || padShape(p), id = p.np ? -1 : p.net ? this.id.get(p.net) : -1, ls = p.layer === '*' ? all : [L.indexOf(p.layer)]; p.sh = s;
      const clr = p.np ? R.hole : R.clear;
      ws.forEach((w, k) => { for (const l of ls) this.blob(s, Math.hypot(clr + w / 2, g * 0.7072) + 1e-4, c => { const h = this.hard[k][l]; h[c] = h[c] === 0 || h[c] === id ? id : -1; }); });
      this.blob(s, clr + R.via / 2 + 1e-4, c => { this.hv[c] = this.hv[c] === 0 || this.hv[c] === id ? id : -1; });
      if (!(p.w > 1.9 && p.h > 1.9 && !p.d)) this.blob(s, p.d ? R.drill / 2 + 0.2 : R.drill / 2 + 0.03, c => { this.hv[c] = -1; });
      if (p.d) this.blob({ c: [[p.x, p.y]], r: Math.max(...p.d) / 2 }, R.hole + R.drill / 2, c => { this.hv[c] = -1; });
    }
    this.zones = (b.zones || []).filter(z => L.includes(z.layer)); this.zoneCells = new Map();
    for (const z of this.zones) { if (z.pour) continue; const l = L.indexOf(z.layer), id = this.id.get(z.net); const xs = z.poly.map(p => p[0]), ys = z.poly.map(p => p[1]); const list = this.zoneCells.get(z.net) || []; for (let j = this.j(Math.min(...ys)); j <= this.j(Math.max(...ys)); j++) for (let i = this.i(Math.min(...xs)); i <= this.i(Math.max(...xs)); i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const x = this.x0 + i * g, y = this.y0 + j * g; if (inPoly(x, y, z.poly)) { const c = j * W + i; this.zoneCost[l][c] = id; let e = 1; for (let q = 0; q < z.poly.length && e > 0.3; q++) e = Math.min(e, ptSeg(x, y, ...z.poly[q], ...z.poly[(q + 1) % z.poly.length])); if (e > 0.3) list.push(c + l * N); } } this.zoneCells.set(z.net, list); }
    const T = NL * N; this.gs = new Float32Array(T); this.from = new Int32Array(T); this.st = new Int32Array(T); this.wd = new Uint8Array(T); this.goal = new Int32Array(T); this.closed = new Int32Array(T); this.stamp = 0; this.gstamp = 0; this.heap = new Heap(); this.mark = new Int32Array(N); this.mstamp = 0; this.pres = 0.6; this.routes = new Map(); this.vs = new Int32Array(N); this.az = mk(Int32Array)(); this.vstamp = 0;
  }
  /** Drill a via, and keep this net's later holes a legal distance away. */
  drillAt(r, c) { if (r.vias.includes(c)) return; r.vias.push(c); const [x, y] = this.xy(c); this.blob({ c: [[x, y]], r: 0 }, this.R.drill + this.R.hole + 1e-3, q => { this.vs[q] = this.vstamp; }); this.vs[c] = 0; }
  i(x) { return Math.round((x - this.x0) / this.g); } j(y) { return Math.round((y - this.y0) / this.g); }
  blob(s, grow, fn) { const bb = bbox(s), W = this.W, H = this.H, g = this.g; const i0 = Math.max(0, Math.floor((bb[0] - grow - this.x0) / g)), i1 = Math.min(W - 1, Math.ceil((bb[2] + grow - this.x0) / g)), j0 = Math.max(0, Math.floor((bb[1] - grow - this.y0) / g)), j1 = Math.min(H - 1, Math.ceil((bb[3] + grow - this.y0) / g)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (ptShape(this.x0 + i * g, this.y0 + j * g, s) < grow) fn(j * W + i); }
  /** Pads hanging off the board cannot be reached. They stay open, and the design check names them. */
  on(p) { const i = this.i(p.x), j = this.j(p.y); return i >= 0 && j >= 0 && i < this.W && j < this.H; }
  padCells(p) { const out = [], ls = p.layer === '*' ? this.L.map((_, i) => i) : [this.L.indexOf(p.layer)]; const cs = []; this.blob(p.sh, p.fx ? 0.001 : -0.04, c => cs.push(c)); if (!cs.length) cs.push(this.j(p.y) * this.W + this.i(p.x)); for (const l of ls) for (const c of cs) out.push(c + l * this.N); return out; }
  /** Search from a set of cells to a goal set, or to the nearest legal via site when goals is null. */
  search(net, starts, goals, center) {
    const { N, W, H, gs, from, st, wd, goal, closed, heap, hist, pres, ov, hv } = this, id = this.id.get(net), k = this.cls.get(net), s = ++this.stamp, gm = ++this.gstamp; heap.n = 0;
    const HW = this.hard[k], HN = this.hard[0], OW = this.occ[k], ON = this.occ[0], VC = 11, zc = this.zoneCost; if (goals) for (const c of goals) goal[c] = gm;
    const tx = center ? this.i(center.x) : 0, ty = center ? this.j(center.y) : 0, rad = center ? center.r / this.g : 0;
    const est = c => { if (!center) return 0; const dx = Math.abs(c % N % W - tx), dy = Math.abs((c % N / W | 0) - ty); return Math.max(0, (dx > dy ? dx + 0.414 * dy : dy + 0.414 * dx) - rad) * 0.98; };
    for (const c of starts) { gs[c] = 0; st[c] = s; from[c] = -1; wd[c] = 255; heap.push(est(c), c); }
    let best = Infinity, bestC = -1;
    while (heap.n) {
      const u = heap.pop(); if (closed[u] === s) continue; closed[u] = s; const g = gs[u], c = u % N, l = (u / N) | 0;
      if (goals) { if (goal[u] === gm) return u; } else { if (g >= best) return bestC; if ((hv[c] === 0 || hv[c] === id) && this.vs[c] !== this.vstamp) { const q = g + ov[c] * pres * 10 + hist[0][c]; if (q < best) { best = q; bestC = u; } } }
      const x = c % W, y = c / W | 0, f = from[u]; const uh = HW[l][c], uw = uh === 0 || uh === id; let fd = -1; if (f >= 0 && ((f / N) | 0) === l) { const fc = f % N; fd = (x - fc % W + 1) * 3 + (y - (fc / W | 0) + 1); }
      for (let d = 0; d < 8; d++) {
        const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const nc = ny * W + nx, v = nc + l * N; if (closed[v] === s) continue;
        let w = k, mult = 1, o; const h = HW[l][nc]; if (uw && (h === 0 || h === id)) { o = OW[l][nc]; if (o && k) { const o2 = ON[l][nc]; if (o2 < o) { o = o2; w = 0; mult = 2.2; } } } else { if (k === 0) continue; const h2 = HN[l][nc]; if (h2 !== 0 && h2 !== id) continue; w = 0; mult = 2.2; o = ON[l][nc]; }
        const z = zc[l][nc]; if (z !== 0 && z !== id) { if (this.az[l][nc] !== this.vstamp) continue; mult *= 5; }
        const len = d & 1 ? 1.4142 : 1, dirc = l % 2 === 0 ? (d === 2 || d === 6 ? 1.12 : 1) : (d === 0 || d === 4 ? 1.12 : 1);
        let ng = g + len * dirc * mult * (1 + hist[l][nc]) * (1 + pres * o * 4); if (fd >= 0 && fd !== (DX[d] + 1) * 3 + DY[d] + 1) ng += 0.25;
        if (st[v] !== s || ng < gs[v]) { st[v] = s; gs[v] = ng; from[v] = u; wd[v] = w; heap.push(ng + est(v), v); }
      }
      if (goals && (hv[c] === 0 || hv[c] === id) && this.vs[c] !== this.vstamp) for (let m = 0; m < this.NL; m++) { if (m === l) continue; const v = c + m * N; if (closed[v] !== s) { const h = HN[m][c], z2 = zc[m][c]; if ((h === 0 || h === id) && (z2 === 0 || z2 === id || this.az[m][c] === this.vstamp)) { const ng = g + VC + ov[c] * pres * 20 + (hist[0][c] + hist[m][c]) * 2; if (st[v] !== s || ng < gs[v]) { st[v] = s; gs[v] = ng; from[v] = u; wd[v] = wd[u]; heap.push(ng + est(v), v); } } } }
    }
    return goals ? -1 : bestC;
  }
  routeNet(net) {
    const pads = this.pads.filter(p => p.net === net && !p.np && this.on(p)), N = this.N, r = { net, segs: [], vias: [], fail: 0 }; this.vstamp++; if (this.zoneCells.size) for (const p of pads) this.blob(p.sh, 2.2, c => { this.L.forEach((q, l) => { if (p.layer === '*' || p.layer === q) this.az[l][c] = this.vstamp; }); });
    const back = (end, tree) => { let u = end; const pts = [u]; while (this.from[u] >= 0) { const f = this.from[u]; if (((f / N) | 0) !== ((u / N) | 0)) this.drillAt(r, u % N); else r.segs.push([f, u, this.wd[u]]); tree?.add(u); u = f; pts.push(u); } tree?.add(u); return pts; };
    if (this.planes.has(net)) {
      for (const p of pads) { if (p.layer === '*' || p.fx) continue; if (p.w > 1.9 && p.h > 1.9) { const c = this.j(p.y) * this.W + this.i(p.x); if (this.hv[c] === 0 || this.hv[c] === this.id.get(net)) { this.drillAt(r, c); continue; } } const e = this.search(net, this.padCells(p), null, null); if (e < 0) { r.fail++; continue; } back(e, null); this.drillAt(r, e % N); } return r;
    }
    const zc = this.zoneCells.get(net); const groups = pads.map(p => ({ cells: this.padCells(p), x: p.x, y: p.y, r: Math.hypot(p.w, p.h) / 2 }));
    let tree;
    if (zc && zc.length) { const set = new Set(zc); tree = new Set(); const id = this.id.get(net); for (const c of zc) { const h = this.hard[0][(c / N) | 0][c % N]; if (h === 0 || h === id) tree.add(c); } for (let i = groups.length - 1; i >= 0; i--) if (groups[i].cells.some(c => set.has(c))) { groups[i].cells.forEach(c => tree.add(c)); groups.splice(i, 1); } }
    else { let bi = 0; const cx = pads.reduce((a, p) => a + p.x, 0) / pads.length, cy = pads.reduce((a, p) => a + p.y, 0) / pads.length; groups.forEach((g, i) => { if (Math.hypot(g.x - cx, g.y - cy) > Math.hypot(groups[bi].x - cx, groups[bi].y - cy)) bi = i; }); tree = new Set(groups.splice(bi, 1)[0]?.cells || []); }
    while (groups.length) {
      // Aim for the remaining pad closest to what is already connected.
      let bi = 0, bd = Infinity; const sample = [...tree].filter((_, i) => i % Math.max(1, tree.size >> 7) === 0);
      groups.forEach((g, i) => { for (const c of sample) { const q = c % N, d = Math.hypot(this.x0 + (q % this.W) * this.g - g.x, this.y0 + (q / this.W | 0) * this.g - g.y); if (d < bd) { bd = d; bi = i; } } });
      const g = groups.splice(bi, 1)[0]; if (g.cells.some(c => tree.has(c))) { g.cells.forEach(c => tree.add(c)); continue; }
      const e = this.search(net, tree, g.cells, g); if (e < 0) { r.fail++; continue; } back(e, tree); g.cells.forEach(c => tree.add(c));
    }
    for (let i = 0; i < r.vias.length; i++) for (let j = 0; j < i; j++) { const a = this.xy(r.vias[i]), c = this.xy(r.vias[j]); if (Math.hypot(a[0] - c[0], a[1] - c[1]) < this.R.drill + this.R.hole) { r.fail++; for (const v of [r.vias[i], r.vias[j]]) this.hist[0][v] += 6; } }
    return r;
  }
  /** Record which cells a route denies to others, per width class. */
  footprintOf(r) {
    const { R, W, H, N, g } = this, out = [];
    // Union of discs per layer and per obstacle width: cells merged so a net never counts twice.
    const by = new Map(); for (const [a, b, w] of r.segs) { const l = (a / N) | 0, k = l * 16 + w; if (!by.has(k)) by.set(k, new Set()); by.get(k).add(a % N); by.get(k).add(b % N); }
    const merge = (arr, items) => { const m = ++this.mstamp, cells = []; for (const [list, rad] of items) { const q = Math.ceil(rad / g), r2 = (rad + 1e-4) ** 2 / g / g; for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (i * i + j * j >= r2) continue; for (const c of list) { const a = c % W + i, b = (c / W | 0) + j; if (a < 0 || b < 0 || a >= W || b >= H) continue; const n = b * W + a; if (this.mark[n] !== m) { this.mark[n] = m; cells.push(n); } } } } if (cells.length) out.push([arr, cells]); };
    this.ws.forEach((wq, k) => { for (let l = 0; l < this.NL; l++) { const items = []; for (const [key, set] of by) if ((key >> 4) === l) items.push([set, this.ws[key & 15] / 2 + R.clear + wq / 2]); if (r.vias.length) items.push([r.vias, R.via / 2 + R.clear + wq / 2]); if (items.length) merge(this.occ[k][l], items); } });
    const items = []; for (const [key, set] of by) items.push([set, this.ws[key & 15] / 2 + R.clear + R.via / 2]); if (r.vias.length) items.push([r.vias, R.via + R.clear]); if (items.length) merge(this.ov, items); return out;
  }
  add(r) { r.fp ||= this.footprintOf(r); for (const [a, cs] of r.fp) for (const c of cs) a[c]++; } remove(r) { for (const [a, cs] of r.fp) for (const c of cs) a[c]--; }
  conflicts(r) { const N = this.N, out = []; for (const [a, b, w] of r.segs) { const l = (b / N) | 0; if (this.occ[w][l][b % N]) out.push(b); if (this.occ[w][l][a % N]) out.push(a); } for (const v of r.vias) if (this.ov[v]) for (let l = 0; l < this.NL; l++) out.push(v + l * N); return out; }
  *run() {
    const span = n => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of this.pads) if (p.net === n) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); } return b - a + d - c; };
    const list = this.nets.filter(n => !this.skip.has(n)).filter(n => this.pads.filter(p => p.net === n).length > 1 || this.planes.has(n)).map(n => [n, span(n) * (this.planes.has(n) ? 0 : 1)]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
    let best = null, stall = 0, prevBad = Infinity;
    for (let it = 0; it < this.maxIter; it++) {
      let bad = 0; const order = it % 2 ? [...list].reverse() : list;
      for (const n of order) {
        const old = this.routes.get(n); if (old) { this.remove(old); const cf = this.conflicts(old); if (!cf.length && !old.fail && stall < 4) { this.add(old); continue; } for (const c of cf) this.hist[(c / this.N) | 0][c % this.N] += 0.3 + it * 0.12; }
        const r = this.routeNet(n); this.add(r); this.routes.set(n, r); yield { iter: it, net: n, r };
      }
      const badNets = []; let fails = 0; for (const n of list) { const r = this.routes.get(n); this.remove(r); if (this.conflicts(r).length) { bad++; badNets.push(n); } this.add(r); fails += r.fail; }
      stall = stall >= 4 ? 0 : bad >= prevBad ? stall + 1 : 0; prevBad = bad; yield { iter: it, conflicts: bad, fails, badNets }; const sc = bad + fails * 2; if (!best || sc < best.sc) { best = { sc, routes: new Map(this.routes) }; } if (bad === 0 && (fails === 0 || it > 6)) break; this.pres = Math.min(this.pres * 1.35, 60);
    }
    if (best.sc) { // Drop the routes that still clash so the result is always legal, and report them as open.
      for (const r of this.routes.values()) this.remove(r); this.routes = new Map(); const L = [...best.routes.values()].sort((a, b) => a.segs.length - b.segs.length); for (const r of L) this.add(r);
      for (const r of [...L].reverse()) { this.remove(r); if (this.conflicts(r).length) { r.dropped = true; } else { this.add(r); this.routes.set(r.net, r); } }
      for (const r of L.filter(r => r.dropped)) { this.pres = 1e4; const q = this.routeNet(r.net); if (!this.conflicts(q).length) { this.add(q); this.routes.set(r.net, q); } }
    }
    yield { done: true, open: list.filter(n => !this.routes.get(n) || this.routes.get(n).fail) };
  }
  xy(c) { const q = c % this.N; return [+(this.x0 + (q % this.W) * this.g).toFixed(3), +(this.y0 + (q / this.W | 0) * this.g).toFixed(3)]; }
  tracksOf(r) {
    const N = this.N, out = [], next = new Map(), used = new Set(); const segs = r.segs.map(([a, b, w]) => [a, b, w === 255 ? 0 : w]);
    segs.forEach((s, i) => { for (const e of [s[0], s[1]]) { if (!next.has(e)) next.set(e, []); next.get(e).push(i); } });
    for (let i = 0; i < segs.length; i++) {
      if (used.has(i)) continue; used.add(i); let [a, b, w] = segs[i]; const dir = (p, q) => { const [x1, y1] = this.xy(p), [x2, y2] = this.xy(q); return Math.round(Math.atan2(y2 - y1, x2 - x1) * 8 / Math.PI); };
      const grow = (tip, prev) => { for (; ;) { const d = dir(prev, tip); let hit = -1; for (const k of next.get(tip) || []) { if (used.has(k) || segs[k][2] !== w) continue; const o = segs[k][0] === tip ? segs[k][1] : segs[k][0]; if (dir(tip, o) === d) { hit = k; prev = tip; tip = o; break; } } if (hit < 0) return tip; used.add(hit); } };
      const e = grow(b, a), s = grow(a, b); const [x1, y1] = this.xy(s), [x2, y2] = this.xy(e); out.push({ net: r.net, layer: this.L[(a / N) | 0], w: this.ws[w], x1, y1, x2, y2 });
    } return out;
  }
  result() { const tracks = [], vias = []; for (const r of this.routes.values()) { tracks.push(...this.tracksOf(r)); for (const v of new Set(r.vias)) { const [x, y] = this.xy(v); vias.push({ net: r.net, x, y, d: this.R.via, drill: this.R.drill }); } } return { tracks, vias }; }
}
/** Fill pours and high-current zones with extra vias wherever every layer has room. */
export function stitch(b, net, { pitch = 1.5, layers = ['F', 'In2', 'B'], max = 400 } = {}) {
  const r = new Router(b), k = r.id.get(net), extra = []; for (const t of b.tracks) if (t.net !== net) r.blob({ c: [[t.x1, t.y1], [t.x2, t.y2]], r: t.w / 2 }, r.R.clear + r.R.via / 2, c => { r.hv[c] = -1; }); else r.blob({ c: [[t.x1, t.y1], [t.x2, t.y2]], r: t.w / 2 }, 0, c => { if (r.hv[c] === 0) r.hv[c] = k; });
  for (const v of b.vias) r.blob({ c: [[v.x, v.y]], r: v.d / 2 }, v.net === net ? r.R.hole + 0.1 : r.R.clear + r.R.via / 2, c => { r.hv[c] = -1; });
  const zs = (b.zones || []).filter(z => z.net === net && layers.includes(z.layer)), foreign = (b.zones || []).filter(z => z.net !== net && !z.pour); const n = Math.max(1, Math.round(pitch / r.g)); const isPlane = r.planes.has(net);
  for (let j = 3; j < r.H && extra.length < max; j += n) for (let i = 3; i < r.W; i += n) { const c = j * r.W + i; if (r.hv[c] !== 0 && r.hv[c] !== k) continue; const [x, y] = r.xy(c); const on = zs.filter(z => !z.poly || inPoly(x, y, z.poly)); if (on.length < (isPlane ? 1 : 2)) continue; if (foreign.some(z => inPoly(x, y, z.poly) || Math.min(...z.poly.map((p, q) => ptSeg(x, y, ...p, ...z.poly[(q + 1) % z.poly.length]))) < r.R.via / 2 + r.R.clear)) continue; extra.push({ net, x, y, d: r.R.via, drill: r.R.drill, stitch: true }); }
  b.vias.push(...extra); return extra.length;
}
