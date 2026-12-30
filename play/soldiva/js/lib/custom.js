// Parts the user makes or brings in. They live in the project (project.lib) and join the built-in library while it is open.
import { footprint, defineFootprint, dropFootprints, dual, quad } from './footprints.js'; import { PARTS } from './parts.js';
const mine = new Set();
/** Make a project's own parts known. Called on opening a project and before every background job. */
export function useLib(lib, fresh) {
  if (fresh) { for (const id of mine) delete PARTS[id]; mine.clear(); dropFootprints(); }
  for (const [id, f] of Object.entries(lib?.fps || {})) defineFootprint(id, f); for (const [id, p] of Object.entries(lib?.parts || {})) { PARTS[id] = p; mine.add(id); }
}
export const isCustom = id => mine.has(id);
/** Lay pins out on a schematic box: supplies and inputs left, outputs right, grounds last. */
export function symbolFor(pins, o = {}) {
  const rank = { pwr: 0, in: 1, pas: 3, nc: 4, gnd: 5 }, L = pins.filter(p => ['pwr', 'in', 'gnd'].includes(p.t)), R = pins.filter(p => !['pwr', 'in', 'gnd'].includes(p.t));
  while (L.length > R.length + 1) R.push(L.splice(Math.max(0, L.findLastIndex(p => p.t !== 'pwr')), 1)[0]); while (R.length > L.length + 1) { const i = R.findIndex(p => p.t !== 'out' && p.t !== 'pwrout'); L.push(R.splice(i < 0 ? 0 : i, 1)[0]); }
  L.sort((a, b) => (rank[a.t] ?? 2) - (rank[b.t] ?? 2)); R.sort((a, b) => (rank[a.t] ?? 2) - (rank[b.t] ?? 2)); const rows = Math.max(L.length, R.length, 1), top = -Math.floor(rows / 2), len = l => Math.max(0, ...l.map(p => p.name.length)), w = Math.max(3, Math.ceil(0.19 * (len(L) + len(R)) * 1.12 + 0.8));
  return { sym: 'IC', pins: [...L.map((p, i) => ({ ...p, side: -1, x: -w - 1, y: top + i })), ...R.map((p, i) => ({ ...p, side: 1, x: w + 1, y: top + i }))], box: [-w, top - 1, w, top + rows], ...o };
}
const PAD = /^(?:[A-Z]{1,2}\d{1,2}|\d{1,3}|EP|PAD|TAB|SH|MP)$/i, TYPE = { i: 'in', in: 'in', input: 'in', di: 'in', ai: 'in', o: 'out', out: 'out', output: 'out', do: 'out', ao: 'out', 'i/o': 'io', io: 'io', dio: 'io', bidirectional: 'io', p: 'pwr', pwr: 'pwr', power: 'pwr', s: 'pwr', supply: 'pwr', g: 'gnd', gnd: 'gnd', ground: 'gnd', nc: 'nc', 'n/c': 'nc', 'n.c.': 'nc', passive: 'pas', a: 'pas', analog: 'pas' };
export function guessType(name) { if (/^(A|D|P|S|E)?GND|^V[SE][SE]|^(EP|PAD|TAB)$|THERMAL/i.test(name)) return 'gnd'; if (/^(N\/?C|DNC|RESV?|RESERVED)\d*$/i.test(name)) return 'nc'; if (/^([ADP]?V(CC|DD|IN|BAT|BUS|M|S|SYS|PP)|\+?\d+V\d*)/i.test(name)) return 'pwr'; if (/^(EN|NRST|RST|RESET|CS|SCLK|SCK|CLK|SDI|MOSI|XIN)/i.test(name)) return 'in'; if (/^(SDO|MISO|INT|PG|PGOOD)/i.test(name)) return 'out'; return 'io'; }
/** Read a pin table copied out of a datasheet. Either column order works, and "1, 2" or "9-12" list several pads. */
export function parsePins(text) {
  const by = new Map(), skipped = []; for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/[–—]/g, '-').trim(); if (!line) continue; const T = line.replace(/\s*,\s*/g, ',').split(/[\t;|]+|\s+/).filter(Boolean), pads = t => { const out = []; for (const q of t.split(',')) { const m = /^(\d+)-(\d+)$/.exec(q); if (m && +m[2] > +m[1] && m[2] - m[1] < 400) for (let i = +m[1]; i <= +m[2]; i++) out.push(String(i)); else if (PAD.test(q)) out.push(q.toUpperCase()); else return null; } return out; };
    const a = pads(T[0] || ''), b = pads(T[1] || ''); let P, name, rest; if (a && T[1] && (!b || /^\d/.test(T[0]))) { P = a; name = T[1]; rest = T.slice(2); } else if (b) { P = b; name = T[0]; rest = T.slice(2); } else if (T[0].includes(',') && !a && T.length > 1) { const s = T[0].split(','); P = pads(s[0]); name = s[1]; rest = [...s.slice(2), ...T.slice(1)]; } else if (!a && T[0].includes(',')) { const s = T[0].split(','); P = pads(s[0]); name = s[1]; rest = s.slice(2); }
    if (!P || !name) { skipped.push(line); continue; } name = name.replace(/[^\w+\-/~.#]/g, '').slice(0, 20); const g = guessType(name), t0 = TYPE[(rest?.[0] || '').toLowerCase()], words = (rest || []).slice(0, 2).join(' ').toLowerCase(), t = g === 'gnd' || g === 'nc' ? g : /power out|supply out|output power/.test(words) || /^VOUT|^LDO_?OUT/i.test(name) ? 'pwrout' : t0 || g; let k = name; if (t === 'nc' && by.has(k)) k = name + P[0]; const e = by.get(k); if (e) e.pads.push(...P.filter(x => !e.pads.includes(x))); else by.set(k, { name: k, pads: P, t });
  } return { pins: [...by.values()], skipped };
}
export const pinText = pins => pins.map(p => `${p.pads.join(',')}\t${p.name}\t${{ in: 'Input', out: 'Output', io: 'I/O', pwr: 'Power', gnd: 'Ground', nc: 'NC', pas: 'Passive', pwrout: 'Power output' }[p.t] || 'I/O'}`).join('\n');
const letters = 'ABCDEFGHJKLMNPRTUVWY'; const row = i => i < 20 ? letters[i] : letters[Math.floor(i / 20) - 1] + letters[i % 20];
export const FAMILIES = {
  dual: { name: 'Two rows of leads', eg: 'SOIC, TSSOP, SOT, MSOP', f: ['n', 'pitch', 'L', 'T', 'W', 'A', 'B', 'H', 'eA', 'eB'], d: { n: 8, pitch: 1.27, L: 6, T: 0.72, W: 0.42, A: 3.9, B: 4.9, H: 1.6, eA: 0, eB: 0 } },
  dfn: { name: 'Two rows, no leads', eg: 'DFN, SON', f: ['n', 'pitch', 'L', 'T', 'W', 'A', 'B', 'H', 'eA', 'eB'], d: { n: 8, pitch: 0.5, L: 3, T: 0.4, W: 0.25, A: 3, B: 3, H: 0.8, eA: 1.6, eB: 2.4 } },
  quad: { name: 'Four sides of leads', eg: 'LQFP, TQFP', f: ['n', 'pitch', 'L', 'T', 'W', 'A', 'H', 'eA', 'eB'], d: { n: 48, pitch: 0.5, L: 9, T: 0.6, W: 0.22, A: 7, H: 1.4, eA: 0, eB: 0 } },
  qfn: { name: 'Four sides, no leads', eg: 'QFN, VQFN', f: ['n', 'pitch', 'L', 'T', 'W', 'A', 'H', 'eA', 'eB'], d: { n: 32, pitch: 0.5, L: 5, T: 0.4, W: 0.25, A: 5, H: 0.9, eA: 3.4, eB: 3.4 } },
  bga: { name: 'Grid of balls', eg: 'BGA, WLCSP', f: ['rows', 'cols', 'pitch', 'ball', 'A', 'B', 'H'], d: { rows: 6, cols: 6, pitch: 0.8, ball: 0.45, A: 5.5, B: 5.5, H: 1.1 } },
  chip: { name: 'Two terminals', eg: 'Chip resistor, inductor, fuse', f: ['L', 'T', 'W', 'H'], d: { L: 3.2, T: 0.5, W: 1.6, H: 0.8 } },
  header: { name: 'Pins through the board', eg: 'Header, terminal block, module', f: ['n', 'rows', 'pitch', 'drill', 'A', 'B', 'H'], d: { n: 6, rows: 1, pitch: 2.54, drill: 1, A: 15.2, B: 2.5, H: 8.5 } }
};
export const FIELDS = { n: ['Pins', 1, ''], rows: ['Rows', 1, ''], cols: ['Columns', 1, ''], pitch: ['Pitch', 0.01, 'mm'], L: ['Overall, lead tip to lead tip', 0.01, 'mm'], T: ['Length of the soldered foot', 0.01, 'mm'], W: ['Lead width', 0.01, 'mm'], A: ['Body width', 0.01, 'mm'], B: ['Body length', 0.01, 'mm'], H: ['Height', 0.01, 'mm'], eA: ['Thermal pad width', 0.01, 'mm'], eB: ['Thermal pad length', 0.01, 'mm'], ball: ['Ball diameter', 0.01, 'mm'], drill: ['Hole diameter', 0.05, 'mm'] };
/** Copper land from package dimensions, using IPC-7351 nominal solder fillets: toe, heel, and side. */
export function landPattern(fam, s, only) {
  const r = v => Math.round(v * 200) / 200, P = (n, x, y, w, h, sh = 'rr', o) => ({ n: String(n), x: r(x), y: r(y), w: r(w), h: r(h), s: sh, ...o }), fil = fam === 'dual' || fam === 'quad' ? [0.35, 0.35, s.pitch > 0.625 ? 0.03 : -0.02] : fam === 'chip' ? (s.L > 1.55 ? [0.35, -0.05, 0] : [0.2, -0.05, 0]) : [0.3, 0, -0.04];
  const Z = s.L + 2 * fil[0], G = Math.max(0.2, s.L - 2 * s.T - 2 * fil[1]), pl = r((Z - G) / 2), span = r((Z + G) / 2), pw = r(Math.min(s.W + 2 * fil[2], (s.pitch || 9) - 0.13)); let f;
  if (fam === 'dual' || fam === 'dfn') f = dual(s.n, s.pitch, span, pw, pl, s.A, s.B, s.H, fam === 'dfn' ? 'lga' : 'soic'); else if (fam === 'quad' || fam === 'qfn') { f = quad(s.n, s.pitch, span, pw, pl, s.A, s.H); if (fam === 'qfn') f.body.kind = 'lga'; }
  else if (fam === 'chip') f = { pads: [P(1, -span / 2, 0, pl, pw), P(2, span / 2, 0, pl, pw)], body: { kind: 'block', l: s.L, w: s.W, h: s.H }, cy: [Z + 0.5, pw + 0.5], pin1: true };
  else if (fam === 'bga') { const d = r(s.ball * 0.8), pads = []; for (let j = 0; j < s.rows; j++) for (let i = 0; i < s.cols; i++) { const n = row(j) + (i + 1); if (only?.size && !only.has(n)) continue; pads.push(P(n, (i - (s.cols - 1) / 2) * s.pitch, (j - (s.rows - 1) / 2) * s.pitch, d, d, 'round')); } f = { pads, body: { kind: 'lga', l: s.A, w: s.B, h: s.H }, cy: [s.A + 1, s.B + 1], pin1: true }; }
  else { const m = Math.ceil(s.n / s.rows), d = s.drill, w = d + 0.7, pads = []; for (let i = 0; i < s.n; i++) { const c = Math.floor(i / s.rows), q = i % s.rows; pads.push(P(i + 1, (c - (m - 1) / 2) * s.pitch, (q - (s.rows - 1) / 2) * s.pitch, Math.min(w, s.pitch - 0.2), Math.min(w, s.pitch - 0.2), i ? 'round' : 'rect', { d: [d, d] })); } f = { pads, body: { kind: 'block', l: s.A, w: s.B, h: s.H }, cy: [Math.max(s.A, (m - 1) * s.pitch + w) + 0.5, Math.max(s.B, (s.rows - 1) * s.pitch + w) + 0.5], pin1: true }; }
  if (s.eA > 0 && s.eB > 0) f.pads.push(P(s.n + 1, 0, 0, s.eA, s.eB)); f.pads.forEach(p => { p.x = r(p.x); p.y = r(p.y); }); f.cy = [Math.max(f.cy[0], (f.body.l || 0) + 0.5), Math.max(f.cy[1], (f.body.w || 0) + 0.5)]; return f;
}
/** Numbers that must hold before a land pattern is any use. */
export function specIssues(fam, s) {
  const bad = []; if (fam === 'dual' || fam === 'dfn') { if (s.n % 2) bad.push('Two rows need an even number of pins.'); } if ((fam === 'quad' || fam === 'qfn') && s.n % 4) bad.push('Four sides need a pin count that divides by four.'); if (s.n > 400 || s.rows * (s.cols || 1) > 900) bad.push('That is more pins than this can draw.'); if (s.pitch && s.W && s.pitch - s.W < 0.1) bad.push('The leads touch each other at this pitch.'); if (s.L && s.T && s.T * 2 >= s.L) bad.push('The two feet overlap. Check the overall size.'); for (const k of FAMILIES[fam].f) if (!Number.isFinite(s[k]) || s[k] < 0 || (!['eA', 'eB'].includes(k) && s[k] === 0)) bad.push(`${FIELDS[k][0]} needs a number above zero.`);
  if ((fam === 'dual' || fam === 'dfn') && s.eA > s.L - 2 * s.T - 0.2) bad.push('The thermal pad runs into the leads.'); return bad;
}
/** What is wrong between a pin table and the pads of a land pattern. */
export function padIssues(P, f) {
  const have = new Set(f?.pads.filter(p => p.n).map(p => p.n)), use = P.pins.flatMap(p => p.pads), ghost = use.filter(n => !have.has(n)), left = [...have].filter(n => !use.includes(n)), twice = use.filter((n, i) => use.indexOf(n) !== i), msg = [], list = l => l.slice(0, 8).join(', ') + (l.length > 8 ? ` and ${l.length - 8} more` : '');
  if (P.pins.length) { if (ghost.length) msg.push(`The pin table names pads the package does not have: ${list(ghost)}. A thermal pad takes the number after the last pin.`); if (twice.length) msg.push(`Used twice in the pin table: ${list([...new Set(twice)])}.`); if (left.length) msg.push(`Not in the pin table yet: ${list(left)}.`); } return msg;
}
/** A new library part, or a changed one when old is given. */
export function ownPart({ id, name, mpn, price, mA, pins, fam, spec, given, old }) {
  const nid = id || `own:${name.replace(/[^\w.-]+/g, '_')}:${Date.now().toString(36)}`, supply = pins.find(p => p.t === 'pwr'), tail = { name, mpn: mpn || name, price: price || 0, ma: supply && mA ? { [supply.name]: mA } : undefined }; if (old && ['R', 'C', 'L', 'FB', 'D', 'DS', 'DZ', 'LED', 'NMOS', 'XTAL'].includes(old.sym)) return { ...old, ...tail };
  const con = fam === 'header' && !given; return symbolFor(pins, { id: nid, pre: old?.pre || (con ? 'J' : 'U'), cat: old?.cat || (con ? 'Connector' : 'IC'), fp: 'own:' + nid, mass: old?.mass || 0.1, tj: 125, rth: 60, ...tail, src: given ? { fam, fp: given } : { fam, spec } });
}
export { footprint };
