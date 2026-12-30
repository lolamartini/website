#!/usr/bin/env node
/*
 * Writes everything that depends on the list of papers (assets/js/papers.js):
 *   - the papers, the sentence under the name and the search-engine data in index.html
 *   - one page per paper at papers/<slug>/index.html
 *   - the full text, where tools/full-text.mjs has made one: papers/<slug>/full/ (to read) and
 *     papers/<slug>.md (for AI agents)
 *   - llms.txt, a plain guide to the site for AI agents, and sitemap.xml
 *
 *   node tools/build.mjs                      rebuild the site in place
 *   node tools/build.mjs --preview out.html   also write the home page as one self-contained file
 *
 * No packages to install: the maths is rendered with the KaTeX that the site already ships.
 */
import { cpSync, rmSync, existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";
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
    html: existsSync(join(ROOT, `tools/full-text/${p.slug}.html`)) && `papers/${p.slug}/full/`,
    md: existsSync(join(ROOT, `tools/full-text/${p.slug}.md`)) && `papers/${p.slug}.md`,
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
            <a class="btn btn-small" data-read href="${pdfHref}">Read the PDF</a>${p.html ? `
            <a class="link" href="${p.html}">Read as a web page</a>` : ""}
            <a class="link" href="${p.zenodoUrl}" target="_blank" rel="noopener">Zenodo record</a>
            <a class="link doi" href="${p.doiUrl}" target="_blank" rel="noopener">doi:${p.doi}</a>
            <button class="link" type="button" data-cite hidden>Copy BibTeX</button>
          </p>`;

const article = (p) => `
      <article class="paper" id="paper/${p.slug}" data-slug="${p.slug}" data-field="${p.field}" data-pdf="${p.pdf}">
        <div class="paper-side" id="in-list/${p.slug}">
          <p class="paper-no">No. ${p.no}</p>
          <p class="dl" data-downloads="${p.zenodo}" data-words="" hidden></p>
        </div>
        <div class="paper-main">
          <h3><a href="${p.page}">${esc(p.title)}</a></h3>
          <p class="paper-sub">${esc(p.subtitle)}</p>
          <p class="paper-meta"><time datetime="${p.date}">${longDate(p.date)}</time><span>${p.pages} pages</span><span>${esc(p.topics.join(", "))}</span>${p.lean ? `<span class="lean">Checked in Lean 4</span>` : ""}</p>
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
        </div>
        <p class="dl dl-total" data-downloads-total hidden></p>${filter}
      </div>
${papers.map(article).join("\n")}
      `;

const description = `Lola Rosa Martinez: free, open-source software for lens design (Polartrace), electronics, drone films and sound, and papers on ${about.replace("the algebra underneath them", "matrix algebra")}.`;
const lede = `
        <p class="lede">
          I make free, open-source tools for engineers to build and artists to create.
          I also write papers about ${esc(about)}.
        </p>
        `;

const person = {
  "@type": "Person", "@id": SITE + "#lola", name: AUTHOR.name, givenName: AUTHOR.given, familyName: AUTHOR.family,
  url: SITE, image: SITE + "assets/img/avatar.png", email: "mailto:me@lola.art", jobTitle: "Optical engineer and independent researcher",
  description: "Optical engineer and independent researcher specializing in polarization ray tracing, creator of Polartrace and other free, open-source software, and author of papers with machine-checked proofs.",
  sameAs: ["https://github.com/lolamartini", "https://polartrace.studio"],
  knowsAbout: ["Optical engineering", "Polarization ray tracing", "Lens design", "Scientific software", ...fieldsUsed.map((f) => FIELDS[f].label), ...new Set(papers.flatMap((p) => p.topics))],
};
const scholarly = (p) => ({
  "@type": "ScholarlyArticle", "@id": SITE + p.page + "#paper", headline: p.full, name: p.full,
  author: { "@id": SITE + "#lola" }, datePublished: p.date, inLanguage: "en",
  abstract: plain(p.abstract), description: p.teaser, keywords: p.topics.join(", "), about: p.fieldLabel,
  url: SITE + p.page, sameAs: [p.doiUrl, p.zenodoUrl],
  identifier: { "@type": "PropertyValue", propertyID: "DOI", value: p.doi },
  encoding: [["application/pdf", p.pdf], ["text/html", p.html], ["text/markdown", p.md]].filter(([, f]) => f)
    .map(([type, f]) => ({ "@type": "MediaObject", encodingFormat: type, contentUrl: SITE + f })),
  publisher: { "@type": "Organization", name: "Zenodo" }, license: "https://creativecommons.org/licenses/by/4.0/",
  isAccessibleForFree: true, pagination: `${p.pages} pages`,
});
const software = {
  "@type": "SoftwareApplication", name: "Polartrace", url: "https://polartrace.studio", applicationCategory: "Optical design software",
  operatingSystem: "Any (runs in the browser)", author: { "@id": SITE + "#lola" }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: "A polarization ray tracer and lens design studio that runs in the browser. On a graphics card it traces over a billion rays a second (geometry only, single precision, laptop RTX 5070), and up to 28 digits at lower speed.", isAccessibleForFree: true,
  sameAs: ["https://github.com/lolamartini/polartrace"],
};
/* The smaller projects, under Polartrace on the home page. To add one: a line here, and its pictures, the best one
   first: [name, description, caption], with assets/img/software/<name>.webp (960 × 540) for the page and
   <name>-full.webp (up to 2400 wide) for full screen. `picture` is HTML instead of pictures.
   `play`: its folder in play/, if it can be tried on this page (tools/update-play.mjs).
   `caution`: a warning about real danger, in the words of its README.
   `agents`: what AI agents can do with it, only if it really has tooling for them. */
const projects = [
  {
    name: "Solderbird", repo: "solderbird", play: "solderbird", category: "Electronics design software",
    note: "Early and experimental: have an engineer check any design before you build it.",
    text: "An electronics workbench that takes a product from its first circuit to factory files, and shows what every change does to the finished thing. It opens on a survey drone; there is also a levitator that holds beads in mid-air with sound, and a pair of AR glasses with a projector lens designed in Polartrace.",
    agents: "On your own computer, your agent can draw circuits, place and route boards, run the checks and simulations, and prepare the factory files, while you watch every change.",
    agentsLink: ["Connect your agent", "https://github.com/lolamartini/solderbird#working-with-an-ai-app"],
    caution: "Please be careful with it: a design could overheat, catch fire or hurt someone. Have a qualified electronics engineer check it before you build, and test with extreme caution.",
    facts: ["Early and experimental", "No hardware from it has been built and tested yet", "Runs in your browser"],
    pictures: [
      ["solderbird-levitator", "Two round purple circuit boards on brass posts in Solderbird, with bright and dark bands of simulated sound between them and six small beads circling in a double helix", "An acoustic levitator: six beads held up by sound. The bright bands are the simulated sound."],
      ["solderbird-glasses-apart", "A pair of tortoiseshell AR glasses in Solderbird, pulled apart to show the circuit boards, battery, flex cable and projector inside", "AR glasses, pulled apart to show the boards, battery and projector inside."],
      ["solderbird-drone", "A survey drone in Solderbird, partly taken apart, with every part labelled", "A survey drone, partly taken apart. Every change shows what it does to the flight."],
      ["solderbird-board", "The drone’s flight controller board in Solderbird: violet, with gold pads and pink and blue tracks", "The drone’s flight controller. Pink tracks run on the front, blue on the back."],
      ["solderbird-levitator-board", "The underside of the levitator’s round purple circuit board, covered in small chips", "The underside of the levitator’s base board."],
      ["solderbird-glasses", "The finished tortoiseshell AR glasses in Solderbird", "The finished glasses, with everything in its real place."],
    ],
  },
  {
    name: "Skycrew", repo: "skycrew", play: "skycrew", category: "Film planning software",
    text: "Your camera crew in the sky. Plan drone shots for a film: choose a move, see what the drone’s camera will see, and export a flight plan.",
    facts: ["Early and experimental", "Not yet flown on a real drone", "Runs in your browser"],
    agents: "On your own computer, your agent can build scenes, plan shots, look through the drone’s camera, run the flight check and fix what it finds. You watch it work and can stop it at any time. It never flies a drone.",
    agentsLink: ["Connect your agent", "https://github.com/lolamartini/skycrew#ai-agents"],
    pictures: [
      ["skycrew-chase", "Two cars race across a red desert in Skycrew. A line shows the drone’s path, a white frame where its camera looks, and a small picture what it sees", "A desert car chase. The line is the drone’s path, and the small picture is what its camera sees."],
      ["skycrew-town", "A flight path over the rooftops of Santorini in Skycrew", "A flight over Santorini, built from open map data. © OpenStreetMap contributors, Overture Maps Foundation."],
      ["skycrew-board", "The Film board in Skycrew, with scenes in rows and a picture of every shot", "The Film board: every scene and shot of a short film."],
      ["skycrew-window", "The whole Skycrew window, with a shot that passes its flight check", "The whole window, with a shot that passes its flight check."],
    ],
  },
  {
    name: "Phantascope", repo: "phantascope", play: "phantascope", category: "Sound studio",
    text: "A sound studio in a single web page. Make sounds from mathematics, hide pictures inside them, write and record music, and mix it all together.",
    aside: " The cat on the moon is part of a sound.", // about the picture, so only beside it
    facts: ["Early and experimental", "Runs in your browser"],
    pictures: [
      ["phantascope-cat", "Two charts of frequency against time. The first holds drawings of stars, a cat on a crescent moon, a cloud and a shooting star. The second is the finished sound, with the same drawings in the same places", "Above, the pictures you put in. Below, the sound that comes out."],
      ["phantascope-whale", "The Sound lab in Phantascope with a whale, a jellyfish and three fish hidden in a sound", "A whale and friends, hidden in a sound."],
      ["phantascope-lights", "The Lights room in Phantascope playing a blue pattern in time with a song", "A light show, playing in time with a song."],
      ["phantascope-score", "The Score room in Phantascope with a piano part", "Writing a piano part."],
      ["phantascope-mix", "The Mix room in Phantascope with four tracks playing", "Mixing four instruments."],
    ],
  },
  {
    name: "GPU Crunch", repo: "gpucrunch", category: "Scientific computing library",
    text: "High-precision math on your graphics card, from one line of Python. It runs thousands of small calculations at once, where a processor manages a handful, and keeps up to 28 digits, where ordinary numbers stop at about 16. Its arithmetic was first written for Polartrace’s ray tracer.",
    agents: "Agents sharing your computer take turns with it, so they don’t run it into the ground.",
    agentsLink: ["What to tell your agents", "https://github.com/lolamartini/gpucrunch#telling-your-agents"],
    facts: ["Python", "Calculations need an NVIDIA card"],
    picture: `<pre class="project-pic"><code><i># a million square roots,\n# to 28 digits each</i>\ngpucrunch.<b>map</b>(\n  10**6,\n  "y = sqrt(real(i));",\n  real="qf128")</code></pre>`,
  },
].map((p) => ({ ...p, url: `https://github.com/lolamartini/${p.repo}` }));
const projectsHtml = `
        <div class="projects">${projects.map((p) => `
          <article class="project">
            ${p.pictures ? `<div class="gallery" data-name="${esc(p.name)}" data-pics="${esc(JSON.stringify(p.pictures)).replace(/"/g, "&quot;")}">
              <button class="gallery-open" type="button" aria-label="See the pictures of ${esc(p.name)} full screen" title="Full screen"><img class="project-pic" src="assets/img/software/${p.pictures[0][0]}.webp" width="960" height="540" loading="lazy" decoding="async" alt="${esc(p.pictures[0][1])}"></button>
              <p class="gallery-nav">
                <button class="ibtn" type="button" data-step="-1" aria-label="Previous picture of ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-left"/></svg></button>
                <span aria-live="polite">1 of ${p.pictures.length}</span>
                <button class="ibtn" type="button" data-step="1" aria-label="Next picture of ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-right"/></svg></button>
              </p>
            </div>` : p.picture}
            <div>
              <h3>${esc(p.name)}</h3>
              <p class="project-text">${esc(p.text + (p.aside ?? ""))}</p>
              <p class="paper-meta">${p.facts.map((f) => `<span>${esc(f)}</span>`).join("")}</p>
${p.caution ? `              <p class="caution">${esc(p.caution)}</p>\n` : ""}${p.agents ? `              <p class="for-agents"><strong>Agentic tooling</strong> ${esc(p.agents)} <a href="${p.agentsLink[1]}" target="_blank" rel="noopener">${esc(p.agentsLink[0])}</a></p>\n` : ""}              <p class="project-link">${p.play ? `<a class="btn btn-small" href="play/${p.play}/" data-play="${p.play}" data-title="${esc(p.name)}" data-note="${esc(p.note ?? "Early and experimental.")}">Try it here</a> ` : ""}<a class="link" href="${p.url}" target="_blank" rel="noopener">${esc(p.name)} on GitHub</a></p>
            </div>
          </article>`).join("")}
        </div>
        <p class="bugs"><strong>Found a bug?</strong> Please tell me. <a href="#contact" data-bug>Report a bug</a> and I’ll look into it. It opens an email with a few questions to fill in.</p>
        `;
/* the bar of app icons at the top of Software; play.js repeats it inside the window, to go from one app to the next */
const dockHtml = `
          <nav class="dock" id="dock" aria-label="Try my apps">
            <p class="dock-label">Try one right here</p>
            <ul>${[{ name: "Polartrace", play: "polartrace", note: "" }, ...projects.filter((p) => p.play)].map((p) => `
              <li><a href="play/${p.play}/" data-play="${p.play}" data-title="${esc(p.name)}" data-note="${esc(p.note ?? "Early and experimental.")}"><img src="play/${p.play}/app-icon.svg" width="60" height="60" alt=""><span>${esc(p.name)}</span></a></li>`).join("")}
            </ul>
          </nav>
          `;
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
index = fill(index, "dock", dockHtml);
index = fill(index, "projects", projectsHtml);
index = fill(index, "papers", papersHtml);
index = fill(index, "jsonld", `\n  ${ld([{ "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: AUTHOR.name, author: { "@id": SITE + "#lola" } }, person, software, ...projects.map((p) => ({ "@type": "SoftwareSourceCode", name: p.name, url: p.play ? `${SITE}play/${p.play}/` : p.url, codeRepository: p.url, description: p.text, about: p.category, author: { "@id": SITE + "#lola" }, isAccessibleForFree: true })), ...papers.map(scholarly)])}\n  `);
write("index.html", index);

/* ── one page per paper ── */
const sprite = index.match(/<!-- ICONS -->[\s\S]*?<\/svg>\n/)[0];
const toggle = index.match(/<button class="motion"[\s\S]*?<button class="analyzer"[\s\S]*?<\/button>/)[0];
const header = (up) => `<header class="top is-scrolled">
    <a class="brand" href="${up}" aria-label="${AUTHOR.name}, home">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#mark"/></svg>
      <span>Lola Rosa</span>
    </a>
    <nav class="top-nav" aria-label="Site">
      <a href="${up}#about">About</a>
      <a href="${up}#software">Software</a>
      <a href="${up}#papers" aria-current="true">Papers</a>
      <a href="${up}#contact">Contact</a>
    </nav>
    ${toggle}
  </header>`;
const footer = (up) => `<footer class="wrap foot">
    <p>© ${new Date().getFullYear()} ${AUTHOR.name}</p>
    <a class="link" href="${up}#contact">Contact</a>
  </footer>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  ${sprite.trim()}
  <script type="module" src="${up}assets/js/sky.js"></script>
  <script type="module" src="${up}assets/js/downloads.js"></script>
  <script type="module" src="${up}assets/js/paper-page.js"></script>`;
const head = (p, up, { url, title, extra }) => `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)} · ${AUTHOR.name}</title>
  <meta name="description" content="${esc(p.teaser)}">
  <meta name="author" content="${AUTHOR.name}">
  <meta name="theme-color" content="#160a13" id="theme-color">
  <link rel="canonical" href="${SITE}${url}">${p.md ? `
  <link rel="alternate" type="text/markdown" href="${SITE}${p.md}" title="Full text as Markdown">` : ""}
  ${extra}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(p.teaser)}">
  <meta property="og:url" content="${SITE}${url}">
  <meta property="og:image" content="${SITE}assets/img/banner.jpg?v=2">
  <meta property="og:site_name" content="${AUTHOR.name}">
  <meta property="article:published_time" content="${p.date}">
  <meta property="article:author" content="${AUTHOR.name}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${up}assets/img/apple-touch-icon.png">
  <script src="${up}assets/js/theme.js"></script>
  <link rel="stylesheet" href="${up}assets/vendor/katex/katex.min.css">
  <link rel="stylesheet" href="${up}assets/css/style.css">
  ${ld([person, scholarly(p)])}`;

// under a paper's title: one quiet line, and the button that opens the reader
const facts = (p) => `<p class="paper-meta"><span>${AUTHOR.name}</span><time datetime="${p.date}">${longDate(p.date)}</time>${p.dateNote ? `<span>${esc(p.dateNote)}</span>` : ""}<span>${p.pages} pages</span>${p.lean ? `<span class="lean">Checked in Lean 4</span>` : ""}</p>`;
const readButton = (p, up) => `<a class="btn" href="${up}${p.slug}.pdf" data-read="${p.slug}" data-pdf="${p.pdf}" data-title="${esc(p.title)}">Read the PDF</a>`;

for (const p of papers) {
  const i = papers.indexOf(p), newer = papers[i - 1], older = papers[i + 1];
  write(`${p.page}index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
  ${head(p, "../../", { url: p.page, title: p.full, extra: `<meta name="citation_title" content="${esc(p.full)}">
  <meta name="citation_author" content="${AUTHOR.family}, ${AUTHOR.given}">
  <meta name="citation_publication_date" content="${p.date.replace(/-/g, "/")}">
  <meta name="citation_online_date" content="${p.date.replace(/-/g, "/")}">
  <meta name="citation_publisher" content="Zenodo">
  <meta name="citation_doi" content="${p.doi}">
  <meta name="citation_pdf_url" content="${SITE}${p.pdf}">
  <meta name="citation_abstract_html_url" content="${SITE}${p.page}">${p.html ? `
  <meta name="citation_fulltext_html_url" content="${SITE}${p.html}">` : ""}
  <meta name="citation_language" content="en">
  <meta name="citation_keywords" content="${esc(p.topics.join("; "))}">` })}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  ${header("../../")}

  <main class="wrap paper-page" id="main">
    <p class="crumb"><a class="link" href="../../#in-list/${p.slug}">All papers</a></p>
    <article>
      <h1>${esc(p.title)}</h1>
      <p class="paper-sub">${esc(p.subtitle)}</p>
      ${facts(p)}
      <div class="paper-actions">
        ${readButton(p, "../")}${p.html ? `
        <a class="link" href="full/">Read as a web page</a>` : ""}
        <p class="dl" data-downloads="${p.zenodo}" data-words="" hidden></p>
      </div>
      <h2>Abstract</h2>
      <div class="abstract">${p.abstractHtml}</div>
      <h2 id="cite">Cite</h2>
      <pre id="bibtex">${esc(p.bibtex)}</pre>
      <p class="paper-links">
        <button class="copy" type="button" data-copy="bibtex" hidden>Copy BibTeX</button>
        <a class="link" href="${p.doiUrl}" rel="noopener">doi:${p.doi}</a>${p.md ? `
        <a class="link" href="../${p.slug}.md">Plain text version</a>` : ""}
      </p>
    </article>
    <p class="paper-links paper-more">${newer ? `\n      <a class="link" href="../${newer.slug}/">Newer: ${esc(newer.title)}</a>` : ""}${older ? `\n      <a class="link" href="../${older.slug}/">Older: ${esc(older.title)}</a>` : ""}
    </p>
  </main>

  ${footer("../../")}
</body>
</html>
`);
}

/* ── the full text of each paper: a page to read, and Markdown for AI agents ── */
const mdAbstract = (html) =>
  unesc(html.trim().replace(/<\/?(strong|b)>/g, "**").replace(/<\/?(em|i)>/g, "*").replace(/<li>/g, "- ").replace(/<\/p>/g, "\n").replace(/<[^>]+>/g, ""))
    .replace(/\\\[|\\\]/g, "$$$$").replace(/\\[()]/g, "$$").replace(/\n{2,}/g, "\n\n").trim();
for (const p of papers) {
  const exact = Boolean(p.html); // made from the LaTeX source, not read off the PDF
  if (p.md) write(p.md, `# ${p.full}

- Author: ${AUTHOR.name}
- Published: ${longDate(p.date)}${p.dateNote ? ` (${p.dateNote})` : ""}, preprint on Zenodo, ${p.pages} pages
- DOI: ${p.doiUrl}
- PDF (the version of record): ${SITE}${p.pdf}
- Web page: ${SITE}${p.page}
- Topics: ${[p.fieldLabel, ...p.topics].join(", ")}
- License: CC BY 4.0

In one line: ${p.teaser}

Cite as: ${AUTHOR.family}, ${AUTHOR.given} (${p.year}). ${p.full}. Zenodo. ${p.doiUrl}

${exact ? "This is the full text, converted from the LaTeX source. Formulas are LaTeX between dollar signs."
    : `This text was extracted automatically from the PDF. The words are reliable, but formulas are approximate (^{…} is a superscript, _{…} a subscript) and large displayed ones may be out of order: check them against the PDF. The abstract just below is exact.

## Abstract (exact)

${mdAbstract(p.abstract)}

## Text extracted from the PDF`}

${read(`tools/full-text/${p.slug}.md`).trim()}
`);
  if (!p.html) continue;
  const text = read(`tools/full-text/${p.slug}.html`);
  const contents = [...text.matchAll(/<h2[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, t]) => {
    const [, no = "", name] = t.replace(/<\/?(a|span)\b[^>]*>/g, "").trim().match(/^(?:([A-Z0-9]{1,2})\.?\s+(?=\S))?([\s\S]*)$/);
    return `<li><a href="#${id}"><i>${no}</i><span>${math(name)}</span></a></li>`;
  });
  write(`${p.html}index.html`, `<!DOCTYPE html>
<html lang="en">
<head>
  ${head(p, "../../../", { url: p.html, title: `Full text: ${p.full}`, extra: `<meta name="citation_doi" content="${p.doi}">` })}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  ${header("../../../")}

  <main class="wrap paper-page full-text" id="main">
    <article>
      <h1>${esc(p.title)}</h1>
      <p class="paper-sub">${esc(p.subtitle)}</p>
      ${facts(p)}
      <div class="paper-actions">
        ${readButton(p, "../../")}
        <p class="dl" data-downloads="${p.zenodo}" data-words="" hidden></p>
      </div>
      <details class="contents"><summary>Contents</summary><ul>${contents.join("")}</ul></details>
${math(text)}
    </article>
    <p class="made-note">This page was converted from the paper’s LaTeX source. The PDF is the version of record.</p>
    <p class="paper-links">
      <a class="link" href="../#cite">Cite this paper</a>
      <a class="link" href="../../${p.slug}.md">Plain text version</a>
      <a class="link" href="../../../#in-list/${p.slug}">All papers</a>
      <a class="link" href="#main">Back to the top</a>
    </p>
  </main>

  ${footer("../../../")}
</body>
</html>
`);
}

/* ── llms.txt: what is here, for AI agents (see llmstxt.org) ── */
write("llms.txt", `# ${AUTHOR.name}

> ${description}

The papers are free to read and cite (CC BY 4.0). Each has a page with the abstract and citation, a PDF, and its full text as Markdown.

## Papers

${papers.map((p) => `- [${p.full}](${SITE}${p.md || p.page}): ${p.teaser} ${longDate(p.date)}, ${p.doiUrl}. Abstract and citation: ${SITE}${p.page}. PDF: ${SITE}${p.pdf}`).join("\n")}

## Software

- [Polartrace](https://polartrace.studio): ${software.description} Runs at https://polartrace.studio/app.html and ${SITE}play/polartrace/. Free and open source: https://github.com/lolamartini/polartrace. For AI agents: an MCP server (\`python -m polartrace.mcp\`), a Python workspace and a JSON API, so an agent can design, optimize and tolerance a lens from a brief. Set-up: https://github.com/lolamartini/polartrace/blob/HEAD/docs/agents/README.md
${projects.map((p) => `- [${p.name}](${p.url}): ${p.text} ${p.facts.join(". ")}.${p.play ? ` Runs at ${SITE}play/${p.play}/.` : ""} Free and open source.${p.agents ? ` For AI agents: ${p.agents} ${p.agentsLink[1]}` : ""}`).join("\n")}

## Contact

- [${SITE}#contact](${SITE}#contact)
`);

/* ── sitemap ── */
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc></url>
${projects.filter((p) => p.play).map((p) => `  <url><loc>${SITE}play/${p.play}/</loc></url>`).join("\n")}
${papers.map((p) => `  <url><loc>${SITE}${p.page}</loc><lastmod>${p.date}</lastmod></url>\n${[p.html, p.md, p.pdf].filter(Boolean).map((f) => `  <url><loc>${SITE}${f}</loc><lastmod>${p.date}</lastmod></url>`).join("\n")}`).join("\n")}
</urlset>
`);
console.log(`Built ${papers.length} papers in ${fieldsUsed.length} field(s): ${fieldsUsed.join(", ")}`);

/* ── optional: pages as single files, for looking at before publishing ──
   --preview out.html writes the home page there and every paper's pages beside it, linked to each other. */
const at = process.argv.indexOf("--preview");
if (at > 0) {
  const out = resolve(process.argv[at + 1] ?? "preview.html");
  const b64 = (p) => readFileSync(join(ROOT, p)).toString("base64");
  const css = (file, dir) => read(file).replace(/url\((["']?)([^)"']+\.woff2)\1\)/g, (_, q, u) => `url(data:font/woff2;base64,${b64(join(dir, u))})`);
  const swap = (html, from, to) => { if (!html.includes(from)) throw new Error("preview: not found: " + from); return html.replace(from, () => to); };
  const beside = (p, what) => out.replace(/(\.html)?$/, `-${p.slug}${what}`);
  const files = { "": out }; // address on the site → file in the preview
  for (const p of papers) {
    files[p.page] = beside(p, ".html");
    if (p.html) files[p.html] = beside(p, "-full.html");
    if (p.md) { files[p.md] = beside(p, ".md"); writeFileSync(files[p.md], read(p.md)); }
  }
  // links between the pages go to the other files, everything else to the live site
  const relink = (html, page) => html.replace(/(<a\b[^>]*?\bhref=")([^"#][^"]*)"/g, (_, a, href) => {
    const url = new URL(href, SITE + page), path = url.pathname.slice(1);
    if (/^play\/[\w-]+\/$/.test(path)) return `${a}${path}index.html"`;
    return url.origin + "/" === SITE && path in files ? `${a}${basename(files[path])}${url.hash}"` : `${a}${url.href}"`;
  });
  // the physics demos are a frame, not a link
  const framed = (html) => html.replace('data-src="play/polartrace-physics/"', 'data-src="play/polartrace-physics/index.html"');
  // a script with the ones it imports folded in, each in a scope of its own
  const bundle = (js) => read(js).replace(/^import \{([^}]+)\} from "\.\/([\w-]+\.js)";$/gm, (_, names, from) =>
    `const {${names}} = (() => {\n${bundle("assets/js/" + from).replace(/^export /gm, "")}\nreturn {${names}};\n})();`);
  const oneFile = (page) => {
    const file = files[page], up = "../".repeat(page.split("/").length - 1);
    let html = relink(read(page + "index.html"), page)
      .replace(/<link rel="(preload|manifest|apple-touch-icon|icon)"[^>]*>\n?\s*/g, "")
      .replace(/src="([^":]+\.(webp|png))"/g, (_, p, ext) => `src="data:image/${ext};base64,${b64(join(page, p))}"`);
    html = swap(html, `<script src="${up}assets/js/theme.js"></script>`, `<meta name="asset-base" content="${SITE}">\n  <script>${read("assets/js/theme.js")}</script>`);
    html = swap(html, `<link rel="stylesheet" href="${up}assets/vendor/katex/katex.min.css">`, `<style>${css("assets/vendor/katex/katex.min.css", "assets/vendor/katex")}</style>`);
    html = swap(html, `<link rel="stylesheet" href="${up}assets/css/style.css">`, `<style>${css("assets/css/style.css", "assets/css")}</style>`);
    html = html.replace(/<script type="module" src="(?:\.\.\/)*(assets\/js\/[\w-]+\.js)"><\/script>/g, (_, js) => `<script type="module">\n${bundle(js)}</script>`);
    writeFileSync(file, framed(html));
    console.log(`Preview written to ${file} (${(html.length / 1e6).toFixed(1)} MB)`);
  };
  cpSync(join(ROOT, "assets/img/software"), join(dirname(out), "assets/img/software"), { recursive: true });
  // the apps, in a play/ folder beside the page. Browsers refuse script modules from a folder, so Skycrew's are
  // folded into one plain script by esbuild (fetched by npx, for the preview only)
  cpSync(join(ROOT, "play"), join(dirname(out), "play"), { recursive: true });
  cpSync(join(ROOT, "assets/fonts"), join(dirname(out), "assets/fonts"), { recursive: true }); // for the physics demos
  const sky = join(dirname(out), "play/skycrew");
  execFileSync("npx", ["--yes", "esbuild@0.25.0", join(sky, "js/app.js"), "--bundle", "--format=iife", "--log-level=error", `--alias:three=${join(sky, "vendor/three.module.js")}`, `--outfile=${join(sky, "app.preview.js")}`], { stdio: "inherit" });
  const skyPage = join(sky, "index.html");
  writeFileSync(skyPage, swap(swap(readFileSync(skyPage, "utf8"), '<script type="module" src="js/app.js"></script>', '<script src="app.preview.js"></script>'), /<script type="importmap">.*<\/script>/.exec(readFileSync(skyPage, "utf8"))[0], ""));
  for (const d of ["js", "vendor"]) rmSync(join(sky, d), { recursive: true }); // folded in; only "Place from a video" is missing here
  const pt = join(dirname(out), "play/polartrace/index.html"); // its data files come from its own site here
  writeFileSync(pt, readFileSync(pt, "utf8").replaceAll('"data/', '"https://polartrace.studio/data/'));
  // Solderbird the same way, with its background worker and data files folded in too
  const bird = join(dirname(out), "play/solderbird");
  const fold = (js, name) => {
    execFileSync("npx", ["--yes", "esbuild@0.25.0", join(bird, "js", js), "--bundle", "--format=iife", "--log-level=error", '--define:import.meta.url="http://preview/js/a/b.js"', `--outfile=${join(bird, name)}`], { stdio: "inherit" });
    return readFileSync(join(bird, name), "utf8");
  };
  const worker = fold("worker.js", "worker.preview.js"), data = {};
  for (const f of readdirSync(bird, { recursive: true })) if (/js.designs.*\.json$/.test(f)) data[basename(f)] = JSON.parse(readFileSync(join(bird, f), "utf8"));
  const shim = `{ const data = ${JSON.stringify(data)}, code = ${JSON.stringify(worker)}, net = fetch, W = Worker;
    self.fetch = async (u, o) => { const d = data[String(u).split("/").pop()]; return d ? new Response(JSON.stringify(d)) : net(u, o); };
    self.Worker = class extends W { constructor() { super(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))); } }; }\n`;
  for (const [page, js] of [["index.html", "app.js"], ["physics.html", "physics/page.js"]]) {
    const name = js.replace(/\W/g, "-") + ".preview.js", at = join(bird, page);
    writeFileSync(join(bird, name), shim + fold(js, name));
    writeFileSync(at, swap(readFileSync(at, "utf8"), `<script type="module" src="js/${js}"></script>`, `<script defer src="${name}"></script>`));
  }
  rmSync(join(bird, "js"), { recursive: true });
  for (const page of Object.keys(files).filter((f) => !f.endsWith(".md"))) oneFile(page);
}
