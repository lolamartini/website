// One call from netlist to finished copper: place, route, stitch, pour, check, repair.
import { autoplace } from './place.js'; import { Router, stitch } from './route.js'; import { fillZones } from './zones.js'; import { drc } from './check.js';
import { boardPads } from '../core/model.js';
export function* buildSteps(b, opt = {}) {
  let failed = []; if (opt.place !== false) { failed = autoplace(b, { all: opt.replace }).failed; yield { stage: 'placed', failed }; }
  // Hand-drawn copper is kept. opt.only limits the work to some nets and leaves everything else where it is.
  const only = opt.only && new Set(opt.only), hold = t => !t.stitch && (t.lock || only && !only.has(t.net)), fixed = { tracks: b.tracks.filter(hold), vias: b.vias.filter(hold) }; b.tracks = [...fixed.tracks]; b.vias = [...fixed.vias]; const have = new Set(b.comps.flatMap(c => Object.values(c.nets || {}))), r = new Router(b, { ...opt, fixed, skip: only ? new Set([...have].filter(n => !only.has(n))) : null }); let last, fills, check;
  for (let pass = 0; pass < 4; pass++) {
    for (const s of r.run()) { last = s; yield { stage: 'routing', router: r, ...s }; }
    { const q = r.result(); b.tracks = [...fixed.tracks, ...q.tracks]; b.vias = [...fixed.vias, ...q.vias]; } for (const [net, pitch] of b.stitch || [['GND', 2.4]]) stitch(b, net, { pitch }); yield { stage: 'pouring' };
    fills = fillZones(b); check = drc(b, fills); const torn = [...new Set(check.rats.map(x => x.net))].filter(n => r.zoneCells.has(n)); if (!torn.length || last.open.length) break;
    // A pour can lose a corner once other tracks cut it. Aim again, only at copper that survived.
    for (const net of torn) {
      const cells = []; fills.forEach(z => { if (z.net !== net || !r.L.includes(z.layer)) return; const l = r.L.indexOf(z.layer), G = z.grid, vote = new Map(); const at = (x, y) => Math.round((y - G.y0) / G.g) * G.W + Math.round((x - G.x0) / G.g);
        for (const p of boardPads(b)) if (p.net === net && (p.layer === '*' || p.layer === z.layer)) { const k = G.lab[at(p.x, p.y)]; if (k) vote.set(k, (vote.get(k) || 0) + p.w * p.h); } const main = [...vote].sort((a, c) => c[1] - a[1])[0]?.[0]; if (!main) return;
        for (let c = 0; c < r.N; c++) { const [x, y] = r.xy(c), k = at(x, y); if (G.lab[k] === main && G.f[k] > 0.12) cells.push(c + l * r.N); } });
      if (cells.length) r.zoneCells.set(net, cells); const old = r.routes.get(net); if (old) { r.remove(old); for (const [a] of old.segs) r.hist[(a / r.N) | 0][a % r.N] += 2; r.routes.delete(net); }
    } r.pres = Math.max(r.pres * 0.5, 3);
  }
  yield { stage: 'done', fills, drc: check, open: last.open, failed };
}
export function buildBoard(b, on, opt) { let last; for (const s of buildSteps(b, opt)) { last = s; on?.(s); } return last; }
