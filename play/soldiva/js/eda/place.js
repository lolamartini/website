// Placement helper: seats unplaced parts next to the pads they serve, legal and overlap-free, then improves by local search.
import { boardPads, courtyard, part, placedPads, footprint } from '../core/model.js'; import { inPoly } from './geom.js';
/** Connectors that open sideways sit on the board edge: footprint, and distance from its origin to the edge. */
const EDGE = [[/^USBC/, 3.65], [/JST|^SH\d/, 2.6], [/^FPC/, 3.4]];
/** Keep-outs a part imposes on the far side of the board: its plated legs and holes. */
const farSide = c => { const p = part(c.part); if (!footprint(p.fp).pads.some(q => q.d)) return []; return placedPads(c, p).filter(q => q.d).map(q => { const s = q.a % 180 === 90; return { x: q.x, y: q.y, w: (s ? q.h : q.w) + 0.3, h: (s ? q.w : q.h) + 0.3, c }; }); };
const planeNet = (b, n) => Object.values(b.planes || {}).includes(n);
function overlaps(a, list, gap) { for (const o of list) if (Math.abs(a.x - o.x) * 2 < a.w + o.w + gap * 2 && Math.abs(a.y - o.y) * 2 < a.h + o.h + gap * 2) return true; return false; }
function inside(b, a) { const m = 0.35; if (b.poly) for (const sx of [-1, 1]) for (const sy of [-1, 1]) if (!inPoly(a.x + sx * (a.w / 2 + m), a.y + sy * (a.h / 2 + m), b.poly)) return false; return Math.abs(a.x) + a.w / 2 <= b.w / 2 - m && Math.abs(a.y) + a.h / 2 <= b.h / 2 - m; }
export function autoplace(b, { gap = b.placeGap ?? 0.12, all = false, onStep } = {}) {
  const todo = b.comps.filter(c => c.x == null || (all && !c.lock)); for (const c of todo) { c.x = null; }
  const rects = { F: [], B: [] }; const put = c => { const r = courtyard(c); r.c = c; rects[c.side || 'F'].push(r); rects[c.side === 'B' ? 'F' : 'B'].push(...farSide(c)); };
  b.comps.filter(c => c.x != null).forEach(put);
  const netPads = new Map(); for (const p of boardPads(b)) if (p.net) { if (!netPads.has(p.net)) netPads.set(p.net, []); netPads.get(p.net).push(p); }
  const size = c => { const f = courtyard({ ...c, x: 0, y: 0, rot: 0 }); return f.w * f.h; };
  const score = c => { let s = 0; for (const n of Object.values(c.nets || {})) if (netPads.has(n) && !planeNet(b, n)) s += 1; return s + (c.near ? (b.comps.find(q => q.ref === c.near.split(':')[0])?.x != null ? 5 : -20) : 0) + size(c) * 0.02; };
  const failed = []; const left = new Set(todo);
  const costAt = c => { let k = 0; for (const p of placedPads(c, part(c.part))) { let net = null; for (const pin of part(c.part).pins) if (pin.pads.includes(p.n)) net = c.nets?.[pin.name]; if (!net) continue; const l = netPads.get(net); if (!l) continue; let d = Infinity; for (const q of l) d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y) + (q.layer !== '*' && q.layer !== c.side ? 1.2 : 0)); k += d * (planeNet(b, net) ? 0.08 : 1); }
    if (c.near) { const [r, pd] = c.near.split(':'); for (const p of boardPads({ comps: b.comps.filter(x => x.ref === r) })) if (!pd || p.n === pd) { k += 1.6 * Math.hypot(c.x - p.x, c.y - p.y); break; } } return k; };
  while (left.size) {
    let c = null, bs = -Infinity; for (const q of left) { const s = score(q); if (s > bs) { bs = s; c = q; } } left.delete(c); c.side ||= 'F';
    let tx = 0, ty = 0, n = 0; for (const net of Object.values(c.nets || {})) { if (planeNet(b, net)) continue; for (const p of netPads.get(net) || []) { tx += p.x; ty += p.y; n++; } }
    if (c.near) { const [r, pd] = c.near.split(':'); const o = b.comps.find(x => x.ref === r); if (o && o.x != null) { const p = placedPads(o, part(o.part)).find(q => q.n === pd) || o; tx = p.x; ty = p.y; n = 1; } }
    if (n) { tx /= n; ty /= n; }
    let best = null, bc = Infinity; const R = Math.max(b.w, b.h);
    const ed = !c.near && EDGE.find(([re]) => re.test(part(c.part).fp)); if (ed) for (const [rot, hx, hy] of [[90, -1, 0], [270, 1, 0], [180, 0, -1], [0, 0, 1]]) { const L = hx ? b.h : b.w; for (let s = -L / 2; s <= L / 2; s += 0.5) { c.rot = rot; c.x = hx ? hx * (b.w / 2 - ed[1]) : s; c.y = hx ? s : hy * (b.h / 2 - ed[1]); const cy = courtyard(c); if (Math.abs(cy.x) + cy.w / 2 > b.w / 2 + 0.6 || Math.abs(cy.y) + cy.h / 2 > b.h / 2 + 0.6 || Math.abs(s) + (hx ? cy.h : cy.w) / 2 > L / 2 - (b.r || 0) * 0.6 || overlaps(cy, rects[c.side], gap)) continue; const cost = costAt(c) + Math.abs(s) * 0.02; if (cost < bc) { bc = cost; best = [c.x, c.y, rot]; } } }
    if (!best)
    for (let ring = 0; ring * 0.25 < R; ring++) {
      const r = ring * 0.25, k = Math.max(1, Math.ceil(2 * Math.PI * r / 0.3)); if (best && r > bestR(best, tx, ty) + 3) break;
      for (let i = 0; i < k; i++) for (const rot of [0, 90, 180, 270]) {
        c.x = Math.round((tx + r * Math.cos(i / k * 6.2832)) * 20) / 20; c.y = Math.round((ty + r * Math.sin(i / k * 6.2832)) * 20) / 20; c.rot = rot;
        const cy = courtyard(c); if (!inside(b, cy) || overlaps(cy, rects[c.side], gap)) continue; const cost = costAt(c); if (cost < bc) { bc = cost; best = [c.x, c.y, rot]; }
      }
    }
    if (!best) { c.x = null; failed.push(c.ref); continue; }
    [c.x, c.y, c.rot] = best; put(c); for (const p of boardPads({ comps: [c] })) if (p.net) { if (!netPads.has(p.net)) netPads.set(p.net, []); netPads.get(p.net).push(p); } onStep?.(c);
  }
  return { failed };
}
const bestR = (b, x, y) => Math.hypot(b[0] - x, b[1] - y);
export function placementIssues(b) { const out = [], by = { F: [], B: [] }; for (const c of b.comps) if (c.x != null) { const r = courtyard(c); r.c = c; by[c.side || 'F'].push(r); by[c.side === 'B' ? 'F' : 'B'].push(...farSide(c)); } for (const s of ['F', 'B']) { const l = by[s]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i].c !== l[j].c && Math.abs(l[i].x - l[j].x) * 2 < l[i].w + l[j].w - 0.02 && Math.abs(l[i].y - l[j].y) * 2 < l[i].h + l[j].h - 0.02) out.push({ kind: 'overlap', a: l[i].c.ref, b: l[j].c.ref, x: (l[i].x + l[j].x) / 2, y: (l[i].y + l[j].y) / 2, layer: s }); } return out; }
