// The levitator in 3D: both plates from their own board files, posts, cable, and wires. Meters, y up, with y = 0 at the mouths of the lower transducers.
import { Mesh, M4 } from '../core/gl.js'; import { boardModel, freeBoard, thickness } from './board3d.js'; import { POSTS } from '../designs/wisp.js';
export const CAN_H = 7.1e-3, LEG = 0.02;
export const plateAt = (b, up, gap) => { const d = thickness(b) / 2000 + CAN_H; return up ? M4.mul(M4.t(0, gap + d, 0), M4.rz(Math.PI)) : M4.t(0, -d, 0); };
const bend = (P, n = 6) => { const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], k = 0.5; const s = b.map((v, j) => v + (a[j] - v) * k), e = b.map((v, j) => v + (c[j] - v) * k); for (let t = 0; t <= n; t++) { const u = t / n; o.push(b.map((v, j) => (1 - u) ** 2 * s[j] + 2 * u * (1 - u) * v + u * u * e[j])); } } o.push(P.at(-1)); return o; };
export function wispModel(R, project, fills) {
  const B = project.boards.find(b => b.id === 'base'), C = project.boards.find(b => b.id === 'crown'), gap = project.levitator.gap, items = []; if (!B || !C) return null; const o = { ppm: 24 };
  const low = -CAN_H - thickness(B) / 1000, high = gap + CAN_H + thickness(C) / 1000; for (const [b, up] of [[B, false], [C, true]]) { const m = plateAt(b, up, gap); for (const q of boardModel(R, b, fills[b.id], o)) items.push({ ...q, m }); }
  const m = new Mesh(); for (const [x, z] of POSTS) { const X = x / 1000, Z = z / 1000, tube = (y0, y1, r) => m.push(M4.t(X, y0, Z)).lathe([[0, 0], [r, 0], [r, y1 - y0 - 3e-4], [r - 3e-4, y1 - y0], [0, y1 - y0]], 28).pop(); m.mat('#e3b95a', 1, 0.24); tube(-CAN_H, gap + CAN_H, 0.0025); tube(low - LEG + 0.004, low, 0.0025); m.mat('#f0cf86', 1, 0.2); tube(high, high + 0.0032, 0.0034); m.mat('#17131f', 0, 0.85); tube(low - LEG, low - LEG + 0.004, 0.0045); }
  // The flat cable leaves the back of the base, turns up past both edges and lands on the back of the crown.
  const a = low - 0.0012, t = high + 0.0012, path = bend([[0.0425, a], [0.0555, a], [0.0555, (a + t) / 2], [0.0555, t], [0.0425, t]], 8), w = 0.00425, th = 0.00012; m.mat('#3a2a55', 0, 0.5); for (let i = 0; i + 1 < path.length; i++) { const [z0, y0] = path[i], [z1, y1] = path[i + 1], L = Math.hypot(z1 - z0, y1 - y0) || 1, ny = -(z1 - z0) / L * th, nz = (y1 - y0) / L * th; for (const s of [1, -1]) m.quad([0.024 - w, y0 + ny * s, z0 + nz * s], [0.024 + w, y0 + ny * s, z0 + nz * s], [0.024 + w, y1 + ny * s, z1 + nz * s], [0.024 - w, y1 + ny * s, z1 + nz * s]); }
  for (const [x, z, col] of [[0.0385, 0.026, '#d5384a'], [0.0428, 0.02, '#1b1822']]) { const k = 0.0575 / Math.hypot(x, z), X = x * k, Z = z * k; m.mat(col, 0, 0.45).tube(bend([[x, a, z], [X, a, Z], [X, (a + t) / 2, Z], [X, t, Z], [x, t, z]], 8), 0.0008, 10); }
  items.push({ buf: R.upload(m), kind: 'frame' }); return { items, low, high, foot: low - LEG, gap };
}
export const freeWisp = (R, M) => { if (M) freeBoard(R, M.items); };
