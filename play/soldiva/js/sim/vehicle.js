// Vehicle physics shared by sizing, the live scoreboard, and the flight simulator.
export const G0 = 9.80665, RHO0 = 1.225;
/** Static propeller coefficients from geometry fitted to 28 propellers measured by the University of Illinois (physics/data.js). A real one is typically within 13% in thrust and 20% in power. */
export function prop(dIn, pIn, blades = 2) { const D = dIn * 0.0254, pd = pIn / dIn, k = blades / 2, Ct = (0.072 + 0.08 * pd) * k ** 0.75, Cp = (0.002 + 0.09 * pd) * k ** 1.05; return { dIn, pIn, blades, D, Ct, Cp, mass: 0.00042 * dIn ** 2.05 * k ** 0.8 * 0.36, J: 0 }; }
/** Brushless motor from stator size and winding. Constants scale from common hobby and survey motors. */
export function motor(sd, sh, kv) { const x = sd * sd * sh / 3388, Kt = 60 / (2 * Math.PI * kv), Km2 = 5.96e-4 * x ** 1.6; return { sd, sh, kv, Kt, R: Kt * Kt / Km2, I0: 1.5 * (kv / 1750) ** 0.9 * x ** 0.1, mass: 0.033 * x ** 0.85, heat: 60 * x ** 0.7, name: `${String(sd).padStart(2, '0')}${String(sh).padStart(2, '0')}, ${Math.round(kv)} KV`, J: 0.5 * 0.033 * x ** 0.85 * 0.6 * (sd * 0.6e-3) ** 2 }; }
export const CELLS = { lipo: { name: 'LiPo pouch', whkg: 185, r: 0.0036, v: [3.3, 3.62, 3.70, 3.74, 3.78, 3.83, 3.90, 3.98, 4.06, 4.13, 4.2], c: 45, vmin: 3.4 }, liion: { name: 'Li-ion 21700, high power', whkg: 235, r: 0.013, v: [2.9, 3.2, 3.36, 3.46, 3.54, 3.62, 3.70, 3.80, 3.92, 4.05, 4.18], c: 11, vmin: 3.0 }, liionE: { name: 'Li-ion 21700, ordinary', whkg: 245, r: 0.02, v: [2.9, 3.2, 3.36, 3.46, 3.54, 3.62, 3.70, 3.80, 3.92, 4.05, 4.18], c: 5, vmin: 3.0 } };
export function battery(kind, s, ah) { const c = CELLS[kind]; return { kind, s, ah, wh: s * ah * 3.7, r: s * c.r * 5 / ah + 0.004, mass: s * ah * 3.7 / c.whkg, imax: ah * c.c, vmin: c.vmin * s, ocv: soc => { const x = Math.max(0, Math.min(1, soc)) * 10, i = Math.min(9, Math.floor(x)); return s * (c.v[i] + (c.v[i + 1] - c.v[i]) * (x - i)); } }; }
/** Everything about one motor producing a given thrust from a supply voltage. */
export function driveFor(T, m, p, V, esc = {}, rho = RHO0) {
  const n = Math.sqrt(Math.max(0, T) / (p.Ct * rho * p.D ** 4)), Q = p.Cp * rho * n * n * p.D ** 5 / (2 * Math.PI), I = Q / m.Kt + m.I0, Vm = I * m.R + n * 60 / m.kv, duty = Vm / V, rds = esc.rds || 0.0012, fsw = esc.fsw || 48e3, tsw = esc.tsw || 28e-9;
  const cond = I * I * rds * 2, sw = 0.5 * V * I * tsw * 2 * fsw + 0.35, Pm = Vm * I, Pin = Pm + cond + sw; return { n, rpm: n * 60, Q, I, Vm, duty, shaft: Q * 2 * Math.PI * n, copper: I * I * m.R, cond, sw, esc: cond + sw, P: Pin, ibat: Pin / V };
}
export function maxThrust(m, p, V, esc, rho) { let a = 0, b = 400; for (let i = 0; i < 40; i++) { const c = (a + b) / 2, d = driveFor(c, m, p, V, esc, rho); if (d.duty > 0.97 || d.copper > m.heat * 1.6 || d.I > (esc?.imax || 1e9)) b = c; else a = c; } return a; }
/** Rotor shaft power in moving air, as a multiple of the hover power at the same thrust. ax: airspeed up through the shaft, side: across the disc.
 *  Momentum theory for the induced part (with 15% loss over ideal), profile drag growing with advance ratio. */
export function airspeedFactor(p, T, ax, side, rho = RHO0) {
  if (!(T > 0.01)) return 1; const A = Math.PI * p.D * p.D / 4, vh = Math.sqrt(T / (2 * rho * A)), n = Math.sqrt(T / (p.Ct * rho * p.D ** 4)), P0 = p.Cp * rho * n ** 3 * p.D ** 5, Pp = Math.max(0.1 * P0, P0 - 1.15 * T * vh), c = Math.max(-0.4 * vh, ax); let vi = vh;
  for (let i = 0; i < 12; i++) vi = 0.5 * vi + 0.5 * vh * vh / Math.max(0.2 * vh, Math.hypot(side, c + vi)); const mu = side / (Math.PI * n * p.D); return Math.max(0.35, (1.15 * T * vi + T * c + Pp * (1 + 4.65 * mu * mu)) / P0);
}
/** Fastest level flight: enough thrust left once the air rushes in, enough shaft power, and no more than 49 degrees of tilt. */
export function topSpeed(q, full) {
  const v = q.v, W = q.mass * G0, cda = v.cda * (1 + v.payload.mass * 0.6), run = full.n * v.pitchIn * 0.0254 * 1.2, ok = u => { const D = 0.5 * q.rho * cda * u * u, th = Math.atan(D / W), T = Math.hypot(W, D) / q.F.n; return th < 0.85 && T < full.T * 0.9 * Math.max(0, 1 - u * Math.sin(th) / run) && (full.shaft || 1e9) > airspeedFactor(q.P, T, u * Math.sin(th), u * Math.cos(th), q.rho) * driveFor(T, q.M, q.P, full.V || 1, q.esc, q.rho).shaft; }; let a = 0, b = 90; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; ok(c) ? a = c : b = c; } return a;
}
/** Highest thrust per motor once the battery sags under all of them together. */
export function peak(q, soc = 0.6) { let a = 0, b = maxThrust(q.M, q.P, q.B.ocv(soc), q.esc, q.rho), out = null; const at = T => { let V = q.B.ocv(soc), d; for (let i = 0; i < 12; i++) { d = driveFor(T, q.M, q.P, V, q.esc, q.rho); V = 0.5 * V + 0.5 * (q.B.ocv(soc) - (d.ibat * q.F.n + q.aux / V) * q.B.r); if (!(V > 1)) return null; } const I = d.ibat * q.F.n + q.aux / V; return V < q.B.vmin * 0.92 || d.duty > 0.97 || I > q.B.imax ? null : { ...d, V, Ipack: I, T }; }; for (let i = 0; i < 26; i++) { const c = (a + b) / 2, r = at(c); if (r) { a = c; out = r; } else b = c; } return out || { ...driveFor(0.01, q.M, q.P, q.B.ocv(soc), q.esc), T: 0.01, V: q.B.ocv(soc), Ipack: 0 }; }
/** Carbon-fiber airframe sized from the propeller and arm loads. */
/** Motor radius that keeps the blades clear of each other and of the standoffs. */
function armReach(n, D, gap, [sx, sy]) {
  let R = (D + gap) / (2 * Math.sin(Math.PI / n)); const need = D / 2 + 0.0026 + 0.004, tight = r => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI, x = Math.abs(r * Math.cos(a)), y = Math.abs(r * Math.sin(a)); if (Math.hypot(x - sx, y - sy) < need) return true; } return false; }; while (R < 1 && tight(R)) R += 0.0005; return R;
}
export function frame(v) {
  const n = v.arms || 4, D = v.propIn * 0.0254, tipGap = 0.012 + D * 0.06, pL = Math.max(0.115, 0.07 + D * 0.32), quad = n === 4, bolts = quad ? [0.01525 * Math.SQRT2, 0.029] : [0.031, 0.0405], x0 = quad ? 0.014 : 0.025, pW = Math.max(quad ? 0.05 : 0.092, 0.044 + D * 0.03), post = [quad ? pL / 2 - 0.007 : (pW / 2 - 0.007) / Math.tan(Math.PI / (n === 6 ? 3 : 4)), pW / 2 - 0.007], R = armReach(n, D, tipGap, post), root = bolts[1] + 0.003, L = R - root, t = v.armT * 1e-3, w = v.armW * 1e-3, rho = 1600, E = 62e9, plate = pL * pW, arms = n * (L * w + 0.0009) * t * rho, plates = plate * (0.002 + 0.002) * rho, hw = 0.022 + 0.0012 * v.propIn; const I = w * t ** 3 / 12; return { post, n, R, L, w, t, I, E, mass: arms + plates + hw, arms, plates, hw, wheelbase: 2 * R, bolts, x0, plateL: pL, plateW: pW, k: 3 * E * I / L ** 3, f1: (tip) => Math.sqrt(3 * E * I / L ** 3 / (tip + 0.24 * rho * w * t * L)) / (2 * Math.PI), stress: F => F * L * (t / 2) / I };
}
export const DEFAULT_VEHICLE = { arms: 4, propIn: 7, pitchIn: 3.5, blades: 2, sd: 28, sh: 7, kv: 1300, chem: 'liion', s: 6, ah: 5, bulk: { uF: 470, esr: 0.025 }, armT: 6, armW: 14, payload: { mass: 0.12, watts: 4.5, name: 'Camera' }, avionics: { mass: 0.045, watts: 3.5 }, wiring: 0.035, cda: 0.018, wind: 5 };
export function buildVehicle(v, x = {}) {
  const P = prop(v.propIn, v.pitchIn, v.blades), M = motor(v.sd, v.sh, v.kv), B = battery(v.chem, v.s, v.ah), F = frame(v), esc = { rds: 0.0011, fsw: 48e3, imax: 60, ...x.esc }, bm = x.boardMass ?? 0.045; const items = [['Battery', B.mass], ['Motors', M.mass * F.n], ['Airframe', F.mass], ['Payload', v.payload.mass], ['Electronics', bm + v.avionics.mass], ['Propellers', P.mass * F.n], ['Wiring', v.wiring + 0.004 * v.propIn]]; const mass = items.reduce((a, i) => a + i[1], 0);
  return { v, P, M, B, F, esc, mass, items, aux: v.payload.watts + v.avionics.watts + (x.boardWatts || 0), rho: RHO0 };
}
/** Hover endurance by stepping the battery down with voltage sag, leaving a landing reserve. */
export function endurance(q, thrustScale = 1, reserve = 0.15) {
  const T = q.mass * G0 / q.F.n * thrustScale; let soc = 1, t = 0, wh = 0, first = null, last = null, V = q.B.ocv(1); const dt = 5; for (; t < 4 * 3600; t += dt) { const o = q.B.ocv(soc); let d; for (let i = 0; i < 6; i++) { d = driveFor(T, q.M, q.P, V, q.esc, q.rho); V = 0.5 * V + 0.5 * (o - (d.ibat * q.F.n + q.aux / V) * q.B.r); } const I = d.ibat * q.F.n + q.aux / V; if (!Number.isFinite(V) || V < q.B.vmin || d.duty > 0.95) break; last = { ...d, V, Ipack: I }; first ||= last; soc -= I * dt / 3600 / q.B.ah; wh += V * I * dt / 3600; if (soc < reserve) break; } return { t, first, last, wh, soc };
}
export function evaluateVehicle(v, x) {
  const q = buildVehicle(v, x), e = endurance(q), T1 = q.mass * G0 / q.F.n, full = peak(q), tmax = full.T, tw = tmax / T1, vmax = topSpeed(q, full);
  let h = e.first; if (h?.Ipack === undefined) { const V = q.B.ocv(1), d = driveFor(T1, q.M, q.P, V, q.esc); h = { ...d, V, Ipack: d.ibat * q.F.n + q.aux / V }; } // it cannot hover: show what hovering would take
  return { ...q, hover: h, endurance: e.t, tmax, tw, vmax, full, ibatMax: full.Ipack, armHz: q.F.f1(q.M.mass + q.P.mass + 0.012), armStress: q.F.stress(tmax), hoverRpm: h.rpm, tipMach: Math.PI * q.P.D * full.n / 343, discLoad: T1 / (Math.PI * q.P.D ** 2 / 4), feasible: e.t > 30 && tw > 1.3 };
}
/** Search thousands of real builds for one that meets a mission. Yields progress so the page can show the search. */
export function* compileMission(req, x) {
  const { payload, minutes, wind = 8, maxSpan = 1.2, goal = 'light' } = req, best = []; let tried = 0; const stators = [[14, 4], [18, 4], [20, 4], [22, 7], [23, 6], [25, 7], [28, 7], [28, 10], [31, 10], [35, 8], [40, 6], [41, 10], [50, 8]];
  for (const D of [5, 6, 7, 8, 9, 10, 11, 12, 13, 15]) { for (const pd of [0.4, 0.5, 0.62]) for (const chem of ['lipo', 'liion']) for (const s of [4, 6]) for (const [sd, sh] of stators) {
    if (sd * sd * sh / 3388 < 0.05 * D * 0.8 || sd * sd * sh / 3388 > D * 0.75) continue;
    for (const tipSpeed of [118, 145, 172]) { const n = tipSpeed / (Math.PI * D * 0.0254), kv = n * 60 / (s * 3.7 * 0.68); let lo = null;
      for (const ah of [1.3, 1.8, 2.5, 3.3, 4, 5, 6.5, 8, 10, 13, 16, 20]) { if (chem === 'liion' && ah < 4) continue; tried++; const v = { ...DEFAULT_VEHICLE, propIn: D, pitchIn: +(D * pd).toFixed(1), sd, sh, kv: Math.round(kv / 10) * 10, chem, s, ah, payload, wind, armT: D < 6 ? 5 : D < 9 ? 6 : 8, armW: 9 + D * 0.8, cda: 0.008 + D * 0.0014 }; const F = frame(v); if (F.wheelbase + D * 0.0254 > maxSpan) break; const r = quick(v, x); if (!r) continue; if (r.tw < 1.75 || r.vmax < wind * 1.5) continue; if (r.t >= minutes * 60) { lo = { v, ...r }; break; } }
      if (lo) { lo.score = goal === 'light' ? lo.mass : goal === 'small' ? lo.v.propIn * 0.1 + lo.mass * 0.2 : -lo.t / lo.mass; best.push(lo); } } } best.sort((a, b) => a.score - b.score); best.length = Math.min(best.length, 40); yield { tried, best: best[0], D }; }
  const picks = []; for (const c of best) { if (picks.some(p => p.v.propIn === c.v.propIn && p.v.chem === c.v.chem)) continue; const b = clearArms(c, req, x); if (b) picks.push(b); if (picks.length === 3) break; } yield { tried, done: true, picks };
}
/** Keep the arms from ringing at the hover rate: the lightest arm that stays a fifth away and still meets the mission, with the full battery model. */
function clearArms(b, req, x) {
  const wide = b.v.armW, ts = [b.v.armT, 5, 6, 8, 10], ws = [1, 0.85, 1.15, 1.3, 1.5]; let out = null; for (const armT of ts) for (const k of ws) { const v = { ...b.v, armT, armW: +(wide * k).toFixed(1) }, r = quick(v, x); if (!r || r.tw < 1.75 || r.vmax < (req.wind ?? 8) * 1.5 || (out && r.mass >= out.mass)) continue; const e = evaluateVehicle(v, x), q = e.armHz / (e.hoverRpm / 60); if ((q > 0.8 && q < 1.2) || e.endurance < req.minutes * 60) continue; out = { ...b, v, ...r, t: e.endurance }; if (armT === ts[0] && k === 1) return out; } return out;
}
function quick(v, x) { const q = buildVehicle(v, x), T = q.mass * G0 / q.F.n, V = q.B.ocv(0.5) * 0.985, d = driveFor(T, q.M, q.P, V, q.esc); if (d.duty > 0.72 || d.copper > q.M.heat * 0.4) return null; const I = d.ibat * q.F.n + q.aux / V; if (I > q.B.imax * 0.5) return null; const t = q.B.ah * 0.83 / I * 3600, full = peak(q), tm = full.T, tw = tm / T; return { t, mass: q.mass, tw, vmax: topSpeed(q, full) }; }
