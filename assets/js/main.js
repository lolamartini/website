import { PAPERS } from "./papers.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

$("#year").textContent = new Date().getFullYear();

/* On phones the whole popup scrolls; on larger screens only its body does. */
const phone = matchMedia("(max-width: 600px)");
const scroller = () => (phone.matches ? $(".pd-shell") : $(".pd-body"));

/* ───────── Email (assembled here to keep it away from spam scrapers) ───────── */
const emailText = $("#email-text");
const email = `${emailText.dataset.u}@${emailText.dataset.d}`;
emailText.textContent = email;
$("#email-link").href = `mailto:${email}`;

/* ───────── Toast ───────── */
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

/* ───────── Papers grid ───────── */
const fmtDate = (iso) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const fmtMonth = (iso) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" });

const grid = $("#paper-grid");
grid.innerHTML = PAPERS.map(
  (p, i) => `
  <button class="paper glow-card reveal" style="--d:${(i % 2) * 0.08}s" data-slug="${p.slug}"
          aria-haspopup="dialog" aria-label="Open paper: ${p.title}">
    <div class="paper-top">
      <span class="paper-idx">No. ${String(PAPERS.length - i).padStart(2, "0")}</span>
      <span>${fmtMonth(p.date)} · ${p.pages} pages</span>
    </div>
    <h3>${p.title}</h3>
    <p class="sub">${p.subtitle}</p>
    <p class="teaser">${p.teaser}</p>
    <div class="tags">${p.tags
      .map((t) => `<span class="tag${t === "Lean 4" ? " lean" : ""}">${t === "Lean 4" ? "✓ Verified in Lean 4" : t}</span>`)
      .join("")}</div>
    <div class="paper-foot">
      <span class="open-hint">Abstract &amp; PDF <svg aria-hidden="true"><use href="#i-arrow"/></svg></span>
      <span class="doi">doi:${p.doi}</span>
    </div>
  </button>`
).join("");

grid.addEventListener("click", (e) => {
  const card = e.target.closest(".paper");
  if (card) openPaper(card.dataset.slug);
});

/* ───────── Reveal on scroll ───────── */
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("in");
        io.unobserve(en.target);
      }
    }),
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);
$$(".reveal").forEach((el, i) => {
  if (el.closest(".hero")) el.style.setProperty("--d", `${0.1 + i * 0.12}s`);
  io.observe(el);
});

/* ───────── Nav state ───────── */
const nav = $("#nav");
const navLinks = $$(".nav nav a");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 30);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const sectionIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === "#" + en.target.id));
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
["top", "polartrace", "papers", "elsewhere"].forEach((id) => sectionIO.observe(document.getElementById(id)));

/* ───────── Pointer glow on cards ───────── */
document.addEventListener(
  "pointermove",
  (e) => {
    const card = e.target.closest?.(".glow-card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  },
  { passive: true }
);

/* ───────── Polartrace slideshow ─────────
   Starts on the first screenshot and only plays while the section is on screen.
   Pauses on hover, when the tab is hidden, and for reduced-motion users. */
const shots = $("#shots");
const slides = $$(".shot", shots);
const dots = $$(".shot-bar .dot");
const media = $(".project-media");
const SLIDE_MS = 5600;
let shotIdx = 0, shotTimer = null, inView = false, hovering = false;

function showShot(i) {
  shotIdx = (i + slides.length) % slides.length;
  slides.forEach((f, j) => f.classList.toggle("is-active", j === shotIdx));
  dots.forEach((d, j) => d.setAttribute("aria-selected", String(j === shotIdx)));
  $("#shot-title").textContent = slides[shotIdx].dataset.title;
  $("#shot-desc").textContent = slides[shotIdx].dataset.desc;
  slides[(shotIdx + 1) % slides.length].querySelector("img").loading = "eager"; // fetch the next one ahead of time
  schedule();
}
const playing = () => inView && !hovering && !reduceMotion && !document.hidden;
function schedule() {
  clearTimeout(shotTimer);
  media.classList.toggle("is-playing", playing());
  const bar = dots[shotIdx].querySelector("span"); // restart the progress bar on the active dot
  bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
  if (playing()) shotTimer = setTimeout(() => showShot(shotIdx + 1), SLIDE_MS);
}
dots.forEach((d, i) => d.addEventListener("click", () => showShot(i)));
$("#shot-prev").addEventListener("click", () => showShot(shotIdx - 1));
$("#shot-next").addEventListener("click", () => showShot(shotIdx + 1));
media.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showShot(shotIdx - 1);
  if (e.key === "ArrowRight") showShot(shotIdx + 1);
});
document.addEventListener("visibilitychange", schedule);

let seen = false;
new IntersectionObserver(([en]) => {
  inView = en.isIntersecting;
  if (inView && !seen) { seen = true; showShot(0); } // first time on screen: begin at slide one
  else schedule();
}, { threshold: 0.55 }).observe(shots);

// Swipe on touch screens
let x0 = null;
shots.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; });
shots.addEventListener("pointerup", (e) => {
  if (x0 === null) return;
  const dx = e.clientX - x0; x0 = null;
  if (Math.abs(dx) > 40) showShot(shotIdx + (dx < 0 ? 1 : -1));
});

if (matchMedia("(hover: hover)").matches) {
  media.addEventListener("pointerenter", () => { hovering = true; schedule(); });
  media.addEventListener("pointerleave", () => { hovering = false; schedule(); });
  if (!reduceMotion) {
    shots.addEventListener("pointermove", (e) => {
      const r = shots.getBoundingClientRect();
      shots.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 6}deg`);
      shots.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 6}deg`);
    });
    shots.addEventListener("pointerleave", () => {
      shots.style.setProperty("--ry", "0deg");
      shots.style.setProperty("--rx", "0deg");
    });
  }
}

/* ───────── Hero light field: drifting polarization ellipses ───────── */
(function lightField() {
  const cv = $("#lightfield");
  const ctx = cv.getContext("2d");
  let w, h, dpr, beams, motes;
  const colors = ["255,214,228", "238,127,167", "191,174,255", "244,214,189"];

  function init() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = cv.clientWidth;
    h = cv.clientHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = w < 700 ? 4 : 7;
    beams = Array.from({ length: n }, (_, i) => ({
      x: w * (0.08 + 0.84 * ((i + 0.5) / n)) + (Math.random() - 0.5) * 60,
      y: h * (0.2 + Math.random() * 0.6),
      a: 40 + Math.random() * (w < 700 ? 50 : 90), // semi-major
      e: 0.15 + Math.random() * 0.8, // ellipticity
      rot: Math.random() * Math.PI,
      drot: (Math.random() - 0.5) * 0.0016,
      phase: Math.random() * Math.PI * 2,
      speed: 0.006 + Math.random() * 0.008,
      c: colors[i % colors.length],
      trail: [],
    }));
    motes = Array.from({ length: Math.round((w * h) / 16000) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.3 + 0.2, v: Math.random() * 0.15 + 0.03,
      t: Math.random() * 6.28,
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.v; m.t += 0.02;
      if (m.y < -5) { m.y = h + 5; m.x = Math.random() * w; }
      ctx.fillStyle = `rgba(255,220,235,${0.25 + 0.25 * Math.sin(m.t)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
    }
    for (const b of beams) {
      b.phase += b.speed;
      b.rot += b.drot;
      const cr = Math.cos(b.rot), sr = Math.sin(b.rot);
      const ex = b.a * Math.cos(b.phase), ey = b.a * b.e * Math.sin(b.phase);
      const px = b.x + ex * cr - ey * sr, py = b.y + ex * sr + ey * cr;

      // faint guide ellipse
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.strokeStyle = `rgba(${b.c},0.10)`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, b.a, b.a * b.e, 0, 0, 6.283); ctx.stroke();
      ctx.restore();

      // trail of the field vector's tip
      b.trail.push([px, py]);
      if (b.trail.length > 70) b.trail.shift();
      for (let i = 1; i < b.trail.length; i++) {
        const k = i / b.trail.length;
        ctx.strokeStyle = `rgba(${b.c},${k * 0.55})`;
        ctx.lineWidth = k * 2.2;
        ctx.beginPath(); ctx.moveTo(...b.trail[i - 1]); ctx.lineTo(...b.trail[i]); ctx.stroke();
      }
      // field vector + glowing tip
      ctx.strokeStyle = `rgba(${b.c},0.18)`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(px, py); ctx.stroke();
      const g = ctx.createRadialGradient(px, py, 0, px, py, 14);
      g.addColorStop(0, `rgba(${b.c},0.9)`); g.addColorStop(1, `rgba(${b.c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 14, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  let raf;
  init();
  if (reduceMotion) {
    for (let i = 0; i < 80; i++) beams.forEach((b) => { b.phase += b.speed * 4; });
    frame(); cancelAnimationFrame(raf);
  } else {
    // pause while off-screen to save battery
    new IntersectionObserver(([en]) => {
      cancelAnimationFrame(raf);
      if (en.isIntersecting) raf = requestAnimationFrame(frame);
    }).observe(cv);
  }
  let rt;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { init(); if (reduceMotion) { frame(); cancelAnimationFrame(raf); } }, 150);
  });
})();

/* ───────── Lazy loaders ───────── */
function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = Object.assign(document.createElement("script"), { src, onload: res, onerror: rej });
    document.head.append(s);
  });
}
let katexReady;
const ensureKatex = () =>
  (katexReady ??= loadScript("assets/vendor/katex/katex.min.js").then(() =>
    loadScript("assets/vendor/katex/auto-render.min.js")
  ));

let pdfjsReady;
const ensurePdfjs = () =>
  (pdfjsReady ??= import("../vendor/pdfjs/pdf.min.mjs").then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
    return lib;
  }));

/* ───────── Paper dialog ───────── */
const dlg = $("#paper-dialog");
const tabA = $("#tab-abstract"), tabP = $("#tab-pdf");
const paneA = $("#pane-abstract"), paneP = $("#pane-pdf");
const thumb = $(".seg-thumb");
let current = null;
let pdfState = null; // { slug, doc, scale }

function bibtex(p) {
  const key = "martinez2026" + p.slug.split("-")[0];
  return `@misc{${key},
  author    = {Martinez, Lola Rosa},
  title     = {${p.title}: ${p.subtitle.replace(/^and /, "")}},
  year      = {${p.date.slice(0, 4)}},
  publisher = {Zenodo},
  doi       = {${p.doi}},
  url       = {https://doi.org/${p.doi}}
}`;
}

function setTab(which) {
  const pdf = which === "pdf";
  tabA.setAttribute("aria-selected", String(!pdf));
  tabP.setAttribute("aria-selected", String(pdf));
  paneA.hidden = pdf;
  paneP.hidden = !pdf;
  const btn = pdf ? tabP : tabA;
  thumb.style.setProperty("--tw", btn.offsetWidth + "px");
  thumb.style.setProperty("--tx", btn.offsetLeft - 4 + "px");
  scroller().scrollTop = 0;
  if (pdf) renderPdf();
  if (current) history.replaceState(null, "", `#paper/${current.slug}${pdf ? "/pdf" : ""}`);
}
tabA.addEventListener("click", () => setTab("abstract"));
tabP.addEventListener("click", () => setTab("pdf"));
$(".seg").addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const next = tabA.getAttribute("aria-selected") === "true" ? tabP : tabA;
    next.focus(); next.click();
  }
});

async function openPaper(slug, tab = "abstract") {
  const p = PAPERS.find((x) => x.slug === slug);
  if (!p) return;
  current = p;
  $("#pd-meta").textContent = `${fmtDate(p.date)}${p.dateNote ? " · " + p.dateNote : ""} · ${p.pages} pages`;
  $("#pd-title").textContent = p.title;
  $("#pd-sub").textContent = p.subtitle;
  $("#pd-zenodo").href = `https://zenodo.org/records/${p.zenodo}`;
  $("#pd-download").href = p.pdf;
  $("#pd-download").setAttribute("download", p.pdf.split("/").pop());
  $("#pd-doi").innerHTML = `Lola Rosa Martinez (${p.date.slice(0, 4)}). <em>${p.title}: ${p.subtitle}</em>. Zenodo. <a href="https://doi.org/${p.doi}" target="_blank" rel="noopener">doi:${p.doi}</a>`;
  const abs = $("#pd-abstract");
  abs.innerHTML = p.abstract;
  ensureKatex().then(() =>
    window.renderMathInElement(abs, {
      delimiters: [
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
    })
  ).catch(() => {});

  if (!dlg.open) {
    dlg.showModal();
    document.documentElement.style.overflow = "hidden";
  }
  requestAnimationFrame(() => setTab(tab));
}

function closePaper() {
  if (!dlg.open) return;
  const done = () => {
    dlg.classList.remove("closing");
    dlg.close();
  };
  if (reduceMotion) done();
  else {
    dlg.classList.add("closing");
    setTimeout(done, 200);
  }
}
dlg.addEventListener("close", () => {
  document.documentElement.style.overflow = "";
  current = null;
  history.replaceState(null, "", location.pathname + location.search + "#papers");
});
dlg.addEventListener("cancel", (e) => { e.preventDefault(); closePaper(); });
dlg.addEventListener("click", (e) => { if (e.target === dlg) closePaper(); });
$("#pd-close").addEventListener("click", closePaper);

/* Previous / next paper, from the buttons or the arrow keys */
function stepPaper(dir) {
  if (!current) return;
  const i = PAPERS.findIndex((p) => p.slug === current.slug);
  const next = PAPERS[(i + dir + PAPERS.length) % PAPERS.length];
  const onPdf = tabP.getAttribute("aria-selected") === "true";
  openPaper(next.slug, onPdf ? "pdf" : "abstract");
}
$("#pd-prev").addEventListener("click", () => stepPaper(-1));
$("#pd-next").addEventListener("click", () => stepPaper(1));
dlg.addEventListener("keydown", (e) => {
  if (e.target.closest(".seg")) return; // arrows switch tabs there
  if (e.key === "ArrowLeft") stepPaper(-1);
  if (e.key === "ArrowRight") stepPaper(1);
});

$("#email-copy").addEventListener("click", async () => {
  if (await copy(email)) toast("Email address copied ✿");
});

$("#pd-cite").addEventListener("click", async () => {
  if (current && (await copy(bibtex(current)))) toast("BibTeX copied to clipboard ✿");
});
$("#pd-share").addEventListener("click", async () => {
  if (!current) return;
  const url = `${location.origin}${location.pathname}#paper/${current.slug}`;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    navigator.share({ title: current.title, url }).catch(() => {});
  } else if (await copy(url)) toast("Link copied ✿");
});

/* ───────── PDF viewer (PDF.js) ───────── */
const pages = $("#pdf-pages");
const status = $("#pdf-status");
const zoomLabel = $("#zoom-label");

async function renderPdf(force = false) {
  if (!current) return;
  if (!force && pdfState && pdfState.slug === current.slug) return;
  const slug = current.slug;
  pages.innerHTML = "";
  status.textContent = "Loading PDF…";
  try {
    const lib = await ensurePdfjs();
    let doc = pdfState?.slug === slug ? pdfState.doc : await lib.getDocument(current.pdf).promise;
    if (current?.slug !== slug) return;
    const zoom = pdfState?.slug === slug ? pdfState.zoom : 1;
    pdfState = { slug, doc, zoom };
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    status.textContent = `${doc.numPages} pages`;

    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const avail = Math.min(pages.clientWidth || 800, 820);
    const cssW = avail * zoom;
    const cssScale = cssW / base.width;

    const pageObs = new IntersectionObserver(
      (entries) =>
        entries.forEach(async (en) => {
          if (!en.isIntersecting) return;
          pageObs.unobserve(en.target);
          const n = +en.target.dataset.n;
          const page = await doc.getPage(n);
          const dpr = Math.min(devicePixelRatio || 1, 2.5);
          const vp = page.getViewport({ scale: cssScale * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          en.target.append(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        }),
      { root: scroller(), rootMargin: "800px 0px" }
    );

    for (let n = 1; n <= doc.numPages; n++) {
      const d = document.createElement("div");
      d.className = "pdf-page";
      d.dataset.n = n;
      d.style.width = cssW + "px";
      d.style.height = (cssW * base.height) / base.width + "px";
      pages.append(d);
      pageObs.observe(d);
    }
  } catch (err) {
    console.error(err);
    status.textContent = "";
    pages.innerHTML = `<div class="pdf-fallback"><p>The PDF couldn’t be shown here.</p>
      <p><a class="btn btn-primary" href="${current.pdf}" target="_blank" rel="noopener">Open the PDF</a></p></div>`;
  }
}

function setZoom(delta) {
  if (!pdfState) return;
  pdfState.zoom = Math.min(2.5, Math.max(0.5, Math.round((pdfState.zoom + delta) * 100) / 100));
  renderPdf(true);
}
$("#zoom-in").addEventListener("click", () => setZoom(0.25));
$("#zoom-out").addEventListener("click", () => setZoom(-0.25));

/* ───────── Deep links: #paper/<slug>[/pdf] ───────── */
function route() {
  const m = location.hash.match(/^#paper\/([\w-]+)(\/pdf)?$/);
  if (m) openPaper(m[1], m[2] ? "pdf" : "abstract");
}
addEventListener("hashchange", route);
route();
