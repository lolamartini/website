// The shared design model. Connectivity lives on pins (component.nets), so drawings can never disagree with the netlist.
import { part, pinPos } from '../lib/parts.js';
import { footprint, placedPads } from '../lib/footprints.js';
export const LAYERS = ['F', 'In1', 'In2', 'B'];
/** Copper layers this board really has, top to bottom. */
export const cuLayers = b => { const l = (b.stack || []).filter(s => s.t === 'cu').map(s => s.n); return l.length ? l : LAYERS; };
/** The insulator between a face and the copper it looks at. */
export const facing = b => (b.stack || []).find(s => s.t === 'pre') || (b.stack || []).find(s => s.t === 'core') || { h: 0.21, er: 4.4 };
export const DEFAULT_RULES = { track: 0.15, clear: 0.13, via: 0.5, drill: 0.25, edge: 0.3, annular: 0.1, hole: 0.25, mask: 0.05, silk: 0.12, wide: 0.45 };
export function netNames(b) { const s = new Set(); for (const c of b.comps) for (const p of part(c.part).pins) { const n = c.nets?.[p.name]; if (n) s.add(n); } return [...s].sort(); }
export function boardPads(b) {
  const out = []; for (const c of b.comps) { if (c.x == null) continue; const p = part(c.part), map = {}; for (const pin of p.pins) for (const q of pin.pads) map[q] = [c.nets?.[pin.name] || null, pin.name]; for (const q of placedPads(c, p)) { const m = map[q.n]; q.net = m ? m[0] : null; q.pin = m ? m[1] : ''; out.push(q); } } return out;
}
export function netPins(b) { const m = new Map(); for (const c of b.comps) for (const p of part(c.part).pins) { const n = c.nets?.[p.name]; if (!n) continue; if (!m.has(n)) m.set(n, []); m.get(n).push({ c, pin: p }); } return m; }
export const isGround = n => /^(GND|AGND|PGND)/.test(n || '');
export const isPower = n => isGround(n) || /^(\+|VBAT|VCC|VDD|VBUS|\d+V\d*$|\d+\.\d+V$)/.test(n || '') && !/SENSE/.test(n);
/** Nominal rail voltage read from the net name, e.g. "+3V3" is 3.3 V. */
export function railVolts(n, vbat = 22.2) { if (isGround(n)) return 0; const m = /^\+(\d+)V(\d*)/.exec(n || ''); if (m) return +(m[1] + '.' + (m[2] || 0)); const d = /^\+?(\d+)(?:\.(\d+)V|V(\d*))$/.exec(n || ''); if (d) return +(d[1] + '.' + (d[2] || d[3] || 0)); if (/^VBAT$/.test(n || '')) return vbat; if (n === 'VBUS') return 5; return null; }
export function courtyard(c) { const f = footprint(part(c.part).fp), q = ((c.rot || 0) / 90) & 1; let ox = 0, oy = f.body.oy || 0; const [w, h] = f.cy, a = (c.rot || 0) * Math.PI / 180; if (/USBC|JST|FPC/.test(f.id)) { const cs = Math.cos(a), sn = Math.sin(a), oyy = f.id === 'USBC16' ? -0.55 : f.id.startsWith('FPC') ? 0.95 : 0; ox = -oyy * sn; oy = oyy * cs; } else if (f.body.kind === 'module') { ox = -oy * Math.sin(a); oy *= Math.cos(a); } else { ox = 0; oy = 0; } return { x: c.x + ox, y: c.y + oy, w: q ? h : w, h: q ? w : h, ...((c.rot || 0) % 90 ? { w: Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), h: Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)) } : {}) }; }
export function refSort(a, b) { const r = /^([A-Z]+)(\d+)$/i, x = r.exec(a.ref), y = r.exec(b.ref); if (!x || !y) return a.ref < b.ref ? -1 : 1; return x[1] === y[1] ? x[2] - y[2] : x[1] < y[1] ? -1 : 1; }
export function nextRef(b, pre) { let n = 1; const have = new Set(b.comps.map(c => c.ref)); while (have.has(pre + n)) n++; return pre + n; }
export { part, pinPos, footprint, placedPads };
