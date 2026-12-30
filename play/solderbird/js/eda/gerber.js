// Fabrication output: RS-274X with X2 attributes, Excellon drills with slots, and the silkscreen artwork they share with the views.
import { boardPads, part, footprint, DEFAULT_RULES, courtyard, cuLayers } from '../core/model.js';
import { rrRadius, outline, ptSeg } from './geom.js';
import { textStrokes } from './font.js';
import { loopArea } from './zones.js';
const n6 = v => { const r = Math.round(v * 1e6); return String(r === 0 ? 0 : r); }, f = v => String(+v.toFixed(6));
/** Join holes to their outline with zero-width bridges, as the Gerber format allows, so no layer needs clear polarity. */
export function cutIn(outer, holes) {
  let p = outer.map(q => q.slice()); const hs = holes.map(h => { let k = 0; h.forEach((q, i) => { if (q[0] > h[k][0]) k = i; }); return [...h.slice(k), ...h.slice(0, k)]; }).sort((a, b) => b[0][0] - a[0][0]);
  for (const h of hs) { const [mx, my] = h[0]; let best = Infinity, at = -1; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] > my) === (b[1] > my)) continue; const x = a[0] + (b[0] - a[0]) * (my - a[1]) / (b[1] - a[1]); if (x >= mx - 1e-9 && x < best) { best = x; at = i; } } if (at < 0) continue; const I = [best, my]; p = [...p.slice(0, at + 1), I, ...h, h[0].slice(), I.slice(), ...p.slice(at + 1)]; } return p;
}
const inside = (q, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > q[1]) !== (l[j][1] > q[1]) && q[0] < (l[j][0] - l[i][0]) * (q[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
export function zonePolys(z) {
  if (!z.loops.length) return []; const big = z.loops.reduce((a, l) => Math.abs(loopArea(l)) > Math.abs(loopArea(a)) ? l : a), sg = Math.sign(loopArea(big)), outs = z.loops.filter(l => Math.sign(loopArea(l)) === sg).map(l => ({ l, a: Math.abs(loopArea(l)), h: [] })).sort((a, b) => a.a - b.a);
  for (const h of z.loops) if (Math.sign(loopArea(h)) !== sg) outs.find(o => o.a > Math.abs(loopArea(h)) && inside(h[0], o.l))?.h.push(h); return outs.map(o => cutIn(o.l, o.h));
}
class Gerber {
  constructor(func, name) { this.ap = new Map(); this.defs = []; this.body = []; this.cur = 0; this.head = [`%TF.GenerationSoftware,Solderbird,Solderbird,1.0*%`, `%TF.ProjectId,${name.replace(/[^\w ]/g, '')},00000000-0000-4000-8000-000000000001,1*%`, `%TF.FileFunction,${func}*%`, '%TF.SameCoordinates,Original*%', '%FSLAX46Y46*%', '%MOMM*%', '%LPD*%', 'G01*']; }
  tool(key, def) { let d = this.ap.get(key); if (!d) { d = this.ap.size + 10; this.ap.set(key, d); this.defs.push(...def(d)); } if (this.cur !== d) { this.body.push(`D${d}*`); this.cur = d; } }
  circle(d) { this.tool('C' + f(d), n => [`%ADD${n}C,${f(d)}*%`]); }
  line(x1, y1, x2, y2, w) { this.circle(w); this.body.push(`X${n6(x1)}Y${n6(-y1)}D02*`, `X${n6(x2)}Y${n6(-y2)}D01*`); }
  poly(pts) { this.body.push('G36*', `X${n6(pts[0][0])}Y${n6(-pts[0][1])}D02*`); for (const p of [...pts.slice(1), pts[0]]) this.body.push(`X${n6(p[0])}Y${n6(-p[1])}D01*`); this.body.push('G37*'); }
  pad(p, grow = 0) {
    const w = p.w + 2 * grow, h = p.h + 2 * grow, a = (360 - p.a % 180) % 180; if (w <= 0.02 || h <= 0.02) return;
    if (p.s === 'round') { if (Math.abs(w - h) < 1e-6) this.circle(w); else { const r = Math.min(w, h), ex = (w - r) / 2, ey = (h - r) / 2, t = p.a * Math.PI / 180, dx = ex * Math.cos(t) - ey * Math.sin(t), dy = ex * Math.sin(t) + ey * Math.cos(t); this.line(p.x - dx, p.y - dy, p.x + dx, p.y + dy, r); return; } }
    else { const r = p.s === 'rr' ? rrRadius(p.w, p.h) + grow : grow; const k = `R${f(w)}_${f(h)}_${f(Math.max(0, r))}_${a}`; this.tool(k, n => { const m = 'RR' + n, q = Math.max(0, r), x = w / 2 - q, y = h / 2 - q; if (q < 1e-4) return a % 90 === 0 ? [`%ADD${n}R,${a === 90 ? f(h) + 'X' + f(w) : f(w) + 'X' + f(h)}*%`] : [`%AM${m}*21,1,${f(w)},${f(h)},0,0,${a}*%`, `%ADD${n}${m}*%`]; return [`%AM${m}*`, `21,1,${f(w)},${f(2 * y)},0,0,${a}*`, `21,1,${f(2 * x)},${f(h)},0,0,${a}*`, ...[[x, y], [-x, y], [-x, -y], [x, -y]].map(([u, v], i) => `1,1,${f(2 * q)},${f(u)},${f(v)},${a}*${i === 3 ? '%' : ''}`), `%ADD${n}${m}*%`]; }); }
    this.body.push(`X${n6(p.x)}Y${n6(-p.y)}D03*`);
  }
  text() { return [...this.head, ...this.defs, ...this.body, 'M02*', ''].join('\n'); }
}
/** Silkscreen artwork: body outlines, pin-1 marks and references that dodge pads and each other. */
export function silk(b, side, opts = {}) {
  const lines = [], pads = boardPads(b).filter(p => p.layer === side || p.layer === '*'), clear = (x, y, m) => { for (const p of pads) if (Math.abs(p.x - x) < Math.max(p.w, p.h) / 2 + m && Math.abs(p.y - y) < Math.max(p.w, p.h) / 2 + m) { const a = -p.a * Math.PI / 180, dx = x - p.x, dy = y - p.y, u = Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) - p.w / 2, v = Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) - p.h / 2; if (Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v)) < m) return false; } return Math.abs(x) < b.w / 2 - 0.25 && Math.abs(y) < b.h / 2 - 0.25; };
  const seg = (x1, y1, x2, y2, w, cls) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.08)); let s = null, last = null; for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; if (clear(x, y, w / 2 + 0.09)) { s ||= [x, y]; last = [x, y]; } else if (s) { if (Math.hypot(last[0] - s[0], last[1] - s[1]) > 0.12) lines.push([...s, ...last, w, cls]); s = null; } } if (s && Math.hypot(last[0] - s[0], last[1] - s[1]) > 0.12) lines.push([...s, ...last, w, cls]); };
  const m = side === 'B' ? -1 : 1, taken = [], hit = (a, l) => l.some(q => a[0] < q[2] && a[2] > q[0] && a[1] < q[3] && a[3] > q[1]);
  const padBox = pads.map(p => { const s = p.a % 180 === 90, w = (s ? p.h : p.w) / 2 + 0.1, h = (s ? p.w : p.h) / 2 + 0.1; return [p.x - w, p.y - h, p.x + w, p.y + h]; }), bodies = [];
  const list = b.comps.filter(c => c.x != null && (c.side || 'F') === side);
  for (const c of list) {
    const p = part(c.part), fp = footprint(p.fp), B = fp.body, a = (c.rot || 0) * Math.PI / 180, T = (x, y) => [c.x + x * m * Math.cos(a) - y * Math.sin(a), c.y + x * m * Math.sin(a) + y * Math.cos(a)]; if (B.kind === 'none') continue;
    const L = B.l / 2 + 0.1, W = B.w / 2 + 0.1, oy = B.oy || 0; const S = (x1, y1, x2, y2, w = 0.12) => seg(...T(x1, y1), ...T(x2, y2), w, 'body');
    if (!['res', 'cap', 'led'].includes(B.kind)) { S(-L, -W + oy, L, -W + oy); S(L, -W + oy, L, W + oy); S(L, W + oy, -L, W + oy); S(-L, W + oy, -L, -W + oy); const q = [T(-L, -W + oy), T(L, W + oy)]; bodies.push([Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]); }
    if (fp.pin1) { const q = fp.pads.find(x => x.n === '1'); const ex = Math.abs(q.x) / (B.l || 1) >= Math.abs(q.y) / (B.w || 1) ? [q.x + Math.sign(q.x) * (q.w / 2 + 0.32), q.y] : [q.x, q.y + Math.sign(q.y) * (q.h / 2 + 0.32)]; const [x, y] = T(...ex); if (clear(x, y, 0.14)) lines.push([x, y, x + 0.001, y, 0.28, 'pin1']); }
  }
  if (opts.text !== false) for (const c of [...list].sort((p, q) => { const A = courtyard(p), B = courtyard(q); return B.w * B.h - A.w * A.h; })) {
    const p = part(c.part); if (['HOLE', 'FID'].includes(p.id)) continue; const t = ['TP', 'PADS', 'PADM', 'PADL'].includes(p.id) || p.cat === 'Connector' ? c.value || c.ref : c.ref, cy = courtyard(c); let ok = false;
    for (const h of [0.9, 0.75, 0.62]) { const w = t.length * h * 0.9 - h * 0.23, sx = cy.w / 2, sy = cy.h / 2; const spots = []; for (const [dx, dy, r] of [[0, -sy - h * 0.7, 0], [0, sy + h * 0.7, 0], [-sx - w / 2 - 0.15, 0, 0], [sx + w / 2 + 0.15, 0, 0], [-sx - h * 0.7, 0, 90], [sx + h * 0.7, 0, 90], [0, 0, 0], [0, 0, 90]]) for (const s of dx || dy ? [0, -0.8, 0.8, -1.6, 1.6] : [0]) spots.push([cy.x + dx + (dy ? s : 0), cy.y + dy + (dx ? s : 0), r]);
      for (const [x, y, r] of spots) { const bw = r ? h : w, bh = r ? w : h, bb = [x - bw / 2 - 0.1, y - bh / 2 - 0.1, x + bw / 2 + 0.1, y + bh / 2 + 0.1]; const own = Math.abs(x - cy.x) < 0.1 && Math.abs(y - cy.y) < 0.1; if (own && (cy.w < 4 || cy.h < 2.5)) continue; if (bb[0] < -b.w / 2 + 0.3 || bb[2] > b.w / 2 - 0.3 || bb[1] < -b.h / 2 + 0.3 || bb[3] > b.h / 2 - 0.3 || hit(bb, padBox) || hit([bb[0] - (r ? 0 : h * 0.5), bb[1] - (r ? h * 0.5 : 0), bb[2] + (r ? 0 : h * 0.5), bb[3] + (r ? h * 0.5 : 0)], taken) || (!own && hit(bb, bodies))) continue; taken.push(bb); for (const s of textStrokes(t, x, y, h, { mirror: side === 'B', rot: r ? (side === 'B' ? 90 : 270) : 0 })) for (let i = 1; i < s.length; i++) lines.push([...s[i - 1], ...s[i], Math.max(0.1, h * 0.14), 'text']); ok = true; break; } if (ok) break; }
  }
  return lines;
}
export function gerbers(b, fills) {
  const R = { ...DEFAULT_RULES, ...b.rules }, pads = boardPads(b), out = {}, base = b.name.replace(/\W+/g, '_'), nm = { F: 'F_Cu', In1: 'In1_Cu', In2: 'In2_Cu', B: 'B_Cu' }, func = { F: 'Copper,L1,Top', In1: 'Copper,L2,Inr', In2: 'Copper,L3,Inr', B: 'Copper,L4,Bot' };
  if (cuLayers(b).length === 2) func.B = 'Copper,L2,Bot'; for (const l of cuLayers(b)) { const g = new Gerber(func[l], b.name); g.head.splice(3, 0, '%TF.FilePolarity,Positive*%'); for (const z of fills) if (z && z.layer === l) for (const p of zonePolys(z)) g.poly(p); for (const t of b.tracks) if (t.layer === l) g.line(t.x1, t.y1, t.x2, t.y2, t.w); for (const p of pads) if (!p.np && (p.layer === l || p.layer === '*')) g.pad(p); for (const v of b.vias) { g.circle(v.d); g.body.push(`X${n6(v.x)}Y${n6(-v.y)}D03*`); } out[`${base}-${nm[l]}.gbr`] = g.text(); }
  for (const s of ['F', 'B']) {
    const T = s === 'F' ? 'Top' : 'Bot'; let g = new Gerber(`Soldermask,${T}`, b.name); g.head.splice(3, 0, '%TF.FilePolarity,Negative*%'); for (const p of pads) if (p.layer === s || p.layer === '*') g.pad(p, p.fid ? 0.5 : p.np ? 0.05 : R.mask); out[`${base}-${s}_Mask.gbr`] = g.text();
    g = new Gerber(`Paste,${T}`, b.name); g.head.splice(3, 0, '%TF.FilePolarity,Positive*%'); const skip = new Set(b.comps.filter(c => /PAD|TP|HOLE|FID/.test(part(c.part).fp)).map(c => c.ref)); for (const p of pads) if (p.layer === s && !p.d && !skip.has(p.ref)) { if (p.w > 2.6 && p.h > 2.6) { const nx = Math.ceil(p.w / 1.6), ny = Math.ceil(p.h / 1.6), a = p.a * Math.PI / 180; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = (i - (nx - 1) / 2) * p.w / nx, v = (j - (ny - 1) / 2) * p.h / ny; g.pad({ ...p, x: p.x + u * Math.cos(a) - v * Math.sin(a), y: p.y + u * Math.sin(a) + v * Math.cos(a), w: p.w / nx * 0.78, h: p.h / ny * 0.78 }); } } else g.pad(p); } out[`${base}-${s}_Paste.gbr`] = g.text();
    g = new Gerber(`Legend,${T}`, b.name); g.head.splice(3, 0, '%TF.FilePolarity,Positive*%'); for (const [x1, y1, x2, y2, w] of silk(b, s)) g.line(x1, y1, x2, y2, w); out[`${base}-${s}_Silkscreen.gbr`] = g.text();
  }
  const e = new Gerber('Profile,NP', b.name), o = outline(b); o.forEach((p, i) => e.line(...p, ...o[(i + 1) % o.length], 0.05)); out[`${base}-Edge_Cuts.gbr`] = e.text();
  const drill = (list, plated) => { const tools = new Map(); for (const h of list) { const k = Math.min(h.w, h.h).toFixed(3); if (!tools.has(k)) tools.set(k, []); tools.get(k).push(h); } const ks = [...tools.keys()].sort((a, c) => a - c), L = ['M48', '; DRILL file {Solderbird} format {-:-/ absolute / metric / decimal}', `; #@! TF.FileFunction,${plated ? `Plated,1,${cuLayers(b).length},PTH` : `NonPlated,1,${cuLayers(b).length},NPTH`}`, 'FMAT,2', 'METRIC']; ks.forEach((k, i) => L.push(`T${i + 1}C${k}`)); L.push('%', 'G90', 'G05'); ks.forEach((k, i) => { L.push(`T${i + 1}`); for (const h of tools.get(k)) { const y = v => (-v).toFixed(3); if (Math.abs(h.w - h.h) < 1e-6) L.push(`X${h.x.toFixed(3)}Y${y(h.y)}`); else { const r = Math.min(h.w, h.h), a = h.a * Math.PI / 180, ex = (h.w - r) / 2, ey = (h.h - r) / 2, dx = ex * Math.cos(a) - ey * Math.sin(a), dy = ex * Math.sin(a) + ey * Math.cos(a); L.push(`X${(h.x - dx).toFixed(3)}Y${y(h.y - dy)}G85X${(h.x + dx).toFixed(3)}Y${y(h.y + dy)}`); } } }); L.push('T0', 'M30', ''); return L.join('\n'); };
  const holes = pads.filter(p => p.d).map(p => ({ x: p.x, y: p.y, w: p.d[0], h: p.d[1], a: p.a, np: p.np })); out[`${base}-PTH.drl`] = drill([...holes.filter(h => !h.np), ...b.vias.map(v => ({ x: v.x, y: v.y, w: v.drill, h: v.drill, a: 0 }))], true); if (holes.some(h => h.np)) out[`${base}-NPTH.drl`] = drill(holes.filter(h => h.np), false);
  return out;
}

/* ---------- Independent reader: draws a Gerber or drill file onto a 2D canvas context, scaled in millimetres. ---------- */
export function drawGerber(text, g, { dark = '#000', clear = null } = {}) {
  const ap = {}, mac = {}; let cur = null, x = 0, y = 0, scale = 1e-6, region = null, count = 0; g.lineCap = 'round'; g.lineJoin = 'round'; const ink = () => { g.fillStyle = dark; g.strokeStyle = dark; };
  ink(); const toks = []; for (const m of text.matchAll(/%([^%]*)%|([^%*]+)\*/g)) toks.push(m[1] !== undefined ? { ext: m[1].replace(/[\r\n]/g, '') } : { w: m[2].trim() });
  for (const t of toks) {
    if (t.ext !== undefined) { let m; if ((m = /^FSLAX(\d)(\d)/.exec(t.ext))) scale = 10 ** -m[2]; else if ((m = /^ADD(\d+)([A-Za-z_]\w*),?([^*]*)/.exec(t.ext))) ap[m[1]] = { k: m[2], p: m[3] ? m[3].split('X').map(Number) : [] }; else if ((m = /^AM(\w+)\*(.*)$/.exec(t.ext))) mac[m[1]] = m[2].split('*').filter(Boolean).map(l => l.split(',').map(Number)); else if (/^LPC/.test(t.ext)) { g.globalCompositeOperation = 'destination-out'; } else if (/^LPD/.test(t.ext)) g.globalCompositeOperation = 'source-over'; continue; }
    let m; if (t.w === 'G36') { region = []; continue; } if (t.w === 'G37') { if (region?.length) { g.beginPath(); for (const r of region) { r.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); } g.fill('nonzero'); count++; } region = null; continue; }
    if ((m = /^D(\d+)$/.exec(t.w)) && +m[1] >= 10) { cur = ap[m[1]]; continue; } m = /^(?:G0?1)?(?:X(-?\d+))?(?:Y(-?\d+))?D0?([123])$/.exec(t.w); if (!m) continue; const nx = m[1] !== undefined ? +m[1] * scale : x, ny = m[2] !== undefined ? +m[2] * scale : y, op = +m[3];
    if (region) { if (op === 2) region.push([[nx, ny]]); else region[region.length - 1].push([nx, ny]); }
    else if (op === 1) { g.lineWidth = cur.p[0]; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); count++; }
    else if (op === 3) { count++; g.save(); g.translate(nx, ny); if (cur.k === 'C') { g.beginPath(); g.arc(0, 0, cur.p[0] / 2, 0, 7); g.fill(); } else if (cur.k === 'R') g.fillRect(-cur.p[0] / 2, -cur.p[1] / 2, cur.p[0], cur.p[1]); else for (const q of mac[cur.k] || []) { g.save(); if (q[0] === 21) { g.rotate(q[6] * Math.PI / 180); g.translate(q[4], q[5]); g.fillRect(-q[2] / 2, -q[3] / 2, q[2], q[3]); } else if (q[0] === 1) { g.rotate((q[5] || 0) * Math.PI / 180); g.beginPath(); g.arc(q[3], q[4], q[2] / 2, 0, 7); g.fill(); } g.restore(); } g.restore(); }
    x = nx; y = ny;
  } g.globalCompositeOperation = 'source-over'; return count;
}
export function drawDrill(text, g, color) { const T = {}; let cur = 0, n = 0; g.fillStyle = g.strokeStyle = color; g.lineCap = 'round'; for (const l of text.split('\n')) { let m; if ((m = /^T(\d+)C([\d.]+)/.exec(l))) T[m[1]] = +m[2]; else if ((m = /^T(\d+)$/.exec(l))) cur = T[m[1]]; else if ((m = /^X(-?[\d.]+)Y(-?[\d.]+)(?:G85X(-?[\d.]+)Y(-?[\d.]+))?/.exec(l))) { n++; if (m[3]) { g.lineWidth = cur; g.beginPath(); g.moveTo(+m[1], +m[2]); g.lineTo(+m[3], +m[4]); g.stroke(); } else { g.beginPath(); g.arc(+m[1], +m[2], cur / 2, 0, 7); g.fill(); } } } return n; }
/** Read every copper file back and compare it with the design, sampled point by point. */
export async function proveGerbers(b, fills, files, { ppm = 24 } = {}) {
  const { padShape, ptShape } = await import('./geom.js'), out = [], base = b.name.replace(/\W+/g, '_'), W = Math.round(b.w * ppm), H = Math.round(b.h * ppm), pads = boardPads(b);
  for (const [l, nm] of [['F', 'F_Cu'], ['In1', 'In1_Cu'], ['In2', 'In2_Cu'], ['B', 'B_Cu']].filter(q => cuLayers(b).includes(q[0]))) {
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.translate(W / 2, H / 2); g.scale(ppm, -ppm); drawGerber(files[`${base}-${nm}.gbr`], g); const px = g.getImageData(0, 0, W, H).data;
    const shapes = [...pads.filter(p => !p.np && (p.layer === l || p.layer === '*')).map(padShape), ...b.vias.map(v => ({ c: [[v.x, v.y]], r: v.d / 2 }))], tr = b.tracks.filter(t => t.layer === l), zs = fills.filter(z => z?.layer === l).map(z => z.grid); let bad = 0, n = 0, seed = 7; const at = (q, x, y) => { const u = (x - q.x0) / q.g, v = (y - q.y0) / q.g, i = Math.floor(u), j = Math.floor(v), a = u - i, d = v - j, k = j * q.W + i; return (q.f[k] * (1 - a) + q.f[k + 1] * a) * (1 - d) + (q.f[k + q.W] * (1 - a) + q.f[k + q.W + 1] * a) * d; };
    for (let s = 0; s < 40000; s++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const i = seed % W; seed = (seed * 1103515245 + 12345) & 0x7fffffff; const j = (seed >> 3) % H, x = (i + 0.5) / ppm - b.w / 2, y = (j + 0.5) / ppm - b.h / 2; let d = Infinity; for (const q of shapes) { const e = ptShape(x, y, q); if (e < d) d = e; } for (const t of tr) d = Math.min(d, ptSeg(x, y, t.x1, t.y1, t.x2, t.y2) - t.w / 2); let z = -9; for (const q of zs) z = Math.max(z, at(q, x, y)); if (Math.abs(d) < 0.05 || (d > 0 && Math.abs(z) < 0.05)) continue; n++; const want = d < 0 || z > 0; if (want !== px[(j * W + i) * 4 + 3] > 127) bad++; }
    out.push({ layer: l, samples: n, bad });
  } return out;
}
