/* The PDF reader, used by the home page and the papers' own pages. It brings its own window; the icons are in the
   sprite every page carries. PDF.js is fetched only when a paper is first opened. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Where the PDFs and PDF.js live: this site, unless a preview says otherwise. */
const ASSETS = $('meta[name="asset-base"]')?.content || new URL("../../", import.meta.url).href;
const asset = (path) => new URL(path, ASSETS).href;

document.body.insertAdjacentHTML("beforeend", `
  <dialog class="reader" id="reader" aria-labelledby="rd-title">
    <div class="rd-shell" id="rd-shell">
    <header class="rd-head">
      <button class="ibtn" id="rd-close" type="button" aria-label="Close the reader"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-x"/></svg></button>
      <div class="rd-titles">
        <p class="rd-title" id="rd-title"></p>
        <p class="rd-status" id="rd-status"></p>
      </div>
      <div class="rd-tools">
        <button class="ibtn rd-step" id="rd-prev" type="button" aria-label="Previous paper" title="Previous paper"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-left"/></svg></button>
        <button class="ibtn rd-step" id="rd-next" type="button" aria-label="Next paper" title="Next paper"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-right"/></svg></button>
        <span class="rd-sep rd-step" aria-hidden="true"></span>
        <button class="ibtn" id="zoom-out" type="button" aria-label="Zoom out">−</button>
        <button class="rd-zoom" id="zoom-label" type="button" title="Back to 100%" aria-label="Zoom 100%, reset">100%</button>
        <button class="ibtn" id="zoom-in" type="button" aria-label="Zoom in">+</button>
        <span class="rd-sep" aria-hidden="true"></span>
        <span class="rd-colors" role="group" aria-label="Page color">
          <button type="button" data-page="midnight" title="Midnight pages (D for the next color)" aria-label="Midnight pages"></button>
          <button type="button" data-page="orchid" title="Orchid pages (D for the next color)" aria-label="Orchid pages"></button>
          <button type="button" data-page="light" title="Light pages (D for the next color)" aria-label="Light pages"></button>
        </span>
        <button class="ibtn" id="rd-full" type="button" aria-label="Full screen" aria-pressed="false" title="Full screen (F)"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-full"/></svg></button>
        <a class="ibtn" id="rd-download" download aria-label="Download the PDF" title="Download the PDF"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-down"/></svg></a>
      </div>
    </header>
    <div class="rd-body" id="rd-body" tabindex="0"><div class="pdf-pages" id="pdf-pages"></div></div>
    </div>
  </dialog>`);

export const reader = $("#reader");
const shell = $("#rd-shell");
const pages = $("#pdf-pages");
const body = $("#rd-body");
let current = null;   // the paper: { slug, title, pdf }
let pdf = null;       // { slug, doc, zoom }
let pageNo = 1;       // the page being read
let lastTop = 0;      // where the last scroll ended
let watcher = null;   // draws pages as they come near
let drawing = 0;      // goes up with every redraw, so an outdated one stops
let pdfjs;
const ensurePdfjs = () =>
  (pdfjs ??= import(asset("assets/vendor/pdfjs/pdf.min.mjs")).then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = asset("assets/vendor/pdfjs/pdf.worker.min.mjs");
    return lib;
  }));

// the page each paper was left at, on this device
const PLACES = "pdf-places";
const places = () => { try { return JSON.parse(localStorage.getItem(PLACES)) ?? {}; } catch { return {}; } };
const keepPlace = () => { try { localStorage.setItem(PLACES, JSON.stringify({ ...places(), [current.slug]: pageNo })); } catch {} };

/* Opens a paper: { slug, title, pdf }, pdf being its path on the site. With a list of papers, the arrows in the
   bar step through it. onMove(paper, isOpen) hears about every opening and closing, to keep the address right. */
let list = [], onMove = () => {};
export function openReader(paper, { among = [paper], moved = () => {} } = {}) {
  current = paper; list = among; onMove = moved;
  $("#rd-title").textContent = paper.title;
  $("#rd-download").href = asset(paper.pdf);
  $("#rd-download").setAttribute("download", paper.pdf.split("/").pop());
  shell.classList.toggle("is-single", list.length < 2);
  if (!reader.open) {
    reader.showModal();
    document.documentElement.classList.add("is-reading");
    body.focus({ preventScroll: true }); // so the arrow and space keys scroll the paper
  }
  onMove(paper, true);
  renderPdf(places()[paper.slug] ?? 1);
}

/* Draws the paper with the given spot (a page number; 3.5 is halfway down page 3) at the top. */
async function renderPdf(spot) {
  if (!current) return;
  const run = ++drawing;
  const slug = current.slug, url = asset(current.pdf);
  const status = $("#rd-status");
  if (pdf?.slug !== slug) { pages.innerHTML = ""; body.scrollTop = 0; status.textContent = "Loading the PDF…"; }
  try {
    const lib = await ensurePdfjs();
    const doc = pdf?.slug === slug ? pdf.doc : await lib.getDocument(url).promise;
    const first = await doc.getPage(1);
    if (run !== drawing || !current) return;
    const zoom = pdf?.zoom ?? 1;
    pdf = { slug, doc, zoom };
    const label = Math.round(zoom * 100) + "%";
    $("#zoom-label").textContent = label;
    $("#zoom-label").setAttribute("aria-label", `Zoom ${label}, reset`);

    const base = first.getViewport({ scale: 1 });
    const room = body.clientWidth - 2 * parseFloat(getComputedStyle(body).paddingLeft);
    const cssW = Math.min(room, isFull() ? 1100 : 860) * zoom;
    const scale = cssW / base.width;

    watcher?.disconnect();
    watcher = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        watcher.unobserve(en.target);
        drawPage(lib, doc, en.target, scale).catch((err) => { if (run === drawing) console.error(err); });
      }),
      { root: body, rootMargin: "900px 0px" }
    );
    pages.innerHTML = "";
    for (let n = 1; n <= doc.numPages; n++) {
      const d = document.createElement("div");
      d.className = "pdf-page";
      d.dataset.n = n;
      d.style.width = cssW + "px";
      d.style.height = (cssW * base.height) / base.width + "px";
      pages.append(d);
    }
    goTo(spot);
    for (const d of pages.children) watcher.observe(d);
  } catch (err) {
    if (run !== drawing) return;
    console.error(err);
    status.textContent = "";
    pages.innerHTML = `<div class="pdf-fallback"><p>The reader could not load this PDF. It still opens in your browser’s own viewer.</p>
      <p><a class="btn" href="${url}" target="_blank" rel="noopener">Open the PDF</a></p></div>`;
  }
}

/* One page: the picture, then invisible text on top (to select, copy and search), then its links. */
async function drawPage(lib, doc, el, scale) {
  const page = await doc.getPage(+el.dataset.n);
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  const viewport = page.getViewport({ scale });
  const sharp = page.getViewport({ scale: scale * dpr });
  const canvas = document.createElement("canvas");
  canvas.width = sharp.width;
  canvas.height = sharp.height;
  el.append(canvas);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: sharp }).promise;

  const text = document.createElement("div");
  text.className = "pdf-text";
  text.style.setProperty("--scale-factor", scale);
  el.append(text);
  await new lib.TextLayer({ textContentSource: page.streamTextContent(), container: text, viewport }).render();

  for (const note of await page.getAnnotations()) {
    if (note.subtype !== "Link" || !(note.url || note.dest)) continue;
    const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(note.rect);
    const a = document.createElement("a");
    a.className = "pdf-link";
    a.style.cssText = `left:${Math.min(x1, x2)}px;top:${Math.min(y1, y2)}px;width:${Math.abs(x2 - x1)}px;height:${Math.abs(y2 - y1)}px`;
    if (note.url) Object.assign(a, { href: note.url, target: "_blank", rel: "noopener", ariaLabel: note.url });
    else {
      a.href = location.hash;
      a.ariaLabel = "Go to this place in the paper";
      a.addEventListener("click", async (e) => {
        e.preventDefault();
        const dest = typeof note.dest === "string" ? await doc.getDestination(note.dest) : note.dest;
        if (!dest) return;
        const n = (await doc.getPageIndex(dest[0])) + 1;
        const view = (await doc.getPage(n)).getViewport({ scale: 1 });
        const top = dest[1]?.name === "XYZ" ? dest[3] : dest[1]?.name === "FitH" ? dest[2] : null;
        goTo(n + (typeof top === "number" ? Math.max(0, view.convertToViewportPoint(0, top)[1] - 24) / view.height : 0));
      });
    }
    el.append(a);
  }
}

// where the top of the window is, as a page number with a fraction, and the way back to such a spot
const pageTop = (el) => el.offsetTop - pages.offsetTop;
function spotNow() {
  const el = pages.children[pageNo - 1];
  return el?.offsetHeight ? pageNo + Math.min(0.999, Math.max(0, (body.scrollTop - pageTop(el)) / el.offsetHeight)) : 1;
}
function goTo(spot) {
  const el = pages.children[Math.floor(spot) - 1];
  if (!el) return;
  body.scrollTop = pageTop(el) + (spot % 1) * el.offsetHeight;
  lastTop = body.scrollTop; // a jump is not reading on: leave the bar as it is
  markPage();
}
function markPage() {
  if (!pdf || !pages.firstElementChild?.dataset.n) return;
  const line = body.scrollTop + body.clientHeight * 0.35;
  let n = 1;
  for (const d of pages.children) if (pageTop(d) <= line) n = +d.dataset.n;
  pageNo = n;
  $("#rd-status").textContent = `Page ${n} of ${pdf.doc.numPages}`;
  if (current) keepPlace();
}
body.addEventListener("scroll", () => {
  markPage();
  // in full screen the bar steps aside while reading down and returns on the way up
  const down = body.scrollTop - lastTop;
  if (Math.abs(down) > 6) shell.classList.toggle("is-quiet", isFull() && down > 0 && body.scrollTop > 40);
  lastTop = body.scrollTop;
}, { passive: true });
shell.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.clientY < 70) shell.classList.remove("is-quiet"); });
shell.addEventListener("focusin", (e) => { if (e.target.closest(".rd-head")) shell.classList.remove("is-quiet"); });
body.addEventListener("click", (e) => { if (isFull() && !e.target.closest("a") && getSelection().isCollapsed) shell.classList.toggle("is-quiet"); });

function setZoom(zoom) {
  if (!pdf) return;
  pdf.zoom = Math.min(2.5, Math.max(0.5, Math.round(zoom * 100) / 100));
  renderPdf(spotNow());
}
$("#zoom-in").addEventListener("click", () => pdf && setZoom(pdf.zoom + 0.25));
$("#zoom-out").addEventListener("click", () => pdf && setZoom(pdf.zoom - 0.25));
$("#zoom-label").addEventListener("click", () => setZoom(1));

/* Full screen. Where the browser cannot do it (iPhones), the reader fills the window instead;
   on a phone it already does, so there the button is left out. */
const canFull = Boolean(shell.requestFullscreen && document.fullscreenEnabled);
const isFull = () => document.fullscreenElement === shell || reader.classList.contains("is-full");
const fullBtn = $("#rd-full");
if (!canFull) fullBtn.classList.add("wide-only");
function markFull() {
  const on = isFull();
  fullBtn.setAttribute("aria-pressed", String(on));
  fullBtn.title = on ? "Leave full screen (F)" : "Full screen (F)";
  $("use", fullBtn).setAttribute("href", on ? "#i-unfull" : "#i-full");
  shell.classList.toggle("is-full", on);
  shell.classList.remove("is-quiet");
}
async function toggleFull() {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (canFull && !isFull()) try { return await shell.requestFullscreen(); } catch {}
  reader.classList.toggle("is-full");
  markFull();
}
fullBtn.addEventListener("click", toggleFull);
document.addEventListener("fullscreenchange", markFull);

/* The color of the pages: midnight, orchid or light (Lola's picks; the colors are in style.css). Midnight on the
   dark site and light on the light one, until someone picks; the pick is remembered. */
const PAGES = "pdf-theme", COLORS = ["midnight", "orchid", "light"];
let picked = null;
try { picked = localStorage.getItem(PAGES); } catch {}
if (!COLORS.includes(picked)) picked = null;
const pageColor = () => picked ?? (document.documentElement.dataset.theme === "light" ? "light" : "midnight");
function markColor() {
  shell.dataset.page = pageColor();
  for (const b of $$(".rd-colors button")) b.setAttribute("aria-pressed", String(b.dataset.page === pageColor()));
}
function pickColor(color) {
  picked = color;
  try { localStorage.setItem(PAGES, color); } catch {}
  markColor();
}
const nextColor = () => pickColor(COLORS[(COLORS.indexOf(pageColor()) + 1) % COLORS.length]);
// phones show only the color in use, and a tap on it brings the next
for (const b of $$(".rd-colors button")) b.addEventListener("click", () => (b.dataset.page === pageColor() ? nextColor() : pickColor(b.dataset.page)));
document.addEventListener("themechange", markColor);
markColor();

// a new width (full screen, a turned phone, a resized window) redraws the pages at the same spot
let width = 0, resizeTimer;
new ResizeObserver(() => {
  if (!reader.open || body.clientWidth === width) return;
  const spot = spotNow(), known = width;
  width = body.clientWidth;
  if (!known || !pdf) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (reader.open) renderPdf(spot); }, 120);
}).observe(body);

function stepPaper(dir) {
  if (!current) return;
  const i = Math.max(0, list.findIndex((p) => p.slug === current.slug));
  openReader(list[(i + dir + list.length) % list.length], { among: list, moved: onMove });
}
$("#rd-prev").addEventListener("click", () => stepPaper(-1));
$("#rd-next").addEventListener("click", () => stepPaper(1));
reader.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const act = {
    ArrowLeft: () => goTo(Math.max(1, pageNo - 1)), ArrowRight: () => goTo(Math.min(pages.childElementCount, pageNo + 1)),
    f: toggleFull, F: toggleFull, d: nextColor, D: nextColor,
    "+": () => pdf && setZoom(pdf.zoom + 0.25), "=": () => pdf && setZoom(pdf.zoom + 0.25), "-": () => pdf && setZoom(pdf.zoom - 0.25), 0: () => setZoom(1),
  }[e.key];
  if (!act || (e.key.startsWith("Arrow") && body.scrollWidth > body.clientWidth)) return; // zoomed in: the arrows pan
  e.preventDefault();
  act();
  if (e.key.startsWith("Arrow")) shell.classList.toggle("is-quiet", isFull() && body.scrollTop > 40);
});

$("#rd-close").addEventListener("click", () => reader.close());
reader.addEventListener("click", (e) => { if (e.target === reader) reader.close(); });
reader.addEventListener("close", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  reader.classList.remove("is-full");
  markFull();
  document.documentElement.classList.remove("is-reading");
  if (current) onMove(current, false);
  current = null;
});
