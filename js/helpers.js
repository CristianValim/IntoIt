"use strict";
/* Small shared helpers: DOM shortcuts, dialogs, discreet cover, 18+ gate, EN/PT switch, toasts, screens. */
/* ============================================================
   HELPERS
   ============================================================ */
const $ = s => document.querySelector(s);
/* v2 theme (served from /v2/): dark only, editorial; set on <html data-v="2"> before any script runs */
const V2 = document.documentElement.dataset.v === "2";
/* the name in the top bars: riso overprint in v1, serif with a crimson "?" in v2 */
const WORD = V2 ? 'Into it<span class="q">?</span>' : '<span class="ov" data-t="INTO IT?">INTO IT?</span>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const ov = html => `<span class="ov" data-t="${html}">${html}</span>`;
const nb = t => t.replace(/ \/ /g, " / ").replace(/(^|\s)([\p{L}&]{1,2}) (?=\S)/gu, "$1$2\u00a0");  /* short words ride with the next one: no lone "E" on a line */
/* halftone tone: one dot column whose radius grows down the page, repeated across the card (v1 only) */
if (!V2) (() => {
  let c = "";
  /* dots swell toward the middle of the page and thin out again at the bottom, where the title and description sit */
  for (let i = 0; i < 64; i++) { const x = i / 63, f = x < .42 ? Math.pow(x / .42, 1.3) : Math.max(.04, 1 - (x - .42) / .3);
    c += `<circle cx='4' cy='${i * 8 + 4}' r='${(0.3 + 2.3 * f).toFixed(2)}'/>`; }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='8' height='512' fill='%23ff48b0' fill-opacity='.62'>${c}</svg>`;
  document.documentElement.style.setProperty("--tone", `url("data:image/svg+xml,${svg.replace(/</g, "%3C").replace(/>/g, "%3E")}")`);
})();
/* theme toggle: one tap flips light/dark and remembers it on this device */
const themeBtn = () => `<button class="iconbtn themebtn" type="button" aria-label="Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} mode"><svg class="i sun"><use href="#i-sun"/></svg><svg class="i moon"><use href="#i-moon"/></svg></button><button class="iconbtn langbtn" type="button" aria-label="Language">${LANG.toUpperCase()}</button>`;
function setTheme(t, keep) {
  if (V2) t = "dark";  /* v2 has no light mode */
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]').content = V2 ? "#0e0b0c" : t === "dark" ? "#16141f" : "#f4efe6";
  document.querySelectorAll(".themebtn").forEach(b => b.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode"));
  if (keep) try { localStorage.setItem("intoit-theme", t); } catch (e) {}
}
setTheme(document.documentElement.dataset.theme);
document.addEventListener("click", e => {
  if (!e.target.closest(".themebtn")) return;
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
  let saved = null; try { saved = localStorage.getItem("intoit-theme"); } catch (_) {}
  if (!saved) setTheme(e.matches ? "dark" : "light");
});
const icon = id => `<svg class="i"><use href="#i-${id}"/></svg>`;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let toastT;
/* translate what's on screen now and whatever gets rendered later */
document.querySelectorAll(".langbtn").forEach(b => b.textContent = LANG.toUpperCase());
if (LANG === "pt") {
  trDom(document.body);
  new MutationObserver(ms => { for (const m of ms) {
    if (m.type === "attributes") trDom(m.target);
    else m.addedNodes.forEach(trDom);
  } }).observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:I18N_ATTRS });
}
/* Discreet mode: tapping the INTO IT? title hides the screen behind plain paper and gives the tab a neutral title */
const realTitle = document.title;
function setCover(on) {
  $("#cover").hidden = !on;
  document.title = on ? t("Notes") : realTitle;
  if (on) $("#cover").focus();
}
document.addEventListener("click", e => { if (e.target.closest(".word, .mast h1")) setCover(true); });
$("#cover").addEventListener("click", () => setCover(false));
$("#cover").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); setCover(false); } });
/* 18+ gate: shown on the first visit (any page, shared links included) until confirmed on this device */
function ageGate() { const d = $("#agedlg"); if (!d.open) { d.classList.remove("closing"); d.showModal(); } }
$("#agedlg").addEventListener("cancel", e => e.preventDefault());
$("#ageok").onclick = () => { S.adult = true; save(); closeCard($("#agedlg")); };
$("#ageno").onclick = () => { if (history.length > 1) history.back(); else location.replace("https://www.google.com/"); };
/* EN/PT: flip, remember on this device, fade out, reload, then come back to the same screen and scroll spot */
document.addEventListener("click", e => {
  if (!e.target.closest(".langbtn")) return;
  const screen = ["intro","deck","pick","results"].find(id => !$("#" + id).hidden) || "intro";
  try {
    localStorage.setItem("intoit-lang", LANG === "pt" ? "en" : "pt");
    /* a ?lang= in the address would win over the new choice: drop it */
    if (LANG_PARAM) { const u = new URL(location.href); u.searchParams.delete("lang"); history.replaceState(null, "", u); }
    sessionStorage.setItem("intoit-ret", JSON.stringify({ screen, y:scrollY, pickI, own:screen === "results" && !location.hash }));
  } catch (_) {}
  document.documentElement.classList.add("langout");
  setTimeout(() => location.reload(), reduce ? 0 : 220);
});
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}
function show(id) {
  for (const s of ["intro","deck","pick","results"]) $("#" + s).hidden = s !== id;
  window.scrollTo(0, 0);
}
const slotLabel = s => { const d = SLOTS.get(s); return d.role ? `${d.label} · ${d.role[0].toLowerCase()}` : d.label; };
