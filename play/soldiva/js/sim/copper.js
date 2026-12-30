// Direct-current flow through the real copper of a net: pours, tracks, and vias on every layer, solved by conjugate gradients.
import { boardPads, cuLayers, DEFAULT_RULES } from '../core/model.js';
import { padShape, ptShape, bbox, trackShape, viaShape } from '../eda/geom.js';
const RHO = 1.72e-5, ALPHA = 0.00393; // ohm·mm at 20 °C
export const cuThickness = (b, l) => b.stack.find(s => s.n === l)?.h || 0.035;
/** Copper presence per layer on a coarse grid. net null means any copper; values are fractional coverage. */
export function copperGrid(b, fills, net, g, ss = 3) {
  const W = Math.ceil(b.w / g), H = Math.ceil(b.h / g), x0 = -b.w / 2, y0 = -b.h / 2, out = {};
  for (const l of ['F', 'In1', 'In2', 'B']) {
    if (!cuLayers(b).includes(l)) { out[l] = new Float32Array(W * H); continue; } const m = new Float32Array(W * H), hi = new Uint8Array(W * H * ss * ss), WW = W * ss, d = g / ss;
    const paint = s => { const bb = bbox(s); for (let j = Math.max(0, Math.floor((bb[1] - y0) / d)); j <= Math.min(H * ss - 1, Math.ceil((bb[3] - y0) / d)); j++) for (let i = Math.max(0, Math.floor((bb[0] - x0) / d)); i <= Math.min(WW - 1, Math.ceil((bb[2] - x0) / d)); i++) if (!hi[j * WW + i] && ptShape(x0 + (i + 0.5) * d, y0 + (j + 0.5) * d, s) <= 0) hi[j * WW + i] = 1; };
    for (const z of fills) if (z && z.layer === l && (!net || z.net === net)) { const G = z.grid; for (let j = 0; j < H * ss; j++) for (let i = 0; i < WW; i++) { const k = Math.round((y0 + (j + 0.5) * d - G.y0) / G.g) * G.W + Math.round((x0 + (i + 0.5) * d - G.x0) / G.g); if (G.f[k] > 0) hi[j * WW + i] = 1; } }
    for (const t of b.tracks) if (t.layer === l && (!net || t.net === net)) paint(trackShape(t)); for (const p of boardPads(b)) if (!p.np && (p.layer === l || p.layer === '*') && (!net || p.net === net)) paint(padShape(p)); for (const v of b.vias) if (!net || v.net === net) paint(viaShape(v));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let q = 0; q < ss; q++) for (let r = 0; r < ss; r++) s += hi[(j * ss + q) * WW + i * ss + r]; m[j * W + i] = s / ss / ss; } out[l] = m;
  } return { W, H, x0, y0, g, layers: out };
}
export function cg(n, mul, rhs, x, diag, tol = 1e-7, max = 4000) {
  const r = new Float64Array(n), p = new Float64Array(n), Ap = new Float64Array(n), z = new Float64Array(n); mul(x, Ap); let rz = 0, r0 = 0; for (let i = 0; i < n; i++) { r[i] = rhs[i] - Ap[i]; z[i] = r[i] / diag[i]; p[i] = z[i]; rz += r[i] * z[i]; r0 += rhs[i] * rhs[i] / diag[i]; } if (r0 === 0) r0 = 1; let it = 0;
  for (; it < max && rz > tol * tol * r0; it++) { mul(p, Ap); let pa = 0; for (let i = 0; i < n; i++) pa += p[i] * Ap[i]; if (pa <= 0) break; const a = rz / pa; let nz = 0; for (let i = 0; i < n; i++) { x[i] += a * p[i]; r[i] -= a * Ap[i]; z[i] = r[i] / diag[i]; nz += r[i] * z[i]; } const be = nz / rz; rz = nz; for (let i = 0; i < n; i++) p[i] = z[i] + be * p[i]; } return it;
}
/** source and sinks: [{x, y, layer, amps, r}] (amps positive into the net). The source with ref:true is held at 0 V. */
export function irDrop(b, fills, net, ports, { g = 0.25, temp = 25 } = {}) {
  const C = copperGrid(b, fills, net, g), { W, H, x0, y0 } = C, N = W * H, L = ['F', 'In1', 'In2', 'B'], R = { ...DEFAULT_RULES, ...b.rules }, rho = RHO * (1 + ALPHA * (temp - 20)), idx = new Int32Array(N * 4).fill(-1); let n = 0;
  L.forEach((l, k) => { for (let i = 0; i < N; i++) if (C.layers[l][i] > 0.02) idx[k * N + i] = n++; }); const G = L.map(l => cuThickness(b, l) / rho), ea = [], eb = [], ec = [];
  L.forEach((l, k) => { const m = C.layers[l]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * W + i, p = idx[k * N + a]; if (p < 0) continue; for (const [q, ok] of [[a + 1, i + 1 < W], [a + W, j + 1 < H]]) if (ok && idx[k * N + q] >= 0) { ea.push(p); eb.push(idx[k * N + q]); ec.push(G[k] * 2 * m[a] * m[q] / (m[a] + m[q])); } } });
  const cell = (x, y) => Math.max(0, Math.min(H - 1, Math.floor((y - y0) / g))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - x0) / g)));
  const holes = [...b.vias.filter(v => v.net === net).map(v => [v.x, v.y, v.drill]), ...boardPads(b).filter(p => p.d && p.net === net).map(p => [p.x, p.y, (p.d[0] + p.d[1]) / 2])]; const z = [0]; let acc = 0; for (const s of b.stack) { if (s.t === 'cu') { z[L.indexOf(s.n)] = acc + s.h / 2; } acc += s.h; }
  for (const [x, y, d] of holes) { const c = cell(x, y); let prev = -1, pz = 0; L.forEach((l, k) => { const p = idx[k * N + c]; if (p < 0) return; if (prev >= 0) { ea.push(prev); eb.push(p); ec.push(Math.PI * d * 0.02 / rho / Math.abs(z[k] - pz)); } prev = p; pz = z[k]; }); }
  const rhs = new Float64Array(n), diag = new Float64Array(n).fill(1e-9), pin = new Float64Array(n); for (let e = 0; e < ea.length; e++) { diag[ea[e]] += ec[e]; diag[eb[e]] += ec[e]; } const portCells = [];
  for (const p of ports) { const cells = [], ls = p.layer === '*' ? [0, 1, 2, 3] : [L.indexOf(p.layer)], hw = (p.w || g) / 2, hh = (p.h || g) / 2; for (const k of ls) for (let y = p.y - hh + g / 4; y <= p.y + hh; y += g) for (let x = p.x - hw + g / 4; x <= p.x + hw; x += g) { const q = idx[k * N + cell(x, y)]; if (q >= 0 && !cells.includes(q)) cells.push(q); } portCells.push(cells); if (p.ref) for (const q of cells) { pin[q] = 1e7; diag[q] += 1e7; } else for (const q of cells) rhs[q] += p.amps / cells.length; }
  const A = Int32Array.from(ea), B = Int32Array.from(eb), E = Float64Array.from(ec), v = new Float64Array(n), mul = (x, y) => { for (let i = 0; i < n; i++) y[i] = x[i] * (1e-9 + pin[i]); for (let e = 0; e < A.length; e++) { const f = E[e] * (x[A[e]] - x[B[e]]); y[A[e]] += f; y[B[e]] -= f; } }; const its = cg(n, mul, rhs, v, diag);
  let loss = 0; const cur = new Float64Array(n); for (let e = 0; e < A.length; e++) { const dv = v[A[e]] - v[B[e]], i = E[e] * dv; loss += i * dv; cur[A[e]] += i * i; cur[B[e]] += i * i; }
  const V = {}, J = {}, P = {}; L.forEach((l, k) => { V[l] = new Float32Array(N).fill(NaN); J[l] = new Float32Array(N); for (let i = 0; i < N; i++) { const q = idx[k * N + i]; if (q >= 0) { V[l][i] = v[q]; J[l][i] = Math.sqrt(cur[q] / 2) / g / cuThickness(b, l); } } });
  return { ...C, V, J, loss, its, nodes: n, ports: ports.map((p, i) => ({ ...p, v: portCells[i].length ? portCells[i].reduce((a, q) => a + v[q], 0) / portCells[i].length : NaN })) };
}
