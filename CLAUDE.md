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
| `tools/full-text.mjs` | Makes the readable full text of a paper from its LaTeX source (or, less well, from the PDF). Its output in `tools/full-text/` is an input of the build; do not edit it by hand. |
| `papers/<slug>/full/`, `papers/<slug>.md`, `llms.txt` | Generated: the paper as a web page, as Markdown for AI agents, and a guide to the site for them. |
| `assets/js/downloads.js` | Live download counts from Zenodo. Unique downloads, not all of them: Lola does not want repeats to inflate the numbers. The numbers are set large on purpose, in the first screen, over the papers and beside each one: Lola wants them to be what people take away. Shows a number only once it has one: never a zero, an error or a "loading". Keep it that way. |
| `tools/add-paper.mjs` | Drafts a new paper entry from a Zenodo record and downloads its PDF. |
| `tools/check-play.mjs` | Opens every app in `play/` and fails if one does not start. |
| `assets/css/style.css` | All styles. Colours are tokens at the top, once for light and once for dark. |
| `assets/js/main.js` | Home page behaviour: side rail, screenshots, project pictures and the full-screen viewer they share (with zoom), links to a paper. |
| `assets/js/reader.js` | The PDF reader, used by the home page and by every paper's own pages: "Read the PDF" must always open it. Three page colors, picked by Lola: midnight, orchid, light. |
| `assets/js/sphere.js` | The Poincaré sphere at the top. Uses Polartrace's sign conventions (see its first comment). |
| `assets/js/sky.js` | The moving background: slow glows everywhere, rose curves drawing themselves on the home page. Lola asked for motion back after a redesign dropped it, and chose the roses: keep them. The motion switch in the top bar and the pause button under the sphere stop it and hide the flowers. Flowers fade out behind headings, so headings stay clean, and while the sphere is in view they are faint and without their points of light, so it stays the star; always gradually. |
| `assets/js/theme.js` | The two switches in the top bar: light/dark (dark is the default) and motion on/off. Anything that moves by itself must obey `data-motion` on `<html>` and the `motionchange` event. Loaded in the `<head>` of every page. |
| `assets/js/play.js` | "Try it here": opens an app in a window over the page (any link with `data-play`), with the app icons in its bar to go from one to the next. Closing only hides it, so work is kept during the visit. On computers the apps are fetched ahead once the page has settled (Lola wants them to open at once); on phones they are not, to spare data. |
| `assets/js/bug.js` | The "Report a bug" email with its questions, used only for links that say "Report a bug" (an ordinary message to Lola stays empty): at the end of Software and in the window every app opens in. |
| `play/<name>/` | Copies of Lola's browser apps (Polartrace too, so that everything runs on one domain, which Lola loves), each at `lola.art/play/<name>/`. Fetched by `tools/update-play.mjs`; never edit by hand. |
| `play/polartrace-physics/` | The twelve live demos from the top of polartrace.studio, shown in the Polartrace section (`#physics`). `demosOnly` in `tools/update-play.mjs` cuts them out and gives them this site's colors, so they are improved in Polartrace's repository, not here. They obey the motion switch. |
| `.github/workflows/update-play.yml` | Every three hours, on GitHub: fetches the apps, opens each in a browser (`tools/check-play.mjs`), and publishes only what works. This is the one thing that publishes without Lola's OK, at her request: she updates the app's own repository and the site follows. |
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
5. **Make the full text.** Ask Lola for the paper's `.tex` file, or look for it in the zip on its Zenodo
   record. Then run `node tools/full-text.mjs <slug> <paper.tex>` (needs pandoc). It names any figure
   to save as `papers/<slug>/fig-N.webp` (crop it from the PDF) and compares words and theorem numbers with
   the PDF: explain every difference before going on. Without a `.tex`, run it with the slug alone; that
   makes only the Markdown, marked as approximate. If a new version of a paper comes out, do this again.
6. **Run** `node tools/build.mjs`. It stops with an error if any formula does not parse; fix the
   LaTeX and run it again.
7. **Look at the result** (see Preview below): the new paper on the home page with its
   abstract open, its own page at `papers/<slug>/`, the full text at `papers/<slug>/full/`, and the PDF opening in the reader.
8. Commit everything the build changed: `papers.js`, the PDF, `index.html`, `papers/<slug>/`,
   `papers/<slug>.md`, `tools/full-text/<slug>.*`, `llms.txt`, `sitemap.xml`.
9. **Once it is live, walk Lola through "Getting it found" below.** Do not skip this. Then update her private notes (see "Private notes").

Only published papers go on the site (they need a Zenodo record and DOI). Unpublished work in
Lola's Research Hub stays off it until she says it is out.

Field filter buttons appear by themselves once there are six or more papers in two or more
fields (`FILTER_FROM` in `tools/build.mjs`).

## Adding a project

The page is a stack of sections: hero, About, Software, Papers, Contact. Software opens with Polartrace (`#polartrace`,
`.pt-*` styles), Lola's main project, then one row for each smaller project.
She is an optical engineer and independent researcher. About (`#about`) is Lola in her own words; keep it to what she has said about herself, and update it when her work changes.
Something she mentions in passing is not a request to print it: show it to her first. It matters to her that everything she makes is free and open source: the first sentence of the page, About and the picture for shared links
(`assets/img/banner.jpg`, made from `tools/banner.html` at 1200 × 630) all say so. Each app has its own such picture, `assets/img/cards/<name>.jpg`, from `tools/banner.html?app=<name>`: make one for a new app before running `tools/update-play.mjs`. Keep them in step when software is added.

- **A smaller project**: read its README first, then add an entry to `projects` in `tools/build.mjs`: a sentence or two in plain
  words, one quiet line of facts (say honestly if it is early or experimental), an `agents` line only if it really has tooling for AI agents (Lola wants that highlighted, labelled "Agentic tooling": visible text on the site avoids the word "AI", which can scare people), its repository, and its pictures from its README, best first, in
  `assets/img/software/` (see the comment above `projects`). Visitors browse them on the page and zoom in full screen by clicking a picture (no button on it: Lola found that unnecessary). Keep a map's © line in its caption. The small picture (16:9) must show the whole object with room around it, never cut off. The build writes the row, the structured data and `llms.txt`.
- **An app that runs in the browser** also gets a playground: add it to `APPS` in `tools/update-play.mjs` (its public repository, and the folder or
  single HTML file to serve, and its icon as an SVG), run that, run `node tools/check-play.mjs`, and add `play: "<name>"` to its entry in `projects`. The button, its place in the bar of icons at the top of Software (`#dock`), the
  sitemap, `llms.txt` and the automatic updates follow. It must work from any folder (relative addresses only). Lola does not want to buy a domain
  for each app; Polartrace, her flagship, has its own too, and its copy here is taken from that site.
  An app that needs a server on the visitor's computer only fits if it also runs without one (Soldiva does).
  Something with no screen of its own, like GPU Crunch, gets no icon and no playground.
- **Real danger** (Soldiva: fire, batteries) is said twice, at Lola's request: `caution` in `projects`, and `warning` in `APPS` in `tools/update-play.mjs`, a
  message to accept before the app can be used, once per visit. Both use the words of the project's own README; if that changes, change them.
- **Renamed apps:** Soldiva was Solderbird and Swoopera was Skycrew until 30 December 2026 (others already used those names). The repositories have the new names too. `formerly` in `APPS`
  forwards the old addresses: keep it. Before naming an app, search for others with the name.
- **Speed and precision claims** must match the repository's own measurements, with their conditions. Polartrace's 1.1 billion rays a second is
  geometry only, in single precision, on a laptop RTX 5070; high precision is slower. GPU Crunch's arithmetic came from Polartrace, not the other way round.
- **A big one** that deserves its own showcase: give it a block like Polartrace's inside `#software`, designed around what is most
  characteristic of it, and add it to the structured data and `llms.txt` by hand (next to `software` in `tools/build.mjs`).
- A new *section* needs an `id` and `data-rail="Short name"`, which adds it to the side rail, and a link by hand in the top bar
  (`.top-nav`, also in `header` in `tools/build.mjs`) and the phone tab bar (`.tabbar`, five items at most, full now).
- The frame of the live demos (`#pt-demos`) must be exactly as tall as what is in it, so no border on it: 2px hidden inside swallowed the mouse wheel.
- The address follows the section on screen (`nameSection` in `main.js`), so a refresh stays where the reader was. A section needs `data-rail` for that.
- Every section is transparent, so the moving background shows through (Lola's choice): do not give one its own background.
  Use `class="band"` with a `.wrap` inside, or `class="wrap"`.
- If the project has its own site, check that site has a `sitemap.xml`, a `robots.txt` that allows crawlers, and a page description.
- **Update Lola's private notes** (new project, new name, new paper): see "Private notes" below.
- **Once it is live, walk Lola through "Getting it found" below.** Do not skip this.

## Private notes

Lola keeps notes about all her projects on her own computer, in `Documents\Gawdess Files` in her user folder; `START-HERE.md` is the overview.
They are private: never copy them into this repository or onto the site, which are public. With access to her computer, read the overview first,
and update it whenever a project starts, launches or changes its name. Without access, remind her, and give her the lines to paste.

## Getting it found (every new paper or project)

The site does its part by itself: sitemap, Google Scholar tags, structured data, full text, `llms.txt`.
These steps need Lola's own accounts, so after publishing, give them to her one at a time, in plain
words, with the exact addresses to paste. They speed things up; nobody can promise when a search
engine will list a page.

1. **Google** (https://search.google.com/search-console). First time only: add the property `lola.art`,
   prove it is hers with the DNS record it shows, then under Sitemaps submit `https://lola.art/sitemap.xml`.
   Every time: paste the new page's address in the box at the top and press "Request indexing", for
   `https://lola.art/papers/<slug>/` and `https://lola.art/papers/<slug>/full/` (or the project's address).
2. **Bing** (https://www.bing.com/webmasters). Several AI assistants search through Bing.
   First time only: sign in and choose "Import from Google Search Console". Every time: "URL submission",
   the same addresses.
3. **The Zenodo record** (papers). Edit it so that "Related works" has `https://lola.art/papers/<slug>/`
   as "Is identical to", and check that it has good keywords and her ORCID. Editing these details does
   not make a new version or a new DOI.
4. **OpenAlex** (papers). Research agents search it, and it picks up Zenodo by itself, usually within days.
   A week or so later look the DOI up at https://openalex.org and check that it is there under her name.
5. **ORCID** (papers, https://orcid.org). Add the paper by its DOI, if she has an ORCID.
6. **GitHub** (software). Fill in the repository's description, website and topics: agents search those.

## Design rules

- Two typefaces: Fraunces (headings, italics) and Instrument Sans (everything else).
- Dark is the default theme for everyone (Lola's choice); the polarizer switch gives light. PDFs in the
  reader open in midnight on the dark site and light on the light one, with a switch for midnight, orchid and light.
- Light mode is clearly pink, not near-white (Lola found the paler version too light). Text on it must keep a contrast of at least 4.5.
- In full screen, a click on the left or right fifth of a picture turns to the one before or after; the middle zooms.
- Rose, wine and lilac only, through the CSS tokens; every new piece must work in light and dark.
- Soft and feminine, but grounded in her subjects: the ornaments are real rose curves
  (`#bloom`, `#petal` in the icon sprite of `index.html`), the logo is a Poincaré sphere.
- No tracked-out capital labels, no rows of identical cards, no decorative numbering.
- Links from a paper's pages back to the list go to `#in-list/<slug>`, so readers keep their place.
- Motion only where it shows something (the sphere, the screenshots, the rose curves behind the page) and always with a pause
  and `prefers-reduced-motion` respected.
- The two flowers at the end of the home page grow and spin when clicked, just for fun (Lola's idea). They sit exactly under each other.
- Phones are first-class: check 390 px wide. Bottom tab bar, 44 px touch targets, safe areas.
- Keep pages tight (`--sec` sets the space between sections) and a paper's details to one quiet line: Lola finds stacked details cluttered.
- Links in running text are exactly the color of the text around them, in a subtle italic (not inside papers) with a hairline rose underline (a brighter word with a thick bar looked weird to her), never rose text (it looked "already clicked" to Lola).
- Words: plain, sentence case, first person, no hype. American spelling and the Oxford comma (Lola's choice). A paper's abstract keeps the wording of its PDF.

## Preview and checks

```bash
python3 -m http.server 8000            # the real site at http://localhost:8000
node tools/build.mjs --preview out.html  # the home page as one file to send to Lola, with the paper pages and play/ beside it (zip them together)
```

Before saying it is done: load the page with a browser (Playwright is fine), check there are no
console errors, look at desktop and phone widths in both themes, open a paper's abstract and
its PDF. In the one-file preview the PDFs load from the live lola.art (and downloads from Zenodo, if the viewer allows it), so a paper that is not
published there yet will not open in it.
