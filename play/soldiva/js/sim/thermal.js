// Board heat: copper-aware in-plane conduction, convection, and radiation from both faces, component heat under its own footprint.
import { copperGrid, cuThickness, cg } from './copper.js';
import { courtyard, part } from '../core/model.js';
const KCU = 390, KFR = 0.8, CCU = 3.45e6, CFR = 1.85e6 * 1.0;
/** Chip to board, K/W, from a datasheet's chip-to-air figure, which already contains a test board. 55%, up to 75: compared with 18 packages in physics/data.js. Figures under 5 are chip to case. */
export const chipToBoard = rth => !rth ? 20 : rth < 5 ? rth : Math.min(75, rth * 0.55);
/** The same for a part. psi is its datasheet's own figure: chip to board or chip to terminal. AP2112 and MCP1703 publish only chip to case, which is used instead and probably reads too warm. */
export const toBoard = p => p.psi ?? chipToBoard(p.rth);
export class BoardHeat {
  constructor(b, fills, { g = 1, air = 25, h = 12 } = {}) {
    const C = copperGrid(b, fills, null, g, 4); this.b = b; Object.assign(this, { W: C.W, H: C.H, g, x0: C.x0, y0: C.y0, air }); const N = this.N = C.W * C.H, tk = b.stack.reduce((a, s) => a + s.h, 0) * 1e-3; this.k = new Float64Array(N); this.c = new Float64Array(N); const gm = g * 1e-3;
    for (let i = 0; i < N; i++) { let k = KFR * tk, c = CFR * tk; for (const l of ['F', 'In1', 'In2', 'B']) { const t = cuThickness(b, l) * 1e-3 * C.layers[l][i]; k += KCU * t * Math.pow(C.layers[l][i], 0.3); c += CCU * t; } this.k[i] = k; this.c[i] = c * gm * gm; }
    this.T = new Float64Array(N).fill(air); this.setAir(h); this.area = gm * gm; this.src = new Float64Array(N);
  }
  setAir(h, air = this.air) { this.h = h; this.air = air; this.hA = (2 * h + 2 * 5.2) * (this.g * 1e-3) ** 2; }
  /** power: {ref: watts}, plus optional copper loss spread evenly. */
  setPower(power, spread = 0) {
    this.power = power; this.src.fill(spread / this.N); const { g, W, H, x0, y0 } = this;
    for (const c of this.b.comps) { const p = power[c.ref]; if (!p || c.x == null) continue; const cy = courtyard(c), cells = []; const f = 0.8; for (let j = Math.max(0, Math.floor((c.y - cy.h * f / 2 - y0) / g)); j <= Math.min(H - 1, Math.floor((c.y + cy.h * f / 2 - y0) / g)); j++) for (let i = Math.max(0, Math.floor((c.x - cy.w * f / 2 - x0) / g)); i <= Math.min(W - 1, Math.floor((c.x + cy.w * f / 2 - x0) / g)); i++) cells.push(j * W + i); for (const q of cells) this.src[q] += p / cells.length; }
  }
  solve(dt) {
    const { N, W, H, k, c, T, hA, air, src } = this, rhs = new Float64Array(N), D = new Float64Array(N), cap = dt ? 1 / dt : 0, gx = new Float64Array(N), gy = new Float64Array(N);
    for (let i = 0; i < N; i++) { D[i] = hA + c[i] * cap; rhs[i] = src[i] + hA * air + c[i] * cap * T[i]; } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * W + i; if (i + 1 < W) { const q = 2 * k[a] * k[a + 1] / (k[a] + k[a + 1]); gx[a] = q; D[a] += q; D[a + 1] += q; } if (j + 1 < H) { const q = 2 * k[a] * k[a + W] / (k[a] + k[a + W]); gy[a] = q; D[a] += q; D[a + W] += q; } }
    const mul = (x, y) => { for (let i = 0; i < N; i++) y[i] = D[i] * x[i]; for (let a = 0; a < N; a++) { if (gx[a]) { y[a] -= gx[a] * x[a + 1]; y[a + 1] -= gx[a] * x[a]; } if (gy[a]) { y[a] -= gy[a] * x[a + W]; y[a + W] -= gy[a] * x[a]; } } }; cg(N, mul, rhs, T, D, 1e-6, 2000); return this;
  }
  at(x, y) { const i = Math.max(0, Math.min(this.W - 1, Math.floor((x - this.x0) / this.g))), j = Math.max(0, Math.min(this.H - 1, Math.floor((y - this.y0) / this.g))); return this.T[j * this.W + i]; }
  /** Junction estimate per part: board temperature under it plus its own thermal resistance to the board. */
  parts() { const out = {}; for (const c of this.b.comps) if (c.x != null) { const p = part(c.part), w = this.power?.[c.ref] || 0, tb = this.at(c.x, c.y); out[c.ref] = { board: tb, junction: tb + w * toBoard(p), watts: w, limit: p.tj || 125 }; } return out; }
}
