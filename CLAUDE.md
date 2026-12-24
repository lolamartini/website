# lola.art: notes for Claude

Lola's personal site: her projects (Polartrace so far, more coming), her papers, and contact.
Static files served by GitHub Pages from `main`; the domain is in `CNAME`. No packages to
install. Lola is not a web developer: do the work for her, explain in plain words, and
**show her a preview and get her OK before pushing to GitHub.**

## Map

| File | What it is |
|---|---|
| `index.html` | The home page. Parts between `<!-- build:x -->` markers are generated; never edit those by hand. |
| `assets/js/papers.js` | **The only place papers are described** (`PAPERS`, `FIELDS`, `AUTHOR`). |
| `tools/build.mjs` | Writes the generated parts of `index.html`, `papers/<slug>/index.html` and `sitemap.xml` from `papers.js`. |
| `tools/add-paper.mjs` | Drafts a new paper entry from a Zenodo record and downloads its PDF. |
| `assets/css/style.css` | All styles. Colours are tokens at the top, once for light and once for dark. |
| `assets/js/main.js` | Page behaviour: side rail, screenshots, PDF reader, links to a paper. |
| `assets/js/sphere.js` | The Poincaré sphere at the top. Uses Polartrace's sign conventions (see its first comment). |
| `assets/js/theme.js` | Light and dark themes. Loaded in the `<head>` of every page. |
| `papers/*.pdf` | The papers. `papers/<slug>/index.html` are generated pages, one per paper. |

## Adding a paper (do all of these)

1. **Get the Zenodo record number** (the digits at the end of the DOI or the record URL).
2. **Pick the field.** It must be a key of `FIELDS` in `papers.js`. For a new area, add a line
   first, for example
   `climate: { label: "Climate dynamics", about: ["tipping points in the ocean’s circulation"] }`.
   The `about` phrases are joined into the sentence under her name on the home page and into
   the page description, so write them to read naturally after "…and write papers about".
   Read the resulting sentence after building. "the algebra underneath them" only makes sense
   directly after the quantum phrases; reword if a new field lands in between.
3. **Run** `node tools/add-paper.mjs <record number> <field>`. It downloads the PDF to
   `papers/<slug>.pdf`, adds an entry at the top of `PAPERS` and rebuilds.
   (`--dry` prints the entry without changing anything.)
4. **Finish the entry by hand in `papers.js`.** The script cannot do these:
   - `teaser`: one or two plain sentences a non-specialist can follow. No formulas.
   - `pages`: the script usually writes `0`; open the PDF and put the real page count.
   - `tags`: two short topics, plus `"Lean 4"` only if the paper says its proofs are machine-checked.
   - `abstract`: Zenodo's text arrives as one HTML blob. Split it into `<p>` paragraphs, drop
     Zenodo's notes about archives, licences and AI assistance (keep only the abstract proper),
     and write every formula in LaTeX between `\( … \)` (inline) or
     `<p class="display">\[ … \]</p>` (its own line). Write `<` inside maths as `&lt;`.
     Prefer the abstract from the PDF itself when the two differ.
   - `title` / `subtitle`: the script splits at the first colon. Check the split reads well.
   - `slug`: short, lowercase, hyphens. If you change it, rename the PDF to match and fix `pdf:`.
   - Order: `PAPERS` is newest first. Paper numbers ("No. 5") come from the position, so never
     reorder old entries.
5. **Run** `node tools/build.mjs`. It stops with an error if any formula does not parse; fix the
   LaTeX and run it again.
6. **Look at the result** (see Preview below): the new paper on the home page with its
   abstract open, its own page at `papers/<slug>/`, and the PDF opening in the reader.
7. Commit everything the build changed: `papers.js`, the PDF, `index.html`,
   `papers/<slug>/index.html`, `sitemap.xml`.

Only published papers go on the site (they need a Zenodo record and DOI). Unpublished work in
Lola's Research Hub stays off it until she says it is out.

Field filter buttons appear by themselves once there are six or more papers in two or more
fields (`FILTER_FROM` in `tools/build.mjs`).

## Adding a project

The page is a stack of sections: hero, About, then one section per project, then Papers, then Contact.
About (`#about`) is Lola in her own words; keep it to what she has said about herself, and update it when her work changes.

- Give the new `<section>` an `id` and `data-rail="Short name"`. That alone adds it to the side
  rail (wide screens) and to the "where am I" tracking. Keep rail names to one or two words.
- Put projects before Papers, newest or most important first. Alternate the background
  (`class="band"` is the tinted full-width band, `class="wrap"` the plain page) so neighbours differ.
- Also add the link by hand in two places: the top bar (`.top-nav`) and the phone tab bar
  (`.tabbar`). The tab bar holds five items at most (it has five now: Home, About, Polartrace, Papers, Contact) and the top
  bar about five. When a second project is added, replace the individual project links there with one "Projects" link
  to the first project; the side rail keeps listing every project.
- Polartrace's section (`.pt-*` styles) is the model: a name, one sentence, a paragraph, real
  screenshots or a live demo, and one clear button to the project. Design each project's
  section around what is most characteristic of it rather than copying Polartrace's layout.
- Add the project to the structured data in `tools/build.mjs` (next to `software`).

## Design rules

- Two typefaces: Fraunces (headings, italics) and Instrument Sans (everything else).
- Rose, wine and lilac only, through the CSS tokens; every new piece must work in light and dark.
- Soft and feminine, but grounded in her subjects: the ornaments are real rose curves
  (`#bloom`, `#petal` in the icon sprite of `index.html`), the logo is a Poincaré sphere.
- No tracked-out capital labels, no rows of identical cards, no decorative numbering.
- Motion only where it shows something (the sphere, the screenshots) and always with a pause
  and `prefers-reduced-motion` respected.
- Phones are first-class: check 390 px wide. Bottom tab bar, 44 px touch targets, safe areas.
- Words: plain, sentence case, first person, no hype.

## Preview and checks

```bash
python3 -m http.server 8000            # the real site at http://localhost:8000
node tools/build.mjs --preview out.html  # the home page as one file to send to Lola
```

Before saying it is done: load the page with a browser (Playwright is fine), check there are no
console errors, look at desktop and phone widths in both themes, open a paper's abstract and
its PDF. In the one-file preview the PDFs load from the live lola.art, so a paper that is not
published there yet will not open in it.
