import { initBench } from "./sphere.js";
import { openReader, reader } from "./reader.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");
$("#year").textContent = new Date().getFullYear();
initBench();

/* ───────── Email (assembled here to keep it away from spam scrapers) ───────── */
import { bugReport } from "./bug.js";
const emailText = $("#email-text");
const email = `${emailText.dataset.u}@${emailText.dataset.d}`;
emailText.textContent = email;
$("#email-link").href = `mailto:${email}`;
for (const a of document.querySelectorAll("[data-bug]")) a.href = bugReport();
$("#email-copy").hidden = false;
$("#email-copy").addEventListener("click", async () => {
  if (await copy(email)) toast("Address copied ✿");
});

/* ───────── The two flowers at the end of the page: a click makes them grow and spin, just for fun ─────────
   A click during a spin adds a turn and a little size. With motion off they only grow. */
for (const b of $$(".bloom")) {
  const svg = $("svg", b);
  let spin, clicks = 0;
  b.addEventListener("click", () => {
    const calm = still || document.documentElement.dataset.motion === "off";
    const busy = spin?.playState === "running", now = getComputedStyle(svg);
    const from = busy ? parseFloat(now.rotate) || 0 : 0, size = busy ? parseFloat(now.scale) || 1 : 1;
    clicks = busy ? Math.min(clicks + 1, 6) : 1;
    const to = calm ? from : (Math.ceil(from / 360) + clicks) * 360; // whole turns, so it lands as it began
    spin?.cancel();
    spin = svg.animate([
      { rotate: `${from}deg`, scale: size, easing: "cubic-bezier(.35, 0, .6, 1)" },
      { rotate: `${from + (to - from) * .5}deg`, scale: 1.4 + .15 * clicks, offset: .4, easing: "cubic-bezier(.3, .4, .2, 1)" },
      { rotate: `${to}deg`, scale: 1 },
    ], calm ? 700 : 1500 + 200 * clicks);
  });
}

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
function sectionHere() {
  const line = innerHeight * 0.4;
  let here = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top <= line) here = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) here = sections.at(-1);
  return here;
}
function markSection() {
  const here = sectionHere();
  for (const a of sectionLinks) {
    const on = a.getAttribute("href") === "#" + here.id;
    if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  }
  $("#top-bar").classList.toggle("is-scrolled", scrollY > 8);
}
addEventListener("scroll", markSection, { passive: true });
addEventListener("resize", markSection);
markSection();

/* The address follows the reader: once the page comes to rest it names the section on screen. Before, it kept the last
   link clicked, so a refresh at "#software" could land among the papers, where the reader had scrolled to since. */
const named = () => { // the section the address is in: its own, or the one around a paper or a part of a section
  const id = decodeURIComponent(location.hash.slice(1));
  return id ? document.getElementById(id)?.closest("[data-rail]") ?? null : sections[0];
};
function nameSection() {
  if (location.hash.startsWith("#play/") || $("dialog[open]")) return;
  const here = sectionHere();
  if (here !== named()) history.replaceState(history.state, "", here === sections[0] ? location.pathname + location.search : "#" + here.id);
}
let resting;
function followAddress() {
  // after a refresh the browser goes back to the old height, but opened abstracts have closed: make sure it is the same section
  const at = named();
  if (performance.getEntriesByType("navigation")[0]?.type === "reload" && location.hash && at && at !== sectionHere()) at.scrollIntoView({ behavior: "instant" });
  addEventListener("scroll", () => { clearTimeout(resting); resting = setTimeout(nameSection, 200); }, { passive: true });
}
if (document.readyState === "complete") setTimeout(followAddress, 60); else addEventListener("load", () => setTimeout(followAddress, 60));

/* ───────── Polartrace screenshots ─────────
   Plays only while on screen; stops for good once someone picks a screenshot themselves. */
const show = $("#polartrace");
const tabs = $$("#pt-tabs [role=tab]");
const shots = $$("#shots img");
const SLIDE_MS = 6000;
const viewer = $("#viewer"), frame = $("#vw-shell"); // a dialog itself may not go full screen, what is in it may
let shotIdx = 0, shotTimer = 0, inView = false, hovering = false, auto = true;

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
  if (viewer.open) fillViewer();
  schedule();
}
function schedule() {
  clearTimeout(shotTimer);
  const playing = auto && document.documentElement.dataset.motion === "on" && inView && !hovering && !viewer.open && !document.hidden;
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
document.addEventListener("motionchange", schedule);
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

stage.addEventListener("click", () => openViewer({
  at: () => shotIdx, go: (i) => showShot(i, true), closed: schedule,
  picture: () => ({ src: shots[shotIdx].src, alt: shots[shotIdx].alt, text: tabs[shotIdx].dataset.desc }),
}));

/* ───────── Pictures of the smaller projects ───────── */
for (const box of $$(".gallery")) {
  const pics = JSON.parse(box.dataset.pics), img = box.querySelector("img"), count = box.querySelector(".gallery-nav span");
  const file = (i, size = "") => `assets/img/software/${pics[i][0]}${size}.webp`;
  let idx = 0;
  const go = (i) => {
    idx = (i + pics.length) % pics.length;
    Object.assign(img, { src: file(idx), alt: pics[idx][1] });
    count.textContent = `${idx + 1} of ${pics.length}`;
    new Image().src = file((idx + 1) % pics.length); // fetch the next one ahead of time
    if (viewer.open) fillViewer();
  };
  for (const b of box.querySelectorAll("[data-step]")) b.addEventListener("click", () => go(idx + Number(b.dataset.step)));
  let x = null, swiped = false;
  const open = box.querySelector(".gallery-open");
  open.addEventListener("pointerdown", (e) => { x = e.pointerType === "mouse" ? null : e.clientX; swiped = false; });
  open.addEventListener("pointerup", (e) => {
    const dx = x === null ? 0 : e.clientX - x; x = null;
    if (Math.abs(dx) > 40) { swiped = true; go(idx + (dx < 0 ? 1 : -1)); }
  });
  open.addEventListener("pointercancel", () => { x = null; });
  open.addEventListener("click", () => {
    if (swiped) { swiped = false; return; }
    openViewer({ at: () => idx, go, picture: () => ({ src: file(idx, "-full"), alt: pics[idx][1], text: pics[idx][2] }) });
  });
}

/* ───────── A picture as large as the screen ─────────
   Shared by the Polartrace screenshots and the galleries. A click in the middle or the magnifier zooms in; then drag or scroll. */
let shown = null; // whose pictures these are
const pan = $("#vw-pan"), vwImg = $("#vw-img"), zoomBtn = $("#vw-zoom");
function fillViewer() {
  const { src, alt, text } = shown.picture();
  zoom(false);
  Object.assign(vwImg, { src, alt });
  $("#vw-cap").textContent = text;
}
function openViewer(from) {
  shown = from;
  viewer.showModal();
  fillViewer();
  schedule();
  document.documentElement.classList.add("is-reading");
  frame.requestFullscreen?.().catch(() => {}); // where it is refused, the viewer still fills the window
}
function zoom(on, x, y) {
  const r = vwImg.getBoundingClientRect(); // the point under the pointer stays where it is
  x ??= r.left + r.width / 2; y ??= r.top + r.height / 2;
  const u = (x - r.left) / r.width, v = (y - r.top) / r.height;
  pan.classList.toggle("is-zoomed", on);
  vwImg.style.width = on ? `${Math.round(Math.max(r.width * 2, Math.min(vwImg.naturalWidth, r.width * 3)))}px` : "";
  if (on) { const n = vwImg.getBoundingClientRect(); pan.scrollBy(n.left + u * n.width - x, n.top + v * n.height - y); }
  zoomBtn.setAttribute("aria-pressed", String(on));
  zoomBtn.title = on ? "Zoom out" : "Zoom in";
  zoomBtn.setAttribute("aria-label", zoomBtn.title);
}
const zoomed = () => pan.classList.contains("is-zoomed");
const step = (d) => shown.go(shown.at() + d);
$("#vw-prev").addEventListener("click", () => step(-1));
$("#vw-next").addEventListener("click", () => step(1));
$("#vw-close").addEventListener("click", () => viewer.close());
zoomBtn.addEventListener("click", () => zoom(!zoomed()));
viewer.addEventListener("keydown", (e) => {
  if (e.key === "+" || e.key === "=") return zoom(true);
  if (e.key === "-") return zoom(false);
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d && !zoomed()) { e.preventDefault(); step(d); }
  else if (zoomed() && e.key.startsWith("Arrow")) { e.preventDefault(); pan.scrollBy({ left: (d ?? 0) * 120, top: { ArrowDown: 120, ArrowUp: -120 }[e.key] ?? 0 }); }
});
/* the left and right fifth of the screen turn to the picture before and after; the middle zooms */
const edge = (x) => x < innerWidth / 5 ? -1 : x > innerWidth * 4 / 5 ? 1 : 0;
pan.addEventListener("pointermove", (e) => { pan.dataset.edge = zoomed() ? 0 : edge(e.clientX); });
let grab = null; // where a press began
pan.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, left: pan.scrollLeft, top: pan.scrollTop, moved: false, mouse: e.pointerType === "mouse" }; });
pan.addEventListener("pointermove", (e) => {
  if (!grab) return;
  if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 6) grab.moved = true;
  if (grab.mouse && e.buttons && zoomed()) pan.scrollTo(grab.left + grab.x - e.clientX, grab.top + grab.y - e.clientY); // fingers scroll by themselves
});
pan.addEventListener("pointerup", (e) => {
  const dx = grab && !grab.mouse ? e.clientX - grab.x : 0;
  if (Math.abs(dx) > 40 && !zoomed() && !(visualViewport?.scale > 1)) step(dx < 0 ? 1 : -1);
});
pan.addEventListener("click", (e) => {
  const moved = grab?.moved; grab = null;
  if (moved) return;
  const side = zoomed() ? 0 : edge(e.clientX);
  if (side) step(side);
  else if (e.target === vwImg) zoom(!zoomed(), e.clientX, e.clientY); else viewer.close();
});
let wasFull = false;
document.addEventListener("fullscreenchange", () => { // leaving full screen with Esc closes it as well
  if (document.fullscreenElement === frame) wasFull = true;
  else if (wasFull) { wasFull = false; if (viewer.open) viewer.close(); }
});
viewer.addEventListener("close", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  document.documentElement.classList.remove("is-reading");
  shown.closed?.();
});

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
    readPaper(p);
  });
  $("details", p).addEventListener("toggle", (e) => {
    if (e.target.open && !reader.open) history.replaceState(null, "", `#paper/${p.dataset.slug}`);
  });
}

/* ───────── The PDF reader (reader.js), stepping through the papers on show ───────── */
const forReader = (p) => ({ slug: p.dataset.slug, title: $("h3", p).textContent, pdf: p.dataset.pdf });
function readPaper(p) {
  openReader(forReader(p), {
    among: papers.filter((x) => !x.hidden).map(forReader),
    moved: (paper, open) => history.replaceState(null, "", `#paper/${paper.slug}${open ? "/pdf" : ""}`),
  });
}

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
    readPaper(p);
  }
}
addEventListener("hashchange", route);
route();
// from here on, jumps glide (see style.css); the one that opened the page is over by now
const settle = () => setTimeout(() => document.documentElement.classList.add("is-settled"), 100);
if (document.readyState === "complete") settle(); else addEventListener("load", settle);
