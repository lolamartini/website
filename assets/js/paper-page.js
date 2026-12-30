/* The papers' own pages: the PDF reader and the copy button. */
import { openReader } from "./reader.js";

const read = document.querySelector("[data-read]");
const open = () => openReader({ slug: read.dataset.read, title: read.dataset.title, pdf: read.dataset.pdf }, {
  moved: (_, isOpen) => history.replaceState(null, "", isOpen ? "#pdf" : location.pathname + location.search),
});
read.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open the file in a new tab
  e.preventDefault();
  open();
});
if (location.hash === "#pdf") open();

for (const b of document.querySelectorAll("[data-copy]")) {
  if (!navigator.clipboard) continue;
  b.hidden = false;
  b.addEventListener("click", async () => {
    const toast = document.getElementById("toast");
    try { await navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent.trim()); toast.textContent = "BibTeX copied ✿"; }
    catch { toast.textContent = "Could not copy. Select the text instead."; }
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
  });
}
