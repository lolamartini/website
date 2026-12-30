// Small expression language: SI-suffixed numbers, parameters, functions, v(node), i(element), time.
// Compiles to closures, never to eval, so a deck pasted from anywhere cannot run code.
const SUF = { t: 1e12, g: 1e9, meg: 1e6, k: 1e3, m: 1e-3, u: 1e-6, µ: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 };
export function parseSI(str) {
  const m = /^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(meg|[tgkmunpfµ])?[a-zωΩ%]*\s*$/i.exec(str);
  if (!m) return NaN;
  let suf = m[2];
  if (suf === 'M' && /^\s*[-+.\d]+M(hz|Ω|ohm)\s*$/i.test(str)) return +m[1] * 1e6;
  return +m[1] * (suf ? SUF[suf.toLowerCase()] : 1);
}
const FN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: x => Math.exp(Math.min(x, 700)), ln: Math.log, log: Math.log10, sqrt: x => Math.sqrt(Math.max(0, x)),
  abs: Math.abs, min: Math.min, max: Math.max, tanh: Math.tanh, floor: Math.floor, pow: Math.pow, atan2: Math.atan2,
  limit: (x, a, b) => Math.min(Math.max(x, a), b), if: (c, a, b) => (c > 0 ? a : b), u: x => (x > 0 ? 1 : 0),
  sstep: (x, w) => 0.5 * (1 + Math.tanh(x / w))
};
export function compileExpr(src, params = {}) {
  const toks = src.match(/(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?:meg|[a-zµ])*|[a-z_][\w.]*|\*\*|<=|>=|==|[-+*/^(),<>?:]/gi) || [];
  let p = 0;
  const probes = { v: [], i: [] };
  const peek = () => toks[p], next = () => toks[p++];
  const eat = t => { if (toks[p] !== t) throw new Error(`Expected "${t}" in expression "${src}"`); p++; };
  function cond() { const c = cmp(); if (peek() === '?') { p++; const a = cond(); eat(':'); const b = cond(); return e => (c(e) > 0 ? a(e) : b(e)); } return c; }
  function cmp() {
    let a = add();
    while (['<', '>', '<=', '>=', '=='].includes(peek())) {
      const o = next(), l = a, r = add();
      a = o === '<' ? e => +(l(e) < r(e)) : o === '>' ? e => +(l(e) > r(e)) : o === '<=' ? e => +(l(e) <= r(e)) : o === '>=' ? e => +(l(e) >= r(e)) : e => +(l(e) === r(e));
    }
    return a;
  }
  function add() { let a = mul(); while (peek() === '+' || peek() === '-') { const o = next(), l = a, r = mul(); a = o === '+' ? e => l(e) + r(e) : e => l(e) - r(e); } return a; }
  function mul() { let a = una(); while (peek() === '*' || peek() === '/') { const o = next(), l = a, r = una(); a = o === '*' ? e => l(e) * r(e) : e => l(e) / r(e); } return a; }
  function una() { if (peek() === '-') { p++; const a = una(); return e => -a(e); } if (peek() === '+') { p++; return una(); } return pow(); }
  function pow() { const a = atom(); if (peek() === '^' || peek() === '**') { p++; const b = una(); return e => Math.pow(a(e), b(e)); } return a; }
  function atom() {
    const t = next();
    if (t === undefined) throw new Error(`Expression "${src}" ends too early`);
    if (t === '(') { const a = cond(); eat(')'); return a; }
    if (/^[\d.]/.test(t)) { const v = parseSI(t); if (Number.isNaN(v)) throw new Error(`"${t}" is not a number`); return () => v; }
    const k = t.toLowerCase();
    if (peek() === '(') {
      p++;
      if (k === 'v' || k === 'i') {
        const names = []; while (peek() !== ')') { const n = next(); if (n === undefined) throw new Error('Unclosed probe'); if (n !== ',') names.push(n.toLowerCase()); } p++;
        const idx = names.map(n => probes[k].push(n) - 1);
        if (k === 'i') return e => e.i[idx[0]];
        return idx.length > 1 ? e => e.v[idx[0]] - e.v[idx[1]] : e => e.v[idx[0]];
      }
      const args = []; if (peek() !== ')') { args.push(cond()); while (peek() === ',') { p++; args.push(cond()); } } eat(')');
      const f = FN[k]; if (!f) throw new Error(`Unknown function "${t}"`);
      return e => f(...args.map(a => a(e)));
    }
    if (k === 'time') return e => e.t || 0;
    if (k === 'pi') return () => Math.PI;
    if (k in params) { const v = params[k]; return () => v; }
    throw new Error(`Unknown name "${t}" in "${src}"`);
  }
  const f = cond();
  if (p < toks.length) throw new Error(`Unexpected "${toks[p]}" in "${src}"`);
  return { f, probes, dynamic: probes.v.length + probes.i.length > 0 || /\btime\b/i.test(src) };
}
export const evalExpr = (src, params) => compileExpr(src, params).f({ t: 0, v: [], i: [] });
