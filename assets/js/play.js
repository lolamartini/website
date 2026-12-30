/* "Try it here": opens an app from the Software section in a window over the page. A link with data-play is enough:
   it also works as a plain link, in a new tab or without JavaScript.
   The icons of the dock are repeated in the window's bar, to go from one app to the next.
   So that they open at once, the apps are downloaded quietly once the page has settled, and one is started unseen when
   someone rests the pointer on its button. Not on phones or with data saving on: there an app loads when it is opened.
   Closing only hides an app, so what someone made is still there when they open it again during the visit; the copies
   in play/ are told to be silent meanwhile (tools/update-play.mjs). The address is #play/<name>. */
import { bugReport } from "./bug.js";
const $ = (s) => document.querySelector(s);
document.body.insertAdjacentHTML("beforeend", `
  <dialog class="player" id="player" aria-labelledby="pl-title">
    <div class="pl-shell" id="pl-shell">
      <header class="rd-head pl-head">
        <button class="ibtn" id="pl-close" type="button" aria-label="Close and go back to the page" title="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-x"/></svg></button>
        <div class="rd-titles">
          <p class="rd-title" id="pl-title"></p>
          <p class="rd-status"><span id="pl-note"></span><span class="pl-keep">Save a file of anything you want to keep.</span> <a id="pl-bug">Report a bug</a></p>
        </div>
        <nav class="pl-apps" id="pl-apps" aria-label="My apps"></nav>
        <a class="ibtn" id="pl-tab" target="_blank" rel="noopener" aria-label="Open in its own tab" title="Open in its own tab"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-out"/></svg></a>
        <button class="ibtn" id="pl-full" type="button" aria-label="Full screen" aria-pressed="false" title="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-full"/></svg></button>
      </header>
      <div class="pl-stage" id="pl-stage"><p class="pl-wait" id="pl-wait" role="status"></p></div>
    </div>
  </dialog>`);

const player = $("#player"), shell = $("#pl-shell"), stage = $("#pl-stage"), full = $("#pl-full");
const frames = {};   // the apps opened during this visit
let now = null;      // the one on show
let ours = false;    // opened by a click here, so going back closes it

function show(link) {
  const { play: slug, title, note } = link.dataset;
  $("#pl-title").textContent = title;
  $("#pl-note").textContent = note ? note + " " : "";
  $("#pl-tab").href = link.href;
  $("#pl-bug").href = bugReport(title);
  $("#pl-wait").textContent = `Opening ${title}…`;
  player.inert = false;
  if (!player.open) player.showModal();
  document.documentElement.classList.add("is-reading");
  if (frames[slug]) frames[slug].contentWindow.postMessage("lola:wake", "*"); else start(link);
  if (now && now !== slug) frames[now].contentWindow.postMessage("lola:rest", "*");
  now = slug;
  for (const a of $("#pl-apps").children) a.toggleAttribute("aria-current", a.dataset.play === slug);
  for (const [s, f] of Object.entries(frames)) f.hidden = s !== slug;
  frames[slug].focus();
}

function start(link, at = link.href) {
  const { play: slug, title } = link.dataset;
  if (frames[slug]) return;
  const f = document.createElement("iframe");
  f.title = title;
  f.allow = "fullscreen; autoplay; clipboard-write; microphone; midi; gamepad; serial; hid; screen-wake-lock";
  f.addEventListener("load", () => { f.classList.add("is-ready"); if (now === slug) f.focus(); });
  f.src = at;
  stage.append(f);
  frames[slug] = f;
  if (player.open) { f.hidden = true; return; } // show() brings it forward if it is the one
  player.classList.add("is-warm"); // unseen but at its real size, so the app lays itself out right
  player.inert = true;             // and it may not take the keyboard from the page
}

player.addEventListener("close", () => {
  frames[now]?.contentWindow.postMessage("lola:rest", "*");
  now = null;
  player.classList.remove("is-warm");
  for (const f of Object.values(frames)) f.hidden = true;
  document.documentElement.classList.remove("is-reading");
  if (document.fullscreenElement) document.exitFullscreen();
  if (!location.hash.startsWith("#play/")) return;
  if (ours) history.back(); else history.replaceState(null, "", "#software");
  ours = false;
});
// where an app takes the keyboard all the same, the page takes it back
addEventListener("blur", () => setTimeout(() => {
  if (!player.open && stage.contains(document.activeElement)) { document.activeElement.blur(); window.focus(); }
}));
$("#pl-close").addEventListener("click", () => player.close());

if (!document.fullscreenEnabled) full.hidden = true; // iPhones: the window fills the screen there anyway
full.addEventListener("click", () => document.fullscreenElement === shell ? document.exitFullscreen() : shell.requestFullscreen().catch(() => {}));
document.addEventListener("fullscreenchange", () => {
  const on = document.fullscreenElement === shell;
  full.setAttribute("aria-pressed", on);
  full.title = on ? "Leave full screen" : "Full screen";
  full.setAttribute("aria-label", full.title);
});

for (const a of document.querySelectorAll("#dock a")) {
  const copy = a.cloneNode(true);
  copy.title = a.dataset.title;
  $("#pl-apps").append(copy);
}
for (const a of document.querySelectorAll("a[data-play]")) a.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open it in a new tab
  e.preventDefault();
  const address = "#play/" + a.dataset.play;
  if (player.open) history.replaceState(null, "", address); // from one app to the next: going back still closes the window
  else { history.pushState(null, "", address); ours = true; }
  show(a);
});

function route() {
  const slug = location.hash.match(/^#play\/([\w-]+)$/)?.[1];
  const link = slug && document.querySelector(`a[data-play="${slug}"]`);
  if (link) { if (now !== slug) show(link); }
  else if (player.open) player.close();
}
addEventListener("popstate", route);
if (location.hash.startsWith("#play/")) { $("#software").scrollIntoView(); route(); }

/* The live physics demos in the Polartrace section: a page of their own (play/polartrace-physics/), fetched when the
   reader comes near. They tell their height, obey the motion switch, and can open Polartrace at the matching example. */
const demos = $("#pt-demos");
if (demos) {
  const motion = () => demos.contentWindow?.postMessage({ lola: "motion", on: document.documentElement.dataset.motion === "on" }, "*");
  document.addEventListener("motionchange", motion);
  new IntersectionObserver((seen, watch) => { if (seen.some((s) => s.isIntersecting)) { demos.src = demos.dataset.src; watch.disconnect(); } }, { rootMargin: "700px" }).observe(demos);
  addEventListener("message", (e) => {
    if (e.source !== demos.contentWindow || !e.data?.lola) return;
    if (e.data.lola === "ready") motion();
    if (e.data.lola === "height" && e.data.px > 200) demos.style.height = Math.min(e.data.px, 1600) + "px";
    if (e.data.lola === "open") {
      const link = document.querySelector('#dock a[data-play="polartrace"]'), at = link.href + "#" + String(e.data.at ?? ""), running = frames.polartrace;
      if (running) running.contentWindow.location.replace(at); // already open: only the part after # changes
      else start(link, at);
      link.click();
    }
  });
}

/* Getting ready ahead of the click */
const links = [...document.querySelectorAll("a[data-play]")];
const net = navigator.connection;
const ahead = matchMedia("(hover: hover) and (pointer: fine)").matches && !net?.saveData && !/2g|3g/.test(net?.effectiveType ?? "");
if (ahead) {
  for (const a of links) { // resting on it, not passing over it
    let wait;
    a.addEventListener("pointerenter", () => { wait = setTimeout(start, 250, a); });
    a.addEventListener("pointerleave", () => clearTimeout(wait));
  }
  const here = location.protocol === "file:" ? [] : links.filter((a, i) => links.findIndex((b) => b.href === a.href) === i);
  const download = async () => {
    for (const a of here) try {
      const files = await (await fetch(new URL("files.json", a.href))).json();
      for (let i = 0; i < files.length; i += 4) await Promise.all(files.slice(i, i + 4).map(async (f) =>
        (await fetch(new URL(f, a.href), { priority: "low" })).arrayBuffer()));
    } catch {} // it only makes opening faster
  };
  const settled = () => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(download), 2500);
  if (document.readyState === "complete") settled(); else addEventListener("load", settled);
}
