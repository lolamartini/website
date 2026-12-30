// How far the aircraft can go and come back: power against airspeed for the battery, and a two-ray link budget for the radios.
import { airspeedFactor, topSpeed, peak, G0 } from './vehicle.js';
/** Battery power in level flight at airspeed u, in watts. */
export function cruisePower(q, u, V = q.B.ocv(0.55)) {
  const W = q.mass * G0, cda = q.v.cda * (1 + q.v.payload.mass * 0.6), D = 0.5 * q.rho * cda * u * u, th = Math.atan(D / W), T = Math.hypot(W, D) / q.F.n, p = q.P, m = q.M, n = Math.sqrt(T / (p.Ct * q.rho * p.D ** 4)), Q = p.Cp * q.rho * n * n * p.D ** 5 / (2 * Math.PI) * airspeedFactor(p, T, u * Math.sin(th), u * Math.cos(th), q.rho), I = Q / m.Kt + m.I0, Vm = I * m.R + n * 60 / m.kv, e = q.esc, loss = 2 * (e.rds || 0.0012) * I * I + V * I * (e.tsw || 28e-9) * (e.fsw || 48e3) + 0.35; return (Vm * I + loss) * q.F.n + q.aux;
}
export function reach(e, wind = 0) {
  const top = e.vmax ?? topSpeed(e, peak(e)), U = [], P = []; for (let u = 0; u <= top; u += 0.25) { U.push(u); P.push(cruisePower(e, u)); } let li = 0, ri = -1, rb = Infinity; P.forEach((p, i) => { if (p < P[li]) li = i; const g = U[i] - wind; if (g > 0.5) { const c = p * (1 / g + 1 / (U[i] + wind)); if (c < rb) { rb = c; ri = i; } } });
  const wh = e.endurance * P[0] / 3600; return { U, P, wh, loiter: { u: U[li], p: P[li], t: wh * 3600 / P[li] }, best: ri < 0 ? null : { u: U[ri], p: P[ri], radius: wh * 3600 / rb }, top };
}
/** Typical figures for hobby links. Sensitivity is for the usual long-range setting of each. Local law may allow less power. */
export const LINKS = { elrs24: { name: 'Control, 2.4 GHz LoRa, 100 mW', mhz: 2440, dbm: 20, sens: -105, gain: 2 }, elrs900: { name: 'Control, 900 MHz LoRa, 100 mW', mhz: 915, dbm: 20, sens: -112, gain: 1.5 }, tele: { name: 'Telemetry, 900 MHz, 100 mW', mhz: 915, dbm: 20, sens: -103, gain: 2 }, video: { name: 'Digital video, 5.8 GHz, 500 mW', mhz: 5800, dbm: 27, sens: -92, gain: 2 }, wifi: { name: 'Wi-Fi video, 2.4 GHz, 100 mW', mhz: 2440, dbm: 20, sens: -88, gain: 2 } };
/** Received power over flat ground: the direct ray plus one reflection, using the envelope beyond the last null. Meters in, dBm out. */
export function received(l, d, h1 = 1.5, h2 = 40) { const lam = 299.79 / l.mhz, fspl = 20 * Math.log10(4 * Math.PI * d / lam), ground = 40 * Math.log10(d) - 20 * Math.log10(h1 * h2); return l.dbm + 2 * l.gain - Math.max(fspl, ground); }
export function linkRange(l, alt = 40, fade = 12, body = 3) { const need = l.sens + fade + body; let a = 1, b = 3.6e3 * (Math.sqrt(1.5) + Math.sqrt(alt)) * 1.15; if (received(l, b, 1.5, alt) > need) return { d: b, by: 'horizon' }; for (let i = 0; i < 40; i++) { const c = Math.sqrt(a * b); received(l, c, 1.5, alt) > need ? a = c : b = c; } return { d: a, by: 'signal' }; }
