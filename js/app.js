"use strict";
/* Boot: reads the link or the saved state and opens the right screen. Loaded last, after every other file. */
/* ============================================================
   BOOT
   ============================================================ */
function route() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has("s")) {
    const iam = (p.get("r") || "").split(".").filter(k => IAM_KEYS.includes(k));
    try { renderShared(decode(p.get("s")), (p.get("n") || "").slice(0, 30), iam, (p.get("p") || "").slice(0, 24)); return; }
    catch (e) { toast("That link looks broken. Ask for a fresh one."); }
  }
  renderIntro();
}
addEventListener("hashchange", route);
addEventListener("resize", () => cards.forEach(fitName));
route();
/* back from a language switch: same screen, same scroll, then fade in */
(() => {
  let ret = null; try { ret = JSON.parse(sessionStorage.getItem("intoit-ret") || "null"); sessionStorage.removeItem("intoit-ret"); } catch (_) {}
  if (!ret) { document.documentElement.classList.remove("langin"); return; }
  if (ret.screen === "results" && ret.own) renderResults();
  else if (ret.screen === "pick" && S.body) { pickI = ret.pickI || 0; renderPick(); show("pick"); }
  else if (ret.screen === "deck" && S.body && S.queue.length) startDeck();
  history.scrollRestoration = "manual";
  setTimeout(() => {
    scrollTo(0, ret.y || 0);
    requestAnimationFrame(() => document.documentElement.classList.remove("langin"));
  }, 60);
})();
if (!S.adult) ageGate();
