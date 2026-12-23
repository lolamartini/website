import { initBench } from "./sphere.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Where the PDFs and the PDF reader's code live. The page itself, unless a preview says otherwise. */
const ASSETS = $('meta[name="asset-base"]')?.content || document.baseURI;
const asset = (path) => new URL(path, ASSETS).href;

document.documentElement.classList.add("js");
$("#year").textContent = new Date().getFullYear();
initBench();

/* ───────── Email (assembled here to keep it away from spam scrapers) ───────── */
const emailText = $("#email-text");
const email = `${emailText.dataset.u}@${emailText.dataset.d}`;
emailText.textContent = email;
$("#email-link").href = `mailto:${email}`;
$("#email-copy").hidden = false;
$("#email-copy").addEventListener("click", async () => {
  if (await copy(email)) toast("Address copied ✿");
});

/* ───────── Toast and clipboard ───────── */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/* ───────── Where you are on the page ─────────
   Every section with data-rail="Name" gets a line in the side rail, in page order.
   The same check marks the current link in the top bar and the phone tab bar. */
const sections = $$("[data-rail]");
$("#rail").innerHTML = sections
  .map((s) => `<a href="#${s.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#petal"/></svg><span>${s.dataset.rail}</span></a>`)
  .join("");
const sectionLinks = $$(".top-nav a, .tabbar a, .rail a");
function markSection() {
  const line = innerHeight * 0.4;
  let here = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top <= line) here = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) here = sections.at(-1);
  for (const a of sectionLinks) {
    const on = a.getAttribute("href") === "#" + here.id;
    if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  }
  $("#top-bar").classList.toggle("is-scrolled", scrollY > 8);
}
addEventListener("scroll", markSection, { passive: true });
addEventListener("resize", markSection);
markSection();

/* ───────── Polartrace screenshots ─────────
   Plays only while on screen; stops for good once someone picks a screenshot themselves. */
const show = $("#pt-show");
const tabs = $$("#pt-tabs [role=tab]");
const shots = $$("#shots img");
const SLIDE_MS = 6000;
let shotIdx = 0, shotTimer = 0, inView = false, hovering = false, auto = !still;

function showShot(i, byUser = false) {
  shotIdx = (i + shots.length) % shots.length;
  if (byUser) auto = false;
  shots.forEach((img, j) => img.classList.toggle("is-active", j === shotIdx));
  tabs.forEach((t, j) => {
    t.setAttribute("aria-selected", String(j === shotIdx));
    t.tabIndex = j === shotIdx ? 0 : -1;
  });
  $("#pt-cap").textContent = tabs[shotIdx].dataset.desc;
  shots[(shotIdx + 1) % shots.length].loading = "eager"; // fetch the next one ahead of time
  const strip = $("#pt-tabs"), tab = tabs[shotIdx];
  if (strip.scrollWidth > strip.clientWidth) // phones: keep the chosen name in view
    strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  schedule();
}
function schedule() {
  clearTimeout(shotTimer);
  const playing = auto && inView && !hovering && !document.hidden;
  show.classList.toggle("is-playing", playing);
  if (playing) shotTimer = setTimeout(() => showShot(shotIdx + 1), SLIDE_MS);
}
tabs.forEach((t, i) => t.addEventListener("click", () => showShot(i, true)));
$("#pt-tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  showShot(shotIdx + step, true);
  tabs[shotIdx].focus();
});
document.addEventListener("visibilitychange", schedule);
new IntersectionObserver(([en]) => { inView = en.isIntersecting; schedule(); }, { threshold: 0.5 }).observe($("#shots"));
if (matchMedia("(hover: hover)").matches) {
  show.addEventListener("pointerenter", () => { hovering = true; schedule(); });
  show.addEventListener("pointerleave", () => { hovering = false; schedule(); });
}
// swipe on touch screens
let swipe = null;
const stage = $("#shots");
stage.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") swipe = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  if (swipe === null) return;
  const dx = e.clientX - swipe; swipe = null;
  if (Math.abs(dx) > 40) showShot(shotIdx + (dx < 0 ? 1 : -1), true);
});
stage.addEventListener("pointercancel", () => { swipe = null; });

/* ───────── Papers ───────── */
const papers = $$(".paper");
const bySlug = (slug) => papers.find((p) => p.dataset.slug === slug);

// filter by field (the buttons exist only when there is more than one field)
const filters = $$("#paper-filter button");
filters.forEach((b) =>
  b.addEventListener("click", () => {
    const field = b.dataset.field;
    filters.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    papers.forEach((p) => { p.hidden = field !== "all" && p.dataset.field !== field; });
  })
);

for (const p of papers) {
  const cite = $("[data-cite]", p);
  cite.hidden = false;
  cite.addEventListener("click", async () => {
    if (await copy($(".bibtex", p).textContent.trim())) toast("BibTeX copied ✿");
  });
  $("[data-read]", p).addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open the file in a new tab
    e.preventDefault();
    openReader(p.dataset.slug);
  });
  $("details", p).addEventListener("toggle", (e) => {
    if (e.target.open && !reader.open) history.replaceState(null, "", `#paper/${p.dataset.slug}`);
  });
}

/* ───────── PDF reader (PDF.js, fetched only when first opened) ───────── */
const reader = $("#reader");
const pages = $("#pdf-pages");
const body = $("#rd-body");
let current = null;   // the paper's <article>
let pdf = null;       // { slug, doc, zoom }
let pdfjs;
const ensurePdfjs = () =>
  (pdfjs ??= import(asset("assets/vendor/pdfjs/pdf.min.mjs")).then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = asset("assets/vendor/pdfjs/pdf.worker.min.mjs");
    return lib;
  }));

function openReader(slug) {
  const p = bySlug(slug);
  if (!p) return;
  current = p;
  $("#rd-title").textContent = $("h3", p).textContent;
  $("#rd-download").href = asset(p.dataset.pdf);
  $("#rd-download").setAttribute("download", p.dataset.pdf.split("/").pop());
  if (!reader.open) {
    reader.showModal();
    document.documentElement.classList.add("is-reading");
  }
  history.replaceState(null, "", `#paper/${slug}/pdf`);
  body.scrollTop = 0;
  renderPdf();
}

async function renderPdf(force = false) {
  if (!current) return;
  const slug = current.dataset.slug, url = asset(current.dataset.pdf);
  if (!force && pdf?.slug === slug && pages.childElementCount) return;
  const status = $("#rd-status");
  pages.innerHTML = "";
  status.textContent = "Loading the PDF…";
  try {
    const lib = await ensurePdfjs();
    const doc = pdf?.slug === slug ? pdf.doc : await lib.getDocument(url).promise;
    if (current?.dataset.slug !== slug) return;
    const zoom = pdf?.slug === slug ? pdf.zoom : 1;
    pdf = { slug, doc, zoom };
    $("#zoom-label").textContent = Math.round(zoom * 100) + "%";
    status.textContent = `${doc.numPages} pages`;

    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const cssW = Math.min(body.clientWidth - 2 * parseFloat(getComputedStyle(body).paddingLeft), 860) * zoom;
    const cssScale = cssW / base.width;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach(async (en) => {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          const page = await doc.getPage(+en.target.dataset.n);
          const dpr = Math.min(devicePixelRatio || 1, 2.5);
          const vp = page.getViewport({ scale: cssScale * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          en.target.append(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        }),
      { root: body, rootMargin: "900px 0px" }
    );
    for (let n = 1; n <= doc.numPages; n++) {
      const d = document.createElement("div");
      d.className = "pdf-page";
      d.dataset.n = n;
      d.style.width = cssW + "px";
      d.style.height = (cssW * base.height) / base.width + "px";
      pages.append(d);
      io.observe(d);
    }
  } catch (err) {
    console.error(err);
    status.textContent = "";
    pages.innerHTML = `<div class="pdf-fallback"><p>The reader could not load this PDF. It still opens in your browser’s own viewer.</p>
      <p><a class="btn" href="${url}" target="_blank" rel="noopener">Open the PDF</a></p></div>`;
  }
}

function setZoom(delta) {
  if (!pdf) return;
  pdf.zoom = Math.min(2.5, Math.max(0.5, Math.round((pdf.zoom + delta) * 100) / 100));
  renderPdf(true);
}
$("#zoom-in").addEventListener("click", () => setZoom(0.25));
$("#zoom-out").addEventListener("click", () => setZoom(-0.25));

function stepPaper(dir) {
  if (!current) return;
  const list = papers.filter((p) => !p.hidden);
  const i = Math.max(0, list.indexOf(current));
  openReader(list[(i + dir + list.length) % list.length].dataset.slug);
}
$("#rd-prev").addEventListener("click", () => stepPaper(-1));
$("#rd-next").addEventListener("click", () => stepPaper(1));
reader.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") stepPaper(-1);
  if (e.key === "ArrowRight") stepPaper(1);
});

$("#rd-close").addEventListener("click", () => reader.close());
reader.addEventListener("click", (e) => { if (e.target === reader) reader.close(); });
reader.addEventListener("close", () => {
  document.documentElement.classList.remove("is-reading");
  if (current) history.replaceState(null, "", `#paper/${current.dataset.slug}`);
  current = null;
});

/* ───────── Links straight to a paper: #paper/<slug> and #paper/<slug>/pdf ───────── */
function route() {
  const m = decodeURIComponent(location.hash).match(/^#paper\/([\w-]+)(\/pdf)?$/);
  if (!m) return;
  const p = bySlug(m[1]);
  if (!p) return;
  p.hidden = false;
  $("details", p).open = true;
  if (m[2]) {
    p.scrollIntoView();
    openReader(m[1]);
  }
}
addEventListener("hashchange", route);
route();
