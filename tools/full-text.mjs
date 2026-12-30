#!/usr/bin/env node
/*
 * Makes the readable full text of a paper, for people on phones and for search engines and AI agents.
 *
 *   node tools/full-text.mjs <slug> <paper.tex>    from the LaTeX source (best: every formula is exact)
 *   node tools/full-text.mjs <slug>                from the PDF alone (words only; formulas are approximate)
 *
 * From LaTeX it writes tools/full-text/<slug>.html and <slug>.md; from the PDF only <slug>.md.
 * node tools/build.mjs then turns those into papers/<slug>/full/ and papers/<slug>.md.
 *
 * The LaTeX route needs pandoc. Figures cannot be converted: save each one as
 * papers/<slug>/fig-1.webp, fig-2.webp, … (the script says which are missing).
 * It ends by comparing its words with the PDF's (needs pdftotext) and lists what differs.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PAPERS } from "../assets/js/papers.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [slug, texFile] = process.argv.slice(2);
const paper = PAPERS.find((p) => p.slug === slug);
if (!paper) throw new Error(`Give a paper's slug: ${PAPERS.map((p) => p.slug).join(", ")}`);
const out = (ext, s) => { mkdirSync(join(ROOT, "tools/full-text"), { recursive: true }); writeFileSync(join(ROOT, `tools/full-text/${slug}.${ext}`), s.trim() + "\n"); };

if (texFile) fromLatex(readFileSync(texFile, "utf8")); else await fromPdf();

/* ───────── From LaTeX ───────── */
function fromLatex(tex) {
  tex = tex.replace(/(^|[^\\])%.*$/gm, "$1");
  const [, preamble, body0] = tex.match(/^([\s\S]*?)\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  let body = body0.replace(/\\maketitle/, "").replace(/\\(begin|end)\{sloppypar\}|\\sloppy\b|\\centering\b/g, "");

  // papers written in Markdown first and turned into LaTeX by pandoc: a section is \subsection*{1. Name} inside a
  // \hypertarget, and the numbers of sections and theorems are typed out
  body = body.replace(/\\hypertarget\{[^}]*\}\{\s*\\sub((?:sub)?section\*)\{((?:[^{}]|\{[^{}]*\})*)\}\\label\{[^}]*\}\}/g, (_, level, name) => `\\${level}{${name}}`);
  // its wide tables, whose column widths older versions of pandoc cannot read back
  body = body.replace(/>\{\\raggedright\\arraybackslash\}p\{\(\\columnwidth - \d+\\tabcolsep\) \* \\real\{[\d.]+\}\}/g, "l")
    .replace(/\\begin\{minipage\}\[b\]\{\\linewidth\}\\raggedright\s*([\s\S]*?)\s*\\end\{minipage\}/g, "$1");

  // the author's own commands; pandoc expands them inside formulas
  const macros = preamble.split("\n").filter((l) => /^\\(re)?newcommand|^\\DeclareMathOperator/.test(l)).join("\n");
  const theorems = Object.fromEntries([...preamble.matchAll(/\\newtheorem\{(\w+)\}(?:\[\w+\])?\{(\w+)\}/g)].map((m) => [m[1], m[2]]));

  // 1. number everything in reading order and remember what each label points to
  const n = { section: 0, thm: 0, table: 0, figure: 0, equation: 0 };
  const labels = {};
  let last = null;
  const id = (l) => l.replace(/[^\w]+/g, "-");
  const box = (cls, inner) => `\n\n\\begin{${cls}}\n${inner}\n\\end{${cls}}\n\n`;
  const token = new RegExp(String.raw`\\(section|subsection)(\*?)\{|\\begin\{(${[...Object.keys(theorems), "table", "figure", "equation"].join("|")})\}(?:\[[htbp!]+\])?|\\label\{([^}]*)\}`, "g");
  body = body.replace(token, (m, sec, star, env, label) => {
    if (label) { labels[label] = last; return `\\hypertarget{${id(label)}}{}`; }
    if (sec) {
      if (star || sec === "subsection") return m;
      last = { type: "Section", no: ++n.section };
      return `\\section{${n.section}. `;
    }
    if (theorems[env]) { last = { type: theorems[env], no: ++n.thm }; return `\\begin{${env}}<<${n.thm}>>`; }
    const type = env[0].toUpperCase() + env.slice(1);
    last = { type, no: ++n[env] };
    return `\\begin{${env}}<<${n[env]}>>`;
  });

  // 2. references and citations
  // \bibitem[AG14]{key} is cited as [AG14], a plain \bibitem{key} by its number
  const BIB = /\\bibitem(?:\[((?:[^\]{}]|\{[^}]*\})*)\])?\{([^}]*)\}/g, named = {};
  const cites = Object.fromEntries([...body.matchAll(BIB)].map((m, i) => { if (m[1]) named[i + 1] = m[1]; return [m[2], i + 1]; }));
  const need = (table, key) => { if (!table[key]) throw new Error(`Nothing is labelled "${key}"`); return table[key]; };
  const link = (key, text) => `\\hyperlink{${id(key)}}{${text}}`;
  const join2 = (a) => (a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + ", and " + a.at(-1));
  body = body
    .replace(/\\[Cc]ref\{([^}]*)\}/g, (_, keys) => {
      const groups = {};
      for (const k of keys.split(",").map((s) => s.trim())) (groups[need(labels, k).type] ??= []).push([k, labels[k].no]);
      return join2(Object.entries(groups).map(([type, refs]) => {
        refs.sort((a, b) => a[1] - b[1]);
        if (refs.length === 1) return link(refs[0][0], `${type}~${refs[0][1]}`);
        const plural = type.replace(/y$/, "ie") + "s", nos = refs.map(([k, no]) => link(k, no));
        const run = refs.length > 2 && refs.at(-1)[1] - refs[0][1] === refs.length - 1;
        return `${plural}~${run ? `${nos[0]} to~${nos.at(-1)}` : join2(nos)}`;
      }));
    })
    .replace(/\\eqref\{([^}]*)\}/g, (_, k) => link(k, `(${need(labels, k).no})`))
    .replace(/\\cite(?:\[([^\]]*)\])?\{([^}]*)\}/g, (_, note, keys) =>
      `{[}${keys.split(",").map((k) => link("ref-" + need(cites, k.trim()), named[cites[k.trim()]] ?? cites[k.trim()])).join(", ")}${note ? `, ${note}` : ""}{]}`);

  // 3. the environments pandoc does not know, as plain blocks
  body = body
    .replace(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/, (_, t) => `\\section{Abstract}\n${t}`)
    .replace(/\\begin\{equation\}<<(\d+)>>(\\hypertarget\{[^}]*\}\{\})?([\s\S]*?)\\end\{equation\}/g, (_, no, anchor = "", t) => `${anchor}\\[${t.trim()}\\tag{${no}}\\]`)
    .replace(/\\begin\{proof\}(?:\[([^\]]*)\])?([\s\S]*?)\\end\{proof\}/g, (_, name, t) => box("proofbox", `\\emph{${name ?? "Proof"}.} ${t.trim()} $\\square$`))
    .replace(/\\paragraph\{((?:[^{}]|\{[^{}]*\})*)\}/g, "\n\n\\textbf{$1}")
    .replace(/\\begin\{thebibliography\}\{\w+\}(?:\\small)?([\s\S]*?)\\end\{thebibliography\}/, (_, t) => {
      let i = 0;
      const list = named[1] ? "itemize" : "enumerate"; // names like [AG14] need no numbers
      return `\\section{References}\n\\begin{${list}}\n${t.replace(BIB, () => `\\item \\hypertarget{ref-${++i}}{}${named[i] ? `{[}${named[i]}{]} ` : ""}`)}\n\\end{${list}}`;
    });
  for (const env of Object.keys(theorems))
    body = body.replace(new RegExp(String.raw`\\begin\{${env}\}<<(\d+)>>(?:\[((?:[^\][]|\[[^\]]*\])*)\])?([\s\S]*?)\\end\{${env}\}`, "g"),
      (_, no, name, t) => box("theorem", `\\textbf{${theorems[env]} ${no}${name ? ` (${name})` : ""}.} ${t.trim()}`));
  const caption = (t) => {
    const at = t.indexOf("\\caption{"); let i = at + 9, depth = 1;
    while (depth) { const c = t[i++]; if (c === "{") depth++; if (c === "}") depth--; }
    return [t.slice(0, at), t.slice(at + 9, i - 1), t.slice(i)];
  };
  body = body
    .replace(/\\begin\{table\}<<(\d+)>>(?:\\small)?([\s\S]*?)\\end\{table\}/g, (_, no, t) => {
      const [grid, cap, rest] = caption(t);
      return box("tablebox", `${rest}\n\n${grid}\n\n\\textbf{Table ${no}.} ${cap}`);
    })
    .replace(/\\begin\{figure\}<<(\d+)>>([\s\S]*?)\\end\{figure\}/g, (_, no, t) => {
      const [, cap, rest] = caption(t), file = `papers/${slug}/fig-${no}.webp`;
      if (!existsSync(join(ROOT, file))) console.log(`Missing figure: save Figure ${no} as ${file}`);
      return box("figurebox", `${rest}\n\n\\includegraphics{../fig-${no}.webp}\n\n\\textbf{Figure ${no}.} ${cap}`);
    });
  // KaTeX has no psmallmatrix; this is the same thing spelled out
  body = body.replace(/\\begin\{psmallmatrix\}/g, "\\left(\\begin{smallmatrix}").replace(/\\end\{psmallmatrix\}/g, "\\end{smallmatrix}\\right)");
  // lists whose items carry their own names, "(a)", "(b)"
  body = body.replace(/\\begin\{enumerate\}((?:(?!\\begin\{enumerate\})[\s\S])*?)\\end\{enumerate\}/g, (m, t) =>
    /\\item\[/.test(t) ? `\\begin{itemize}${t.replace(/\\item\[([^\]]*)\]/g, "\\item $1 ")}\\end{itemize}` : m);
  const stray = body.match(/<<\d+>>|\\begin\{(?:tikzpicture|align)\}/);
  if (stray) throw new Error(`Could not convert: …${body.slice(Math.max(0, stray.index - 80), stray.index + 80)}…`);

  const source = `${macros}\n\n${body}`;
  const pandoc = (...args) => execFileSync("pandoc", ["-f", "latex", "--wrap=none", ...args], { input: source, encoding: "utf8", maxBuffer: 1 << 28 });

  // sections start at h2 here: the page's h1 is the title
  const html = pandoc("-t", "html", "--mathjax", "--shift-heading-level-by=1")
    .replace(/<span class="math (?:inline|display)">([\s\S]*?)<\/span>/g, "$1")
    // long lists of numbers may break across lines on a phone
    .replace(/\\\((?:(?!\\\))[\s\S])*\\\)/g, (m) => ((m.match(/\d,(\\ |\s)*(?=\d)/g) ?? []).length > 4 ? m.replace(/(\d,)((?:\\ |\s)*)(?=\d)/g, "$1$2\\allowbreak ") : m))
    .replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/<img src="([^"]*)"[^>]*>/g, (_, src) => `<img src="${src}" alt="Figure ${src.match(/\d+/)[0]}, described in its caption" decoding="async">`)
    .replace(/<div class="(tablebox)">([\s\S]*?)<table>([\s\S]*?)<\/table>/g, '<div class="$1">$2<div class="scroll" tabindex="0"><table>$3</table></div>')
    .replace(/(<div class="scroll" tabindex="0">)?(<table[\s\S]*?<\/table>)/g, (_, done, t) => `${done ?? '<div class="scroll" tabindex="0">'}${t}${done ? "" : "</div>"}`);
  const md = pandoc("-t", "gfm-raw_html+tex_math_dollars", "--shift-heading-level-by=1")
    .replace(/!\[[^\]]*\]\([^)]*fig-(\d+)\.webp\)/g, (_, i) => `![Figure ${i}](https://lola.art/papers/${slug}/fig-${i}.webp)`)
    .replace(/\[((?:[^\][]|\\[\][])*)\]\(#[^)]*\)/g, "$1") // links inside the document say nothing in plain text
    .replace(/(?<!\\)\\([[\]()])/g, "$1") // needless escapes: \[3\], \(a\)
    .replace(/^(\d+\.) +\n\n +/gm, "$1 ") // numbered references on one line
    .replace(/\u00a0/g, " ");
  out("html", html);
  out("md", md);
  console.log(`Full text of ${slug}: ${n.section} sections, ${n.thm} numbered statements, ${n.table} tables, ${n.figure} figures, ${Object.keys(cites).length} references`);
  compare(html);
}

/* Compare the plain words with the PDF's, so nothing goes missing quietly. */
function compare(html) {
  let pdf;
  try { pdf = execFileSync("pdftotext", [join(ROOT, paper.pdf), "-"], { encoding: "utf8", maxBuffer: 1 << 28 }); } catch { console.log("(pdftotext not found: words not compared with the PDF)"); return; }
  const words = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f\u00a8\u00b4]/g, "").replace(/[-‐]\s*\n\s*/g, "").replace(/[-‐]/g, "").toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const text = html.replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g, " ").replace(/<[^>]+>/g, " ").replace(/&\w+;|&#\d+;/g, " ");
  const count = (a) => a.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());
  const a = count(words(pdf)), b = count(words(text)), diff = [];
  for (const w of new Set([...a.keys(), ...b.keys()])) { const d = (b.get(w) ?? 0) - (a.get(w) ?? 0); if (d) diff.push(`${w} ${d > 0 ? "+" : ""}${d}`); }
  // "Theorem 7" must mean the same theorem in both
  const numbered = (s) => count((s.match(/\b(?:Theorem|Lemma|Proposition|Corollary|Definition|Remark|Example|Section|Table|Figure)\s+\d+/g) ?? []).map((t) => t.replace(/\s+/, " ")));
  const x = numbered(pdf), y = numbered(html.replace(/<[^>]+>/g, " ").replace(/\u00a0|&nbsp;/g, " ").replace(/ +/g, " "));
  const off = [...new Set([...x.keys(), ...y.keys()])].filter((k) => x.get(k) !== y.get(k)).map((k) => `${k}: ${x.get(k) ?? 0} in the PDF, ${y.get(k) ?? 0} here`);
  console.log(`Numbered references compared with the PDF: ${off.join("; ") || "all agree"}`);
  console.log(`Words compared with the PDF: ${words(pdf).length} there, ${words(text).length} here. Differences (figures and formula names are expected): ${diff.join(", ") || "none"}`);
}

/* ───────── From the PDF ───────── */
async function fromPdf() {
  const { getDocument, GlobalWorkerOptions } = await import(pathToFileURL(join(ROOT, "assets/vendor/pdfjs/pdf.min.mjs")));
  GlobalWorkerOptions.workerSrc = pathToFileURL(join(ROOT, "assets/vendor/pdfjs/pdf.worker.min.mjs")).href;
  const doc = await getDocument({ data: new Uint8Array(readFileSync(join(ROOT, paper.pdf))), verbosity: 0 }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const items = (await (await doc.getPage(p)).getTextContent()).items.filter((i) => i.str?.trim());
    pages.push(items.map((i) => ({ s: i.str.normalize("NFKC"), x: i.transform[4], y: i.transform[5], h: Math.hypot(i.transform[2], i.transform[3]), w: i.width })));
  }
  const sizes = {};
  for (const i of pages.flat()) sizes[i.h.toFixed(1)] = (sizes[i.h.toFixed(1)] ?? 0) + i.s.length;
  const size = +Object.entries(sizes).sort((a, b) => b[1] - a[1])[0][0]; // the size of ordinary text

  const text = pages.map((items) => {
    // full-size pieces make the lines; smaller ones join the nearest line as sub- or superscripts
    const lines = [];
    for (const i of items.filter((i) => i.h > size * 0.85)) {
      const l = lines.find((l) => Math.abs(l.y - i.y) < size * 0.3);
      if (l) l.items.push(i); else lines.push({ y: i.y, items: [i] });
    }
    for (const i of items.filter((i) => i.h <= size * 0.85)) {
      const l = lines.map((l) => [Math.abs(l.y - i.y), l]).sort((a, b) => a[0] - b[0])[0];
      if (l && l[0] < size) l[1].items.push({ ...i, shift: i.y - l[1].y }); else lines.push({ y: i.y, items: [i] });
    }
    return lines.sort((a, b) => b.y - a.y).map((l) => {
      let s = "", end = null, mode = "";
      for (const i of l.items.sort((a, b) => a.x - b.x)) {
        const m = i.shift === undefined || Math.abs(i.shift) < size * 0.08 ? "" : i.shift > 0 ? "^" : "_";
        if (m !== mode && mode) s += "}";
        if (end !== null && i.x - end > size * 0.16) s += " ";
        if (m !== mode && m) s += m + "{";
        s += i.s; mode = m; end = i.x + i.w;
      }
      return { s: (s + (mode ? "}" : "")).replace(/\s+/g, " ").trim(), big: l.items[0].h > size * 1.05, y: l.y };
    }).filter((l) => !/^\d{1,3}$/.test(l.s)); // page numbers
  });
  let md = "";
  for (const lines of text) for (const l of lines) {
    if (l.big) md += `\n\n## ${l.s}\n\n`;
    else if (/^(•|\d+\. |\([ivx]+\) |\([a-z]\) |\[[A-Z]\w*\d\w*\] |(Theorem|Lemma|Proposition|Corollary|Definition|Remark|Proof|Remarks)\b.{0,12}\.)/.test(l.s)) md += `\n\n${l.s.replace(/^•/, "-")}\n`;
    else md += l.s + "\n";
  }
  md = md.slice(Math.max(0, md.search(/^(## )?1\.? Introduction$/m))); // the title and abstract are already on the page
  out("md", md.replace(/([a-z])[-‐]\n([a-z])/g, "$1$2").replace(/\n{3,}/g, "\n\n"));
  console.log(`Full text of ${slug} taken from the PDF: ${md.split(/\s+/).length} words. Formulas are approximate; run again with the .tex file for exact ones.`);
}
