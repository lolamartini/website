#!/usr/bin/env node
/*
 * Puts the newest versions of Lola's browser apps into play/, where the home page opens them.
 *   node tools/update-play.mjs             all of them
 *   node tools/update-play.mjs swoopera     only that one
 * GitHub runs this by itself every few hours (.github/workflows/update-play.yml), so there is normally no need to.
 * Never edit play/ by hand: this replaces it.
 * Polartrace comes from its own site, where it is already built and checked; the others from their repositories.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/* formerly: the name the app had: play/<old name>/ leads to the new address.
   from: the folder or single HTML file to serve. url: take a finished page from there instead, with the files it loads.
   icon: the app's icon in its repository. skip: files the app does not need. */
const APPS = {
  polartrace: {
    repo: "polartrace", url: "https://polartrace.studio/app.html", icon: "site/favicon.svg",
    files: ["data/riidb-index.bin", "data/riidb-num.bin", "data/conformance_cases.json"], later: "data/", // its material database and stored test cases
    canonical: "https://polartrace.studio/app.html", // its own site is the original
    about: "Polartrace: polarization ray tracing and lens design in your browser. Free and open source.",
  },
  "polartrace-physics": { // the live demos at the top of Polartrace's own site, shown in the Polartrace section
    repo: "polartrace", url: "https://polartrace.studio/", icon: "site/favicon.svg", change: demosOnly,
    canonical: "https://polartrace.studio/",
    about: "Twelve live optics demos: polarization, Fresnel reflection, coatings, diffraction, crystals, gratings, and stray light. From Polartrace, free and open source.",
  },
  soldiva: {
    repo: "soldiva", from: "web", icon: "web/soldiva.svg", formerly: "Solderbird", skip: /^(js\/)?tests|^(build|sweep)\.html$|\.ico$/,
    // the words of its README's safety note; keep them in step with it
    warning: {
      title: "Please be careful with this one",
      text: "Soldiva is an early experiment. No hardware designed with it has been built and tested yet. Its simulations can be wrong, and passing every check does not make a design safe.",
      points: ["Anything you make with it could overheat, catch fire, crash, or hurt someone.", "Have a qualified electronics engineer check a design before you order it.", "Lithium batteries can catch fire. Use protected cells and the right charger.", "Never use a design from here for mains voltage or medical equipment, or where a fault could injure someone."],
      more: ["All the safety notes", "https://github.com/lolamartini/soldiva#readme"],
    },
    about: "Soldiva: an electronics workbench in your browser, from the first circuit to factory files. Free, open source, and experimental.",
  },
  swoopera: {
    repo: "swoopera", formerly: "Skycrew", from: "web", icon: "web/logo.svg", skip: /^tests/,
    later: "vendor/onnx/", // 28 MB, only for "Place from a video": not fetched ahead
    about: "Swoopera: plan drone camera moves for a film in your browser, see what the drone will see, and export a flight plan. Free, open source, and experimental.",
  },
  phantascope: {
    repo: "phantascope", from: "dist/Phantascope.html", icon: "logo/app-icon.svg",
    about: "Phantascope: a sound studio in a single web page. Make sounds from mathematics, hide pictures in them, write and record music. Free, open source, and experimental.",
  },
};

/* The card shown when someone shares a link to the app: its picture is assets/img/cards/<name>.jpg, made from tools/banner.html. */
function card(slug, app) {
  if (!existsSync(join(ROOT, "assets/img/cards", `${slug}.jpg`))) return "";
  const [name, text] = app.about.split(/: (.*)/s), line = text[0].toUpperCase() + text.slice(1);
  return `
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lola Rosa Martinez">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${line}">
<meta property="og:url" content="https://lola.art/play/${slug}/">
<meta property="og:image" content="https://lola.art/assets/img/cards/${slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${name}, open in the browser">
<meta name="twitter:card" content="summary_large_image">`;
}

/* Keeps only the demos of Polartrace's front page, in this site's typefaces and colors. The other sections stay in the
   page, hidden and without their pictures, because its script expects them. */
function demosOnly(html) {
  const must = (a, b) => { if (!html.match(a)) throw new Error(`polartrace-physics: Polartrace's front page changed, no ${a} in it: fix demosOnly in this file.`); html = html.replace(a, b); };
  must(/<div class="car" id="demos"/, "$&"); must(/id="track"/, "$&"); must(/data-open=/, "$&");
  must(/<title>[^<]*<\/title>/, "<title>Play with the physics · Polartrace</title>");
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "").replace(/<link rel="(?:icon|canonical|preload)"[^>]*>/g, "")
    .replace(/<meta (?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/g, "").replace(/<canvas id="bgfx"[^>]*><\/canvas>/, "")
    .replace(/<(img|video|source)\b[^>]*>/g, (t) => t.replace(/\s(?:src|srcset|poster|autoplay|preload)(?:="[^"]*")?(?=[\s>])/g, ""))
    .replace(/@font-face\s*\{[^}]*\}/g, "")
    .replace(/<style>[\s\S]*?<\/style>/g, (css) => { // its lime and blues become rose and wine; the drawings keep their colors
      for (const [a, b] of [["#bfd247", "#ff9dbd"], ["191,210,71", "255,157,189"], ["#0a0f16", "#120a12"], ["#151d29", "#33172a"], ["#0f151e", "#1f0f1b"], ["#0d131b", "#1a0c17"], ["#0e141d", "#1a0c17"], ["#3a4656", "#6a4560"], ["#4b5b70", "#8a5a78"], ["#2a3442", "#4d2b42"], ["#b8c3d2", "#dcc6d3"], ["#c3cdda", "#dcc6d3"], ["17, 23, 32, .82", "31, 15, 27, .9"], ["15,21,30", "31,15,27"]]) css = css.replaceAll(a, b);
      return css;
    });
  must(/'app\.html'/, "$&"); html = html.replaceAll("'app.html'", "'../polartrace/'"); // what its script fetches ahead
  must("</head>", `<style>/* added by lola.art */
${["Plex", "Plex Mono"].map((f) => `@font-face { font-family: "${f}"; src: url(../../assets/fonts/instrument-sans-latin-wght-normal.woff2) format("woff2"); font-weight: 400 700; font-display: swap; }`).join("\n")}
@font-face { font-family: "Fraunces"; src: url(../../assets/fonts/fraunces-latin-full-normal.woff2) format("woff2"); font-weight: 100 900; font-display: swap; }
:root { --ink: #fbeaf2; --ink2: #dcc6d3; --mute: #b795a9; --paper: #1a0c17; --bench: #1a0c17; --card: #1f0f1b; --line: #46263b; --dark: #1a0c17; --dark2: #1f0f1b; --dline: #46263b; --dink: #fbeaf2; --dmute: #b795a9; --blue: #ff9dbd; --blue2: #ffb3cb; --iri: linear-gradient(90deg, #ff8fb4, #c3a2ff); }
html, body { background: var(--paper); overflow-x: hidden; }
body > *:not(main, script, style, .px), main > *:not(.hero), .htop, .rail, .prog, .cbar .kicker, .cbar .sp { display: none !important; }
.hero, .hero .car { display: block; height: auto; min-height: 0; max-height: none; padding: 0; background: none; }
.hero .cbar { max-width: none; margin: 0; padding: 10px 14px 8px 18px; gap: 10px; flex-wrap: nowrap; }
.hero .cbar .dots { order: 0; flex: 1; width: auto; min-width: 0; gap: 2px; }
.dots button, .dots.snug button, .dots button:not([aria-current="true"]), .car.full .dots button:not([aria-current="true"]) { min-height: 34px; padding: 6px 10px; font-size: 14px; }
.dots button span, .dots button:not([aria-current="true"]) span, .dots.tight button:not([aria-current="true"]) span, .car.full .dots button:not([aria-current="true"]) span { display: inline; }
.dots button::before { display: none; }
.dots button[aria-current="true"] { box-shadow: inset 0 0 0 1px #6a4560; }
.seg { background: #150a13; } .swb { border-color: #6a4560; color: #ffc4d7; } .swb[aria-pressed="true"] { color: #2a0f1f; }
.seg button[aria-pressed="true"] { background: #4a2140; color: var(--dink); }
.arr { width: 44px; height: 44px; }
.track { padding: 0; gap: 0; }
.slide { flex: 0 0 100%; border-width: 1px 0 0; border-radius: 0; box-shadow: none; transform: none; opacity: 1; }
.slide h3, .pxh h2 { font-family: "Fraunces", Georgia, serif; font-weight: 400; letter-spacing: -.01em; font-stretch: 100%; } .slide h3 { font-size: 25px; margin: 0; }
.slide .side > p { display: block; font-size: 15px; }
.slide .side > * { flex-shrink: 0; }
.car:not(.full) .slide .side { overscroll-behavior: auto; } /* the wheel goes on to the page around the demos */
@media (min-width: 981px) { .car:not(.full) .track { flex: none; min-height: 0; } .car:not(.full) .viz { min-height: 460px; } }
@media (max-width: 700px) {
  .hero .cbar { padding: 6px 8px 6px 12px; }
  .hero .cbar .dots { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
  .dots button, .dots.snug button, .dots button:not([aria-current="true"]) { min-height: 44px; flex: none; }
  .hero .cbar .arr { display: none; }
  .slide .ctl .seg button, .slide .swb, .slide .live { min-height: 40px; }
}
html.no-full .fs { display: none !important; }
</style>
<script>/* added by lola.art: the pause button of the page around it, its size, and "open in the workbench" */
(() => {
  const root = document.documentElement, inside = parent !== self, tell = (m) => parent.postMessage(m, "*");
  if (!document.fullscreenEnabled) root.classList.add("no-full");
  // while motion is off, the one demo that moves by itself waits, unless its own Sweep button is on
  const frame = self.requestAnimationFrame.bind(self);
  let still = false, held = null;
  const go = () => { if (held) { const f = held; held = null; frame(f); } };
  self.requestAnimationFrame = (f) => {
    if (still && f.name === "tick" && document.getElementById("sw")?.getAttribute("aria-pressed") !== "true") { held = f; return 1; }
    return frame(f);
  };
  for (const t of ["input", "click"]) document.addEventListener(t, () => setTimeout(go));
  addEventListener("message", (e) => { if (inside && e.source === parent && e.data?.lola === "motion") { still = !e.data.on; if (!still) go(); } });
  addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-open]"); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const q = [["example", b.dataset.open], ["tab", b.dataset.tab], ["view", b.dataset.view]].filter(([, v]) => v).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
    if (document.fullscreenElement) document.exitFullscreen();
    if (inside) tell({ lola: "open", at: q }); else location.href = "../polartrace/#" + q;
  }, true);
  addEventListener("DOMContentLoaded", () => {
    const car = document.getElementById("demos"), dots = car.querySelector(".dots");
    if (inside) new ResizeObserver(() => { if (!car.classList.contains("full")) tell({ lola: "height", px: Math.ceil(car.getBoundingClientRect().height) }); }).observe(car);
    new MutationObserver(() => { const b = dots.querySelector('[aria-current="true"]'); if (b) dots.scrollTo({ left: b.offsetLeft - dots.offsetLeft - 60 }); }).observe(dots, { subtree: true, attributeFilter: ["aria-current"] });
    if (inside) tell({ lola: "ready" });
  });
})();
</script>
</head>`);
  return html;
}

/* Closing the window on lola.art keeps the app as it was, so its sound has to stop by itself and come back on reopening. */
const HOST = `<script>/* added by lola.art (tools/update-play.mjs) */
(() => {
  if (parent === self) return;
  const contexts = new Set(), media = new Set();
  let resting = [];
  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Base = self[name];
    if (Base) self[name] = class extends Base { constructor(...a) { super(...a); contexts.add(this); } };
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { media.add(this); return play.call(this); };
  addEventListener("message", (e) => {
    if (e.source !== parent) return;
    if (e.data === "lola:rest") {
      for (const c of contexts) if (c.state === "running") { c.suspend(); resting.push(() => c.resume()); }
      for (const m of media) if (!m.paused) { m.pause(); resting.push(() => m.play()); }
      media.clear();
    } else if (e.data === "lola:wake") { for (const go of resting) go(); resting = []; }
  });
})();
</script>`;

/* A warning that has to be read before the app can be used, once per visit, in this site's window or in a tab of its own */
const warn = (w) => `<script>/* added by lola.art (tools/update-play.mjs) */
addEventListener("DOMContentLoaded", () => {
  try { if (sessionStorage.getItem("lola.warned")) return; } catch {}
  document.documentElement.insertAdjacentHTML("beforeend", ${JSON.stringify(`<dialog id="lola-warning" aria-labelledby="lola-warning-title"><style>
#lola-warning { box-sizing: border-box; width: min(520px, calc(100vw - 28px)); max-height: calc(100dvh - 28px); overflow: auto; margin: auto; padding: 28px 30px; border: 1px solid #6a4560; border-radius: 20px; background: #1f0f1b; color: #dcc6d3; font: 400 16px/1.5 system-ui, sans-serif; text-align: left; box-shadow: 0 30px 90px rgba(0,0,0,.55); }
#lola-warning::backdrop { background: rgba(14,6,12,.72); }
#lola-warning h2 { margin: 0 0 10px; font: 400 27px/1.2 Georgia, serif; color: #ffb3cb; letter-spacing: 0; text-transform: none; }
#lola-warning p { margin: 0; } #lola-warning ul { margin: 14px 0 22px; padding: 0 0 0 20px; list-style: disc; } #lola-warning li { margin: 7px 0; }
#lola-warning div { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; }
#lola-warning button { min-height: 44px; padding: 0 24px; border: 0; border-radius: 999px; background: #ff9dbd; color: #2a0f1f; font: 600 16px system-ui, sans-serif; cursor: pointer; }
#lola-warning a { color: inherit; text-underline-offset: 3px; } #lola-warning :focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
</style><h2 id="lola-warning-title">${w.title}</h2><p>${w.text}</p><ul>${w.points.map((t) => `<li>${t}</li>`).join("")}</ul><div><button type="button">I understand</button><a href="${w.more[1]}" target="_blank" rel="noopener">${w.more[0]}</a></div></dialog>`).replaceAll("</", "<\\/")});
  const box = document.getElementById("lola-warning"); // beside <body>, not in it: the app rebuilds its body when it starts
  box.addEventListener("cancel", (e) => e.preventDefault());
  box.addEventListener("keydown", (e) => e.stopPropagation()); // the app has shortcuts of its own
  box.querySelector("button").addEventListener("click", () => { try { sessionStorage.setItem("lola.warned", "1"); } catch {} box.close(); box.remove(); });
  box.showModal();
});
</script>`;

const wanted = process.argv.slice(2);
for (const w of wanted) if (!APPS[w]) throw new Error(`No app "${w}". There is: ${Object.keys(APPS).join(", ")}`);
for (const [slug, app] of Object.entries(APPS)) {
  if (wanted.length && !wanted.includes(slug)) continue;
  const tmp = mkdtempSync(join(tmpdir(), "play-"));
  try { // the version is the last change to the app itself, so an edit to its README is not an update
    execFileSync("git", ["clone", "-q", "--filter=blob:none", `https://github.com/lolamartini/${app.repo}`, tmp], { stdio: "inherit" });
    let version;
    if (app.url) {
      app.from = "live.html";
      execFileSync("curl", ["-sSfL", "--compressed", "--retry", "3", "-o", join(tmp, app.from), app.url], { stdio: "inherit" });
      version = readFileSync(join(tmp, app.from), "utf8").match(/\/commit\/([0-9a-f]{7})/)?.[1] ?? "from its site";
    } else version = execFileSync("git", ["-C", tmp, "log", "-1", "--format=%h, %cs", "--", app.from], { encoding: "utf8" }).trim();
    const from = join(tmp, app.from), to = join(ROOT, "play", slug), page = join(to, "index.html");
    if (!existsSync(from)) throw new Error(`${app.repo} has no ${app.from} any more: fix APPS in this file.`);
    if (!existsSync(join(tmp, app.icon))) throw new Error(`${app.repo} has no ${app.icon} any more: fix APPS in this file.`);
    rmSync(to, { recursive: true, force: true });
    if (app.from.endsWith(".html")) cpSync(from, page); else cpSync(from, to, { recursive: true });
    for (const f of app.files ?? []) {
      mkdirSync(dirname(join(to, f)), { recursive: true });
      execFileSync("curl", ["-sSfL", "--compressed", "--retry", "3", "-o", join(to, f), new URL(f, app.url).href], { stdio: "inherit" });
    }
    const list = () => readdirSync(to, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name).slice(to.length + 1).replaceAll("\\", "/"));
    if (app.skip) for (const f of list()) if (app.skip.test(f)) rmSync(join(to, f));
    cpSync(join(tmp, app.icon), join(to, "app-icon.svg"));
    if (app.formerly) {
      const name = app.about.split(":")[0], old = join(ROOT, "play", app.formerly.toLowerCase());
      rmSync(old, { recursive: true, force: true });
      mkdirSync(old);
      writeFileSync(join(old, "index.html"), `<!DOCTYPE html>
<html lang="en"><meta charset="utf-8"><title>${name}</title>
<link rel="canonical" href="https://lola.art/play/${slug}/">
<meta http-equiv="refresh" content="0; url=../${slug}/">
<p>${app.formerly} is now called <a href="../${slug}/">${name}</a>.</p></html>
`);
    }
    for (const l of ["LICENSE", "LICENSE-MIT", "LICENSE-APACHE"]) if (existsSync(join(tmp, l))) cpSync(join(tmp, l), join(to, l));
    const html = (app.change ?? String)(readFileSync(page, "utf8")), head = html.match(/<meta charset=[^>]*>/i)?.[0];
    if (!head) throw new Error(`${slug}: no <meta charset> to add to`);
    writeFileSync(page, html.replace(head, () => `${head}
<!-- ${app.repo} ${version}, copied by tools/update-play.mjs from https://github.com/lolamartini/${app.repo} -->
<meta name="description" content="${app.about}">
<link rel="canonical" href="${app.canonical ?? `https://lola.art/play/${slug}/`}">${card(slug, app)}${/rel="icon"/.test(html) ? "" : '\n<link rel="icon" type="image/svg+xml" href="app-icon.svg">'}
${HOST}${app.warning ? "\n" + warn(app.warning) : ""}`));
    // what the home page may fetch ahead (assets/js/play.js), so the app opens at once
    const files = list().filter((f) => /\.(js|mjs|css|svg|png|woff2|json)$/.test(f) && !(app.later && f.startsWith(app.later))).sort();
    writeFileSync(join(to, "files.json"), JSON.stringify(["./", ...files]) + "\n");
    console.log(`play/${slug}/ is now ${app.repo} ${version}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
