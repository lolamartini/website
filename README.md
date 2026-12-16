# Lola Rosa Martinez — personal site

A static site (plain HTML, CSS and JavaScript; no build step) hosted on GitHub Pages.

## Structure

```
index.html              the page
404.html                not-found page
favicon.svg
assets/css/style.css    all styles (colours are CSS variables at the top)
assets/js/main.js       interactions, paper popup, PDF viewer
assets/js/papers.js     ← the list of papers: edit this to add or change one
assets/img/             Polartrace screenshots, social preview image
papers/                 the PDFs shown in the popup
assets/vendor/          KaTeX (math) and PDF.js (PDF viewer), bundled locally
```

## Adding a paper

1. Put the PDF in `papers/` (e.g. `papers/my-new-paper.pdf`).
2. Open `assets/js/papers.js`, copy an existing entry to the top of the list and fill in
   `slug`, `title`, `subtitle`, `date`, `pages`, `zenodo` (the record number), `doi`, `pdf`,
   `tags`, `teaser` and `abstract`. Math in the abstract goes between `\(` and `\)`,
   and `<` must be written `&lt;`.
3. Commit and push; GitHub Pages republishes within a minute.

Each paper has a shareable link: `https://<domain>/#paper/<slug>` (add `/pdf` to open the PDF tab).

## Previewing locally

```bash
python3 -m http.server 8000
```

then open http://localhost:8000.

## Third-party code

- [KaTeX](https://katex.org) — MIT licence
- [PDF.js](https://mozilla.github.io/pdf.js/) — Apache 2.0 licence
- Fonts: Fraunces and Inter — SIL Open Font Licence
