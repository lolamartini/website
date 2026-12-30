#!/usr/bin/env node
/*
 * Adds a published paper to the site from its Zenodo record.
 *
 *   node tools/add-paper.mjs <zenodo record number> [field]
 *   node tools/add-paper.mjs 25167255 quantum
 *
 * It downloads the PDF into /papers, writes a new entry at the top of
 * assets/js/papers.js from the record's title, date and abstract, and rebuilds the site.
 * Then read the new entry once: write its one-sentence "teaser", check the tags,
 * and put any formulas in the abstract between \( and \). Run node tools/build.mjs again.
 * Add --dry to see the entry without changing anything.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FIELDS, PAPERS } from "../assets/js/papers.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dry = process.argv.includes("--dry");
const id = (args[0] ?? "").match(/\d{5,}/)?.[0];
const field = args[1] ?? Object.keys(FIELDS)[0];
if (!id) throw new Error("Give the Zenodo record number, for example: node tools/add-paper.mjs 25167255 quantum");
if (!FIELDS[field]) throw new Error(`Unknown field "${field}". Fields: ${Object.keys(FIELDS).join(", ")}. Add a new one to FIELDS in assets/js/papers.js first.`);
if (PAPERS.some((p) => p.zenodo === id)) throw new Error(`Record ${id} is already on the site.`);

const get = (url, binary) => execFileSync("curl", ["-sSfL", "--max-time", "120", url], { maxBuffer: 1 << 28, encoding: binary ? "buffer" : "utf8" });
const record = JSON.parse(get(`https://zenodo.org/api/records/${id}`));
const meta = record.metadata;

// "Title: Subtitle", or "Title and a second half"
const [, title, subtitle = ""] = meta.title.match(/^(.*?):\s+(.*)$/) ?? meta.title.match(/^(.*?)\s+(and\s.*)$/) ?? [null, meta.title];
const slug = title.toLowerCase().replace(/^(the|an?) /, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 5).join("-");
const file = record.files?.find((f) => f.key.toLowerCase().endsWith(".pdf"));
if (!file) throw new Error(`Record ${id} has no PDF file.`);
const pdf = get(file.links.self, true);
const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length; // 0 means "count them yourself"
const abstract = (meta.description ?? "").replace(/\r/g, "").replace(/`/g, "\\`").trim();
const tags = [...new Set((meta.keywords ?? []).flatMap((k) => k.split(/[,;]/)).map((k) => k.trim()).filter(Boolean))].slice(0, 2);
if (/lean ?4/i.test(abstract)) tags.push("Lean 4");

const entry = `  {
    slug: ${JSON.stringify(slug)},
    field: ${JSON.stringify(field)},
    title: ${JSON.stringify(title)},
    subtitle: ${JSON.stringify(subtitle)},
    date: ${JSON.stringify(meta.publication_date)},
    pages: ${pages},
    zenodo: ${JSON.stringify(id)},
    doi: ${JSON.stringify(record.doi ?? meta.doi)},
    pdf: "papers/${slug}.pdf",
    tags: ${JSON.stringify(tags)},
    teaser:
      "TODO: one or two plain sentences saying what the paper shows.",
    abstract: String.raw\`
${abstract}\`,
  },
`;
if (dry) { console.log(entry); process.exit(0); }

writeFileSync(join(ROOT, `papers/${slug}.pdf`), pdf);
const data = join(ROOT, "assets/js/papers.js");
writeFileSync(data, readFileSync(data, "utf8").replace("export const PAPERS = [\n", () => "export const PAPERS = [\n" + entry));
execFileSync("node", [join(ROOT, "tools/build.mjs")], { stdio: "inherit" });
console.log(`Added "${title}" as papers/${slug}.pdf. Now edit its teaser${pages ? "" : ", page count"} and tags in assets/js/papers.js, then run: node tools/build.mjs. For the full text, see tools/full-text.mjs.`);
