// Circuit simulator: modified nodal analysis, sparse LU with a recorded elimination order,
// Newton-Raphson, adaptive trapezoidal transient with source breakpoints, DC operating point, AC sweep.
import { compileExpr, evalExpr, parseSI } from '../core/expr.js';

const VT = 0.025852, GMIN = 1e-12;

/* ---------- Deck parser ---------- */
export function parseDeck(text, overrides = {}) {
  const lines = [];
  for (let raw of text.replace(/\r/g, '').split('\n')) {
    raw = raw.replace(/;.*$/, '').trim();
    if (!raw || raw[0] === '*') continue;
    if (raw[0] === '+' && lines.length) lines[lines.length - 1] += ' ' + raw.slice(1); else lines.push(raw);
  }
  const params = {}, ckt = { els: [], params, tran: null, ac: null, models: {}, ics: {}, probes: [], meta: {} };
  const ov = {}; for (const k in overrides) ov[k.toLowerCase()] = overrides[k];
  const sub = s => s.replace(/\{([^}]*)\}/g, (_, e) => String(evalExpr(e, params)));
  const num = s => { const v = parseSI(s); if (!Number.isNaN(v)) return v; if (s.toLowerCase() in params) return params[s.toLowerCase()]; throw new Error(`Cannot read the value "${s}"`); };
  const kv = toks => { const o = {}; for (const t of toks) { const m = /^(\w+)=(.+)$/.exec(t); if (m) o[m[1].toLowerCase()] = m[2]; } return o; };
  for (const l of lines) {
    const m = /^\.param\s+(\w+)\s*=\s*(.+)$/i.exec(l);
    if (m) { const k = m[1].toLowerCase(); params[k] = k in ov ? +ov[k] : evalExpr(m[2].replace(/[{}]/g, ''), params); }
  }
  for (const line of lines) {
    if (/^\.model/i.test(line)) {
      const m = /^\.model\s+(\S+)\s+(\w+)\s*\(?([^)]*)\)?/i.exec(sub(line)); const o = { type: m[2].toLowerCase() };
      for (const t of m[3].trim().split(/[\s,]+/)) { const q = t.split('='); if (q.length === 2) o[q[0].toLowerCase()] = num(q[1]); }
      ckt.models[m[1].toLowerCase()] = o;
    }
  }
  for (const line of lines) {
    if (/^\.(param|model)/i.test(line)) continue;
    const behav = /^b/i.test(line);
    const l = behav ? line.replace(/\{([^}]*)\}/g, (_, e) => '(' + evalExpr(e, params) + ')') : sub(line);
    const t = l.split(/\s+/), k = t[0][0].toLowerCase(), name = t[0].toLowerCase();
    try {
      if (k === '.') {
        const d = t[0].toLowerCase();
        if (d === '.tran') { const o = kv(t); const a = t.slice(1).filter(x => !x.includes('=') && !/^uic$/i.test(x)).map(num); ckt.tran = { step: a[0], stop: a[1], start: a[2] || 0, max: a[3] || a[0] * 10, uic: /\buic\b/i.test(l) }; }
        else if (d === '.ac') ckt.ac = { n: num(t[2]), f0: num(t[3]), f1: num(t[4]) };
        else if (d === '.ic') for (const m of l.matchAll(/v\(([^)]+)\)\s*=\s*(\S+)/gi)) ckt.ics[m[1].toLowerCase()] = num(m[2]);
        else if (d === '.probe' || d === '.plot') ckt.probes.push(...t.slice(1));
        continue;
      }
      const N = i => t[i].toLowerCase() === 'gnd' ? '0' : t[i].toLowerCase();
      if (k === 'r') ckt.els.push({ k, name, n: [N(1), N(2)], r: Math.max(1e-9, num(t[3])) });
      else if (k === 'c') { const o = kv(t.slice(4)); ckt.els.push({ k, name, n: [N(1), N(2)], c: num(t[3]), ic: o.ic !== undefined ? num(o.ic) : undefined, bias: o.v50 ? num(o.v50) : 0 }); }
      else if (k === 'l') { const o = kv(t.slice(4)); ckt.els.push({ k, name, n: [N(1), N(2)], l: num(t[3]), ic: o.ic !== undefined ? num(o.ic) : undefined, isat: o.isat ? num(o.isat) : 0 }); }
      else if (k === 'k') ckt.els.push({ k, name, a: t[1].toLowerCase(), b: t[2].toLowerCase(), coef: num(t[3]) });
      else if (k === 'v' || k === 'i') ckt.els.push({ k, name, n: [N(1), N(2)], ...source(l.slice(l.search(/\s\S+\s+\S+\s*/) >= 0 ? t[0].length + 0 : 0), t, num) });
      else if (k === 'd') { const md = ckt.models[(t[3] || '').toLowerCase()] || {}; ckt.els.push({ k, name, n: [N(1), N(2)], is: md.is || 1e-14, nf: md.n || 1, rs: md.rs || 0, cj: md.cjo || 0, bv: md.bv || 0 }); }
      else if (k === 'm') { const md = ckt.models[(t[4] || '').toLowerCase()] || {}; ckt.els.push({ k, name, n: [N(1), N(2), N(3)], p: /pmos/.test(md.type) ? -1 : 1, vth: Math.abs(md.vto ?? 2), kp: md.kp || 10, lam: md.lambda || 0.005, rd: md.rds || 0, cgs: md.cgs || 0, cgd: md.cgd || 0, cds: md.cds || 0, is: md.is || 1e-12, body: md.body !== 0 }); }
      else if (k === 'q') { const md = ckt.models[(t[4] || '').toLowerCase()] || {}; ckt.els.push({ k, name, n: [N(1), N(2), N(3)], p: /pnp/.test(md.type) ? -1 : 1, is: md.is || 1e-14, bf: md.bf || 150, br: md.br || 2 }); }
      else if (k === 's') { const md = ckt.models[(t[5] || '').toLowerCase()] || {}; ckt.els.push({ k, name, n: [N(1), N(2), N(3), N(4)], ron: md.ron || 0.01, roff: md.roff || 1e6, vt: md.vt ?? 0.5, vh: md.vh || 0.1 }); }
      else if (k === 'e' || k === 'g') ckt.els.push({ k, name, n: [N(1), N(2), N(3), N(4)], g: num(t[5]) });
      else if (k === 'b') { const m = /^\S+\s+\S+\s+\S+\s+([vi])\s*=\s*(.+)$/i.exec(l); if (!m) throw new Error('expected V=… or I=…'); ckt.els.push({ k, name, n: [N(1), N(2)], out: m[1].toLowerCase(), ex: compileExpr(m[2], params) }); }
      else throw new Error('unknown element');
    } catch (e) { throw new Error(`Line "${line}": ${e.message}`); }
  }
  return ckt;
}
function source(_, t, num) {
  const body = t.slice(3).join(' '), o = { dc: 0, ac: 0 };
  let m = /\bac\s+(\S+)/i.exec(body); if (m) o.ac = num(m[1]);
  m = /\bdc\s+(\S+)/i.exec(body) || /^([-+.\d]\S*)/.exec(body); if (m) o.dc = num(m[1]);
  m = /(pulse|sin|pwl)\s*\(([^)]*)\)/i.exec(body);
  if (m) {
    const a = m[2].trim().split(/[\s,]+/).map(num), kind = m[1].toLowerCase();
    if (kind === 'pulse') { const [v1, v2, td = 0, tr = 1e-9, tf = 1e-9, pw = 1, per = 1e30] = a; o.wave = { kind, v1, v2, td, tr: Math.max(tr, 1e-12), tf: Math.max(tf, 1e-12), pw, per }; }
    else if (kind === 'sin') { const [vo, va, f, td = 0] = a; o.wave = { kind, vo, va, f, td }; }
    else { const pts = []; for (let i = 0; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]); o.wave = { kind, pts }; }
    o.dc = waveAt(o.wave, 0);
  }
  return o;
}
export function waveAt(w, t) {
  if (w.kind === 'pulse') {
    if (t < w.td) return w.v1;
    const x = (t - w.td) % w.per;
    if (x < w.tr) return w.v1 + (w.v2 - w.v1) * x / w.tr;
    if (x < w.tr + w.pw) return w.v2;
    if (x < w.tr + w.pw + w.tf) return w.v2 + (w.v1 - w.v2) * (x - w.tr - w.pw) / w.tf;
    return w.v1;
  }
  if (w.kind === 'sin') return t < w.td ? w.vo : w.vo + w.va * Math.sin(2 * Math.PI * w.f * (t - w.td));
  const p = w.pts; if (t <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (t < p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
  return p[p.length - 1][1];
}
function nextBreak(w, t) {
  const e = 1e-15 + t * 1e-12;
  if (w.kind === 'pulse') {
    if (t < w.td - e) return w.td;
    const n = Math.floor((t - w.td) / w.per + 1e-9);
    for (let c = Math.max(0, n); c <= n + 1; c++) for (const o of [0, w.tr, w.tr + w.pw, w.tr + w.pw + w.tf]) { const x = w.td + c * w.per + o; if (x > t + e) return x; }
  } else if (w.kind === 'pwl') for (const q of w.pts) if (q[0] > t + e) return q[0];
  return Infinity;
}

/* ---------- Sparse LU with recorded operation list ---------- */
class Sparse {
  constructor(n) { this.n = n; this.map = new Map(); this.nnz = 0; this.rows = []; this.cols = []; this.ready = false; }
  at(i, j) { if (i < 0 || j < 0) return -1; const k = i * this.n + j; let p = this.map.get(k); if (p === undefined) { p = this.nnz++; this.map.set(k, p); this.rows.push(i); this.cols.push(j); this.ready = false; } return p; }
  order(vals) {
    const n = this.n, row = Array.from({ length: n }, () => new Map());
    for (let p = 0; p < this.rows.length; p++) row[this.rows[p]].set(this.cols[p], { p, v: vals[p] });
    const div = [], ops = [], opStart = [0], pr = new Int32Array(n), pc = new Int32Array(n), piv = new Int32Array(n);
    const rowsLeft = new Set(Array.from({ length: n }, (_, i) => i)), colsLeft = new Set(rowsLeft);
    let extra = this.nnz; const L = [], U = [];
    for (let s = 0; s < n; s++) {
      const cc = new Map(), rmax = new Map();
      for (const i of rowsLeft) { let mx = 0; for (const [j, e] of row[i]) if (colsLeft.has(j)) { cc.set(j, (cc.get(j) || 0) + 1); mx = Math.max(mx, Math.abs(e.v)); } rmax.set(i, mx); }
      let best = null, score = Infinity, bv = 0;
      for (const i of rowsLeft) {
        let rc = 0; for (const j of row[i].keys()) if (colsLeft.has(j)) rc++;
        for (const [j, e] of row[i]) {
          if (!colsLeft.has(j)) continue; const a = Math.abs(e.v); if (a < 1e-3 * rmax.get(i) || a < 1e-18) continue;
          const sc = (rc - 1) * (cc.get(j) - 1);
          if (sc < score || (sc === score && a > bv)) { score = sc; best = [i, j]; bv = a; }
        }
      }
      if (!best) return false;
      const [pi, pj] = best; pr[s] = pi; pc[s] = pj; const pe = row[pi].get(pj); piv[s] = pe.p;
      rowsLeft.delete(pi); colsLeft.delete(pj);
      const urow = []; for (const [j, e] of row[pi]) if (colsLeft.has(j)) urow.push([j, e.p]);
      U.push(urow); const lcol = [];
      for (const i of rowsLeft) {
        const e = row[i].get(pj); if (!e) continue;
        const f = e.v / pe.v; lcol.push([i, e.p]); div.push(s, e.p);
        for (const [j, up] of urow) {
          let t = row[i].get(j); if (!t) { t = { p: extra++, v: 0 }; row[i].set(j, t); }
          ops.push(t.p, e.p, up); t.v -= f * row[pi].get(j).v;
        }
        e.v = f;
      }
      L.push(lcol); opStart.push(ops.length);
    }
    this.total = extra; this.piv = piv; this.pr = pr; this.pc = pc;
    const rowStep = new Int32Array(n), colStep = new Int32Array(n);
    for (let s = 0; s < n; s++) { rowStep[pr[s]] = s; colStep[pc[s]] = s; }
    // Flatten: per step, list of L entries then update triples.
    this.lp = new Int32Array(n + 1); const ll = [];
    for (let s = 0; s < n; s++) { for (const [i, p] of L[s]) ll.push(rowStep[i], p); this.lp[s + 1] = ll.length; }
    this.ll = Int32Array.from(ll); this.ops = Int32Array.from(ops); this.opStart = Int32Array.from(opStart);
    this.up = new Int32Array(n + 1); const uu = [];
    for (let s = 0; s < n; s++) { for (const [j, p] of U[s]) uu.push(colStep[j], p); this.up[s + 1] = uu.length; }
    this.uu = Int32Array.from(uu); this.w = new Float64Array(extra); this.y = new Float64Array(n); this.ready = true;
    return true;
  }
  factor(vals) {
    if (!this.ready && !this.order(vals)) return false;
    for (let pass = 0; pass < 2; pass++) {
      const w = this.w, { piv, ll, lp, ops, opStart, n } = this; w.fill(0); w.set(vals.subarray(0, this.nnz)); let ok = true;
      for (let s = 0; s < n; s++) {
        const d = w[piv[s]]; if (!(Math.abs(d) > 1e-20)) { ok = false; break; }
        const inv = 1 / d; for (let q = lp[s]; q < lp[s + 1]; q += 2) w[ll[q + 1]] *= inv;
        for (let q = opStart[s], e = opStart[s + 1]; q < e; q += 3) w[ops[q]] -= w[ops[q + 1]] * w[ops[q + 2]];
      }
      if (ok) return true;
      if (!this.order(vals)) return false;
    }
    return false;
  }
  solve(b, x) {
    const { n, pr, pc, ll, lp, uu, up, w, piv, y } = this;
    for (let s = 0; s < n; s++) y[s] = b[pr[s]];
    for (let s = 0; s < n; s++) { const v = y[s]; if (v !== 0) for (let q = lp[s]; q < lp[s + 1]; q += 2) y[ll[q]] -= w[ll[q + 1]] * v; }
    for (let s = n - 1; s >= 0; s--) { let v = y[s]; for (let q = up[s]; q < up[s + 1]; q += 2) v -= w[uu[q + 1]] * y[uu[q]]; y[s] = v / w[piv[s]]; }
    for (let s = 0; s < n; s++) x[pc[s]] = y[s];
  }
}

/* ---------- Circuit assembly ---------- */
export class Circuit {
  constructor(ckt) {
    this.ckt = ckt; this.nodes = new Map([['0', -1]]); this.names = [];
    const node = n => { let i = this.nodes.get(n); if (i === undefined) { i = this.names.length; this.nodes.set(n, i); this.names.push(n); } return i; };
    this.els = [];
    for (const e of ckt.els) {
      const c = { ...e, st: {} }; if (e.n) c.q = e.n.map(node);
      if (e.k === 'd' && e.rs > 0) { const mid = node(e.name + '#a'); this.els.push({ k: 'r', name: e.name + '#rs', q: [c.q[0], mid], r: e.rs, st: {} }); c.q = [mid, c.q[1]]; }
      this.els.push(c);
      if (e.k === 'm') for (const [cap, a, b] of [['cgs', 1, 2], ['cgd', 1, 0], ['cds', 0, 2]]) if (e[cap] > 0) this.els.push({ k: 'c', name: `${e.name}#${cap}`, q: [c.q[a], c.q[b]], c: e[cap], st: {} });
      if (e.k === 'd' && e.cj > 0) this.els.push({ k: 'c', name: e.name + '#cj', q: [c.q[0], c.q[1]], c: e.cj, st: {} });
    }
    for (const e of this.els) if (e.k === 'b') { e.pv = e.ex.probes.v.map(n => n === '0' || n === 'gnd' ? -1 : node(n)); }
    this.nn = this.names.length; let nb = this.nn; this.branch = new Map();
    for (const e of this.els) if ('vle'.includes(e.k) || (e.k === 'b' && e.out === 'v')) { e.br = nb++; this.branch.set(e.name, e.br); }
    for (const e of this.els) if (e.k === 'b') e.pi = e.ex.probes.i.map(n => { const b = this.branch.get(n); if (b === undefined) throw new Error(`i(${n}): only sources and inductors carry a measured current. Put a 0 V source in series.`); return b; });
    this.n = nb; this.S = new Sparse(nb); const at = (i, j) => this.S.at(i, j);
    this.gidx = []; for (let i = 0; i < this.nn; i++) this.gidx.push(at(i, i));
    for (const e of this.els) {
      const q = e.q;
      if ('rcdis'.includes(e.k) || (e.k === 'b')) e.g4 = [at(q[0], q[0]), at(q[1], q[1]), at(q[0], q[1]), at(q[1], q[0])];
      if (e.k === 's') e.ctl = [at(q[0], q[2]), at(q[0], q[3]), at(q[1], q[2]), at(q[1], q[3])];
      if (e.k === 'g') e.ctl = [at(q[0], q[2]), at(q[0], q[3]), at(q[1], q[2]), at(q[1], q[3])];
      if (e.br !== undefined) { e.bi = [at(q[0], e.br), at(q[1], e.br), at(e.br, q[0]), at(e.br, q[1]), at(e.br, e.br)]; if (e.k === 'e') e.ctl = [at(e.br, q[2]), at(e.br, q[3])]; }
      if (e.k === 'b') { const outs = e.out === 'v' ? [e.br] : [q[0], q[1]]; e.jv = e.pv.map(p => outs.map(o => at(o, p))); e.ji = e.pi.map(p => outs.map(o => at(o, p))); }
      if (e.k === 'm' || e.k === 'q') { e.m9 = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) e.m9.push(at(q[a], q[b])); }
      if (e.k === 'k') { e.la = this.els.find(x => x.name === e.a); e.lb = this.els.find(x => x.name === e.b); if (!e.la || !e.lb) throw new Error(`${e.name} couples inductors that are not in the deck`); e.mm = e.coef * Math.sqrt(e.la.l * e.lb.l); e.kk = [at(e.la.br, e.lb.br), at(e.lb.br, e.la.br)]; }
    }
    this.A = new Float64Array(this.S.nnz + 1); this.b = new Float64Array(this.n + 1); this.x = new Float64Array(this.n + 1); this.xn = new Float64Array(this.n + 1);
    this.dirty = this.S.nnz;
  }
  // Stamp linearised system. ctx: {mode:'dc'|'tran', t, h, trap, gmin, src}
  load(x, ctx) {
    const A = this.A, b = this.b, T = A.length - 1, n = this.n; A.fill(0); b.fill(0);
    const V = i => (i < 0 ? 0 : x[i]), add = (p, v) => { A[p < 0 ? T : p] += v; }, rhs = (i, v) => { b[i < 0 ? n : i] += v; };
    const cond = (e, g) => { add(e.g4[0], g); add(e.g4[1], g); add(e.g4[2], -g); add(e.g4[3], -g); };
    for (const p of this.gidx) A[p] += ctx.gmin;
    let limited = false;
    for (const e of this.els) {
      const q = e.q, st = e.st;
      switch (e.k) {
        case 'r': cond(e, 1 / e.r); break;
        case 'c': {
          if (ctx.mode === 'dc') { if (ctx.uicForce && e.ic !== undefined) { cond(e, 1e3); rhs(q[0], 1e3 * e.ic); rhs(q[1], -1e3 * e.ic); } break; }
          const C = capAt(e, st.v), g = (ctx.trap ? 2 : 1) * C / ctx.h, ieq = ctx.trap ? g * st.v + st.i : g * st.v;
          cond(e, g); rhs(q[0], ieq); rhs(q[1], -ieq); break;
        }
        case 'l': {
          add(e.bi[0], 1); add(e.bi[1], -1); add(e.bi[2], 1); add(e.bi[3], -1);
          if (ctx.mode === 'dc') { add(e.bi[4], -1e-6); if (ctx.uicForce && e.ic !== undefined) { add(e.bi[4], -1e6); rhs(e.br, -1e6 * e.ic); } break; }
          const Lx = e.isat ? e.l * (0.15 + 0.85 / (1 + Math.pow(Math.abs(st.i) / (e.isat * 1.15), 6))) : e.l;
          const r = (ctx.trap ? 2 : 1) * Lx / ctx.h; add(e.bi[4], -r); rhs(e.br, ctx.trap ? -r * st.i - st.v : -r * st.i); break;
        }
        case 'k': {
          if (ctx.mode === 'dc') break; const r = (ctx.trap ? 2 : 1) * e.mm / ctx.h;
          add(e.kk[0], -r); add(e.kk[1], -r); b[e.la.br] -= r * e.lb.st.i; b[e.lb.br] -= r * e.la.st.i; break;
        }
        case 'v': add(e.bi[0], 1); add(e.bi[1], -1); add(e.bi[2], 1); add(e.bi[3], -1); b[e.br] += ctx.src * (e.wave && ctx.mode === 'tran' ? waveAt(e.wave, ctx.t) : e.dc); break;
        case 'i': { const v = ctx.src * (e.wave && ctx.mode === 'tran' ? waveAt(e.wave, ctx.t) : e.dc); rhs(q[0], -v); rhs(q[1], v); break; }
        case 'e': add(e.bi[0], 1); add(e.bi[1], -1); add(e.bi[2], 1); add(e.bi[3], -1); add(e.ctl[0], -e.g); add(e.ctl[1], e.g); break;
        case 'g': add(e.ctl[0], e.g); add(e.ctl[1], -e.g); add(e.ctl[2], -e.g); add(e.ctl[3], e.g); break;
        case 'd': {
          const vt = e.nf * VT; let v = V(q[0]) - V(q[1]);
          const vc = vt * Math.log(vt / (Math.SQRT2 * e.is)), vo = st.vd ?? 0;
          if (v > vc && Math.abs(v - vo) > 2 * vt) { const a = 1 + (v - vo) / vt; const nv = vo > 0 ? (a > 0 ? vo + vt * Math.log(a) : vc) : vt * Math.log(Math.max(v / vt, 1e-9)); if (Math.abs(nv - v) > 1e-6) limited = true; v = nv; }
          let i, g;
          if (e.bv && v < -e.bv + 0.5) { const ez = Math.exp(Math.min((-e.bv - v) / VT, 80)); i = -e.is * ez - e.is; g = e.is * ez / VT; const lim = 50; if (g > lim) { const vz = -e.bv - VT * Math.log(lim * VT / e.is); i = -lim * VT + lim * (v - vz); g = lim; } }
          else { const ex = Math.exp(Math.min(v / vt, 200)); i = e.is * (ex - 1); g = e.is * ex / vt; }
          st.vd = v; st.id = i; g += ctx.gmin; cond(e, g); const ieq = i - g * v; rhs(q[0], -ieq); rhs(q[1], ieq); break;
        }
        case 's': {
          const vc = V(q[2]) - V(q[3]), u = Math.max(-1, Math.min(1, (vc - e.vt) / e.vh)), lr = Math.log(e.ron), lf = Math.log(e.roff);
          const s = 0.5 + 0.75 * u - 0.25 * u * u * u, g = Math.exp(-(lf + (lr - lf) * s)); cond(e, g);
          const dg = Math.abs(u) < 1 ? g * (lf - lr) * (0.75 - 0.75 * u * u) / e.vh : 0, v = V(q[0]) - V(q[1]);
          if (dg) { const k = dg * v * 0.5; add(e.ctl[0], k); add(e.ctl[1], -k); add(e.ctl[2], -k); add(e.ctl[3], k); rhs(q[0], k * vc); rhs(q[1], -k * vc); }
          break;
        }
        case 'm': {
          let d = 0, s = 2; const P = e.p; let vds = P * (V(q[0]) - V(q[2]));
          if (vds < 0) { d = 2; s = 0; vds = -vds; }
          let vgs = P * (V(q[1]) - V(q[s])); const vo = st.vgs ?? 0; if (vgs - vo > 1.5) { vgs = vo + 1.5; limited = true; } else if (vo - vgs > 1.5) { vgs = vo - 1.5; limited = true; } st.vgs = vgs;
          const vov = vgs - e.vth, sm = 0.05, on = 0.5 * (vov + Math.sqrt(vov * vov + sm * sm)), don = 0.5 * (1 + vov / Math.sqrt(vov * vov + sm * sm));
          let id, gm, gds; const L = 1 + e.lam * vds;
          if (vds < on) { id = e.kp * (on * vds - vds * vds / 2) * L; gm = e.kp * vds * L * don; gds = e.kp * (on - vds) * L + e.lam * e.kp * (on * vds - vds * vds / 2); }
          else { id = 0.5 * e.kp * on * on * L; gm = e.kp * on * L * don; gds = 0.5 * e.kp * on * on * e.lam; }
          gds += ctx.gmin; st.id = (d === 0 ? 1 : -1) * P * id;
          const i0 = id - gm * vgs - gds * vds, M = e.m9;
          add(M[d * 3 + d], gds); add(M[d * 3 + s], -gds - gm); add(M[d * 3 + 1], gm); add(M[s * 3 + d], -gds); add(M[s * 3 + s], gds + gm); add(M[s * 3 + 1], -gm);
          rhs(q[d], -P * i0); rhs(q[s], P * i0);
          if (e.body) { // body diode, source to drain for NMOS
            const a = P > 0 ? 2 : 0, c = P > 0 ? 0 : 2; let v = V(q[a]) - V(q[c]); const vc = 0.75; const vb = st.vb ?? 0;
            if (v > vc && v - vb > 0.06) { v = vb > 0.5 ? vb + VT * Math.log(1 + (v - vb) / VT) : 0.7; limited = true; }
            const ex = Math.exp(Math.min(v / VT, 60)), ib = e.is * (ex - 1); let gb = e.is * ex / VT; st.vb = v; st.ib = ib;
            const ie = ib - gb * v; add(M[a * 3 + a], gb); add(M[c * 3 + c], gb); add(M[a * 3 + c], -gb); add(M[c * 3 + a], -gb); rhs(q[a], -ie); rhs(q[c], ie);
          }
          break;
        }
        case 'q': {
          const P = e.p, lim = (v, o) => { if (v > 0.65 && Math.abs(v - o) > 2 * VT) { limited = true; return o > 0 ? o + VT * Math.log(Math.max(1 + (v - o) / VT, 1e-3)) : 0.65; } return v; };
          const vbe = st.be = lim(P * (V(q[1]) - V(q[2])), st.be ?? 0), vbc = st.bc = lim(P * (V(q[1]) - V(q[0])), st.bc ?? 0);
          const ef = Math.exp(Math.min(vbe / VT, 80)), er = Math.exp(Math.min(vbc / VT, 80)), iF = e.is * (ef - 1), iR = e.is * (er - 1), gf = e.is * ef / VT + ctx.gmin, gr = e.is * er / VT + ctx.gmin;
          const ic = iF - iR * (1 + 1 / e.br), ib = iF / e.bf + iR / e.br; st.id = P * ic;
          const M = e.m9, cbe = gf, cbc = -gr * (1 + 1 / e.br), bbe = gf / e.bf, bbc = gr / e.br;
          add(M[0], -cbc); add(M[1], cbe + cbc); add(M[2], -cbe); add(M[3], -bbc); add(M[4], bbe + bbc); add(M[5], -bbe);
          add(M[6], cbc + bbc); add(M[7], -(cbe + cbc + bbe + bbc)); add(M[8], cbe + bbe);
          const icq = ic - cbe * vbe - cbc * vbc, ibq = ib - bbe * vbe - bbc * vbc; rhs(q[0], -P * icq); rhs(q[1], -P * ibq); rhs(q[2], P * (icq + ibq)); break;
        }
        case 'b': {
          const env = e.env || (e.env = { t: 0, v: new Float64Array(e.pv.length), i: new Float64Array(e.pi.length) }); env.t = ctx.t || 0;
          e.pv.forEach((p, i) => { env.v[i] = V(p); }); e.pi.forEach((p, i) => { env.i[i] = x[p]; });
          const f0 = e.ex.f(env); let c = f0; const outs = e.out === 'v' ? 1 : 2;
          const jac = (arr, idx, lists) => { const o = arr[idx], d = 1e-6 * Math.max(1, Math.abs(o)); arr[idx] = o + d; const f1 = e.ex.f(env); arr[idx] = o - d; const f2 = e.ex.f(env); arr[idx] = o; const g = (f1 - f2) / (2 * d); c -= g * o; if (outs === 1) add(lists[idx][0], -g); else { add(lists[idx][0], g); add(lists[idx][1], -g); } };
          for (let i = 0; i < e.pv.length; i++) jac(env.v, i, e.jv); for (let i = 0; i < e.pi.length; i++) jac(env.i, i, e.ji);
          if (outs === 1) { add(e.bi[0], 1); add(e.bi[1], -1); add(e.bi[2], 1); add(e.bi[3], -1); b[e.br] += ctx.src * c; } else { rhs(q[0], -ctx.src * c); rhs(q[1], ctx.src * c); }
          break;
        }
      }
    }
    return limited;
  }
  newton(x, ctx, maxIt) {
    const n = this.n, xn = this.xn;
    for (let it = 0; it < maxIt; it++) {
      const lim = this.load(x, ctx);
      if (!this.S.factor(this.A)) return -1;
      this.S.solve(this.b, xn); let ok = !lim;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(xn[i] - x[i]); if (!Number.isFinite(xn[i])) return -1;
        if (d > 1e-3 * Math.max(Math.abs(xn[i]), Math.abs(x[i])) + (i < this.nn ? 1e-5 : 1e-7)) ok = false;
      }
      for (let i = 0; i < n; i++) x[i] = xn[i];
      if (ok && it > 0) return it + 1;
    }
    return -1;
  }
  resetLimits() { for (const e of this.els) { delete e.st.vd; delete e.st.vgs; delete e.st.vb; delete e.st.be; delete e.st.bc; } }
  op(uicForce = false) {
    const x = this.x; x.fill(0); this.resetLimits(); const base = { mode: 'dc', t: 0, src: 1, gmin: GMIN, uicForce };
    if (this.newton(x, base, 120) > 0) return x;
    x.fill(0); this.resetLimits(); let good = true;
    for (let g = 1e-2; g >= 1e-12; g /= 10) if (this.newton(x, { ...base, gmin: g }, 150) < 0) { good = false; break; }
    if (good && this.newton(x, base, 150) > 0) return x;
    x.fill(0); this.resetLimits();
    for (let s = 0.02; s <= 1.0001; s += 0.02) if (this.newton(x, { ...base, src: Math.min(s, 1), gmin: 1e-9 }, 200) < 0) throw new Error('The circuit has no stable DC operating point. Check for floating nodes or shorted sources.');
    return x;
  }
}
const capAt = (e, v) => (e.bias ? e.c / (1 + Math.pow(Math.abs(v) / e.bias, 1.6)) : e.c);

/* ---------- Analyses ---------- */
export function transient(ckt, opts = {}) {
  const c = opts.circuit || new Circuit(ckt), T = { ...ckt.tran, ...opts }, x = c.x;
  if (!T.stop) throw new Error('The deck needs a .tran line, for example ".tran 1u 1m".');
  if (T.uic) x.fill(0); else c.op(true);
  for (const [n, v] of Object.entries(ckt.ics)) { const i = c.nodes.get(n); if (i >= 0) x[i] = v; }
  const V = i => (i < 0 ? 0 : x[i]), react = [], srcs = [];
  for (const e of c.els) {
    if (e.k === 'c') { e.st.v = T.uic ? (e.ic ?? V(e.q[0]) - V(e.q[1])) : V(e.q[0]) - V(e.q[1]); e.st.i = 0; react.push(e); }
    if (e.k === 'l') { e.st.i = T.uic ? (e.ic ?? 0) : x[e.br]; e.st.v = 0; react.push(e); }
    if (e.wave) srcs.push(e.wave);
  }
  const names = [...c.names, ...[...c.branch.keys()].map(b => `i(${b})`)], cols = names.map(() => []), time = [];
  const rec = () => { time.push(t); for (let i = 0; i < c.n; i++) cols[i].push(x[i]); };
  let t = 0, h = Math.min(T.step, T.max) / 100, hmin = T.stop * 1e-13, be = 2, steps = 0, rejects = 0, prevX = Float64Array.from(x), prevH = 0, prev2 = Float64Array.from(x);
  const x0 = new Float64Array(c.n + 1); const maxSteps = T.maxSteps || 400000, reltol = T.reltol || 2e-3;
  if (T.start <= 0) rec();
  const saveLim = c.els.map(() => null);
  while (t < T.stop - hmin && steps < maxSteps) {
    let br = Infinity; for (const w of srcs) br = Math.min(br, nextBreak(w, t));
    let hit = false; let hh = Math.min(h, T.max, T.stop - t); if (t + hh >= br - hmin) { hh = br - t; hit = true; } else if (t + 2 * hh > br) hh = (br - t) / 2;
    x0.set(x); c.els.forEach((e, i) => { saveLim[i] = [e.st.vd, e.st.vgs, e.st.vb, e.st.be, e.st.bc]; });
    if (prevH > 0 && be === 0) for (let i = 0; i < c.nn; i++) x[i] += (x[i] - prevX[i]) * hh / prevH * 0.9;
    const trap = be <= 0, it = c.newton(x, { mode: 'tran', t: t + hh, h: hh, trap, gmin: GMIN, src: 1 }, 40);
    let err = 0;
    if (it > 0) {
      // Local truncation error from divided differences of the previous solutions.
      if (prevH > 0 && be <= 0) for (const e of react) {
        const val = e.k === 'c' ? V(e.q[0]) - V(e.q[1]) : x[e.br], old = e.k === 'c' ? e.st.v : e.st.i, oldd = e.k === 'c' ? e.st.i / Math.max(capAt(e, old), 1e-30) : e.st.v / e.l;
        const pred = old + oldd * hh, tol = reltol * Math.max(Math.abs(val), Math.abs(old)) + (e.k === 'c' ? 1e-4 : 1e-5);
        err = Math.max(err, Math.abs(val - pred) / (tol * 12));
      }
    }
    if (it < 0 || err > 2.5) {
      x.set(x0); c.els.forEach((e, i) => { [e.st.vd, e.st.vgs, e.st.vb, e.st.be, e.st.bc] = saveLim[i]; });
      rejects++; h = hh * (it < 0 ? 0.2 : Math.max(0.2, 0.9 / Math.sqrt(err)));
      if (it < 0) be = 2;
      if (h < hmin) { if (it < 0) throw new Error(`The solution stopped converging at ${t.toExponential(3)} s.`); h = hmin * 2; } else continue;
      if (it < 0) continue;
    }
    for (const e of react) {
      if (e.k === 'c') { const v = V(e.q[0]) - V(e.q[1]), C = capAt(e, e.st.v), i = trap ? 2 * C / hh * (v - e.st.v) - e.st.i : C / hh * (v - e.st.v); e.st.v = v; e.st.i = i; }
      else { e.nv = V(e.q[0]) - V(e.q[1]); e.ni = x[e.br]; }
    }
    for (const e of react) if (e.k === 'l') { e.st.v = e.nv; e.st.i = e.ni; }
    prev2.set(prevX); prevX.set(x0); prevH = hh; t += hh; steps++; if (be > 0) be--; if (hit) { be = 2; h = Math.min(hh, T.step / 20, T.max); prevH = 0; }
    else h = Math.min(hh * (err > 0 ? Math.min(2, Math.max(0.5, 0.9 / Math.sqrt(err))) : 2), T.max);
    if (hit) h = Math.max(h, hmin * 100);
    if (t >= T.start) rec();
  }
  const out = { t: Float64Array.from(time), v: {}, steps, rejects, truncated: t < T.stop - hmin * 2 };
  names.forEach((n, i) => { if (!n.includes('#')) out.v[n] = Float64Array.from(cols[i]); }); return out;
}
export function dcOp(ckt) { const c = new Circuit(ckt), x = c.op(true), out = {}; c.names.forEach((n, i) => { if (!n.includes('#')) out[n] = x[i]; }); c.branch.forEach((b, n) => { out[`i(${n})`] = x[b]; }); return out; }

export function acSweep(ckt, opts = {}) {
  const c = new Circuit(ckt), S = { ...ckt.ac, ...opts }; if (!S.f0) throw new Error('The deck needs an .ac line, for example ".ac dec 20 10 10meg".');
  if (ckt.tran) transient(ckt, { circuit: c, start: ckt.tran.stop }); else c.op(true); /* a .tran line next to .ac settles the circuit first */
  c.load(c.x, { mode: 'dc', t: 0, src: 1, gmin: GMIN }); const n = c.n, G = new Float64Array(n * n);
  for (let p = 0; p < c.S.nnz; p++) G[c.S.rows[p] * n + c.S.cols[p]] += c.A[p];
  const V = i => (i < 0 ? 0 : c.x[i]), B = new Float64Array(n * n), rhs = new Float64Array(n);
  const st = (i, j, v) => { if (i >= 0 && j >= 0) B[i * n + j] += v; };
  for (const e of c.els) {
    if (e.k === 'c') { const C = capAt(e, V(e.q[0]) - V(e.q[1])), [a, b] = e.q; st(a, a, C); st(b, b, C); st(a, b, -C); st(b, a, -C); }
    if (e.k === 'l') { G[e.br * n + e.br] = 0; st(e.br, e.br, -e.l); }
    if (e.k === 'k') { st(e.la.br, e.lb.br, -e.mm); st(e.lb.br, e.la.br, -e.mm); }
    if (e.k === 'v' && e.ac) rhs[e.br] += e.ac;
    if (e.k === 'i' && e.ac) { if (e.q[0] >= 0) rhs[e.q[0]] -= e.ac; if (e.q[1] >= 0) rhs[e.q[1]] += e.ac; }
  }
  const N = Math.max(2, Math.round(Math.log10(S.f1 / S.f0) * S.n) + 1), f = new Float64Array(N), re = [], im = [];
  for (let i = 0; i < n; i++) { re.push(new Float64Array(N)); im.push(new Float64Array(N)); }
  const R = new Float64Array(n * n), I = new Float64Array(n * n), br = new Float64Array(n), bi = new Float64Array(n);
  for (let k = 0; k < N; k++) {
    f[k] = S.f0 * Math.pow(S.f1 / S.f0, k / (N - 1)); const w = 2 * Math.PI * f[k];
    R.set(G); for (let i = 0; i < n * n; i++) I[i] = w * B[i]; br.set(rhs); bi.fill(0); csolve(R, I, br, bi, n);
    for (let i = 0; i < n; i++) { re[i][k] = br[i]; im[i][k] = bi[i]; }
  }
  const out = { f, v: {} }, names = [...c.names, ...[...c.branch.keys()].map(b => `i(${b})`)];
  names.forEach((nm, i) => { if (!nm.includes('#')) out.v[nm] = { re: re[i], im: im[i] }; }); return out;
}
export function csolve(R, I, br, bi, n) {
  for (let c = 0; c < n; c++) {
    let p = c, m = -1; for (let r = c; r < n; r++) { const a = R[r * n + c] ** 2 + I[r * n + c] ** 2; if (a > m) { m = a; p = r; } }
    if (!(m > 0)) throw new Error('The circuit matrix is singular. A node is probably floating.');
    if (p !== c) { for (let j = c; j < n; j++) { let t = R[p * n + j]; R[p * n + j] = R[c * n + j]; R[c * n + j] = t; t = I[p * n + j]; I[p * n + j] = I[c * n + j]; I[c * n + j] = t; } let t = br[p]; br[p] = br[c]; br[c] = t; t = bi[p]; bi[p] = bi[c]; bi[c] = t; }
    const pr = R[c * n + c] / m, pi = -I[c * n + c] / m;
    for (let r = c + 1; r < n; r++) {
      const a = R[r * n + c], b = I[r * n + c]; if (a === 0 && b === 0) continue; const fr = a * pr - b * pi, fi = a * pi + b * pr;
      for (let j = c + 1; j < n; j++) { const x = R[c * n + j], y = I[c * n + j]; if (x === 0 && y === 0) continue; R[r * n + j] -= fr * x - fi * y; I[r * n + j] -= fr * y + fi * x; }
      br[r] -= fr * br[c] - fi * bi[c]; bi[r] -= fr * bi[c] + fi * br[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let a = br[r], b = bi[r]; for (let j = r + 1; j < n; j++) { const x = R[r * n + j], y = I[r * n + j]; a -= x * br[j] - y * bi[j]; b -= x * bi[j] + y * br[j]; }
    const x = R[r * n + r], y = I[r * n + r], m = x * x + y * y; br[r] = (a * x + b * y) / m; bi[r] = (b * x - a * y) / m;
  }
}
/** Interpolate a waveform at time t. */
export function sampleAt(ts, ys, t) { let a = 0, b = ts.length - 1; if (t <= ts[0]) return ys[0]; if (t >= ts[b]) return ys[b]; while (b - a > 1) { const m = (a + b) >> 1; if (ts[m] > t) b = m; else a = m; } return ys[a] + (ys[b] - ys[a]) * (t - ts[a]) / (ts[b] - ts[a] || 1); }
