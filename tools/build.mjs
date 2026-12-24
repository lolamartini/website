#!/usr/bin/env node
/*
 * Writes everything that depends on the list of papers (assets/js/papers.js):
 *   - the papers, the sentence under the name and the search-engine data in index.html
 *   - one page per paper at papers/<slug>/index.html
 *   - sitemap.xml
 *
 *   node tools/build.mjs                      rebuild the site in place
 *   node tools/build.mjs --preview out.html   also write the home page as one self-contained file
 *
 * No packages to install: the maths is rendered with the KaTeX that the site already ships.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AUTHOR, FIELDS, PAPERS } from "../assets/js/papers.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lola.art/";
const FILTER_FROM = 6; // the field filter appears once there are this many papers in two or more fields
const katex = createRequire(import.meta.url)(join(ROOT, "assets/vendor/katex/katex.min.js"));
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const write = (p, s) => { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), s); };

/* ── small helpers ── */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const longDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

const math = (html) =>
  html
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => katex.renderToString(unesc(tex), { displayMode: true, throwOnError: true }))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => katex.renderToString(unesc(tex), { throwOnError: true }));
const plain = (html) => unesc(html.replace(/<[^>]+>/g, " ").replace(/\\[()[\]]/g, "$")).replace(/\s+/g, " ").trim();

/* ── the papers, with everything derived from the data ── */
for (const p of PAPERS) if (!FIELDS[p.field]) throw new Error(`${p.slug}: unknown field "${p.field}". Add it to FIELDS in papers.js.`);
const papers = PAPERS.map((p, i) => {
  const joined = /^[a-z]/.test(p.subtitle) ? " " : ": "; // "… Measurements and a Polynomial-Time …"
  const year = p.date.slice(0, 4);
  const full = p.title + joined + p.subtitle;
  return {
    ...p,
    no: PAPERS.length - i,
    full,
    year,
    field: p.field,
    fieldLabel: FIELDS[p.field].label,
    lean: p.tags.includes("Lean 4"),
    topics: p.tags.filter((t) => t !== "Lean 4"),
    abstractHtml: math(p.abstract.trim()),
    doiUrl: `https://doi.org/${p.doi}`,
    zenodoUrl: `https://zenodo.org/records/${p.zenodo}`,
    page: `papers/${p.slug}/`,
    bibtex: `@misc{${AUTHOR.family.toLowerCase()}${year}${p.slug.split("-")[0]},
  author    = {${AUTHOR.family}, ${AUTHOR.given}},
  title     = {${full}},
  year      = {${year}},
  publisher = {Zenodo},
  doi       = {${p.doi}},
  url       = {https://doi.org/${p.doi}}
}`,
  };
});
const fieldsUsed = Object.keys(FIELDS).filter((f) => papers.some((p) => p.field === f));
const about = list(fieldsUsed.flatMap((f) => FIELDS[f].about));

/* ── pieces of the home page ── */
const links = (p, pdfHref) => `<p class="paper-links">
            <a class="btn btn-small" data-read href="${pdfHref}">Read the PDF</a>
            <a class="link" href="${p.zenodoUrl}" target="_blank" rel="noopener">Zenodo record</a>
            <a class="link doi" href="${p.doiUrl}" target="_blank" rel="noopener">doi:${p.doi}</a>
            <button class="link" type="button" data-cite hidden>Copy BibTeX</button>
          </p>`;

const article = (p) => `
      <article class="paper" id="paper/${p.slug}" data-slug="${p.slug}" data-field="${p.field}" data-pdf="${p.pdf}">
        <div class="paper-side">
          <p class="paper-no">No. ${p.no}</p>
          <p class="when"><time datetime="${p.date}">${longDate(p.date)}</time> <span>${p.pages} pages</span></p>
          <p class="field">${esc(p.fieldLabel)}</p>
          <p>${esc(p.topics.join(", "))}</p>${p.lean ? `\n          <p class="lean">Checked in Lean 4</p>` : ""}
        </div>
        <div class="paper-main">
          <h3><a href="${p.page}">${esc(p.title)}</a></h3>
          <p class="paper-sub">${esc(p.subtitle)}</p>
          <p class="paper-teaser">${esc(p.teaser)}</p>
          <details>
            <summary>Abstract</summary>
            <div class="abstract">${p.abstractHtml}</div>
          </details>
          ${links(p, p.pdf)}
          <pre class="bibtex">${esc(p.bibtex)}</pre>
        </div>
      </article>`;

const allLean = papers.every((p) => p.lean);
const filter = fieldsUsed.length > 1 && papers.length >= FILTER_FROM
  ? `
        <div class="filter" id="paper-filter" role="group" aria-label="Show papers in">
          <button type="button" data-field="all" aria-pressed="true">All<sup>${papers.length}</sup></button>${fieldsUsed
            .map((f) => `\n          <button type="button" data-field="${f}" aria-pressed="false">${esc(FIELDS[f].label)}<sup>${papers.filter((p) => p.field === f).length}</sup></button>`)
            .join("")}
        </div>`
  : "";
const papersHtml = `
      <div class="papers-head">
        <div>
          <h2>Papers</h2>
          <p class="sub">${WORDS[papers.length] ?? papers.length} preprint${papers.length === 1 ? "" : "s"} on Zenodo${allLean ? ", each with its key steps machine-checked in Lean&nbsp;4" : ""}. Read the abstracts below, or open a PDF right here.</p>
        </div>${filter}
      </div>
${papers.map(article).join("\n")}
      `;

const description = `Lola Rosa Martinez: creator of Polartrace, a polarization ray tracer and lens design studio, and author of papers on ${about.replace("the algebra underneath them", "matrix algebra")}.`;
const lede = `
        <p class="lede">
          I build tools that follow light, polarization and all, and write papers about
          ${esc(about)}.
        </p>
        `;

const person = {
  "@type": "Person", "@id": SITE + "#lola", name: AUTHOR.name, givenName: AUTHOR.given, familyName: AUTHOR.family,
  url: SITE, image: SITE + "assets/img/avatar.png", email: "mailto:me@lola.art", jobTitle: "Optical engineer",
  description: "Optical engineer specializing in polarization ray tracing, creator of Polartrace, and author of papers with machine-checked proofs.",
  sameAs: ["https://github.com/lolamartini", "https://polartrace.studio"],
  knowsAbout: ["Optical engineering", "Polarization ray tracing", "Lens design", "Scientific software", ...fieldsUsed.map((f) => FIELDS[f].label), ...new Set(papers.flatMap((p) => p.topics))],
};
const scholarly = (p) => ({
  "@type": "ScholarlyArticle", "@id": SITE + p.page + "#paper", headline: p.full, name: p.full,
  author: { "@id": SITE + "#lola" }, datePublished: p.date, inLanguage: "en",
  abstract: plain(p.abstract), description: p.teaser, keywords: p.topics.join(", "), about: p.fieldLabel,
  url: SITE + p.page, sameAs: [p.doiUrl, p.zenodoUrl],
  identifier: { "@type": "PropertyValue", propertyID: "DOI", value: p.doi },
  encoding: { "@type": "MediaObject", encodingFormat: "application/pdf", contentUrl: SITE + p.pdf },
  publisher: { "@type": "Organization", name: "Zenodo" }, license: "https://creativecommons.org/licenses/by/4.0/",
  isAccessibleForFree: true, pagination: `${p.pages} pages`,
});
const software = {
  "@type": "SoftwareApplication", name: "Polartrace", url: "https://polartrace.studio", applicationCategory: "Optical design software",
  operatingSystem: "Any (runs in the browser)", author: { "@id": SITE + "#lola" }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: "A polarization ray tracer and lens design studio that runs in the browser.", isAccessibleForFree: true,
  sameAs: ["https://github.com/lolamartini/polartrace"],
};
const ld = (graph) => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`;

/* ── index.html ── */
function fill(html, name, content) {
  const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html has no "build:${name}" markers`);
  return html.replace(re, (_, a, b) => a + content + b);
}
let index = read("index.html");
index = fill(index, "description", `\n  <meta name="description" content="${esc(description)}">\n  `);
index = fill(index, "lede", lede);
index = fill(index, "papers", papersHtml);
index = fill(index, "jsonld", `\n  ${ld([{ "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: AUTHOR.name, author: { "@id": SITE + "#lola" } }, person, software, ...papers.map(scholarly)])}\n  `);
write("index.html", index);

/* ── one page per paper ── */
const sprite = index.match(/<!-- ICONS -->[\s\S]*?<\/svg>\n/)[0];
const toggle = index.match(/<button class="analyzer"[\s\S]*?<\/button>/)[0];
for (const p of papers) {
  const i = papers.indexOf(p), newer = papers[i - 1], older = papers[i + 1];
  write(`${p.page}index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(p.full)} · ${AUTHOR.name}</title>
  <meta name="description" content="${esc(p.teaser)}">
  <meta name="author" content="${AUTHOR.name}">
  <meta name="theme-color" content="#fcf0f3" id="theme-color">
  <link rel="canonical" href="${SITE}${p.page}">
  <meta name="citation_title" content="${esc(p.full)}">
  <meta name="citation_author" content="${AUTHOR.family}, ${AUTHOR.given}">
  <meta name="citation_publication_date" content="${p.date.replace(/-/g, "/")}">
  <meta name="citation_online_date" content="${p.date.replace(/-/g, "/")}">
  <meta name="citation_publisher" content="Zenodo">
  <meta name="citation_doi" content="${p.doi}">
  <meta name="citation_pdf_url" content="${SITE}${p.pdf}">
  <meta name="citation_abstract_html_url" content="${SITE}${p.page}">
  <meta name="citation_language" content="en">
  <meta name="citation_keywords" content="${esc(p.topics.join("; "))}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(p.full)}">
  <meta property="og:description" content="${esc(p.teaser)}">
  <meta property="og:url" content="${SITE}${p.page}">
  <meta property="og:image" content="${SITE}assets/img/banner.jpg">
  <meta property="og:site_name" content="${AUTHOR.name}">
  <meta property="article:published_time" content="${p.date}">
  <meta property="article:author" content="${AUTHOR.name}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png">
  <script src="../../assets/js/theme.js"></script>
  <link rel="stylesheet" href="../../assets/vendor/katex/katex.min.css">
  <link rel="stylesheet" href="../../assets/css/style.css">
  ${ld([person, scholarly(p)])}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="top is-scrolled">
    <a class="brand" href="../../" aria-label="${AUTHOR.name}, home">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#mark"/></svg>
      <span>Lola Rosa</span>
    </a>
    <nav class="top-nav" aria-label="Site">
      <a href="../../#polartrace">Polartrace</a>
      <a href="../../#papers" aria-current="true">Papers</a>
      <a href="../../#contact">Contact</a>
    </nav>
    ${toggle}
  </header>

  <main class="wrap paper-page" id="main">
    <p class="crumb"><a class="link" href="../../#papers">All papers</a></p>
    <article>
      <h1>${esc(p.title)}</h1>
      <p class="paper-sub">${esc(p.subtitle)}</p>
      <p class="byline">
        <a class="link" href="../../">${AUTHOR.name}</a><br>
        Paper No. ${p.no}, <time datetime="${p.date}">${longDate(p.date)}</time>${p.dateNote ? ` (${esc(p.dateNote)})` : ""}, ${p.pages} pages.
        ${esc(p.fieldLabel)}: ${esc(p.topics.join(", ").toLowerCase())}.${p.lean ? " Key steps are machine-checked in Lean 4." : ""}
      </p>
      <p class="paper-links">
        <a class="btn btn-small" href="../${p.slug}.pdf">Read the PDF</a>
        <a class="link" href="${p.zenodoUrl}" rel="noopener">Zenodo record</a>
        <a class="link doi" href="${p.doiUrl}" rel="noopener">doi:${p.doi}</a>
      </p>
      <h2>Abstract</h2>
      <div class="abstract">${p.abstractHtml}</div>
      <h2>Cite</h2>
      <pre>${esc(p.bibtex)}</pre>
    </article>
    <p class="paper-links">${newer ? `\n      <a class="link" href="../${newer.slug}/">Newer: ${esc(newer.title)}</a>` : ""}${older ? `\n      <a class="link" href="../${older.slug}/">Older: ${esc(older.title)}</a>` : ""}
    </p>
  </main>

  <footer class="wrap foot">
    <p>© ${new Date().getFullYear()} ${AUTHOR.name}</p>
    <a class="link" href="../../#contact">Contact</a>
  </footer>
  ${sprite.trim()}
</body>
</html>
`);
}

/* ── sitemap ── */
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc></url>
${papers.map((p) => `  <url><loc>${SITE}${p.page}</loc><lastmod>${p.date}</lastmod></url>\n  <url><loc>${SITE}${p.pdf}</loc><lastmod>${p.date}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`Built ${papers.length} papers in ${fieldsUsed.length} field(s): ${fieldsUsed.join(", ")}`);

/* ── optional: the home page as one file, for looking at before publishing ── */
const at = process.argv.indexOf("--preview");
if (at > 0) {
  const out = resolve(process.argv[at + 1] ?? "preview.html");
  const b64 = (p) => readFileSync(join(ROOT, p)).toString("base64");
  const css = (file, dir) => read(file).replace(/url\((["']?)([^)"']+\.woff2)\1\)/g, (_, q, u) => `url(data:font/woff2;base64,${b64(join(dir, u))})`);
  const swap = (html, from, to) => { if (!html.includes(from)) throw new Error("preview: not found: " + from); return html.replace(from, () => to); };
  let html = index
    .replace(/<link rel="(preload|manifest|apple-touch-icon|icon)"[^>]*>\n?\s*/g, "")
    .replace(/src="(assets\/img\/[^"]+\.(webp|png))"/g, (_, p, ext) => `src="data:image/${ext};base64,${b64(p)}"`)
    .replace(/<h3><a href="papers\/([\w-]+)\/">/g, (_, slug) => `<h3><a href="#paper/${slug}">`);
  html = swap(html, '<script src="assets/js/theme.js"></script>', `<meta name="asset-base" content="${SITE}">\n  <script>${read("assets/js/theme.js")}</script>`);
  html = swap(html, '<link rel="stylesheet" href="assets/vendor/katex/katex.min.css">', `<style>${css("assets/vendor/katex/katex.min.css", "assets/vendor/katex")}</style>`);
  html = swap(html, '<link rel="stylesheet" href="assets/css/style.css">', `<style>${css("assets/css/style.css", "assets/css")}</style>`);
  html = swap(html, '<script type="module" src="assets/js/main.js"></script>',
    `<script type="module">\n${read("assets/js/sphere.js").replace(/^export /gm, "")}\n${read("assets/js/main.js").replace(/^import .*\n/m, "")}</script>`);
  writeFileSync(out, html);
  console.log(`Preview written to ${out} (${(html.length / 1e6).toFixed(1)} MB)`);
}
