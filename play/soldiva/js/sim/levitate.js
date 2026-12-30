// Floating small beads in mid-air with 40 kHz sound. Each transducer is a round piston seen from far away, the push on a bead is the Gor'kov force, and the beads then fly by Newton's law.
// Lengths in metres, y up. One plate faces up from y = 0, its twin faces down from y = gap.
export const AIR = { rho: 1.18, c: 346 }, F0 = 40e3, W0 = 2 * Math.PI * F0, K0 = W0 / AIR.c, LAMBDA = AIR.c / F0, G = 9.81;
/** Pressure in pascals one metre in front of a Murata MA40S4S, for each volt from peak to peak of a square wave. Set so that the 8 × 8 array of Marrara and others (2024) only just lifts their bead between 15.5 and 16 V, as they saw. Their own model uses 0.17, which does not lift it at all. */
export const P0 = 0.262, PISTON = 5e-3, PITCH = 10.3e-3, VMAX = 20;
export const BEADS = { eps: { name: 'Foam bead (polystyrene)', rho: 36, c: 900 }, cork: { name: 'Cork', rho: 180, c: 500 }, wood: { name: 'Balsa wood', rho: 140, c: 3000 }, water: { name: 'Water drop', rho: 1000, c: 1482 } };
export const DEFAULT_LEVITATOR = { rings: 3, gap: 0.09, volts: 12, steps: 16, bead: 'eps', dia: 2, shape: 'helix', count: 6, speed: 0.1, off: [] };
/** Centres of a honeycomb of round cans, ring by ring from the middle. */
export function honeycomb(rings, pitch = PITCH) { const o = [[0, 0]]; for (let n = 1; n <= rings; n++) for (let s = 0; s < 6; s++) for (let i = 0; i < n; i++) { const a = s * Math.PI / 3, b = a + 2 * Math.PI / 3; o.push([pitch * (n * Math.cos(a) + i * Math.cos(b)), pitch * (n * Math.sin(a) + i * Math.sin(b))]); } return o; }
/** Order of the transducers on the boards: row by row, then left to right. */
export const rowsFirst = tol => (a, b) => Math.abs(a[1] - b[1]) > tol ? a[1] - b[1] : a[0] - b[0];
/** Every transducer: x, y, z and which way it faces (1 up, -1 down). */
export function arrayOf(c) { const h = honeycomb(c.rings).sort(rowsFirst(1e-4)), up = h.map(([x, z]) => [x, 0, z, 1]); return c.twin === false ? up : [...up, ...h.map(([x, z]) => [-x, c.gap, z, -1])]; } // the upper plate hangs upside down, so its left is the base's right
/** 2 J1(x) / x, the piston's beam shape, by its power series. x stays below 5 here. */
export function beam(x) { const q = x * x / 4; let t = 1, s = 1; for (let k = 1; k < 24; k++) { t *= -q / (k * (k + 1)); s += t; if (Math.abs(t) < 1e-12) break; } return s; }
const BN = 2048, BT = new Float64Array(BN + 2), BS = new Float64Array(BN + 2); for (let i = 0; i < BN + 2; i++) BT[i] = beam(K0 * PISTON * i / BN); for (let i = 0; i <= BN; i++) BS[i] = (BT[i + 1] - BT[Math.max(0, i - 1)]) / (i ? 2 : 1) * BN; BS[0] = 0;
/** Complex pressure at one metre-scaled point from one transducer driven at phase zero, for a peak-to-peak voltage v. */
export function piston(t, x, y, z, v = 1, out = [0, 0]) { const dx = x - t[0], dy = y - t[1], dz = z - t[2], d = Math.hypot(dx, dy, dz) || 1e-6, cos = dy * t[3] / d; if (cos <= 0) { out[0] = out[1] = 0; return out; } const a = P0 * v * beam(K0 * PISTON * Math.sqrt(Math.max(0, 1 - cos * cos))) / d; out[0] = a * Math.cos(K0 * d); out[1] = a * Math.sin(K0 * d); return out; }
/** Contrast factors of a small sphere in air, times its volume: U = K1 |p|² − K2 |∇p|². */
export function gorkov(bead, dia) { const r = dia / 2000, V = 4 / 3 * Math.PI * r ** 3, { rho, c } = AIR; return { V, m: V * bead.rho, r, K1: V / 4 * (1 / (rho * c * c) - 1 / (bead.rho * bead.c ** 2)), K2: 3 / 4 * V * (bead.rho - rho) / (rho * W0 * W0 * (2 * bead.rho + rho)) }; }
/** The whole field: amplitudes and phases of every transducer, ready to sample. */
export class Field {
  constructor(c, arr = arrayOf(c)) { this.c = c; this.arr = arr; this.n = arr.length; this.v = c.volts; this.re = new Float64Array(this.n); this.im = new Float64Array(this.n); this.ph = new Float64Array(this.n); this.on = new Uint8Array(this.n).fill(1); for (const i of c.off || []) if (i < this.n) this.on[i] = 0; }
  set(ph) { const q = this.c.steps ? 2 * Math.PI / this.c.steps : 0; for (let i = 0; i < this.n; i++) { const a = q ? Math.round(ph[i] / q) * q : ph[i], k = this.on[i]; this.ph[i] = a; this.re[i] = k * Math.cos(a); this.im[i] = k * Math.sin(a); } return this; }
  p(x, y, z) { let r = 0, m = 0; const q = this._q ||= [0, 0]; for (let i = 0; i < this.n; i++) { if (!this.on[i]) continue; piston(this.arr[i], x, y, z, this.v, q); r += q[0] * this.re[i] - q[1] * this.im[i]; m += q[0] * this.im[i] + q[1] * this.re[i]; } return [r, m]; }
  /** Pressure and its slope. The slope of each source is worked out from the wave itself; the beam shape changes far more slowly. */
  grad(x, y, z) {
    const o = new Float64Array(8); for (let i = 0; i < this.n; i++) { if (!this.on[i]) continue; const t = this.arr[i], dx = x - t[0], dy = y - t[1], dz = z - t[2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-6, cos = dy * t[3] / d; if (cos <= 0) continue; const s = Math.sqrt(Math.max(0, 1 - cos * cos)), q = s * BN, j = q | 0, w1 = q - j, B = BT[j] + (BT[j + 1] - BT[j]) * w1, a = P0 * this.v / d, e = K0 * d + this.ph[i], c = Math.cos(e), n = Math.sin(e); o[0] += a * B * c; o[1] += a * B * n;
      // d/dr of B e^{ikd}/d: (ik − 1/d) along r, plus the beam's own slope through the angle
      const Bs = BS[j] + (BS[j + 1] - BS[j]) * w1, dc = -cos / d, rr = a * B * (-K0 * n - c / d), ri = a * B * (K0 * c - n / d), ux = dx / d, uy = dy / d, uz = dz / d, gs = s > 1e-6 ? -cos / s : 0; for (let k = 0; k < 3; k++) { const u = k === 0 ? ux : k === 1 ? uy : uz, cs = (k === 1 ? t[3] / d : 0) + dc * u, w = a * Bs * gs * cs; o[2 + k * 2] += rr * u + w * c; o[3 + k * 2] += ri * u + w * n; } } return o;
  }
  U(g, x, y, z) { const o = this.grad(x, y, z); return g.K1 * (o[0] * o[0] + o[1] * o[1]) - g.K2 * (o[2] ** 2 + o[3] ** 2 + o[4] ** 2 + o[5] ** 2 + o[6] ** 2 + o[7] ** 2); }
  force(g, x, y, z, h = 6e-5) { return [(this.U(g, x - h, y, z) - this.U(g, x + h, y, z)) / 2 / h, (this.U(g, x, y - h, z) - this.U(g, x, y + h, z)) / 2 / h, (this.U(g, x, y, z - h) - this.U(g, x, y, z + h)) / 2 / h]; }
}
/** Path length from each transducer to a point, as a phase that makes all waves arrive together. */
const arrive = (arr, [x, y, z]) => arr.map(t => -K0 * Math.hypot(x - t[0], y - t[1], z - t[2]));
/** Phases that hold beads at the given points. Two plates meet in antiphase, which leaves a quiet spot between two loud ones. One plate alone uses a twin trap: its two halves are in antiphase. */
export function trap(c, arr, pts, last) {
  const n = arr.length, one = pts.map(p => arrive(arr, p).map((a, i) => a + (c.twin === false ? (arr[i][0] > p[0] ? Math.PI : 0) : arr[i][3] < 0 ? Math.PI : 0))); if (pts.length === 1) return one[0];
  // Several beads: each transducer sends the sum of what every bead asks for, and the asks are re-weighted so that no bead is left weaker than the rest.
  const J = pts.length, amp = pts.map(p => arr.map(t => { const q = piston(t, ...p, 1); return Math.hypot(q[0], q[1]); })), ph = new Float64Array(n), th = last?.length === J ? [...last] : pts.map((_, j) => j * 2.4), w = new Float64Array(J).fill(1);
  for (let k = 0; k < 10; k++) { for (let i = 0; i < n; i++) { let r = 0, m = 0; for (let j = 0; j < J; j++) { const a = one[j][i] + th[j], q = amp[j][i] * w[j]; r += q * Math.cos(a); m += q * Math.sin(a); } ph[i] = Math.atan2(m, r); } let av = 0; const got = []; for (let j = 0; j < J; j++) { let r = 0, m = 0; for (let i = 0; i < n; i++) { const a = ph[i] - one[j][i], q = amp[j][i]; r += q * Math.cos(a); m += q * Math.sin(a); } th[j] = Math.atan2(m, r); got.push(Math.hypot(r, m)); av += got[j] / J; } for (let j = 0; j < J; j++) w[j] *= Math.min(3, av / Math.max(1e-9, got[j])); }
  ph.th = th; return ph;
}
/** Stiffness of a trap at a point along each axis, newtons per metre. */
export function stiffness(f, g, [x, y, z], d = 2e-4) { const F = (a, b, e) => f.force(g, a, b, e); return [(F(x - d, y, z)[0] - F(x + d, y, z)[0]) / 2 / d, (F(x, y - d, z)[1] - F(x, y + d, z)[1]) / 2 / d, (F(x, y, z - d)[2] - F(x, y, z + d)[2]) / 2 / d]; }
/** The strongest pull back towards the trap in each direction, from the force along a line of points. */
export function strength(f, g, [x, y, z], reach = 3.2e-3, n = 16) { let up = 0, down = 0, side = Infinity; for (let i = 1; i <= n; i++) { const d = reach * i / n; up = Math.max(up, f.force(g, x, y - d, z)[1]); down = Math.max(down, -f.force(g, x, y + d, z)[1]); } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let s = 0; for (let i = 1; i <= n; i++) { const d = 1.5 * reach * i / n, F = f.force(g, x + a * d, y, z + b * d); s = Math.max(s, -(F[0] * a + F[2] * b)); } side = Math.min(side, s); } return { up, down, side }; }
/** Drag on a small sphere: Schiller and Naumann's correction to Stokes' law. Returns newton-seconds per metre at a speed. */
export function drag(r, v, mu = 1.84e-5) { const Re = 2 * r * v * AIR.rho / mu; return 6 * Math.PI * mu * r * (1 + 0.15 * Re ** 0.687); }
/* ---------- What the beads do ---------- */
/** Paths the beads can follow. at(u, i, n, H) gives metres from the middle, u is distance travelled in metres, H the room between the plates. */
export const SHAPES = {
  orbit: { name: 'Orbit', max: 6, about: 'Beads circle in the middle, evenly spaced.', R: 0.016, at: (u, i, n) => { const a = u / 0.016 + i * 2 * Math.PI / n; return [0.016 * Math.cos(a), 0, 0.016 * Math.sin(a)]; } },
  helix: { name: 'Helix', max: 6, about: 'Two strands turn like a staircase.', R: 0.013, at: (u, i, n, H) => { const k = Math.ceil(n / 2), j = i >> 1, a = u / 0.013 + (i & 1) * Math.PI + j * 1.15, y = k > 1 ? (j / (k - 1) - 0.5) * Math.min(0.036, H - 0.05) : 0; return [0.013 * Math.cos(a), y, 0.013 * Math.sin(a)]; } },
  heart: { name: 'Heart', max: 1, about: 'One bead draws a heart.', R: 0.004, at: (u, i, n) => { const a = u / 0.0135 + i * Math.PI, s = Math.sin(a); return [0.00095 * 16 * s ** 3, 0.00095 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5), 0]; } },
  wave: { name: 'Wave', max: 6, about: 'A ring of beads rises and falls in turn.', R: 0.016, at: (u, i, n) => { const a = i * 2 * Math.PI / n; return [0.017 * Math.cos(a), 0.007 * Math.sin(u / 0.007 + a * 2), 0.017 * Math.sin(a)]; } },
  still: { name: 'Still', max: 6, about: 'Beads hang in a column, one above the other.', R: Infinity, at: (u, i, n) => [0, (i - (n - 1) / 2) * LAMBDA, 0] }
};
/** Where every bead should be, in metres, after travelling u metres. */
export function targets(c, u) { const s = SHAPES[c.shape] || SHAPES.orbit, n = Math.max(1, Math.min(s.max, c.count)); return Array.from({ length: n }, (_, i) => { const p = s.at(u, i, n, c.gap); return [p[0], p[1] + c.gap / 2, p[2]]; }); }
/** Extra drag seen on beads held by sound: Marrara and others measured 2.9 µN·s/m where still air gives 0.47. */
export const DRAGX = 2.9 / 0.47;
/** Beads flying in the field. Time steps are short against the bead's own wobble, which is a few hundred hertz at most. */
export class Beads {
  constructor(c) { this.reset(c); }
  reset(c) { this.c = c = structuredClone(c); this.g = gorkov(BEADS[c.bead] || BEADS.eps, c.dia); this.f = new Field(c); this.u = 0; this.t = 0; this.pts = targets(c, 0); this.x = this.pts.map(p => [...p]); this.v = this.pts.map(() => [0, 0, 0]); this.lost = this.pts.map(() => false); this.aim(); }
  /** New settings without putting the beads back. */
  change(c) { if (c.shape !== this.c.shape || c.count !== this.c.count || c.bead !== this.c.bead || c.dia !== this.c.dia || c.gap !== this.c.gap) return this.reset(c); const u = this.u; this.c = c = structuredClone(c); const ph = this.f.ph.slice(); this.f = new Field(c); this.f.set(ph); this.u = u; }
  aim() { this.pts = targets(this.c, this.u); this.f.set(this.ph = trap(this.c, this.f.arr, this.pts, this.ph?.th)); }
  step(dt, h = 2.5e-4, every = 4) { const n = Math.max(1, Math.round(dt / h)), { g, x, v, c } = this, w = (g.m - g.V * AIR.rho) * G, base = g.r, top = c.gap - g.r; for (let k = 0; k < n; k++) { if (k % every === 0) { this.u += c.speed * h * every; this.aim(); }
      for (let i = 0; i < x.length; i++) { const p = x[i], q = v[i]; if (this.lost[i] && p[1] <= base + 1e-6) continue; const F = this.lost[i] ? [0, 0, 0] : this.f.force(g, ...p), s = Math.hypot(...q), D = drag(g.r, s) * (this.lost[i] ? 1 : DRAGX), a = 1 / (1 + D * h / g.m); for (let j = 0; j < 3; j++) { q[j] = (q[j] + (F[j] - (j === 1 ? w : 0)) * h / g.m) * a; p[j] += q[j] * h; } const T = this.pts[i]; if (!this.lost[i] && Math.hypot(p[0] - T[0], p[1] - T[1], p[2] - T[2]) > LAMBDA * 0.6) this.lost[i] = true; if (p[1] < base) { p[1] = base; q[0] = q[1] = q[2] = 0; } if (p[1] > top) { p[1] = top; q[1] = 0; } } this.t += h; } }
}
/** Power one transducer takes, in watts, at 12 V. An assumption: Murata gives no figure. It grows with the square of the voltage. */
export const CAN_W = 0.1;
/** The figures for a levitator: how firmly the weakest bead is held, how fast it could go, power and loudness. */
export function evalLevitator(c, x = {}) {
  const g = gorkov(BEADS[c.bead] || BEADS.eps, c.dia), f = new Field(c), pts = targets(c, 0.004), w = (g.m - g.V * AIR.rho) * G; f.set(trap(c, f.arr, pts)); const S_ = pts.map(p => strength(f, g, p)), hold = Math.min(...S_.map(s => Math.min(s.up / w, 99))), side = Math.max(0, Math.min(...S_.map(s => s.side))), R = (SHAPES[c.shape] || SHAPES.orbit).R, D = drag(g.r, 0.3) * DRAGX;
  // Fastest steady lap: the sideways grip must supply both the turn and the drag.
  let lo = 0, hi = 6; for (let k = 0; k < 30; k++) { const v = (lo + hi) / 2; if (Math.hypot(R < 1 ? g.m * v * v / R : 0, D * v) < side) lo = v; else hi = v; } const n = f.on.reduce((a, q) => a + q, 0), can = CAN_W * (c.volts / 12) ** 2, watts = n * can * 1.15 + (x.watts ?? 0.6); let loud = 0; for (let i = 0; i < 12; i++) for (const y of [0, 0.5, 1]) { const a = i * Math.PI / 6, q = f.p(0.5 * Math.cos(a), c.gap * y, 0.5 * Math.sin(a)); loud = Math.max(loud, Math.hypot(...q)); }
  const p = pts[0]; let peak = 0; for (let d = -LAMBDA / 2; d <= LAMBDA / 2; d += LAMBDA / 24) peak = Math.max(peak, Math.hypot(...f.p(p[0], p[1] + d, p[2]))); const dB = q => 20 * Math.log10(Math.max(1e-9, q) / Math.SQRT2 / 20e-6); return { g, w, hold, side, vtop: lo, watts, can, n, loud: dB(loud), peak: dB(peak), stiff: stiffness(f, g, p), beads: pts.length, weak: hold < 1.5 || side < w * 0.15 };
}
const num = (v, d = 1) => v.toFixed(d), sgn = (v, f) => `${v >= 0 ? '+' : '−'}${f(Math.abs(v))}`;
export const LMETRICS = { hold: { name: 'Hold against gravity', fmt: v => `${num(v, v < 10 ? 1 : 0)}×`, good: 1, d: v => sgn(v, q => num(q) + '×'), eps: 0.05 }, vtop: { name: 'Fastest bead', fmt: v => `${num(v, 2)} m/s`, good: 1, d: v => sgn(v, q => num(q, 2) + ' m/s'), eps: 0.005 }, loud: { name: 'Sound half a metre away', fmt: v => `${num(v, 0)} dB`, good: -1, d: v => sgn(v, q => num(q) + ' dB'), eps: 0.05 }, lwatts: { name: 'Power', fmt: v => `${num(v)} W`, good: -1, d: v => sgn(v, q => num(q) + ' W'), eps: 0.05 }, cost: { name: 'Unit cost (est.)', fmt: v => `$${num(v, 0)}`, good: -1, d: v => sgn(v, q => '$' + num(q, 2)), eps: 0.005 } };
/** One lap of the pattern as phase steps for every transducer, the way the firmware plays it: lower plate LS1 to LS37, then the upper plate. */
export function lap(c, n = 128) {
  const L = { orbit: 0.016, helix: 0.013, heart: 0.0135, wave: 0.007 }[c.shape], len = L ? 2 * Math.PI * L : 0, N = len && c.speed ? n : 1, f = new Field(c), q = c.steps || 16, out = []; let th; for (let k = -N; k < N; k++) { const pts = targets(c, (k + N) % N / N * len), ph = trap(c, f.arr, pts, th); th = ph.th; if (k >= 0) out.push(Array.from(ph, a => ((Math.round(a / 2 / Math.PI * q) % q) + q) % q)); }
  return { frames: out, len, rate: len && c.speed ? N * c.speed / len : 0, steps: q };
}
/** How far away the sound drops below a level, in metres, from the level half a metre away. It leaves out that air soaks up a little on the way. */
export const quietAt = (loud, limit = 100) => 0.5 * 10 ** ((loud - limit) / 20);
