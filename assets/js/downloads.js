/* Live download counts from Zenodo.
   The page never waits for this: every count starts hidden and appears only once a real number
   has arrived. If Zenodo is slow, down or refuses, nothing shows and nothing is said about it.
   One request covers all the papers on the page. "unique_downloads" adds up every version and file of a record, and
   counts a repeat download by the same visitor within the hour once, so it matches Lola's own list on Zenodo. */
const spots = [...document.querySelectorAll("[data-downloads]")];
const totals = [...document.querySelectorAll("[data-downloads-total]")];
const FRESH = 10 * 60 * 1000; // ask again after ten minutes
const BATCH = 25;             // the most records Zenodo returns at once
const KEY = "zenodo-unique-downloads"; // the last real numbers, kept on the device: shown at once on the next visit, then refreshed
// "28 downloads on Zenodo", the number set large; data-before goes ahead of "downloads", data-words replaces the ending
function say(el, n) {
  const big = document.createElement("strong");
  big.textContent = n.toLocaleString("en-US");
  el.replaceChildren(big, ` ${el.dataset.before ?? ""}download${n === 1 ? "" : "s"}${el.dataset.words ?? " on Zenodo"}`);
  el.hidden = false;
}
const RETRY = [4, 20, 60];     // seconds: Zenodo is sometimes too busy for a moment, so try a few more times
let asked = 0, failures = 0;

function show(counts) {
  for (const el of spots) {
    const n = counts[el.dataset.downloads];
    if (!(n > 0)) continue;
    say(el, n);
  }
  const all = spots.map((el) => counts[el.dataset.downloads]);
  if (all.every(Number.isFinite)) // a total only when no paper is missing from it
    for (const el of totals) say(el, all.reduce((a, b) => a + b, 0));
}

async function ask() {
  if (!spots.length || document.hidden || Date.now() - asked < FRESH) return;
  asked = Date.now();
  const ids = [...new Set(spots.map((el) => el.dataset.downloads))];
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (saved && ids.every((id) => id in saved.counts)) {
    show(saved.counts);
    if (Date.now() - saved.at < FRESH) { asked = saved.at; return; }
  }
  const counts = {};
  try {
    for (let i = 0; i < ids.length; i += BATCH) {
      const q = encodeURIComponent(`recid:(${ids.slice(i, i + BATCH).join(" OR ")})`);
      const res = await fetch(`https://zenodo.org/api/records?q=${q}&all_versions=true&size=${BATCH}`, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(res.status);
      for (const r of (await res.json()).hits.hits) if (Number.isFinite(r.stats?.unique_downloads)) counts[r.id] = r.stats.unique_downloads;
    }
    failures = 0;
  } catch {
    asked = 0;
    if (failures < RETRY.length) setTimeout(ask, RETRY[failures++] * 1000);
  }
  show(counts);
  if (ids.every((id) => id in counts)) try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), counts })); } catch {}
}
ask();
document.addEventListener("visibilitychange", ask); // coming back to the tab refreshes the numbers
