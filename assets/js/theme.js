/* The two switches in the top bar: light or dark, and motion on or off.

   Dark is the default for everyone; the switch is remembered on the device.
   Loaded in the head so the page never flashes the wrong one.
   The switch is drawn as two polarizers: parallel lets the light through, crossed is dark. */
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  var current = saved === "light" ? "light" : "dark";

  function apply(theme) {
    current = theme;
    root.dataset.theme = theme;
    var meta = document.getElementById("theme-color");
    if (meta) meta.content = theme === "dark" ? "#160a13" : "#fae1ea";
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      btn.title = theme === "dark" ? "Uncross the polarizers" : "Cross the polarizers";
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }
  apply(current);

  /* Motion: everything that moves by itself (background, sphere, screenshots) reads data-motion on <html> and
     listens for "motionchange". On by default, off for people whose device asks for less motion; a choice made
     here is remembered. setMotion is also what the button under the sphere calls. */
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wish = null;
  try { wish = localStorage.getItem("motion"); } catch (e) {}
  function showMotion() {
    var on = root.dataset.motion === "on", btn = document.getElementById("motion-toggle");
    if (!btn) return;
    btn.setAttribute("aria-label", on ? "Pause the animations" : "Start the animations");
    btn.title = on ? "Pause the animations" : "Start the animations";
    btn.querySelector("use").setAttribute("href", on ? "#i-pause" : "#i-play");
  }
  root.dataset.motion = wish === "on" || (wish !== "paused" && !calm) ? "on" : "off";
  window.setMotion = function (on) {
    root.dataset.motion = on ? "on" : "off";
    try { localStorage.setItem("motion", on ? "on" : "paused"); } catch (e) {}
    showMotion();
    document.dispatchEvent(new CustomEvent("motionchange", { detail: on }));
  };

  document.addEventListener("DOMContentLoaded", function () {
    apply(current);
    showMotion();
    var motion = document.getElementById("motion-toggle");
    if (motion) motion.addEventListener("click", function () { window.setMotion(root.dataset.motion !== "on"); });
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      saved = current === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", saved); } catch (e) {}
      var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.startViewTransition && !still) document.startViewTransition(function () { apply(saved); });
      else apply(saved);
    });
  });
})();
