// Land patterns, in millimetres, y pointing down, pin 1 top-left, numbered counter-clockwise from above.
// pad: {n, x, y, w, h, s:'rect'|'round'|'rr', d:[dw,dh] for plated holes, np:true for unplated, rot}
const cache = new Map();
const P = (n, x, y, w, h, s = 'rr', extra) => ({ n: String(n), x, y, w, h, s, ...extra });
const chip = (px, w, h, bl, bw, bz, kind = 'chip') => ({ pads: [P(1, -px, 0, w, h), P(2, px, 0, w, h)], body: { kind, l: bl, w: bw, h: bz }, cy: [px * 2 + w + 0.3, Math.max(h, bw) + 0.3] });
export function dual(n, pitch, span, pw, pl, bw, bl, bz, kind = 'soic') {
  const pads = [], m = n / 2; for (let i = 0; i < m; i++) pads.push(P(i + 1, -span / 2, (i - (m - 1) / 2) * pitch, pl, pw));
  for (let i = 0; i < m; i++) pads.push(P(m + i + 1, span / 2, ((m - 1) / 2 - i) * pitch, pl, pw));
  return { pads, body: { kind, l: bw, w: bl, h: bz, pitch, n, lead: span }, cy: [span + pl + 0.3, bl + 0.4], pin1: true };
}
export function quad(n, pitch, span, pw, pl, body, bz) {
  const pads = [], m = n / 4, o = i => (i - (m - 1) / 2) * pitch, s = span / 2;
  for (let i = 0; i < m; i++) pads.push(P(i + 1, -s, o(i), pl, pw));
  for (let i = 0; i < m; i++) pads.push(P(m + i + 1, o(i), s, pw, pl));
  for (let i = 0; i < m; i++) pads.push(P(2 * m + i + 1, s, -o(i), pl, pw));
  for (let i = 0; i < m; i++) pads.push(P(3 * m + i + 1, -o(i), -s, pw, pl));
  return { pads, body: { kind: 'qfp', l: body, w: body, h: bz, pitch, n, lead: span }, cy: [span + pl + 0.3, span + pl + 0.3], pin1: true };
}
const GEN = {
  R0402: () => chip(0.48, 0.56, 0.62, 1.0, 0.5, 0.35, 'res'), C0402: () => chip(0.48, 0.56, 0.62, 1.0, 0.5, 0.5, 'cap'),
  R0603: () => chip(0.8, 0.8, 0.95, 1.6, 0.8, 0.45, 'res'), C0603: () => chip(0.8, 0.8, 0.95, 1.6, 0.8, 0.8, 'cap'),
  LED0603: () => ({ ...chip(0.8, 0.8, 0.95, 1.6, 0.8, 0.55, 'led'), pin1: true }),
  C0805: () => chip(0.95, 1.0, 1.45, 2.0, 1.25, 1.25, 'cap'), R0805: () => chip(0.95, 1.0, 1.45, 2.0, 1.25, 0.5, 'res'),
  C1206: () => chip(1.48, 1.15, 1.8, 3.2, 1.6, 1.6, 'cap'), C1210: () => chip(1.48, 1.15, 2.7, 3.2, 2.5, 2.5, 'cap'),
  R2512: () => chip(2.9, 1.6, 3.3, 6.35, 3.2, 0.6, 'shunt'),
  R2512K: () => ({ pads: [P(1, -2.9, 0.45, 1.6, 2.4), P(2, 2.9, 0.45, 1.6, 2.4), P(3, -2.9, -1.325, 1.6, 0.65), P(4, 2.9, -1.325, 1.6, 0.65)], body: { kind: 'shunt', l: 6.35, w: 3.2, h: 0.6 }, cy: [7.7, 3.6] }),
  SOD123: () => ({ ...chip(1.65, 0.9, 1.2, 2.7, 1.6, 1.1, 'diode'), pin1: true }),
  SMA: () => ({ ...chip(2.0, 2.0, 1.8, 4.3, 2.6, 2.2, 'diode'), pin1: true }), SMB: () => ({ ...chip(2.15, 2.3, 2.3, 4.5, 3.6, 2.3, 'diode'), pin1: true }),
  L4020: () => chip(1.5, 1.4, 3.7, 4.0, 4.0, 2.0, 'ind'), L6030: () => chip(2.2, 1.9, 5.6, 6.0, 6.0, 3.0, 'ind'),
  SOT23: () => ({ pads: [P(1, -0.94, -0.95, 1.475, 0.6), P(2, -0.94, 0.95, 1.475, 0.6), P(3, 0.94, 0, 1.475, 0.6)], body: { kind: 'sot', l: 1.3, w: 2.9, h: 1.0, lead: 2.4, n: 3 }, cy: [3.7, 3.2], pin1: true }),
  SOT235: () => { const f = dual(6, 0.95, 2.275, 0.6, 1.325, 1.6, 2.9, 1.15, 'sot'); f.pads = f.pads.filter(p => p.n !== '5').map(p => p.n === '6' ? { ...p, n: '5' } : p); f.body.n = 5; return f; },
  SOT236: () => dual(6, 0.95, 2.275, 0.6, 1.325, 1.6, 2.9, 1.15, 'sot'),
  SC705: () => { const f = dual(6, 0.65, 1.675, 0.35, 1.025, 1.25, 2.0, 1.0, 'sot'); f.pads = f.pads.filter(p => p.n !== '5').map(p => p.n === '6' ? { ...p, n: '5' } : p); f.body.n = 5; return f; },
  SOT89: () => ({ pads: [P(1, -1.95, -1.5, 1.3, 0.9), P(2, -1.6, 0, 2.0, 0.9), P(2, 0.4375, 0, 3.125, 1.733), P(3, -1.95, 1.5, 1.3, 0.9)], body: { kind: 'sot', l: 2.5, w: 4.5, h: 1.5, lead: 4.0, n: 3 }, cy: [5.4, 4.8], pin1: true }),
  SOT23A: () => ({ pads: [P(1, -1.35, -0.95, 1.0, 0.6), P(2, -1.35, 0.95, 1.0, 0.6), P(3, 1.35, 0, 1.0, 0.6)], body: { kind: 'sot', l: 1.5, w: 2.9, h: 1.3, lead: 2.8, n: 3 }, cy: [4.0, 3.2], pin1: true }),
  SOIC8: () => dual(8, 1.27, 4.95, 0.6, 1.95, 3.9, 4.9, 1.75), HSOIC8: () => { const f = dual(8, 1.27, 5.4, 0.6, 1.55, 3.9, 4.9, 1.6); f.pads.push(P(9, 0, 0, 2.71, 3.4, 'rr')); return f; }, SOIC8W: () => dual(8, 1.27, 7.175, 0.65, 1.625, 5.28, 5.28, 2.1),
  TSSOP16: () => dual(16, 0.65, 5.725, 0.4, 1.475, 4.4, 5, 1.1),
  US10: () => ({ // Murata MA40S4S: a can 9.9 mm across and 7.1 mm high on two 0.64 mm legs 5 mm apart. The room kept is a little under the can's height on the page, so that cans can nest in a honeycomb.
    pads: [P(1, -2.5, 0, 1.6, 1.6, 'rect', { d: [0.9, 0.9] }), P(2, 2.5, 0, 1.6, 1.6, 'round', { d: [0.9, 0.9] })], body: { kind: 'can', l: 9.9, w: 9.9, h: 7.1 }, cy: [10.1, 8.7], pin1: true }),
  TSSOP20: () => dual(20, 0.65, 5.725, 0.4, 1.475, 4.4, 6.5, 1.1),
  LQFP64: () => quad(64, 0.5, 11.35, 0.3, 1.475, 10, 1.45), LQFP32: () => quad(32, 0.8, 8.35, 0.5, 1.5, 7, 1.45),
  LGA14: () => { // ICM-42688-P, 3.0 x 2.5 mm: 1-4 left, 5-7 bottom, 8-11 right, 12-14 top
    const pads = []; for (let i = 0; i < 4; i++) pads.push(P(i + 1, -1.1625, -0.75 + i * 0.5, 0.625, 0.35)); for (let i = 0; i < 3; i++) pads.push(P(5 + i, -0.5 + i * 0.5, 0.9125, 0.35, 0.625));
    for (let i = 0; i < 4; i++) pads.push(P(8 + i, 1.1625, 0.75 - i * 0.5, 0.625, 0.35)); for (let i = 0; i < 3; i++) pads.push(P(12 + i, 0.5 - i * 0.5, -0.9125, 0.35, 0.625));
    return { pads, body: { kind: 'lga', l: 3.0, w: 2.5, h: 0.91 }, cy: [3.5, 3.0], pin1: true }; },
  LGA10: () => ({ // BMP388, 2.0 x 2.0 mm. Pin 1 is on the top row, right of centre (Bosch drawing).
    pads: [P(1, 0.25, -0.7625, 0.25, 0.275), P(2, -0.25, -0.7625, 0.25, 0.275), P(3, -0.7625, -0.5, 0.275, 0.25), P(4, -0.7625, 0, 0.275, 0.25), P(5, -0.7625, 0.5, 0.275, 0.25), P(6, -0.25, 0.7625, 0.25, 0.275), P(7, 0.25, 0.7625, 0.25, 0.275), P(8, 0.7625, 0.5, 0.275, 0.25), P(9, 0.7625, 0, 0.275, 0.25), P(10, 0.7625, -0.5, 0.275, 0.25)],
    body: { kind: 'baro', l: 2, w: 2, h: 0.75 }, cy: [2.5, 2.5], pin1: true }),
  PDFN56: () => { // TI Q5B recommended land
    const pads = []; for (let i = 0; i < 4; i++) pads.push(P(i + 1, -2.77, -1.905 + i * 1.27, 1.372, 0.71)); for (let i = 0; i < 4; i++) pads.push(P(8 - i, 3.111, -1.905 + i * 1.27, 0.69, 0.71)); pads.push(P(5, 0.941, 0, 3.85, 4.52, 'rr')); return { pads, body: { kind: 'fet', l: 6, w: 5, h: 1.0 }, cy: [7.2, 5.4], pin1: true }; },
  VQFN16: () => { // TI RGT0016C, 3 x 3 mm with a 1.68 mm pad beneath (drawing 4222419/E)
    const f = quad(16, 0.5, 2.8, 0.24, 0.6, 3, 1); f.pads.push(P(17, 0, 0, 1.68, 1.68, 'rr')); f.body.kind = 'lga'; f.cy = [3.7, 3.7]; return f; },
  USON6: () => { // TI DNP0006A, 2 x 2 mm light sensor with a clear lid (drawing 4221434/C)
    const f = dual(6, 0.65, 1.9, 0.25, 0.5, 2, 2, 0.65, 'baro'); f.pads.push(P(7, 0, 0, 0.65, 1.35)); f.cy = [2.7, 2.5]; return f; },
  ESPMINI: () => { // Espressif ESP32-S3-MINI-1, 15.4 x 20.5 mm (datasheet v1.7, figure 11-1). The antenna end, towards the top, hangs over the board edge.
    const pads = [], o = i => -5.95 + i * 0.85; for (let i = 0; i < 15; i++) pads.push(P(i + 1, -7, o(i), 0.8, 0.4)); for (let i = 0; i < 15; i++) pads.push(P(16 + i, o(i), 7, 0.4, 0.8)); for (let i = 0; i < 15; i++) pads.push(P(31 + i, 7, -o(i), 0.8, 0.4)); for (let i = 0; i < 15; i++) pads.push(P(46 + i, -o(i), -7, 0.4, 0.8));
    for (const x of [-1.65, 0, 1.65]) for (const y of [-1.65, 0, 1.65]) pads.push(P(61, x, y, 1.2, 1.2)); [[-7, -7], [-7, 7], [7, 7], [7, -7]].forEach(([x, y], i) => pads.push(P(62 + i, x, y, 0.8, 0.8)));
    return { pads, body: { kind: 'module', l: 15.4, w: 20.5, h: 2.4, oy: -2.55 }, cy: [15.8, 20.9], pin1: true }; },
  XTAL3225: () => ({ pads: [P(1, -1.1, 0.85, 1.4, 1.2), P(2, 1.1, 0.85, 1.4, 1.2), P(3, 1.1, -0.85, 1.4, 1.2), P(4, -1.1, -0.85, 1.4, 1.2)], body: { kind: 'xtal', l: 3.2, w: 2.5, h: 0.75 }, cy: [3.9, 3.2] }),
  USBC16: () => { const pads = [], y = -4.045, S = (n, x, w) => pads.push(P(n, x, y, w, 1.45, 'rr'));
    S('A1', -3.25, 0.6); S('A12', 3.25, 0.6); S('A4', -2.45, 0.6); S('A9', 2.45, 0.6); S('A5', -1.25, 0.3); S('A6', -0.25, 0.3); S('A7', 0.25, 0.3); S('A8', 1.25, 0.3); S('B5', 1.75, 0.3); S('B6', 0.75, 0.3); S('B7', -0.75, 0.3); S('B8', -1.75, 0.3);
    for (const s of [-1, 1]) { pads.push(P('SH', s * 4.32, -3.13, 1.0, 2.1, 'round', { d: [0.6, 1.7] })); pads.push(P('SH', s * 4.32, 1.05, 1.0, 1.6, 'round', { d: [0.6, 1.2] })); pads.push(P('', s * 2.89, -2.6, 0.65, 0.65, 'round', { d: [0.65, 0.65], np: true })); }
    return { pads, body: { kind: 'usb', l: 8.94, w: 7.3, h: 3.2, oy: 0 }, cy: [10, 8.8] }; },
  HOLE32: () => ({ pads: [P('1', 0, 0, 5.4, 5.4, 'round', { d: [3.2, 3.2] })], body: { kind: 'none' }, cy: [5.8, 5.8] }),
  FID: () => ({ pads: [P('', 0, 0, 1, 1, 'round', { fid: true })], body: { kind: 'none' }, cy: [2, 2] }),
  TP: () => ({ pads: [P(1, 0, 0, 1.2, 1.2, 'round')], body: { kind: 'none' }, cy: [1.4, 1.4] }),
  PADL: () => ({ pads: [P(1, 0, 0, 5, 3.2, 'rr')], body: { kind: 'none' }, cy: [5.2, 3.4] }),
  PADM: () => ({ pads: [P(1, 0, 0, 3.2, 4, 'rr')], body: { kind: 'none' }, cy: [3.4, 4.2] }),
  PADS: () => ({ pads: [P(1, 0, 0, 1.5, 2.2, 'rr')], body: { kind: 'none' }, cy: [1.7, 2.4] }),
  BTN: () => ({ pads: [P(1, -2.0, 0, 0.9, 1.7), P(2, 2.0, 0, 0.9, 1.7)], body: { kind: 'button', l: 3.0, w: 2.0, h: 0.8 }, cy: [5.2, 2.4] })
};
function jstSH(n) {
  const pads = []; for (let i = 0; i < n; i++) pads.push(P(i + 1, (i - (n - 1) / 2), -2, 0.6, 1.55)); const mx = (n - 1) / 2 + 1.3;
  pads.push(P('MP', -mx, 1.875, 1.2, 1.8), P('MP', mx, 1.875, 1.2, 1.8)); return { pads, body: { kind: 'jst', l: n + 2, w: 4.25, h: 2.95, n, oy: 0.55 }, cy: [n + 3.5, 6.2], pin1: true };
}
/** Hirose FH12, 0.5 mm: contacts 1.3 mm long, tabs 1.9 mm beyond the last contact. The cable goes in at +y. */
function fpc(n) { const pads = []; for (let i = 0; i < n; i++) pads.push(P(i + 1, (i - (n - 1) / 2) * 0.5, -1.85, 0.3, 1.3)); const mx = (n - 1) / 4 + 1.9; pads.push(P('MP', -mx, 1.4, 1.8, 2.2), P('MP', mx, 1.4, 1.8, 2.2)); return { pads, body: { kind: 'fpc', l: n * 0.5 + 3.1, w: 4.6, h: 2.0, n, oy: 1.1 }, cy: [n * 0.5 + 6.1, 7.9], pin1: true }; }
/** The gold fingers at the end of a flex cable, 0.5 mm apart. The end of the cable is at -y. */
function fingers(n) { return { pads: Array.from({ length: n }, (_, i) => P(i + 1, (i - (n - 1) / 2) * 0.5, 0, 0.3, 4)), body: { kind: 'none' }, cy: [n * 0.5 + 0.5, 4.2] }; }
/** Land patterns that belong to the open project. */
const own = new Set(); export function defineFootprint(id, f) { cache.set(id, { ...f, id }); own.add(id); } export function dropFootprints() { for (const id of own) cache.delete(id); own.clear(); }
export function footprint(id) {
  let f = cache.get(id); if (f) return f;
  let m; if ((m = /^JSTSH(\d+)$/.exec(id))) f = jstSH(+m[1]); else if ((m = /^FPC(\d+)$/.exec(id))) f = fpc(+m[1]); else if ((m = /^FINGER(\d+)$/.exec(id))) f = fingers(+m[1]); else if (GEN[id]) f = GEN[id](); else throw new Error(`No footprint called ${id}`);
  f.id = id; cache.set(id, f); return f;
}
/** Pads of a placed component in board coordinates. */
export function placedPads(c, part) {
  const f = footprint(part.fp), a = (c.rot || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), m = c.side === 'B' ? -1 : 1, out = [];
  for (const p of f.pads) { const x = p.x * m, y = p.y; out.push({ ...p, x: c.x + x * cs - y * sn, y: c.y + x * sn + y * cs, a: (((c.rot || 0) + (p.rot || 0) * m) % 180 + 180) % 180, ref: c.ref, layer: p.d ? '*' : p.opp ? (c.side === 'B' ? 'F' : 'B') : (c.side || 'F') }); }
  return out;
}
export const footprintIds = () => [...Object.keys(GEN), 'JSTSH4', 'JSTSH5', 'JSTSH6', 'JSTSH8', 'FPC16', 'FPC24', 'FPC30', 'FPC40'];
