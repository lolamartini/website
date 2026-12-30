/*
 * The instrument at the top of the page: horizontally polarized light goes through
 * a wave plate, and the result is shown on the Poincaré sphere.
 *
 * Same conventions as Polartrace: time dependence exp[i(kz − ωt)], the fast axis
 * gets exp(−iδ/2), and S3 > 0 for (1, −i)/√2. For input (1, 0), a plate with fast
 * axis at θ and retardance δ gives
 *     E = (cos δ/2 − i sin δ/2 cos 2θ,  −i sin δ/2 sin 2θ)
 *     S = (cos² δ/2 + sin² δ/2 cos 4θ,  sin² δ/2 sin 4θ,  sin δ sin 2θ).
 */
const D = Math.PI / 180;
const TURN_SECONDS = 16; // one half-turn of the plate, which is one full circuit of the curve

export function stokes(theta, delta) {
  const s = Math.sin(delta / 2) ** 2;
  return [1 - s + s * Math.cos(4 * theta), s * Math.sin(4 * theta), Math.sin(delta) * Math.sin(2 * theta)];
}

export function initBench() {
  const $ = (id) => document.getElementById(id);
  const cv = $("sphere");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const still = document.documentElement.dataset.motion === "off"; // see theme.js

  const st = {
    theta: 22 * D, delta: 90 * D,     // plate angle, retardance
    yaw: -0.62, pitch: 0.36,          // where the sphere is viewed from
    spin: !still, tip: !still,        // plate turning; field tip moving
    drawn: still ? 1 : 0,             // how much of the curve has been drawn in
    phase: 0,
  };
  let W = 0, R = 0, dpr = 1, colors = {}, raf = 0, last = 0, visible = true;

  /* ── colours follow the theme ── */
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const rgb = (name) => {
      const h = cs.getPropertyValue(name).trim().replace("#", "");
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
    };
    colors = { ink: rgb("--ink"), rose: rgb("--rose"), lilac: rgb("--lilac"), paper: rgb("--paper"), glass: rgb("--glass") };
  }
  const c = (name, a) => `rgba(${colors[name]},${a})`;

  /* ── projection: S3 is up, the viewer looks slightly down on the equator ── */
  function project([a, b, z]) {
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const x = -a * sy + b * cy, d = a * cy + b * sy;
    return [W / 2 + R * x, W / 2 - R * (z * cp - d * sp), d * cp + z * sp];
  }

  /* Draw a 3-D polyline: the near side solid, the far side faint. */
  function curve(points, color, width, alphaFront, alphaBack, dashBack) {
    for (const front of [false, true]) {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if ((p[2] >= 0) === front) {
          if (!pen) { ctx.moveTo(p[0], p[1]); pen = true; } else ctx.lineTo(p[0], p[1]);
        } else if (pen) { ctx.lineTo(p[0], p[1]); pen = false; }
      }
      ctx.strokeStyle = c(color, front ? alphaFront : alphaBack);
      ctx.lineWidth = width;
      ctx.setLineDash(!front && dashBack ? [2, 5] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  const circle = (u, v) => {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * 2 * Math.PI, co = Math.cos(t), si = Math.sin(t);
      pts.push(project([u[0] * co + v[0] * si, u[1] * co + v[1] * si, u[2] * co + v[2] * si]));
    }
    return pts;
  };

  function draw() {
    ctx.clearRect(0, 0, W, W);
    const cx = W / 2;

    // the glass
    const g = ctx.createRadialGradient(cx - R * 0.35, cx - R * 0.45, R * 0.05, cx, cx, R);
    g.addColorStop(0, c("glass", 0.95));
    g.addColorStop(1, c("glass", 0.25));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cx, R, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = c("ink", 0.55); ctx.lineWidth = 1.25; ctx.stroke();

    // equator and two meridians
    curve(circle([1, 0, 0], [0, 1, 0]), "ink", 1, 0.42, 0.16, true);
    curve(circle([1, 0, 0], [0, 0, 1]), "ink", 1, 0.26, 0.1, true);
    curve(circle([0, 1, 0], [0, 0, 1]), "ink", 1, 0.26, 0.1, true);

    // every state this plate can reach as it turns
    const N = 240, n = Math.max(2, Math.round(N * st.drawn));
    const locus = [];
    for (let i = 0; i <= n; i++) locus.push(project(stokes(st.theta - (i / N) * Math.PI, st.delta)));
    curve(locus, "rose", 2.25, 0.95, 0.3, false);

    // labels of the six cardinal states
    ctx.font = `600 ${W < 380 ? 11 : 12.5}px "Instrument Sans", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const [p, text] of [[[1, 0, 0], "H"], [[-1, 0, 0], "V"], [[0, 1, 0], "+45°"], [[0, -1, 0], "−45°"], [[0, 0, 1], "R"], [[0, 0, -1], "L"]]) {
      const q = project(p.map((v) => v * 1.11));
      ctx.fillStyle = c("ink", q[2] >= -0.1 ? 0.78 : 0.4);
      const side = (q[0] - cx) / R; // near the rim, keep the label outside the outline
      ctx.textAlign = side > 0.75 ? "left" : side < -0.75 ? "right" : "center";
      ctx.fillText(text, Math.max(2, Math.min(W - 2, q[0] + (side > 0.75 ? -6 : side < -0.75 ? 6 : 0))), q[1]);
      const m = project(p);
      ctx.fillStyle = c("ink", m[2] >= 0 ? 0.7 : 0.25);
      ctx.beginPath(); ctx.arc(m[0], m[1], 2, 0, 2 * Math.PI); ctx.fill();
    }

    // the plate's fast axis on the equator (the state turns about it)
    const fa = project([Math.cos(2 * st.theta), Math.sin(2 * st.theta), 0]);
    ctx.strokeStyle = c("lilac", fa[2] >= 0 ? 1 : 0.4); ctx.lineWidth = 2;
    ctx.fillStyle = c("paper", 1);
    ctx.beginPath(); ctx.arc(fa[0], fa[1], 4.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();

    // the state itself
    const s = stokes(st.theta, st.delta), p = project(s), front = p[2] >= 0;
    ctx.strokeStyle = c("rose", front ? 0.5 : 0.22); ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.moveTo(cx, cx); ctx.lineTo(p[0], p[1]); ctx.stroke();
    const halo = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 20);
    halo.addColorStop(0, c("rose", front ? 0.5 : 0.2)); halo.addColorStop(1, c("rose", 0));
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p[0], p[1], 20, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = c("rose", front ? 1 : 0.45);
    ctx.beginPath(); ctx.arc(p[0], p[1], 6.5, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = c("paper", front ? 1 : 0.5); ctx.lineWidth = 2; ctx.stroke();

    drawPanel(s);
  }

  /* ── the dial, the numbers and the polarization ellipse ── */
  const rAngle = $("r-angle"), rRet = $("r-ret"), oAngle = $("o-angle"), oRet = $("o-ret");
  const dialAxis = $("dial-axis"), ell = $("st-ell"), tip = $("st-tip"), stName = $("st-name");
  let shown = {};
  const set = (key, el, prop, value) => { if (shown[key] !== value) { shown[key] = value; el[prop] = value; } };

  const field = (phi) => {
    const A = Math.cos(st.delta / 2), B = Math.sin(st.delta / 2), c2 = Math.cos(2 * st.theta), s2 = Math.sin(2 * st.theta);
    return [A * Math.cos(phi) + B * c2 * Math.sin(phi), B * s2 * Math.sin(phi)];
  };
  const retLabel = (deg) => ({ 0: "none", 45: "λ/8", 90: "λ/4", 135: "3λ/8", 180: "λ/2" }[deg] ?? `${(deg / 360).toFixed(2)} λ`);

  function drawPanel(s) {
    const deg = ((st.theta / D) % 180 + 180) % 180;
    if (document.activeElement !== rAngle) rAngle.value = deg;
    set("a", oAngle, "textContent", `${deg.toFixed(0)}°`);
    set("r", oRet, "textContent", retLabel(Math.round(st.delta / D)));
    dialAxis.setAttribute("transform", `rotate(${-deg})`);

    const psi = 0.5 * Math.atan2(s[1], s[0]), chi = 0.5 * Math.asin(Math.max(-1, Math.min(1, s[2])));
    ell.setAttribute("rx", 40 * Math.cos(chi));
    ell.setAttribute("ry", Math.max(0.01, 40 * Math.abs(Math.sin(chi))));
    ell.setAttribute("transform", `rotate(${-psi / D})`);
    const f = field(-st.phase);
    tip.setAttribute("cx", 40 * f[0]); tip.setAttribute("cy", -40 * f[1]);

    const el = chi / D;
    const az = ((psi / D) % 180 + 180) % 180;
    set("n", stName, "textContent",
      el > 44.5 ? "Right-circular" : el < -44.5 ? "Left-circular"
      : Math.abs(el) < 0.5 ? `Linear at ${az.toFixed(0)}°`
      : `${el > 0 ? "Right" : "Left"} elliptical`);
  }

  /* ── animation ── */
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (st.drawn < 1) st.drawn = Math.min(1, st.drawn + dt / 1.9);
    if (st.spin) st.theta += (Math.PI / TURN_SECONDS) * dt;
    if (st.tip) st.phase += 2.4 * dt;
    draw();
    queue();
  }
  const moving = () => visible && !document.hidden && (st.spin || st.tip || st.drawn < 1);
  function queue() { if (!raf && moving()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function refresh() { if (!moving()) draw(); else queue(); }

  /* ── controls ── */
  const play = $("bench-play");
  function setSpin(on) {
    st.spin = on;
    play.setAttribute("aria-label", on ? "Pause the motion" : "Start the motion");
    play.querySelector("use").setAttribute("href", on ? "#i-pause" : "#i-play");
  }
  setSpin(st.spin);
  play.addEventListener("click", () => {
    window.setMotion(!st.spin); // the background and the button in the top bar follow
  });
  document.addEventListener("motionchange", ({ detail: on }) => {
    setSpin(on); st.tip = on;
    if (!on) st.drawn = 1;
    refresh();
  });

  rAngle.addEventListener("input", () => { st.theta = rAngle.value * D; setSpin(false); st.drawn = 1; refresh(); });
  rRet.addEventListener("input", () => {
    let v = +rRet.value;
    for (const snap of [45, 90, 135]) if (Math.abs(v - snap) <= 2) v = snap;
    st.delta = v * D; st.drawn = 1; refresh();
  });

  // tick marks every 15°
  $("dial-ticks").innerHTML = Array.from({ length: 24 }, (_, i) =>
    `<line x1="${i % 6 ? 40 : 37}" x2="44" transform="rotate(${i * 15})"/>`).join("");

  const dial = $("dial");
  function dialTo(e) {
    const r = dial.getBoundingClientRect();
    const a = Math.atan2(-(e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2);
    st.theta = ((a % Math.PI) + Math.PI) % Math.PI;
    setSpin(false); st.drawn = 1; refresh();
  }
  dial.addEventListener("pointerdown", (e) => { dial.setPointerCapture(e.pointerId); dialTo(e); e.preventDefault(); });
  dial.addEventListener("pointermove", (e) => { if (dial.hasPointerCapture(e.pointerId)) dialTo(e); });

  // drag the sphere to look at it from another side
  let grab = null;
  const hint = $("sphere-hint");
  cv.addEventListener("pointerdown", (e) => {
    grab = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch };
    cv.setPointerCapture(e.pointerId);
    cv.classList.add("is-grabbed");
    hint.classList.add("is-done");
  });
  cv.addEventListener("pointermove", (e) => {
    if (!grab) return;
    st.yaw = grab.yaw - (e.clientX - grab.x) / (R * 0.9);
    st.pitch = Math.max(-1.35, Math.min(1.35, grab.pitch + (e.clientY - grab.y) / (R * 0.9)));
    refresh();
  });
  const release = () => { grab = null; cv.classList.remove("is-grabbed"); };
  cv.addEventListener("pointerup", release);
  cv.addEventListener("pointercancel", release);

  /* ── size, theme, visibility ── */
  function fit() {
    const w = cv.clientWidth;
    if (!w) return;
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    W = w; R = W * (w < 420 ? 0.385 : 0.405);
    cv.width = cv.height = Math.round(W * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; queue(); }).observe(cv);
  document.addEventListener("visibilitychange", queue);
  document.addEventListener("themechange", () => { readColors(); if (W) draw(); });
  document.fonts?.ready.then(() => W && draw());

  readColors();
  fit();
  queue();
}
