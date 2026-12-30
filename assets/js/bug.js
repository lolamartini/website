/* The address of a bug report: an email to Lola with the questions already in it. The address itself is put together
   from two halves in the page, so that spam robots do not find it. */
export function bugReport(app = "") {
  const { u, d } = document.querySelector("#email-text").dataset;
  const body = "What I did:\n\n\nWhat happened:\n\n\nMy browser and device:\n" + navigator.userAgent + "\n";
  return `mailto:${u}@${d}?subject=${encodeURIComponent(`Bug${app ? ` in ${app}` : " report"}`)}&body=${encodeURIComponent(body)}`;
}
