/* Light and dark themes. Loaded in the head so the page never flashes the wrong one.
   The switch is drawn as two polarizers: parallel lets the light through, crossed is dark. */
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  var system = matchMedia("(prefers-color-scheme: dark)");
  var current = saved || (system.matches ? "dark" : "light");

  function apply(theme) {
    current = theme;
    root.dataset.theme = theme;
    var meta = document.getElementById("theme-color");
    if (meta) meta.content = theme === "dark" ? "#160a13" : "#fcf0f3";
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(theme === "dark"));
      btn.title = theme === "dark" ? "Uncross the polarizers" : "Cross the polarizers";
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }
  apply(current);

  system.addEventListener("change", function (e) {
    if (!saved) apply(e.matches ? "dark" : "light");
  });

  document.addEventListener("DOMContentLoaded", function () {
    apply(current);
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
