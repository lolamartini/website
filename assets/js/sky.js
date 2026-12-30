/* The background: slow glows on every page and, on the home page, rose curves drawing themselves
   among a little dust in the beam.
   When motion is off the glows hold still and the flowers are hidden (the button in the top bar, or the one under
   the sphere: see theme.js). */
const sky = document.createElement("div");
sky.className = "sky";
sky.ariaHidden = "true";
sky.innerHTML = "<i></i><i></i><i></i>";
document.body.prepend(sky);

const moving = () => document.documentElement.dataset.motion === "on";
let start = () => {};
const setSky = () => { sky.classList.toggle("is-still", !moving()); start(); };
document.addEventListener("motionchange", setSky);

if (document.getElementById("bench")) { // the home page
  const cv = sky.appendChild(document.createElement("canvas"));
  const ctx = cv.getContext("2d");
  const INK = { dark: ["255,214,228", "238,127,167", "191,174,255", "244,214,189"], light: ["194,37,92", "185,58,148", "90,63,207", "209,110,90"] };
  let w = 0, h = 0, motes = [], raf = 0, time = 20, last = 0;

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2), was = w;
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (w === was) return; // a phone's address bar sliding away is not a new layout
    motes = Array.from({ length: Math.round((w * h) / 18000) }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.2 + .3, v: 2 + Math.random() * 8, t: Math.random() * 6.28 }));
  }

  // faint while the sphere is on show, so that it stays the star (Lola's wish), and up to full as it scrolls away
  const bench = document.getElementById("bench"), FAINT = .32;
  let lights = 0; // the points of light that draw the roses: none while the sphere is on show, then in with the rest
  const presence = () => {
    const gone = Math.min(1, Math.max(0, (h * .8 - bench.getBoundingClientRect().bottom) / (h * .65)));
    lights = gone * gone * (3 - 2 * gone);
    return FAINT + (1 - FAINT) * lights;
  };
  function draw() {
    const dark = document.documentElement.dataset.theme === "dark", inks = INK[dark ? "dark" : "light"], k = (dark ? 1 : .6) * presence();
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      const y = ((((m.y * h - m.v * time) % h) + h) % h);
      ctx.fillStyle = `rgba(${inks[0]},${k * (.24 + .22 * Math.sin(m.t + time * 1.2))})`;
      ctx.beginPath(); ctx.arc(m.x * w, y, m.r, 0, 6.29); ctx.fill();
    }
    drawRoses(ctx, w, h, time, inks, k, lights);
  }

  // where the headings and big numbers are on the page, so that no flower lies behind them
  function findWords() {
    words = [...document.querySelectorAll("main :is(h1, h2, h3, .sub, .dl-total)")].map((el) => {
      const text = document.createRange();
      text.selectNodeContents(el);
      const r = text.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY };
    }).filter((r) => r.right > r.left);
  }
  new ResizeObserver(findWords).observe(document.body);
  document.fonts?.ready.then(findWords);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 30 || document.documentElement.classList.contains("is-reading")) return; // about 30 a second; none behind a PDF
    time += Math.min(.1, (now - last) / 1000);
    last = now;
    draw();
  }
  start = () => {
    cancelAnimationFrame(raf);
    if (!moving()) return; // the canvas is hidden then (style.css)
    draw();
    raf = requestAnimationFrame(frame);
  };
  size();
  addEventListener("resize", () => { size(); draw(); });
  document.addEventListener("themechange", draw);
}

/* Rose curves, r = cos(kθ), like the ornaments of the site: each turns slowly while a point of light draws it.
   They sit around the words and the sphere (fractions of the window), and the last number is k. */
let words = [], shown = [], before = 0; // shown: how much of each flower is there now, 0 to 1
const ROSES = [[.02, .3, 5], [.94, .1, 7], [.47, .88, 3], [.54, .13, 4], [.94, .86, 5], [.4, 0, 3], [0, .86, 7]];
/* The light keeps a brisk pace along the petals and whips through the middle, like a slingshot. For looks, not
   physics (Lola's choice). Speeds are in petal lengths a second. */
const TIP = .4, CENTRE = 1.1;
const swings = {}; // for each k: the time at which the light reaches each angle, over one petal
function swing(time, n) {
  const N = 400, step = Math.PI / n / N;
  const at = swings[n] ??= Array.from({ length: N }).reduce((times, _, i) => {
    const s2 = Math.sin(n * (i + .5) * step) ** 2; // 0 at the tip, 1 at the centre
    times.push(times[i] + (step * Math.sqrt(n * n * s2 + 1 - s2)) / (TIP + (CENTRE - TIP) * s2 ** 2));
    return times;
  }, [0]);
  const lap = Math.floor(time / at[N]), t = time - lap * at[N];
  let lo = 0, hi = N;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at[mid] <= t) lo = mid; else hi = mid; }
  return (lap * N + lo + (t - at[lo]) / (at[hi] - at[lo])) * step;
}
function drawRoses(ctx, w, h, time, inks, k, lights) {
  const bright = k, full = k * lights, now = performance.now(), step = 1 - Math.exp(-Math.min(100, now - before) / 550);
  before = now;
  ROSES.slice(0, w < 700 ? 3 : w < 1180 ? 6 : 7).forEach(([x, y, n], i) => {
    const a = (w < 700 ? 46 : 76) + (i % 3) * 16;
    // a flower fades away while a heading is over it and comes back after, always over a second or two, however fast the scroll
    const room = Math.min(...words.map((r) => Math.hypot(Math.max(r.left - x * w, 0, x * w - r.right), Math.max(r.top - scrollY - y * h, 0, y * h - r.bottom + scrollY)))) - a;
    const aim = Math.min(1, Math.max(0, room / 36));
    shown[i] = shown[i] === undefined ? aim : shown[i] + (aim - shown[i]) * step;
    const k = bright * shown[i];
    if (shown[i] < .01) return;
    const turn = time * (i % 2 ? .05 : -.04) + i;
    const at = (t) => { const r = a * Math.cos(n * t); return [x * w + r * Math.cos(t + turn), y * h + r * Math.sin(t + turn)]; };
    ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${inks[i % 4]},${k * .16})`;
    ctx.beginPath(); for (let j = 0; j <= 400; j++) ctx.lineTo(...at((j / 400) * 6.2832)); ctx.stroke();
    const lit = full * shown[i];
    if (lit < .01) return;
    const head = time + i * 2.3;
    let from = at(swing(head - 2.2, n));
    for (let j = 0; j < 48; j++) {
      const to = at(swing(head - (47 - j) * .046, n));
      ctx.strokeStyle = `rgba(${inks[i % 4]},${(lit * .7 * j) / 48})`; ctx.lineWidth = .4 + (1.8 * j) / 48;
      ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.stroke();
      from = to;
    }
    const [gx, gy] = from, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 10);
    g.addColorStop(0, `rgba(${inks[i % 4]},${lit * .8})`); g.addColorStop(1, `rgba(${inks[i % 4]},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, 10, 0, 6.29); ctx.fill();
  });
}

setSky();
