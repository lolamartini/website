// Design checks: electrical rules on the netlist, exact-geometry clearance rules on copper, and connectivity.
import { boardPads, netPins, part, DEFAULT_RULES, isGround, isPower, railVolts } from '../core/model.js';
import { padShape, trackShape, viaShape, bbox, shapeDist, ptShape, Hash, DSU, outline, segSeg, inPoly } from './geom.js';
import { valueOf } from '../lib/parts.js';
import { placementIssues } from './place.js';
export function connectivity(b, fills) {
  const pads = boardPads(b).filter(p => !p.np), items = []; const L = l => l === '*' ? ['F', 'In1', 'In2', 'B'] : [l];
  for (const p of pads) if (p.net) items.push({ net: p.net, s: padShape(p), l: L(p.layer), pad: p }); for (const t of b.tracks) items.push({ net: t.net, s: trackShape(t), l: [t.layer], t }); for (const v of b.vias) items.push({ net: v.net, s: viaShape(v), l: L('*'), v });
  const base = items.length, zoneIds = []; let n = base; for (const z of fills || []) { zoneIds.push(n); n += (z ? Math.max(1, z.grid.lab.reduce((a, c) => Math.max(a, c), 0)) : 0) + 1; }
  const d = new DSU(n), H = new Hash(2); items.forEach((it, i) => { it.i = i; H.add(it, bbox(it.s)); });
  for (const a of items) for (const c of H.near(a.bb)) if (c.i > a.i && c.net === a.net && a.l.some(l => c.l.includes(l)) && shapeDist(a.s, c.s) < 1e-3) d.join(a.i, c.i);
  (fills || []).forEach((z, zi) => { if (!z) return; const { lab, f, W, H: hh, x0, y0, g } = z.grid; for (const a of items) if (a.net === z.net && a.l.includes(z.layer)) { const bb = bbox(a.s); for (let j = Math.max(0, Math.floor((bb[1] - y0) / g)); j <= Math.min(hh - 1, Math.ceil((bb[3] - y0) / g)); j++) for (let i = Math.max(0, Math.floor((bb[0] - x0) / g)); i <= Math.min(W - 1, Math.ceil((bb[2] - x0) / g)); i++) { const k = j * W + i; if (f[k] > 0 && lab[k] && ptShape(x0 + i * g, y0 + j * g, a.s) <= 0.01) d.join(a.i, zoneIds[zi] + lab[k]); } } });
  const nets = new Map(); for (const it of items) if (it.pad) { if (!nets.has(it.net)) nets.set(it.net, new Map()); const r = d.find(it.i), m = nets.get(it.net); if (!m.has(r)) m.set(r, []); m.get(r).push(it.pad); }
  const rats = []; let open = 0, total = 0; for (const [net, m] of nets) { const isl = [...m.values()]; total += [...m.values()].reduce((a, x) => a + x.length, 0) - 1; if (isl.length < 2) continue; open += isl.length - 1; const joined = [isl.shift()]; while (isl.length) { let best = null, bd = Infinity; isl.forEach((q, i) => { for (const j of joined) for (const p of j) for (const r of q) { const e = Math.hypot(p.x - r.x, p.y - r.y); if (e < bd) { bd = e; best = [i, p, r]; } } }); rats.push({ net, a: best[1], b: best[2] }); joined.push(isl.splice(best[0], 1)[0]); } }
  return { rats, open, total };
}
export function drc(b, fills) {
  const R = { ...DEFAULT_RULES, ...b.rules }, out = [], items = [], push = (rule, msg, x, y, layer, got, want, sev = 'error') => out.push({ rule, msg, x, y, layer, got, want, sev }); const all = ['F', 'In1', 'In2', 'B'];
  for (const p of boardPads(b)) { if (p.np) { items.push({ net: null, np: true, s: padShape(p), l: all, n: 'hole' }); continue; } items.push({ net: p.net, s: padShape(p), l: p.layer === '*' ? all : [p.layer], n: `${p.ref}.${p.n || 'mark'}`, ref: p.ref, pad: p }); }
  for (const t of b.tracks) items.push({ net: t.net, s: trackShape(t), l: [t.layer], n: `${t.net} track`, t }); for (const v of b.vias) items.push({ net: v.net, s: viaShape(v), l: all, n: `${v.net} via`, v });
  const H = new Hash(2); items.forEach((it, i) => { it.i = i; H.add(it, bbox(it.s)); }); const o = outline(b);
  // A part beyond the edge touches nothing, so no other rule would notice it.
  { const off = new Map(); for (const a of items) if (a.pad && !inPoly(a.pad.x, a.pad.y, o)) off.set(a.ref, a); for (const [ref, a] of off) push('Off the board', `${ref} hangs over the edge of the board`, a.pad.x, a.pad.y, a.l[0]); }
  for (const a of items) {
    for (const c of H.near(a.bb, Math.max(R.clear, R.hole))) if (c.i > a.i) {
      const l = a.l.find(q => c.l.includes(q)); if (!l) continue; if (a.net && a.net === c.net) { if (a.v && c.v) { const g = Math.hypot(a.v.x - c.v.x, a.v.y - c.v.y) - (a.v.drill + c.v.drill) / 2; if (g < R.hole - 1e-3 && g > -0.2) push('Hole spacing', `Two ${a.net} vias are drilled too close together`, a.v.x, a.v.y, l, g, R.hole); } continue; }
      if (a.ref && a.ref === c.ref && !a.net && !c.net) continue; const w = a.np || c.np ? R.hole : R.clear, d = shapeDist(a.s, c.s); if (d < w - 1.5e-3) { if (a.ref && a.ref === c.ref && d > 0.09) continue; const [x0, y0, x1, y1] = c.bb; push(d <= 0 ? 'Short circuit' : 'Clearance', `${a.n} (${a.net || 'no net'}) and ${c.n} (${c.net || 'no net'})`, Math.max(x0, Math.min(x1, (a.bb[0] + a.bb[2]) / 2)), Math.max(y0, Math.min(y1, (a.bb[1] + a.bb[3]) / 2)), l, Math.max(0, d), w); }
    }
    if (!a.np) { let d = Infinity; for (let q = 0, p = o.length - 1; q < o.length; p = q++) d = Math.min(d, shapeDist(a.s, { c: [o[p], o[q]], r: 0 })); if (d < R.edge - 1.5e-3 && !(a.pad && /^(SH|MP)$/.test(a.pad.n))) push('Board edge', `${a.n} is close to the board edge`, (a.bb[0] + a.bb[2]) / 2, (a.bb[1] + a.bb[3]) / 2, a.l[0], Math.max(0, d), R.edge); }
    if (a.t && a.t.w < R.track - 1e-6) push('Track width', `${a.net} track is thinner than the limit`, a.t.x1, a.t.y1, a.t.layer, a.t.w, R.track);
    if (a.v && (a.v.d - a.v.drill) / 2 < R.annular - 1e-6) push('Annular ring', `${a.net} via has too little copper around its hole`, a.v.x, a.v.y, 'F', (a.v.d - a.v.drill) / 2, R.annular);
  }
  for (const p of placementIssues(b)) push('Parts overlap', `${p.a} and ${p.b} occupy the same space`, p.x, p.y, p.layer, 0, 0);
  for (const c of b.comps) if (c.x == null) push('Not placed', `${c.ref} is not on the board yet`, 0, 0, 'F', 0, 0);
  const con = connectivity(b, fills); for (const r of con.rats) push('Unrouted', `${r.net}: ${r.a.ref}.${r.a.n} to ${r.b.ref}.${r.b.n}`, r.a.x, r.a.y, r.a.layer === 'B' ? 'B' : 'F', 0, 0);
  return { issues: out, rats: con.rats, open: con.open, total: con.total };
}
export function erc(b, vbat = 25.2) {
  const out = [], pins = netPins(b), push = (sev, rule, msg, ref) => out.push({ sev, rule, msg, ref });
  for (const [n, l] of pins) {
    if (l.length === 1 && !/^NC/.test(n) && !['PADS', 'PADM', 'PADL', 'TP', 'HOLE'].includes(l[0].c.part)) push('warn', 'Dangling net', `${n} connects only to ${l[0].c.ref} ${l[0].pin.name}`, l[0].c.ref);
    const drv = l.filter(p => p.pin.t === 'out'); if (drv.length > 1) push('error', 'Outputs fighting', `${n} is driven by ${drv.map(p => p.c.ref + '.' + p.pin.name).join(' and ')}`, drv[0].c.ref);
  }
  for (const c of b.comps) {
    const p = part(c.part); for (const q of p.pins) { const n = c.nets?.[q.name]; if (!n && q.t === 'pwr') push('error', 'Unpowered pin', `${c.ref} ${q.name} has no supply`, c.ref); if (!n && q.t === 'gnd' && c.part !== 'HOLE') push('error', 'Missing ground', `${c.ref} ${q.name} is not grounded`, c.ref); if (!n && q.t === 'in') push('warn', 'Floating input', `${c.ref} ${q.name} is not connected`, c.ref); if (n && q.t === 'nc') push('warn', 'Reserved pin used', `${c.ref} ${q.name} should stay unconnected`, c.ref); if (n && q.t === 'pwr' && isGround(n)) push('error', 'Supply shorted', `${c.ref} ${q.name} is tied to ground`, c.ref); if (n && q.t === 'gnd' && isPower(n) && !isGround(n)) push('error', 'Ground pin on a supply', `${c.ref} ${q.name} is tied to ${n}`, c.ref); }
    if (p.pins.length === 2 && ['R', 'C', 'L', 'FB', 'D', 'DS', 'DZ', 'LED'].includes(p.sym)) { const open = p.pins.filter(q => !c.nets?.[q.name]); if (open.length) push('warn', 'Open leg', open.length === 2 ? `${c.ref} is not connected to anything` : `${c.ref} pin ${open[0].name} is not connected`, c.ref); }
    if (p.sym === 'C') { const vr = +(/([\d.]+)V/.exec(c.value || '') || [])[1], a = railVolts(c.nets?.['1'], vbat), g = railVolts(c.nets?.['2'], vbat); if (a != null && g != null) { const v = Math.abs(a - g); if (!vr) push('warn', 'No voltage rating', `${c.ref} sits across ${v.toFixed(1)} V but its value has no rating`, c.ref); else if (v > vr) push('error', 'Capacitor over voltage', `${c.ref} sees ${v.toFixed(1)} V and is rated ${vr} V`, c.ref); else if (v > vr * 0.8) push('warn', 'Thin voltage margin', `${c.ref} sees ${v.toFixed(1)} V of its ${vr} V rating`, c.ref); } }
    if (p.vinmax) { const vin = railVolts(c.nets?.VIN, vbat); if (vin != null && vin > p.vinmax) push('error', 'Regulator over voltage', `${c.ref} sees ${vin.toFixed(1)} V and is rated ${p.vinmax} V`, c.ref); }
    if (p.vds && c.nets?.D) { const v = railVolts(c.nets.D, vbat); if (v && v > p.vds * 0.8) push('warn', 'Thin voltage margin', `${c.ref} blocks ${v.toFixed(1)} V of its ${p.vds} V rating before ringing`, c.ref); }
    if (p.cat === 'IC') for (const q of p.pins.filter(q => q.t === 'pwr')) { const n = c.nets?.[q.name]; if (!n) continue; const caps = (pins.get(n) || []).filter(x => part(x.c.part).sym === 'C' && Object.values(x.c.nets).some(isGround)); if (!caps.length) { push('warn', 'No decoupling', `${c.ref} ${q.name} (${n}) has no capacitor to ground`, c.ref); continue; }
      if (c.x != null && caps.some(x => x.c.x != null)) { const own = boardPads({ comps: [c] }).filter(x => x.net === n), d = Math.min(...caps.filter(x => x.c.x != null).flatMap(x => boardPads({ comps: [x.c] }).filter(y => y.net === n).flatMap(y => own.map(z => Math.hypot(y.x - z.x, y.y - z.y))))); if (d > 8) push('warn', 'Capacitor too far', `The nearest capacitor to ${c.ref} ${q.name} (${n}) is ${d.toFixed(0)} mm away`, c.ref); }
      else { const chips = new Set((pins.get(n) || []).filter(x => x.pin.t === 'pwr' && part(x.c.part).cat === 'IC').map(x => x.c.ref)); if (new Set(caps.map(x => x.c.ref)).size < chips.size) push('warn', 'Shared decoupling', `${chips.size} chips share ${caps.length} capacitor${caps.length === 1 ? '' : 's'} on ${n}. Give ${c.ref} its own`, c.ref); } }
    if (p.sym === 'LED') { const far = net => { if (!net || isPower(net)) return net; const o = (pins.get(net) || []).filter(x => x.c !== c); if (o.length !== 1 || part(o[0].c.part).sym !== 'R') return net; return Object.values(o[0].c.nets).find(n => n !== net) || net; }, a = far(c.nets?.A), k = far(c.nets?.K); if (isGround(a) || k && isPower(k) && !isGround(k) && !(a && isPower(a) && !isGround(a))) push('error', 'LED backwards', isGround(a) ? `${c.ref} has its anode on ground, so it can never light` : `${c.ref} has its cathode on ${k}, so it can never light`, c.ref); }
    if (p.usbFlash) { const u = Object.entries(c.nets || {}), has = re => u.some(([, n]) => re.test(n || '') && (pins.get(n) || []).some(x => x.c !== c)); if (!c.nets.IO19 || !c.nets.IO20 || !has(/BOOT/) && !c.nets.IO0) push('warn', 'No way to program it', `${c.ref} loads firmware over USB: connect IO19, IO20, and a button from IO0 to ground`, c.ref); }
    if (p.fw) { const on = re => p.pins.some(q => re.test(q.fn || q.name) && (pins.get(c.nets?.[q.name]) || []).some(x => x.c !== c)), swd = on(/^PA13$|SWDIO/) && on(/^PA14$|SWCLK/), boot = on(/^BOOT0/) && (on(/^PA12$|USB_DP/) || on(/^PA10$/)); if (!swd) push('warn', 'No way to program it', `${c.ref} has no debug connection${boot ? '. Its built-in loader still works through BOOT0' : ': bring PA13, PA14, and ground to pads or a connector'}`, c.ref); }
  }
  const i2c = [...pins.keys()].filter(n => /SCL|SDA/.test(n)); for (const n of i2c) if (new Set(pins.get(n).map(x => x.c)).size > 1 && !pins.get(n).some(x => part(x.c.part).sym === 'R')) push('error', 'I²C needs a pull-up', `${n} has no pull-up resistor`, pins.get(n)[0].c.ref);
  return out;
}
