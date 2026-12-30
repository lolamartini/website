# lola.art

Personal site of Lola Rosa Martinez: [Polartrace](https://polartrace.studio) and research papers.

A static site with no dependencies to install. Fonts, KaTeX (maths) and PDF.js (the in-page
PDF reader) are vendored under `assets/`. The only "build" is one Node script that writes the
parts of the pages that depend on the list of papers.

## Add a paper

Everything about the papers lives in **`assets/js/papers.js`**. The quickest way in:

```bash
node tools/add-paper.mjs <zenodo record number> <field>
```

This downloads the PDF from Zenodo into `papers/`, adds an entry to the top of `papers.js`
and rebuilds the site. Then open `papers.js`, write the entry's one-sentence `teaser`, check
its `pages` and `tags`, put any formulas in the abstract between `\( … \)`, and run:

```bash
node tools/build.mjs
```

`build.mjs` rewrites, from `papers.js` alone:

- the papers on the home page (titles, abstracts and Zenodo links are plain HTML, with the
  maths already rendered, so search engines read them without running any script)
- the sentence under the name, the page description and the structured data for search engines
- one page per paper at `papers/<slug>/`, with the tags Google Scholar reads
- the full text, once `node tools/full-text.mjs <slug> <paper.tex>` has converted it (needs
  [pandoc](https://pandoc.org)): a web page at `papers/<slug>/full/` and Markdown for AI agents at
  `papers/<slug>.md`
- `llms.txt`, a plain guide to the site for AI agents
- `sitemap.xml`

## Fields

Each paper has a `field`, one of the keys of `FIELDS` in `papers.js`. A new field is one new
line there (label, plus the words it adds to the sentence under the name). Once the site has
six or more papers in two or more fields, the home page shows buttons to filter by field
(`FILTER_FROM` in `tools/build.mjs`).

## Preview before publishing

```bash
python3 -m http.server 8000
```

or `node tools/build.mjs --preview preview.html` for the home page as one self-contained file.

## Deploy

Published by GitHub Pages from the `main` branch (repository root), at the domain in `CNAME`.
The `.nojekyll` file tells Pages to serve the files as they are.
