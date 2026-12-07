"use strict";
/* slot = itemId*2 + roleIndex. Lookup of everything a slot needs. */
const SLOTS = new Map();
const CAT_SLOTS = {};
let MAX_SLOT = 0;
for (const c of CATS) {
  CAT_SLOTS[c.id] = [];
  for (const [id, label, desc] of c.items) {
    const roles = rolesOf(c, id) || [null];
    roles.forEach((r, ri) => {
      const slot = id * 2 + ri;
      const ph = r && SPLIT[id] ? SPLIT[id][(LANG === "pt" ? 2 : 0) + ri] : null;
      SLOTS.set(slot, { cat:c, id, label, desc, role:r, ri, phrase:ph });
      CAT_SLOTS[c.id].push(slot);
      MAX_SLOT = Math.max(MAX_SLOT, slot);
    });
  }
}
const TOTAL = SLOTS.size;
/* does this slot fit the body picked on the intro? (no pick = show everything) */
const fits = s => { const d = SLOTS.get(s); if (!d) return false; const n = NEEDS[d.id] && NEEDS[d.id][d.ri]; return !n || !S.body || S.body === "all" || n === S.body; };
const mySlots = cat => CAT_SLOTS[cat].filter(fits);
const myTotal = () => [...SLOTS.keys()].filter(fits).length;
/* my answers, minus any that no longer fit (kept in storage in case the pick changes back) */
/* counts are in items (cards), not per-role answers: an item is done when every role that fits is answered */
const myItemSlots = () => CATS.flatMap(c => c.items.map(([id]) => (rolesOf(c, id) ? [id * 2, id * 2 + 1] : [id * 2]).filter(fits))).filter(a => a.length);
const itemsDone = ans => myItemSlots().filter(sl => sl.every(s => ans[s])).length;
const itemsAny = ans => CATS.reduce((n, c) => n + c.items.filter(([id]) => ans[id * 2] || (rolesOf(c, id) && ans[id * 2 + 1])).length, 0);
/* item position in the swipe queue (a who card and its how-much card are one item) */
function queueItems() {
  /* one card per side now, so the count is cards */
  return { at:Math.min(S.pos, S.queue.length), total:S.queue.length };
}
const myAns = () => Object.fromEntries(Object.entries(S.answers).filter(([s]) => fits(+s)));

/* ============================================================
   STATE (localStorage)
   ============================================================ */
const KEY = "intoit:v1";
const fresh = () => ({ v:1, name:"", pron:"", body:"", iam:[], iamAsked:false, adult:false, seenWho:false, answers:{}, cats:CATS.map(c => c.id), queue:[], pos:0, hist:[] });
let S = fresh();
try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw && raw.v === 1) S = Object.assign(fresh(), raw); } catch (e) {}
/* categories added after someone first saved their picks start selected for them */
if (!S.catsSeen) S.catsSeen = CATS.map(c => c.id).filter(id => id !== "digital");
for (const c of CATS) if (!S.catsSeen.includes(c.id)) { S.cats.push(c.id); S.catsSeen.push(c.id); }
S.cats = CATS.map(c => c.id).filter(id => S.cats.includes(id));
/* a saved deck may still hold who / how cards for items that became single-answer: rebuild it */
/* who / how cards are gone (each side is its own card now): a saved deck that still has them is rebuilt */
if ((S.queue || []).some(q => typeof q === "string")) { S.queue = []; S.pos = 0; S.hist = []; }
/* items that became one card keep the stronger of their two old answers in the first slot */
mergeSolo(S.answers);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
save();
const answeredCount = a => Object.keys(a).length;

/* ============================================================
   HELPERS
   ============================================================ */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const ov = html => `<span class="ov" data-t="${html}">${html}</span>`;
const nb = t => t.replace(/ \/ /g, " / ").replace(/(^|\s)([\p{L}&]{1,2}) (?=\S)/gu, "$1$2\u00a0");  /* short words ride with the next one: no lone "E" on a line */
/* halftone tone: one dot column whose radius grows down the page, repeated across the card */
(() => {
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
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#16141f" : "#f4efe6";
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
/* Feedback: the only thing that ever leaves the device on its own, and only when the person presses Send.
   It posts just the typed text (and the UI language) to a Google Apps Script web app that forwards it to Telegram
   (see tools/feedback/Code.gs). Leave FEEDBACK_URL empty to hide the button. */
const FEEDBACK_URL = "https://script.google.com/macros/s/AKfycbwhOtj33PjFk2ZpZpzYaaHY6pqPCl74Aj05-9_on0TA0QzorwYiiajzVWQ29uBJakfC6w/exec";
const fbLink = () => FEEDBACK_URL ? `<p class="fine"><button class="link fblink" type="button">${t("Give feedback")}</button></p>` : "";
$("#fbrow").hidden = !FEEDBACK_URL;
function openFeedback(done) {
  /* done = the first time someone reaches the end: a warmer heading, same box */
  $("#fbT").textContent = done ? t("You made it to the end!") : t("Ideas? Bugs?");
  $("#fbLead").textContent = done ? t("Anything we should add, change or fix? It only takes a second.") : t("Tell us what to add, change or fix.");
  $("#fbcancel").textContent = done ? t("Maybe later") : t("Cancel");
  const d = $("#fbdlg"); d.classList.remove("closing"); $("#fbsend").disabled = false; d.showModal(); $("#fbtext").focus();
}
document.addEventListener("click", e => { if (e.target.closest(".fblink")) openFeedback(false); });
/* asked once per device, after the first complete run (swipe or Quick pick) */
function feedbackAfterFirstRun() {
  if (!FEEDBACK_URL || S.fbAsked) return;
  S.fbAsked = true; save();
  setTimeout(() => { if (!document.querySelector("dialog[open]")) openFeedback(true); }, 1200);
}
$("#fbcancel").onclick = () => closeCard($("#fbdlg"));
$("#fbsend").onclick = async () => {
  const text = $("#fbtext").value.trim();
  if (!text) { $("#fbtext").focus(); return; }
  let last = 0; try { last = +localStorage.getItem("intoit-fb") || 0; } catch (_) {}
  if (Date.now() - last < 60000) { toast(t("One message a minute, please.")); return; }
  $("#fbsend").disabled = true;
  try {
    await fetch(FEEDBACK_URL, { method:"POST", mode:"no-cors", headers:{ "Content-Type":"text/plain;charset=utf-8" },
      body:JSON.stringify({ text:text.slice(0, 1000), lang:LANG, hp:$("#fbhp").value }) });
    try { localStorage.setItem("intoit-fb", String(Date.now())); } catch (_) {}
    $("#fbtext").value = "";
    closeCard($("#fbdlg"), () => toast(t("Sent. Thank you!")));
  } catch (err) {
    $("#fbsend").disabled = false;
    toast(t("Couldn't send. Check your connection and try again."));
  }
};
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

/* ============================================================
   INTRO
   ============================================================ */
/* stay = re-render in place (chips, body pick) without jumping to the top */
function renderIntro(stay) {
  const focused = stay && document.activeElement && document.activeElement.dataset.cat;
  $("#name").value = S.name;
  $("#pron").value = S.pron || "";
  $("#bodyline").hidden = !S.body;
  $("#bodytxt").innerHTML = (S.body === "all" ? t("Showing every question") : S.body ? `${t("I have a")} <b>${BODY[S.body]}</b>` : "")
    + (S.iam.length ? " · " + tf("I'm a {x}", { x:`<b>${esc(iamText(S.iam))}</b>` }) : "");
  $("#chips").innerHTML = CATS.map(c =>
    `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${S.cats.includes(c.id)}">${esc(c.name)} <small>${c.items.filter(([id]) => (rolesOf(c, id) ? [id * 2, id * 2 + 1] : [id * 2]).some(fits)).length}</small></button>`).join("");
  const n = answeredCount(myAns());
  const qi = queueItems(), left = qi.total - qi.at;
  $("#resumeRow").hidden = n === 0;
  $("#start").textContent = n > 0 && left > 0 ? tf("Continue · {n} left", { n:left }) : n > 0 ? "Answer the rest" : "Start swiping";
  $("#allcats").textContent = S.cats.length === CATS.length ? "Clear all" : "Select all";
  $("#goerr").hidden = true;
  $("#customSum").textContent = tf("{n} of {total} categories", { n:S.cats.length, total:CATS.length });
  if (focused) $(`.chip[data-cat="${focused}"]`).focus();
  if (!stay) show("intro");
}
$("#chips").addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  const id = b.dataset.cat;
  S.cats = S.cats.includes(id) ? S.cats.filter(x => x !== id) : CATS.map(c => c.id).filter(x => x === id || S.cats.includes(x));
  S.queue = []; S.pos = 0; S.hist = [];
  save(); renderIntro(true);
});
$("#allcats").onclick = () => { S.cats = S.cats.length === CATS.length ? [] : CATS.map(c => c.id); S.queue = []; S.pos = 0; save(); renderIntro(true); };
$("#name").addEventListener("input", e => { S.name = e.target.value.trim().slice(0, 30); save(); });
$("#pron").addEventListener("input", e => { S.pron = e.target.value.trim().slice(0, 24); save(); });
/* body pick: a card shown when answering starts (or from "Change" on the intro) */
/* body pick: a card over the deck, shown when swiping starts and no body is picked yet */
let bodyPicked = false, bodyNext = null;
function emptyDeck() { cards.forEach(el => el.remove()); cards.clear(); $("#count").textContent = ""; $("#progbar").style.width = "0"; }

/* I'm a… card: multi-select, optional; closing (Done, Skip or Esc) carries on */
let iamNext = null;
function askIam(next) {
  iamNext = next;
  const btn = ([k, l, d]) => `<button type="button" data-iam="${k}" aria-pressed="${S.iam.includes(k)}"><b>${l}</b><small>${d}</small></button>`;
  $("#iampick1").innerHTML = IAM.slice(0, 3).map(btn).join("");
  $("#iampick2").innerHTML = IAM.slice(3).map(btn).join("");
  const d = $("#iamdlg"); d.classList.remove("closing"); d.showModal();
}
$("#iamdlg").addEventListener("click", e => {
  const b = e.target.closest("[data-iam]"); if (!b) return;
  const k = b.dataset.iam;
  S.iam = S.iam.includes(k) ? S.iam.filter(x => x !== k) : IAM_KEYS.filter(x => x === k || S.iam.includes(x));
  b.setAttribute("aria-pressed", S.iam.includes(k)); save();
});
$("#iamDone").onclick = () => closeCard($("#iamdlg"));
$("#iamSkip").onclick = () => { S.iam = []; closeCard($("#iamdlg")); };
$("#iamdlg").addEventListener("close", () => {
  S.iamAsked = true; save(); renderIntro(true);
  const next = iamNext; iamNext = null; if (next) next();
});
function askBody(next) {
  bodyNext = next || beginSwipe;
  if (bodyNext === beginPick) show("pick");
  else { emptyDeck(); show("deck"); }
  const dlg = $("#bodydlg");
  dlg.classList.remove("closing");
  document.querySelectorAll("#bodypick button").forEach(b => { b.classList.remove("picked"); b.setAttribute("aria-pressed", b.dataset.body === S.body); });
  bodyPicked = false;
  dlg.showModal();
}
$("#bodypick").addEventListener("click", e => {
  const b = e.target.closest("button"), dlg = $("#bodydlg");
  if (!b || dlg.classList.contains("closing")) return;
  if (b.dataset.body !== S.body) { S.body = b.dataset.body; S.queue = []; S.pos = 0; S.hist = []; save(); }
  document.querySelectorAll("#bodypick button").forEach(x => x.setAttribute("aria-pressed", x === b));
  bodyPicked = true;
  b.classList.add("picked"); dlg.classList.add("closing");
  setTimeout(() => { dlg.close(); bodyNext(); }, reduce ? 0 : 340);
});
$("#bodyclose").onclick = () => $("#bodydlg").close();
/* closed without picking (Not now, Esc): back to the start page */
$("#bodydlg").addEventListener("close", () => { if (!bodyPicked) renderIntro(); });
$("#bodychange").onclick = () => askBody();
$("#quick").onclick = () => {
  const err = $("#goerr");
  if (!S.adult) { ageGate(); return; }
  if (!S.cats.length) { err.textContent = "Pick at least one category to cover."; err.hidden = false; $("#custom").open = true; return; }
  beginPick();
};

/* ============================================================
   QUICK PICK
   One category per screen. Single items cycle on tap: nothing > Yes > Love it > Curious > nothing.
   Two-role items open a small card with a row per role. Untouched items stay unanswered.
   ============================================================ */
let pickI = 0, pickDesc = true;  /* descriptions always show in Quick pick */
/* undo for Quick pick: each step remembers the slots it changed, their old values and the category it was on */
let pickHist = [];
function pickChange(slots, set) {
  const step = { at:pickI, old:slots.map(s => [s, S.answers[s]]) };
  set();
  if (step.old.some(([s, v]) => S.answers[s] !== v)) { pickHist.push(step); if (pickHist.length > 200) pickHist.shift(); }
  $("#pickUndo").disabled = !pickHist.length;
}
function pickUndo() {
  const step = pickHist.pop(); if (!step) return;
  for (const [s, v] of step.old) { if (v) S.answers[s] = v; else delete S.answers[s]; }
  dirtyDeck(); save();
  const moved = Math.sign(step.at - pickI);
  pickI = step.at; renderPick();
  if (moved) slidePick(moved);
  $("#pickUndo").disabled = !pickHist.length;
}
const pickCats = () => CATS.filter(c => S.cats.includes(c.id) && mySlots(c.id).length);
const itemSlots = (c, id) => (rolesOf(c, id) ? [id * 2, id * 2 + 1] : [id * 2]).filter(fits);
const SHORT = { 1:t("No"), 2:t("Yes"), 3:t("Love it"), 4:t("Curious") };
const CYCLE = { 0:2, 1:2, 2:3, 3:4, 4:0 };
function beginPick() {
  if (!S.body) { askBody(beginPick); return; }
  const cats = pickCats();
  /* start at the first category that still has something unanswered */
  const first = cats.findIndex(c => mySlots(c.id).some(s => !S.answers[s]));
  pickI = Math.max(0, Math.min(pickI, cats.length - 1));
  if (first > -1 && pickI === 0) pickI = first;
  pickHist = []; $("#pickUndo").disabled = true;
  renderPick(); show("pick");
  pickHint();
}
function pickHint() { if (!S.seenPick) { $("#pickhint").showModal(); startTapDemo(); } }
/* looping demo: one tag tapped again and again, nothing > Yes > Love it > Curious > nothing */
let tapTimer = null;
function startTapDemo() {
  const seq = [0, 2, 3, 4, 0];
  const caps = [t("1 tap"), t("2 taps"), t("3 taps"), t("4 taps")];
  const outs = [ANS[2].label, ANS[3].label, ANS[4].label, t("Clear")];
  $("#tapLabel").textContent = CATS[0].items[1][1];
  $("#tapSteps").innerHTML = caps.map((c, i) => `<span>${esc(c)} · ${esc(outs[i])}</span>`).join("");
  let k = 0;
  const step = () => {
    const tag = $("#tapTag"), v = seq[k];
    tag.className = "qtag a-" + v;
    $("#tapEm").textContent = v ? ANS[v].label : "\u00a0";
    $("#tapSteps").querySelectorAll("span").forEach((x, i) => x.classList.toggle("on", i === k - 1));
    if (k > 0 && !reduce) {
      const dot = $("#tapDot"); dot.classList.remove("on"); void dot.offsetWidth; dot.classList.add("on");
      tag.classList.remove("pop"); void tag.offsetWidth; tag.classList.add("pop");
    }
    k = (k + 1) % seq.length;
  };
  clearInterval(tapTimer); step(); tapTimer = setInterval(step, 1100);
}
$("#pickhintOk").onclick = () => closeCard($("#pickhint"));
$("#pickhint").addEventListener("close", () => { clearInterval(tapTimer); S.seenPick = true; save(); });
/* blanks count as No once you move on */
function blanksToNo(cats) {
  let n = 0;
  for (const c of cats) for (const s of mySlots(c.id)) if (!S.answers[s]) { S.answers[s] = 1; n++; }
  if (n) { dirtyDeck(); save(); }
  return n;
}
/* answers changed outside the swipe deck: rebuild its queue next time it starts */
const dirtyDeck = () => { S.queue = []; S.pos = 0; S.hist = []; };
const SYM = { 2:"✓", 3:"♥", 4:"?", 1:"✕" };
function tagHtml(c, id, label, desc) {
  const slots = itemSlots(c, id); if (!slots.length) return "";
  const vals = slots.map(s => S.answers[s] || 0);
  const multi = slots.length > 1;
  const ink = vals.includes(3) ? 3 : vals.includes(2) ? 2 : vals.includes(4) ? 4 : vals.every(v => v === 1) ? 1 : 0;
  let em = "";
  if (multi) {
    const parts = slots.map(s => S.answers[s] && S.answers[s] !== 1 ? `${sideTag(c, SLOTS.get(s).ri)} ${SYM[S.answers[s]]}` : "").filter(Boolean);
    em = parts.length ? parts.join(" · ") : vals.every(v => v === 1) ? t("Neither") : t("Pick who") + " +";
  } else {
    const d = SLOTS.get(slots[0]);
    em = [rolesOf(c, id) ? sideTag(c, d.ri) : "", vals[0] ? SHORT[vals[0]] : ""].filter(Boolean).join(" · ");
  }
  const sizes = multi
    ? [t("Pick who") + " +", t("Neither"), slots.map(s => `${sideTag(c, SLOTS.get(s).ri)} ${SYM[3]}`).join(" · ")]
    : [SHORT[2], SHORT[3], SHORT[4], SHORT[1]].map(x => rolesOf(c, id) ? `${sideTag(c, SLOTS.get(slots[0]).ri)} · ${x}` : x);
  return `<button type="button" class="qtag a-${ink}${multi ? " multi" : ""}" data-item="${id}" aria-label="${esc(label)}${em ? ", " + esc(em) : ""}">${esc(label)}<em>${sizes.map(x => `<i aria-hidden="true">${esc(x)}</i>`).join("")}<b>${esc(em)}</b></em>${pickDesc && desc ? `<small>${esc(desc)}</small>` : ""}</button>`;
}
function renderPick() {
  const cats = pickCats();
  if (!cats.length) { renderIntro(); return; }
  const c = cats[pickI];
  $("#pickCount").textContent = `${pickI + 1} / ${cats.length}`;
  $("#pickbar").style.width = ((pickI + 1) / cats.length * 100).toFixed(1) + "%";
  $("#pickbar").classList.toggle("wet", pickI + 1 < cats.length);
  $("#pickTitle").className = "display ov"; $("#pickTitle").dataset.t = c.name; $("#pickTitle").textContent = c.name;
  fitWide($("#pickTitle"));
  $("#pickHow").textContent = c.items.some(([id]) => itemSlots(c, id).length > 1)
    ? tf("Tap what you're into. Tap again for Love it, then Curious, then clear. Tags marked + ask who first. Blanks count as No.")
    : tf("Tap what you're into. Tap again for Love it, then Curious, then clear. Blanks count as No.");
  $("#qtags").innerHTML = c.items.map(([id, label, desc]) => tagHtml(c, id, label, desc)).join("");
  $("#pickPrev").disabled = pickI === 0;
  $("#pickNext").textContent = pickI < cats.length - 1 ? tf("Next: {cat}", { cat:cats[pickI + 1].name }) : t("Done · see my sheet");
  $("#pickRest").hidden = pickI >= cats.length - 1;
}
/* the next category comes in from the right, the previous one from the left */
/* shrink a big heading until its longest word fits the width (e.g. CONFIGURATIONS on a phone) */
function fitWide(el) {
  el.classList.add("measuring"); el.style.fontSize = "";
  const r = document.createRange(), box = el.getBoundingClientRect();
  const over = () => { r.selectNodeContents(el); return [...r.getClientRects()].some(x => x.right > box.right + 1); };
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (size > 24 && over()) { size -= 2; el.style.fontSize = size + "px"; }
  el.classList.remove("measuring");
}
function slidePick(dir) {
  for (const sel of ["#pickTitle", "#qtags"]) $(sel).animate([{ opacity:.2, transform:reduce ? "none" : `translateX(${dir * 16}px)` }, { opacity:1, transform:"none" }], { duration:260, easing:"cubic-bezier(.16,1,.3,1)" });
}
$("#qtags").addEventListener("click", e => {
  const b = e.target.closest(".qtag"); if (!b) return;
  const c = pickCats()[pickI], id = +b.dataset.item, slots = itemSlots(c, id);
  if (slots.length > 1) { openItem(c, id); return; }
  const s = slots[0], next = CYCLE[S.answers[s] || 0];
  pickChange([s], () => { if (next) S.answers[s] = next; else delete S.answers[s]; });
  dirtyDeck(); save();
  const item = c.items.find(x => x[0] === id);
  b.outerHTML = tagHtml(c, ...item);
  const nb2 = $(`.qtag[data-item="${id}"]`); nb2.classList.add("pop"); nb2.focus();
  if (next === 3) burstAt(nb2);
  if (navigator.vibrate) navigator.vibrate(6);
});
$("#pickUndo").onclick = pickUndo;
document.addEventListener("keydown", e => {
  if ($("#pick").hidden || document.querySelector("dialog[open]") || !$("#cover").hidden || e.target.matches("input")) return;
  if (e.key === "Backspace" || e.key.toLowerCase() === "z") { e.preventDefault(); pickUndo(); }
});
$("#pickPrev").onclick = () => { if (pickI > 0) { pickI--; renderPick(); scrollTo(0, 0); slidePick(-1); } };
$("#pickNext").onclick = () => {
  const cats = pickCats();
  pickChange(mySlots(cats[pickI].id), () => blanksToNo([cats[pickI]]));
  if (pickI < cats.length - 1) { pickI++; renderPick(); scrollTo(0, 0); slidePick(1); shineBar($("#pickbar")); }
  else { pickI = 0; renderResults(); feedbackAfterFirstRun(); }
};
$("#pickRest").onclick = () => {
  const cats = pickCats(), n = blanksToNo(cats.slice(pickI));
  pickI = 0; renderResults();
  toast(n ? tf("Marked {n} blank answers as No.", { n }) : t("Nothing left blank."));
  feedbackAfterFirstRun();
};
$("#pickHome").onclick = () => renderIntro();
$("#pickList").onclick = () => renderResults();

/* two-role item card */
let itemOpen = null;
function openItem(c, id) {
  itemOpen = { c, id };
  const item = c.items.find(x => x[0] === id);
  $("#itemCat").textContent = c.name;
  $("#itemT").textContent = item[1];
  $("#itemDesc").textContent = item[2] || "";
  $("#itemDesc").hidden = !item[2];
  renderItemRoles();
  const d = $("#itemdlg"); d.classList.remove("closing"); d.showModal();
}
function renderItemRoles() {
  const { c, id } = itemOpen;
  $("#itemRoles").innerHTML = itemSlots(c, id).map(s => { const d = SLOTS.get(s);
    return `<div><div class="rl">${esc(d.phrase || d.role[0])}</div><div class="opts">${ORDER.map(a =>
      `<button type="button" class="a-${a}" data-set="${s}" data-a="${a}" aria-pressed="${S.answers[s] === a}">${ANS[a].label}</button>`).join("")}</div></div>`; }).join("");
}
$("#itemRoles").addEventListener("click", e => {
  const b = e.target.closest("[data-set]"); if (!b) return;
  const s = +b.dataset.set, a = +b.dataset.a;
  pickChange([s], () => { if (S.answers[s] === a) delete S.answers[s]; else S.answers[s] = a; });
  dirtyDeck(); save(); renderItemRoles();
  if (S.answers[s] === 3) burstAt($(`#itemRoles [data-set="${s}"][data-a="3"]`));
});
$("#itemDone").onclick = () => closeCard($("#itemdlg"));
$("#itemdlg").addEventListener("close", () => {
  if (!itemOpen) return;
  const { c, id } = itemOpen; itemOpen = null;
  const item = c.items.find(x => x[0] === id), old = $(`.qtag[data-item="${id}"]`);
  if (old) { old.outerHTML = tagHtml(c, ...item); $(`.qtag[data-item="${id}"]`).classList.add("pop"); }
});
$("#start").onclick = () => {
  const err = $("#goerr");
  if (!S.adult) { ageGate(); return; }
  if (!S.cats.length) { err.textContent = "Pick at least one category to cover."; err.hidden = false; $("#custom").open = true; return; }
  beginSwipe();
};
function beginSwipe() {
  if (!S.body) { askBody(); return; }
  if (S.pos >= S.queue.length) buildQueue();
  if (!S.queue.length) { toast("You've answered everything here."); renderResults(); return; }
  startDeck();
}
$("#toResults").onclick = () => renderResults();
/* Start over: confirm in a card, close with the same drop-away as the body card */
function closeCard(dlg, then) {
  dlg.classList.add("closing");
  setTimeout(() => { dlg.close(); dlg.classList.remove("closing"); if (then) then(); }, reduce ? 0 : 340);
}
$("#restart").onclick = () => { const d = $("#resetdlg"); d.classList.remove("closing"); d.showModal(); $("#resetno").focus(); };
$("#resetno").onclick = () => closeCard($("#resetdlg"));
$("#resetyes").onclick = () => closeCard($("#resetdlg"), () => {
  const keepAdult = S.adult;
  S = fresh(); S.adult = keepAdult; S.catsSeen = CATS.map(c => c.id); save(); renderIntro();
  toast("Cleared. Fresh sheet.");
});
/* Queue entries:
   number      one slot, answered on the usual scale (No / Yes / Love it / Curious)
   "w<id>"     who card for a two-role item: left neither, right both, up role 1, down role 2
   "i<id>.<m>" how-much card for the roles picked on the who card (m: 1 = role 1, 2 = role 2, 3 = both)
   A who card only shows when both roles fit and neither is answered yet; otherwise the slots go one by one. */
const isWho = q => typeof q === "string" && q[0] === "w";
const isHow = q => typeof q === "string" && q[0] === "i";
const qId = q => typeof q === "number" ? SLOTS.get(q).id : parseInt(q.slice(1), 10);
const qMask = q => +q.split(".")[1];
const qCat = q => typeof q === "number" ? SLOTS.get(q).cat : SLOTS.get(qId(q) * 2).cat;
const qSlots = q => typeof q === "number" ? [q] : isWho(q) ? [qId(q) * 2, qId(q) * 2 + 1] : [1, 2].filter(b => qMask(q) & b).map(b => qId(q) * 2 + b - 1);
function buildQueue() {
  S.queue = [];
  for (const c of CATS) if (S.cats.includes(c.id)) for (const [id] of c.items) {
    const slots = (rolesOf(c, id) ? [id * 2, id * 2 + 1] : [id * 2]).filter(s => fits(s) && !S.answers[s]);
    S.queue.push(...slots);
  }
  S.pos = 0; S.hist = []; save();
}

/* ============================================================
   DECK
   ============================================================ */
const pile = $("#pile"), stage = $("#stage");
const cards = new Map();
let busy = false;
let unfileT;
/* which way each answered card left, so undo can bring it back from there */
const flown = new Map();
const EASE_OUT = "cubic-bezier(.16,1,.3,1)";
/* where a card goes for each answer: [x, y, tilt] */
const offPage = a => ({ 2:[innerWidth * 1.2, 40, 22], 1:[-innerWidth * 1.2, 40, -22], 3:[0, -innerHeight * 1.1, -6], 4:[0, innerHeight * 1.1, 6] })[a];
/* undo: the page comes back from the side it was filed to, its stamp lifting off as it lands */
function flyBack(el, q, a) {
  if (reduce) { el.animate([{ opacity:0 }, { opacity:1 }], { duration:200, easing:"linear" }); return; }
  const [x, y, tilt] = offPage(a);
  el.animate([{ transform:`translate(${x * .85}px,${y * .85}px) rotate(${tilt}deg)` }, { transform:"none" }], { duration:420, easing:EASE_OUT });
  const stamp = el.querySelector(".stamp"), word = isWho(q) ? dirWords(q)[a] : ANS[a].stamp;
  stamp.className = "stamp " + (isWho(q) && a > 2 ? "s-w" : "s-" + a) + (word.length > 7 ? " small" : "");
  stamp.textContent = word;
  stamp.style.transform = "translate(-50%,-50%) rotate(-12deg)";
  stamp.animate([{ opacity:1 }, { opacity:1, offset:.55 }, { opacity:0 }], { duration:620, easing:"ease-out" });
}
/* a new touch or key takes over at once from a card still on its way back */
const settle = el => el.getAnimations({ subtree:true }).forEach(x => x.finish());

function startDeck() { cards.forEach(el => el.remove()); cards.clear(); show("deck"); renderDeck(true); }

function makeCard(q) {
  const id = qId(q), cat = qCat(q);
  const d = typeof q === "number" ? SLOTS.get(q) : SLOTS.get(id * 2);
  const inCat = S.queue.filter(x => qCat(x) === cat && !isHow(x));
  const idx = inCat.indexOf(isHow(q) ? "w" + id : q) + 1;
  let role = "";
  if (isWho(q)) role = `<div class="role"><b class="who">${t("Who's it for?")}</b><span>${esc(tf("{a} or {b}, both, or neither", { a:cat.roles[0][0], b:cat.roles[1][0] }))}</span></div>`;
  else if (isHow(q)) { const m = qMask(q); role = `<div class="role"><b>${m === 3 ? t("Both") : esc(cat.roles[m - 1][0])}</b><span>${esc(tf("{role} · how into it?", { role:m === 3 ? cat.roles[0][0] + " + " + cat.roles[1][0].toLowerCase() : cat.roles[m - 1][1] }))}</span></div>`; }
  else if (d.phrase) role = `<div class="role"><b class="side s${d.ri}">${esc(sideTag(cat, d.ri))}</b></div>`;
  else if (d.role) role = `<div class="role"><b>${esc(d.role[0])}</b><span>${esc(d.role[1])}</span></div>`;
  const title = typeof q === "number" && d.phrase ? d.phrase : d.label;
  const el = document.createElement("article");
  el.className = "card";
  el.dataset.q = q;
  el.setAttribute("aria-label", isWho(q) ? tf("{label}, who is it for?", { label:d.label }) : (typeof q === "number" && d.phrase ? `${d.phrase}, ${sideTag(cat, d.ri)}` : `${d.label}${d.role && !isHow(q) ? ", " + d.role[0] : ""}`));
  el.innerHTML = `
    <div class="tint"></div>
    <div class="head"><span class="cat">${esc(cat.name)}</span><span class="pg">${idx} / ${inCat.length}</span></div>
    ${role}
    <h2 class="name display ov${title.length > 28 ? " long" : ""}" data-t="${esc(nb(title))}">${esc(nb(title))}</h2>
    ${d.desc ? `<p class="desc"><span>${esc(d.desc)}</span></p>` : ""}
    <div class="stamp"></div>`;
  return el;
}
/* the four directions' words for the card on top */
function dirWords(q) {
  if (isWho(q)) { const R = qCat(q).roles; return { 1:t("Neither"), 2:t("Both"), 3:R[0][0], 4:R[1][0] }; }
  return { 1:t("No"), 2:t("Yes"), 3:t("Love it"), 4:t("Curious") };
}
function setMode(q) {
  const w = dirWords(q), who = isWho(q);
  stage.querySelectorAll(".hint").forEach(h => h.querySelector("span").textContent = w[h.dataset.a]);
  $("#tabs").classList.toggle("who", who);
  document.querySelectorAll(".tab").forEach(b => {
    const a = +b.dataset.a;
    b.querySelector("span").textContent = w[a];
    b.querySelector("use").setAttribute("href", "#i-" + (who ? { 1:"x", 2:"check", 3:"up", 4:"down" } : { 1:"x", 2:"check", 3:"heart", 4:"maybe" })[a]);
  });
  if (who && !S.seenWho && !$("#whodlg").open) $("#whodlg").showModal();
}
$("#whook").onclick = () => $("#whodlg").close();
$("#whodlg").addEventListener("close", () => { S.seenWho = true; save(); });
/* refit once the display font has loaded: the fallback font is wider and would leave titles too small */
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.querySelectorAll("#pile .card, .card").forEach(fitName));
function fitName(el) {
  const n = el.querySelector(".name"); if (!n) return;
  let size = Math.min(58, Math.max(38, el.clientWidth / 5));
  n.style.overflowWrap = "normal";
  n.classList.add("fitting");  /* measure the text alone, not its offset overprint */
  n.style.fontSize = size + "px";
  const probe = () => n.scrollWidth > n.clientWidth + 5;
  while (size > 26 && (probe() || n.offsetHeight > el.clientHeight * 0.52)) { size -= 2; n.style.fontSize = size + "px"; }
  if (probe()) n.style.overflowWrap = "break-word";
  n.classList.remove("fitting");
}
function renderDeck(initial) {
  const want = S.queue.slice(S.pos, S.pos + 3);
  for (const [s, el] of cards) if (!want.includes(s)) { el.remove(); cards.delete(s); }
  if (want.length) setMode(want[0]);
  want.forEach((s, i) => {
    let el = cards.get(s);
    if (!el) { el = makeCard(s); cards.set(s, el); pile.appendChild(el); fitName(el); }
    el.dataset.depth = i;
    el.style.zIndex = 10 - i;
    if (i > 0) { el.style.transform = ""; }
  });
  const done = S.queue.length ? S.pos / S.queue.length : 1;
  $("#progbar").style.width = (done * 100).toFixed(2) + "%";
  $("#progbar").classList.toggle("wet", done > 0 && done < 1);
  const qi = queueItems();
  if (S.queue[S.pos] !== undefined) $("#deckTitle").textContent = qCat(S.queue[S.pos]).name;
  $("#count").textContent = `${Math.min(qi.at + 1, qi.total)} / ${qi.total}`;
  $("#undo").disabled = !S.hist.length;
  if (S.pos >= S.queue.length) {
    toast("That's the whole stack. Here's your sheet.");
    setTimeout(renderResults, initial ? 0 : 350);
    if (!initial) feedbackAfterFirstRun();
  }
}
const topCard = () => pile.querySelector('.card[data-depth="0"]');

function setDrag(el, a, p) {
  const tint = el.querySelector(".tint"), stamp = el.querySelector(".stamp");
  stage.classList.toggle("dragging", !!a);
  stage.querySelectorAll(".hint").forEach(h => h.classList.toggle("on", +h.dataset.a === a));
  if (!a) { tint.style.opacity = 0; stamp.style.opacity = 0; return; }
  tint.className = "tint t-" + a;
  tint.style.opacity = Math.min(1, p);
  const q = S.queue[S.pos], who = isWho(q), word = who ? dirWords(q)[a] : ANS[a].stamp;
  stamp.className = "stamp " + (who && a > 2 ? "s-w" : "s-" + a) + (word.length > 7 ? " small" : "");
  stamp.textContent = word;
  stamp.style.opacity = Math.min(1, p * 1.2);
  stamp.style.transform = `translate(-50%,-50%) rotate(-12deg) scale(${1.15 - Math.min(1, p) * .15})`;
}

/* a small burst of riso dots (mostly pink, a few blue) from a point; only for Love it */
function burst(x, y, host) {
  if (reduce) return;
  /* inside an open dialog the dots must live in the dialog, or they'd sit under it */
  host = host || document.body;
  let ox = 0, oy = 0, pos = "fixed";
  if (host !== document.body) { const hb = host.getBoundingClientRect(); ox = hb.left - host.scrollLeft; oy = hb.top - host.scrollTop; pos = "absolute"; }
  const n = 16;
  for (let i = 0; i < n; i++) {
    const d = document.createElement("i");
    const size = 5 + Math.random() * 7, ang = (i / n) * Math.PI * 2 + Math.random() * .5, dist = 46 + Math.random() * 60;
    d.className = "dotfx";
    d.style.cssText = `position:${pos};left:${x - ox}px;top:${y - oy}px;width:${size}px;height:${size}px;background:${i % 4 ? "var(--pink)" : "var(--blue)"}`;
    host.appendChild(d);
    d.animate([
      { transform:"translate(-50%,-50%) scale(.3)", opacity:1 },
      { transform:`translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(1)`, opacity:1, offset:.6 },
      { transform:`translate(calc(-50% + ${Math.cos(ang) * dist * 1.15}px), calc(-50% + ${Math.sin(ang) * dist * 1.15 + 18}px)) scale(.6)`, opacity:0 },
    ], { duration:650 + Math.random() * 250, easing:"cubic-bezier(.2,.8,.3,1)" }).onfinish = () => d.remove();
  }
}
const burstAt = el => { const b = el.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, el.closest("dialog[open]")); };
/* shine the progress bar when a category is done */
function shineBar(bar) {
  if (reduce) return;
  const p = bar.parentElement; p.classList.remove("shine"); void p.offsetWidth; p.classList.add("shine");
  setTimeout(() => p.classList.remove("shine"), 900);
}
function answer(a, viaButton) {
  if (busy) return;
  const el = topCard(); if (!el) return;
  busy = true;
  settle(el);
  pile.classList.remove("unfiling");
  const q = S.queue[S.pos];
  flown.set(q, a);
  setDrag(el, a, 1);
  const to = offPage(a);
  el.classList.remove("held");
  if (reduce) { el.style.opacity = 0; }
  else {
    el.style.transition = `transform ${viaButton ? 420 : 300}ms cubic-bezier(.5,0,.75,0), opacity .3s`;
    requestAnimationFrame(() => { el.style.transform = `translate(${to[0]}px,${to[1]}px) rotate(${to[2]}deg)`; });
  }
  if (navigator.vibrate) navigator.vibrate(8);
  if (a === 3 && !isWho(q)) { const b = el.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + Math.min(b.height / 2, 140)); }
  setTimeout(() => {
    if (isWho(q)) {
      /* who: neither = No on both; one side = No on the other, then ask how much; both = ask for both */
      const [s1, s2] = qSlots(q), m = { 1:0, 2:3, 3:1, 4:2 }[a];
      if (!(m & 1)) S.answers[s1] = 1;
      if (!(m & 2)) S.answers[s2] = 1;
      if (m) S.queue.splice(S.pos + 1, 0, `i${qId(q)}.${m}`);
    } else for (const s of qSlots(q)) S.answers[s] = a;
    S.hist.push(S.pos); S.pos++; save();
    const nextQ = S.queue[S.pos];
    if (nextQ === undefined || qCat(nextQ) !== qCat(q)) shineBar($("#progbar"));
    el.remove(); cards.delete(q);
    stage.classList.remove("dragging");
    stage.querySelectorAll(".hint").forEach(x => x.classList.remove("on"));
    busy = false;
    renderDeck();
  }, viaButton ? 380 : 270);
}
function skip(n) {
  if (busy || S.pos >= S.queue.length) return;
  S.hist.push(S.pos); S.pos = Math.min(S.queue.length, S.pos + (n || 1)); save();
  renderDeck();
}
function undo() {
  if (busy || !S.hist.length) return;
  const p = S.hist.pop();
  /* read the direction before the answer is erased; skipped cards have none */
  const back = S.queue[p], from = flown.get(back) || (isWho(back) ? 0 : S.answers[qSlots(back)[0]]);
  flown.delete(back);
  const whoIds = new Set();
  for (let i = p; i < S.pos; i++) { for (const s of qSlots(S.queue[i])) delete S.answers[s]; if (isWho(S.queue[i])) whoIds.add(qId(S.queue[i])); }
  /* a who card being undone takes its follow-up how-much card with it */
  S.queue = S.queue.filter((q, i) => i <= p || !(isHow(q) && whoIds.has(qId(q))));
  S.pos = p; save();
  const s = S.queue[p];
  const el = cards.get(s); if (el) { el.remove(); cards.delete(s); }
  /* the sheet dropping off the bottom stays until the pile above has moved into its place */
  const want = S.queue.slice(p, p + 3);
  for (const [k, c] of cards) if (!want.includes(k)) { cards.delete(k); c.style.zIndex = 7; setTimeout(() => c.remove(), 380); }
  pile.classList.add("unfiling");
  clearTimeout(unfileT); unfileT = setTimeout(() => pile.classList.remove("unfiling"), 420);
  renderDeck();
  const t = cards.get(s); if (t) { if (from) flyBack(t, s, from); else t.classList.add("enter"); }
}

let drag = null;
pile.addEventListener("pointerdown", e => {
  const el = e.target.closest('.card[data-depth="0"]');
  if (!el || busy) return;
  settle(el);
  el.setPointerCapture(e.pointerId);
  el.classList.add("held");
  drag = { el, x:e.clientX, y:e.clientY, t:performance.now(), dx:0, dy:0 };
});
pile.addEventListener("pointermove", e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.dx = dx; drag.dy = dy;
  drag.el.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * .05}deg)`;
  const ax = Math.abs(dx), ay = Math.abs(dy), dist = Math.max(ax, ay);
  const a = dist < 18 ? 0 : ax > ay ? (dx > 0 ? 2 : 1) : (dy < 0 ? 3 : 4);
  setDrag(drag.el, a, (dist - 18) / 90);
});
function endDrag(e) {
  if (!drag) return;
  const { el, dx, dy, t } = drag; drag = null;
  const ax = Math.abs(dx), ay = Math.abs(dy), dist = Math.max(ax, ay);
  const v = dist / Math.max(1, performance.now() - t);
  const a = ax > ay ? (dx > 0 ? 2 : 1) : (dy < 0 ? 3 : 4);
  if (dist > 100 || (dist > 45 && v > .6)) { answer(a); return; }
  el.classList.remove("held");
  el.style.transform = "";
  setDrag(el, 0, 0);
}
pile.addEventListener("pointerup", endDrag);
pile.addEventListener("pointercancel", endDrag);

document.querySelectorAll(".tab").forEach(b => b.onclick = () => answer(+b.dataset.a, true));
$("#skip").onclick = () => skip(1);
$("#skipcat").onclick = () => {
  const q = S.queue[S.pos]; if (q === undefined) return;
  const cat = qCat(q);
  let n = 0; while (S.pos + n < S.queue.length && qCat(S.queue[S.pos + n]) === cat) n++;
  skip(n);
  toast(tf("Skipped {cat}. You can come back to it later.", { cat:cat.name }));
};
$("#undo").onclick = undo;
$("#deckHome").onclick = () => renderIntro();
$("#deckList").onclick = () => renderResults();
document.addEventListener("keydown", e => {
  if ($("#deck").hidden || document.querySelector("dialog[open]") || !$("#cover").hidden || e.target.matches("input")) return;
  const k = { ArrowRight:2, ArrowLeft:1, ArrowUp:3, ArrowDown:4 }[e.key];
  if (k) { e.preventDefault(); answer(k, true); }
  else if (e.key === "Backspace" || e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  else if (e.key.toLowerCase() === "s") skip(1);
});

/* ============================================================
   RESULTS (mine, shared, compare)
   ============================================================ */
let view = "answer", openRow = null, shared = null;

function tallyHtml(ans) {
  const c = { 1:0, 2:0, 3:0, 4:0 };
  for (const v of Object.values(ans)) c[v]++;
  const total = c[1] + c[2] + c[3] + c[4] || 1;
  return `<div>
    <div class="tally" role="img" aria-label="${ORDER.map(a => `${ANS[a].label}: ${c[a]}`).join(", ")}">
      ${ORDER.map(a => `<i class="a-${a}" style="flex-grow:${c[a] / total}"></i>`).join("")}
    </div>
    <div class="legend">${ORDER.map(a => `<div><span class="sw a-${a}"></span>${ANS[a].label}<b>${c[a]}</b></div>`).join("")}</div>
  </div>`;
}
/* One answer, grouped by category. Both roles with the same answer collapse into one entry ("both"). */
function groupByCat(ans, a, phrases) {
  const out = [];
  for (const c of CATS) {
    const entries = [];
    for (const [id, label] of c.items) {
      const roles = rolesOf(c, id) || [null];
      const hit = roles.map((r, ri) => ans[id * 2 + ri] === a);
      if (!hit.some(Boolean)) continue;
      const role = !rolesOf(c, id) ? "" : hit.every(Boolean) ? "both" : c.roles[hit.indexOf(true)][0].toLowerCase();
      /* on the sheet a single side reads as its sentence ("Spitting on your partner"); both sides keep the name + "both" */
      if (phrases && role && role !== "both") { const d = SLOTS.get(id * 2 + hit.indexOf(true)); entries.push({ label:d.phrase || label, role:"" }); }
      else entries.push({ label, role });
    }
    if (entries.length) out.push({ cat:c, entries });
  }
  return out;
}
function catMixHtml(ans) {
  const rows = CATS.map(c => {
    const n = { 1:0, 2:0, 3:0, 4:0 };
    for (const s of CAT_SLOTS[c.id]) if (ans[s]) n[ans[s]]++;
    const done = n[1] + n[2] + n[3] + n[4];
    if (!done) return "";
    return `<div class="mixrow">
      <span class="mixname">${esc(c.name)}</span>
      <span class="mixbar" role="img" aria-label="${esc(c.name)}: ${ORDER.map(a => `${ANS[a].label} ${n[a]}`).join(", ")}">${ORDER.map(a => n[a] ? `<i class="a-${a}" style="flex-grow:${n[a]}"></i>` : "").join("")}</span>
    </div>`;
  }).join("");
  return rows ? `<section class="mix"><h2 class="display">Category mix</h2><div class="mixrows">${rows}</div></section>` : "";
}
const RESULT_ORDER = [3, 4, 2, 1];
function byAnswerHtml(ans) {
  return RESULT_ORDER.map(a => {
    const groups = groupByCat(ans, a, true);
    const count = [...SLOTS.keys()].filter(s => ans[s] === a).length;
    const open = a === 3 || a === 4;
    return `<details class="group"${open ? " open" : ""}>
      <summary><h2 class="display"><span class="g-${a}">${a === 3 ? ov(ANS[a].label) : ANS[a].label}</span><small>${count}</small></h2>${icon("down")}</summary>
      ${groups.length ? groups.map(g => `<div class="catgroup"><h3 class="caps">${esc(g.cat.name)}</h3><div class="taglist">${g.entries.map(e =>
        `<span class="tag ${a === 3 || a === 2 ? "a-" + a : ""}">${esc(e.label)}${e.role ? ` <em>${esc(t(e.role))}</em>` : ""}</span>`).join("")}</div></div>`).join("")
        : `<p class="empty">Nothing here yet.</p>`}
    </details>`;
  }).join("");
}
function mini(a) { return a ? `<span class="mini a-${a}">${ANS[a].label}</span>` : `<span class="mini a-0">—</span>`; }
function byCategoryHtml(ans, editable) {
  return CATS.map(c => `<section class="catblock">
    <h2 class="display">${esc(c.name)}</h2>
    <div class="rows">${c.items.map(([id, label]) => {
      const all = rolesOf(c, id) || [null];
      /* [role, roleIndex] pairs; on my own sheet, only the roles that fit my body */
      const roles = all.map((r, ri) => [r, ri]).filter(([r, ri]) => !editable || fits(id * 2 + ri));
      if (!roles.length) return "";
      const only = roles.length < all.length ? roles[0][0] : null;
      const key = c.id + id;
      const open = editable && openRow === key;
      return `<div class="row">
        <${editable ? `button type="button" aria-expanded="${open}"` : "div"} class="top" data-row="${key}">
          <span class="nm">${esc(only ? SLOTS.get(id * 2 + roles[0][1]).phrase || label : label)}</span>
          <span class="minis">${roles.map(([r, ri]) => `${r && roles.length > 1 ? `<span class="sl">${esc(sideTag(c, ri))}</span>` : ""}${mini(ans[id * 2 + ri])}`).join("")}</span>
        </${editable ? "button" : "div"}>
        ${open ? `<div class="editor">${roles.map(([r, ri]) => { const s = id * 2 + ri;
          return `<div>${r ? `<div class="rl">${esc(SLOTS.get(s).phrase || r[0])}</div>` : ""}<div class="opts">${ORDER.map(a =>
            `<button type="button" class="a-${a}" data-set="${s}" data-a="${a}" aria-pressed="${ans[s] === a}">${ANS[a].label}</button>`).join("")}</div></div>`; }).join("")}</div>` : ""}
      </div>`; }).join("")}</div>
  </section>`).join("");
}

function renderResults() {
  shared = null;
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  const mine = myAns();
  const n = answeredCount(mine), total = myTotal(), some = n > 0;
  const left = total - n;
  const r = $("#results");
  r.innerHTML = `
    <div class="rtop">
      <button class="iconbtn" id="rHome" type="button" aria-label="Back to start">${icon("back")}</button>
      <span class="word"><span class="ov" data-t="INTO IT?">INTO IT?</span></span>
      ${themeBtn()}
    </div>
    <header class="rhead">
      <h1 class="display">${ov(S.name ? tf("{name}'s sheet", { name:esc(S.name) }) : tf("Your sheet"))}</h1>
      ${aboutLine(S.pron, S.iam, x => tf("I'm a {x}", { x }))}
      ${S.iam.length ? `<p class="iamedit"><button class="link" id="iamEdit" type="button">${t("Change your vibe")}</button></p>`
        : some && !S.iamNudged ? `<div class="nudge"><p>${t("What's your vibe? Dom, Sub, Top, Bottom… It shows on your sheet and when you compare.")}</p><div class="nudgeact"><button class="btn small" id="iamAdd" type="button">${t("Pick your vibe")}</button><button class="iconbtn" id="iamNo" type="button" aria-label="${t("Not now")}">${icon("x")}</button></div></div>` : ""}
      <p>${tf("{n} of {total} answered.", { n, total })}${some ? tf(" Tap any item under “By category” to change it.") : ""}</p>
    </header>
    ${some ? tallyHtml(mine) : ""}
    <div class="actions">
      ${some ? `<button class="btn primary" id="shareImg" type="button">${icon("share")}Share image</button>
      <button class="btn" id="copyLink" type="button">${icon("link")}Copy link</button>` : ""}
      ${left ? `<button class="btn blue wide" id="keepGoing" type="button">${tf("Keep swiping · {n} left", { n:left })}</button>` : ""}
    </div>
    ${some ? `<div class="seg" role="tablist">
      <button role="tab" data-v="answer" aria-selected="${view === "answer"}">By answer</button>
      <button role="tab" data-v="category" aria-selected="${view === "category"}">By category</button>
    </div>
    <div id="rbody">${view === "answer" ? catMixHtml(mine) + byAnswerHtml(mine) : byCategoryHtml(mine, true)}</div>`
    : `<div class="note"><p>No answers yet. Swipe a few cards and your sheet fills in here.</p></div>`}
    ${some ? `<p class="fine"><button class="link" id="cmpPaste" type="button">${t("Compare with someone's link")}</button></p>` : ""}
    ${fbLink()}
    <p class="foot">Answers live only in this browser. The link and image carry a copy of them; anyone you send them to can see them.</p>`;
  show("results");
  $("#rHome").onclick = () => renderIntro();
  if ($("#keepGoing")) $("#keepGoing").onclick = () => {
    if (S.pos >= S.queue.length) {
      if (!S.cats.length) S.cats = CATS.map(c => c.id);
      buildQueue();
      if (!S.queue.length) { S.cats = CATS.map(c => c.id); buildQueue(); }
    }
    if (!S.adult) { ageGate(); return; }
    startDeck();
  };
  if ($("#shareImg")) $("#shareImg").onclick = () => shareImage(myAns(), S.name);
  if ($("#iamAdd")) $("#iamAdd").onclick = () => askIam(renderResults);
  if ($("#iamEdit")) $("#iamEdit").onclick = () => askIam(renderResults);
  if ($("#iamNo")) $("#iamNo").onclick = () => { S.iamNudged = true; save(); renderResults(); };
  if ($("#cmpPaste")) $("#cmpPaste").onclick = () => askSheet(x => renderCompare(x.ans, x.name, x.iam, x.pron));
  if ($("#copyLink")) $("#copyLink").onclick = copyLink;
  r.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    if (view === b.dataset.v) return;
    view = b.dataset.v; renderResults();
    $("#rbody").animate([{ opacity:.3 }, { opacity:1 }], { duration:200, easing:"ease-out" });
  });
  r.onclick = e => {
    const set = e.target.closest("[data-set]");
    if (set) {
      const s = +set.dataset.set, a = +set.dataset.a;
      if (S.answers[s] === a) delete S.answers[s]; else S.answers[s] = a;
      /* drop the edited slot from cards still to come; a who/how card for it shrinks to its other slot */
      S.queue = S.queue.flatMap((q, i) => i < S.pos || !qSlots(q).includes(s) ? [q] : qSlots(q).filter(x => x !== s && !S.answers[x] && fits(x)));
      save(); const y = scrollY; renderResults(); scrollTo(0, y); return;
    }
    const row = e.target.closest("button[data-row]");
    if (row) { openRow = openRow === row.dataset.row ? null : row.dataset.row; const y = scrollY; renderResults(); scrollTo(0, y);
      const ed = r.querySelector(".editor");
      if (ed) ed.animate([{ opacity:0, transform:reduce ? "none" : "translateY(-6px)" }, { opacity:1, transform:"none" }], { duration:200, easing:"cubic-bezier(.16,1,.3,1)" });
    }
  };
}

async function copyLink() {
  const url = shareUrl();
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) { await navigator.share({ title:t("My Into It? sheet"), url }); return; }
    await navigator.clipboard.writeText(url); toast("Link copied. Send it to whoever you like.");
  } catch (e) {
    if (e && e.name === "AbortError") return;
    prompt(t("Copy this link:"), url);
  }
}

/* a sheet from a shared link: { ans, name, iam, pron } */
function sheetFromLink(text) {
  const i = (text || "").indexOf("#"); if (i < 0) return null;
  const p = new URLSearchParams(text.slice(i + 1)); if (!p.get("s")) return null;
  try {
    return { ans:decode(p.get("s")), name:(p.get("n") || "").slice(0, 30), pron:(p.get("p") || "").slice(0, 24),
      iam:(p.get("r") || "").split(".").filter(k => IAM_KEYS.includes(k)) };
  } catch (e) { return null; }
}
/* I'm a… labels that fit together (order doesn't matter) */
const FIT = [["dom","sub"],["switch","dom"],["switch","sub"],["switch","switch"],["top","bottom"],["vers","top"],["vers","bottom"],["vers","vers"],["side","side"]];
const IAM_LABEL = k => (IAM.find(x => x[0] === k) || [k, k])[1];
function fitPairs(a, b) {
  const out = [];
  for (const [x, y] of FIT) {
    if (a.includes(x) && b.includes(y)) out.push(`${IAM_LABEL(x)} + ${IAM_LABEL(y)}`);
    else if (x !== y && a.includes(y) && b.includes(x)) out.push(`${IAM_LABEL(y)} + ${IAM_LABEL(x)}`);
  }
  return [...new Set(out)];
}
/* paste-a-link card: calls back with the sheet */
let addNext = null;
function askSheet(next) {
  addNext = next;
  const d = $("#adddlg"); d.classList.remove("closing");
  $("#addlink").value = ""; $("#adderr").hidden = true; d.showModal(); $("#addlink").focus();
}
$("#addok").onclick = () => {
  const x = sheetFromLink($("#addlink").value.trim());
  if (!x) { $("#adderr").textContent = t("That doesn't look like an Into It? link."); $("#adderr").hidden = false; return; }
  const next = addNext; addNext = null;
  closeCard($("#adddlg"), () => next && next(x));
};
$("#addcancel").onclick = () => { addNext = null; closeCard($("#adddlg")); };

/* Group compare: you plus two or more shared sheets. An item shows when everyone is into it in some role. */
function renderGroup(list) {
  const people = [{ me:true, ans:myAns(), name:t("You"), iam:S.iam, pron:S.pron }, ...list.map((x, i) => ({ ...x, name:x.name || `${tf("Someone")} ${i + 1}` }))];
  const groups = { both:[], yes:[], maybe:[] };
  for (const c of CATS) for (const [id, label] of c.items) {
    const per = people.map(pp => {
      const slots = (rolesOf(c, id) ? [0, 1] : [0]).map(ri => ({ ri, a:pp.ans[id * 2 + ri] })).filter(x => x.a && x.a !== 1 && (!pp.me || fits(id * 2 + x.ri)));
      return { best:slots.some(x => x.a === 3) ? 3 : slots.some(x => x.a === 2) ? 2 : slots.length ? 4 : 0, roles:slots.map(x => rolesOf(c, id) ? c.roles[x.ri][0].toLowerCase() : "") };
    });
    if (per.some(x => !x.best)) continue;
    const how = rolesOf(c, id) ? people.map((pp, k) => `${pp.name}: ${per[k].roles.length === 2 ? t("both") : per[k].roles[0]}`).join(" · ") : "";
    const entry = { label, how };
    if (per.every(x => x.best === 3)) groups.both.push(entry);
    else if (per.every(x => x.best !== 4)) groups.yes.push(entry);
    else groups.maybe.push(entry);
  }
  const fitsAll = [];
  for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
    const f = fitPairs(people[i].iam || [], people[j].iam || []);
    if (f.length) fitsAll.push(`${esc(people[i].name)} &amp; ${esc(people[j].name)}: ${f.map(x => `<b>${esc(x)}</b>`).join(" · ")}`);
  }
  const sec = (title, cls, items, empty) => `<section class="group">
    <h2 class="display"><span class="${cls}">${cls === "g-3" ? ov(title) : title}</span><small>${items.length}</small></h2>
    ${items.length ? `<div class="pairs">${items.map(e => `<div class="pair"><div><div class="nm">${esc(e.label)}</div>${e.how ? `<div class="how2">${esc(e.how)}</div>` : ""}</div></div>`).join("")}</div>` : `<p class="empty">${empty}</p>`}</section>`;
  const names = people.map(pp => pp.name);
  const r = $("#results");
  r.innerHTML = `
    <div class="rtop"><button class="iconbtn" id="gBack" type="button" aria-label="${t("Back to my sheet")}">${icon("back")}</button><span class="word"><span class="ov" data-t="INTO IT?">INTO IT?</span></span>${themeBtn()}</div>
    <header class="rhead">
      <h1 class="display">${ov(esc(names.slice(0, -1).join(", ")) + " &amp; " + esc(names[names.length - 1]))}</h1>
      ${people.filter(pp => pp.pron || (pp.iam && pp.iam.length)).length ? `<p class="iam">${people.filter(pp => pp.pron || (pp.iam && pp.iam.length)).map(pp => `${esc(pp.name)}: ${[pp.pron && `<span class="pron">${esc(pp.pron)}</span>`, pp.iam && pp.iam.length && `<b>${esc(iamText(pp.iam))}</b>`].filter(Boolean).join(" · ")}`).join("<br>")}</p>` : ""}
      ${fitsAll.length ? `<p class="fit">${t("Who fits:")}<br>${fitsAll.join("<br>")}</p>` : ""}
      <p>${t("Only what everyone said yes to, or is curious about. Anything anyone said no to, or skipped, stays hidden.")}</p>
      <div class="people">${list.map((x, i) => `<span class="person">${esc(people[i + 1].name)}<button type="button" data-drop="${i}" aria-label="${t("Remove")} ${esc(people[i + 1].name)}">${icon("x")}</button></span>`).join("")}
        <button class="person addp" id="addp" type="button">+ ${t("Add someone else")}</button></div>
    </header>
    ${sec(t("Everyone loves"), "g-3", groups.both, t("No shared loves yet."))}
    ${sec(t("Everyone's into"), "g-2", groups.yes, t("Nothing here yet."))}
    ${sec(t("Worth exploring"), "g-4", groups.maybe, t("Nothing here yet."))}`;
  show("results");
  r.onclick = e => {
    const d = e.target.closest("[data-drop]"); if (!d) return;
    const rest = list.filter((x, i) => i !== +d.dataset.drop);
    if (rest.length === 1) { const x = rest[0]; renderCompare(x.ans, x.name, x.iam, x.pron); } else renderGroup(rest);
  };
  $("#addp").onclick = () => askSheet(x => renderGroup([...list, x]));
  $("#gBack").onclick = () => { history.replaceState(null, "", location.pathname + location.search); renderResults(); };
}
function renderShared(ans, name, iam, pron) {
  pron = pron || "";
  iam = iam || [];
  shared = { ans, name, iam };
  const who = name || tf("Someone");
  const mine = answeredCount(myAns()) > 0;
  const r = $("#results");
  r.innerHTML = `
    <div class="rtop"><span class="word"><span class="ov" data-t="INTO IT?">INTO IT?</span></span>${themeBtn()}</div>
    <header class="rhead">
      <h1 class="display">${ov(tf("{name}'s sheet", { name:esc(who) }))}</h1>
      ${aboutLine(pron, iam, x => tf("{who} is a {x}", { who:esc(who), x }))}
      <p>${tf("{n} answers shared with you.", { n:answeredCount(ans) })}</p>
    </header>
    ${tallyHtml(ans)}
    <div class="actions">
      ${mine ? `<button class="btn primary wide" id="cmp" type="button">Compare with mine</button>` : ""}
      <button class="btn ${mine ? "" : "primary"} wide" id="own" type="button">${mine ? "Back to my sheet" : "Make my own sheet"}</button>
      <button class="link restore" id="restore" type="button">This is my sheet: restore it on this device</button>
    </div>
    <div class="seg" role="tablist">
      <button role="tab" data-v="answer" aria-selected="${view === "answer"}">By answer</button>
      <button role="tab" data-v="category" aria-selected="${view === "category"}">By category</button>
    </div>
    <div>${view === "answer" ? catMixHtml(ans) + byAnswerHtml(ans) : byCategoryHtml(ans, false)}</div>`;
  show("results");
  r.onclick = null;
  r.querySelectorAll(".seg button").forEach(b => b.onclick = () => { view = b.dataset.v; renderShared(ans, name, iam, pron); });
  if ($("#cmp")) $("#cmp").onclick = () => renderCompare(ans, name, iam, pron);
  $("#restore").onclick = () => { const d = $("#restdlg"); d.classList.remove("closing"); d.showModal(); };
  $("#restok").onclick = () => closeCard($("#restdlg"), () => {
    S.answers = { ...ans }; S.name = name || ""; S.iam = iam.slice(); S.pron = pron || ""; S.iamAsked = true; S.adult = true;
    dirtyDeck(); save();
    history.replaceState(null, "", location.pathname + location.search);
    renderResults(); toast(t("Restored. This is your sheet again."));
  });
  $("#restcancel").onclick = () => closeCard($("#restdlg"));
  $("#own").onclick = () => { history.replaceState(null, "", location.pathname + location.search); mine ? renderResults() : renderIntro(); };
}

function renderCompare(theirs, name, iam, pron) {
  pron = pron || "";
  iam = iam || [];
  const who = name || tf("Them");
  const groups = { both:[], yes:[], maybe:[] };
  for (const c of CATS) for (const [id, label] of c.items) {
    const roles = rolesOf(c, id) || [null];
    roles.forEach((r, ri) => {
      const mineS = id * 2 + ri;
      const theirS = rolesOf(c, id) && c.pair === "swap" ? id * 2 + (1 - ri) : mineS;
      const m = fits(mineS) ? S.answers[mineS] : 0, t = theirs[theirS];
      if (!m || !t || m === 1 || t === 1) return;
      const how = r ? (c.pair === "swap" ? tf("You: {a} · {who}: {b}", { a:r[0].toLowerCase(), who, b:roles[1 - ri][0].toLowerCase() }) : tf("Both: {r}", { r:r[0].toLowerCase() })) : "";
      const ph = r && SLOTS.get(mineS) && SLOTS.get(mineS).phrase;
      const entry = { label:ph || label, how:ph && c.pair === "swap" ? "" : how, m, t };
      if (m === 3 && t === 3) groups.both.push(entry);
      else if ((m === 2 || m === 3) && (t === 2 || t === 3)) groups.yes.push(entry);
      else groups.maybe.push(entry);
    });
  }
  const sec = (title, cls, list, empty) => `<section class="group">
    <h2 class="display"><span class="${cls}">${cls === "g-3" ? ov(title) : title}</span><small>${list.length}</small></h2>
    ${list.length ? `<div class="pairs">${list.map(e => `<div class="pair"><div><div class="nm">${esc(e.label)}</div>${e.how ? `<div class="how2">${esc(e.how)}</div>` : ""}</div>
      ${e.m === e.t ? "" : `<div class="minis"><span class="sr">${tf("You:")}</span>${mini(e.m)}<span class="sr">${esc(who)}:</span>${mini(e.t)}</div>`}</div>`).join("")}</div>`
      : `<p class="empty">${empty}</p>`}</section>`;
  const r = $("#results");
  r.innerHTML = `
    <div class="rtop"><button class="iconbtn" id="cBack" type="button" aria-label="${tf("Back to {who}'s sheet", { who:esc(who) })}">${icon("back")}</button><span class="word"><span class="ov" data-t="INTO IT?">INTO IT?</span></span>${themeBtn()}</div>
    <header class="rhead">
      <h1 class="display">${ov(tf("You &amp; {who}", { who:esc(who) }))}</h1>
      ${S.iam.length || iam.length || S.pron || pron ? `<p class="iam">${tf("You:")} ${[S.pron && `<span class="pron">${esc(S.pron)}</span>`, S.iam.length && `<b>${esc(iamText(S.iam))}</b>`].filter(Boolean).join(" · ")}<br>${esc(who)}: ${[pron && `<span class="pron">${esc(pron)}</span>`, iam.length && `<b>${esc(iamText(iam))}</b>`].filter(Boolean).join(" · ")}</p>` : ""}
      ${(() => { const f = fitPairs(S.iam, iam); return f.length ? `<p class="fit">${t("You fit:")} ${f.map(x => `<b>${esc(x)}</b>`).join(" · ")}</p>` : ""; })()}
      <p>Only what you both said yes to, or are curious about. Anything either of you said no to, or skipped, stays hidden.</p>
      <div class="people"><button class="person addp" id="addp" type="button">+ ${t("Add someone else")}</button></div>
    </header>
    ${sec("You both love", "g-3", groups.both, "No shared loves yet.")}
    ${sec("You're both into", "g-2", groups.yes, "Nothing here yet.")}
    ${sec("Worth exploring", "g-4", groups.maybe, "Nothing here yet.")}
    <p class="foot">${tf("In the right-hand tags, the first is your answer, the second is {who}'s.", { who:esc(who) })}</p>`;
  show("results");
  r.onclick = null;
  $("#cBack").onclick = () => renderShared(theirs, name, iam, pron);
  $("#addp").onclick = () => askSheet(x => renderGroup([{ ans:theirs, name, iam, pron }, x]));
}

/* ============================================================
   SHARE IMAGE (canvas, riso style)
   ============================================================ */
async function shareImage(ans, name) {
  toast("Printing your sheet…");
  try { await Promise.all([document.fonts.load('80px "Archivo Black"'), document.fonts.load('600 28px "Work Sans"')]); } catch (e) {}
  // Widescreen sheet: one column per positive answer, each grouped by category. "No" is left out.
  const W = 1920, P = 80, GAP = 56, HEAD = 230;
  const cols = [3, 2, 4].map(a => ({ a, groups:groupByCat(ans, a), count:[...SLOTS.keys()].filter(s => ans[s] === a).length })).filter(c => c.count);
  if (!cols.length) { toast("Answer a few cards with Love it, Yes or Curious first."); return; }
  const cv = document.createElement("canvas");
  const ctx = cv.getContext("2d");
  const F_ITEM = '500 27px "Work Sans"', F_ROLE = '500 21px "Work Sans"', F_CAT = '21px "Archivo Black"';
  const LH = 38, SEP = "  ·  ", F_RUN = '17px "Archivo Black"';
  // column widths follow how much text each column holds
  const weight = cols.map(c => c.groups.reduce((n, g) => n + g.entries.reduce((m, e) => m + e.label.length + 6, 0) + 14, 0));
  const totalW = W - P * 2 - GAP * (cols.length - 1);
  const sumW = weight.reduce((a, b) => a + b, 0);
  let widths = weight.map(w => Math.max(440, totalW * w / sumW));
  const k = totalW / widths.reduce((a, b) => a + b, 0); widths = widths.map(w => w * k);
  // lay out each column: returns draw ops and height
  function layout(col, cw) {
    const ops = []; let y = 0;
    ops.push({ t:"label", y }); y += 92;
    for (const g of col.groups) {
      ops.push({ t:"cat", y, text:g.cat.name.toUpperCase() }); y += 34;
      /* items grouped by role inside the category: the role is said once, as a run-in label, not after every item */
      const order = g.cat.roles ? [g.cat.roles[0][0].toLowerCase(), g.cat.roles[1][0].toLowerCase(), "both", ""] : [""];
      let lineY = y;
      order.forEach(role => {
        const es = g.entries.filter(e => e.role === role); if (!es.length) return;
        let x = 0, indent = 0;
        if (role) { ctx.font = F_RUN; const rw = ctx.measureText(t(role).toUpperCase()).width; ops.push({ t:"run", x, y:lineY, text:t(role).toUpperCase() }); x = indent = rw + 14; }
        es.forEach((e, i) => {
          ctx.font = F_ITEM; const lw = ctx.measureText(e.label).width;
          const sw = i ? ctx.measureText(SEP).width : 0;
          if (x + sw + lw > cw && x > indent) { x = indent; lineY += LH; }
          else if (i) { ops.push({ t:"sep", x, y:lineY }); x += sw; }
          if (x + lw <= cw) { ops.push({ t:"item", x, y:lineY, label:e.label, lw }); x += lw; return; }
          /* an item too long for the column breaks between words, hanging under the label */
          let line = "";
          for (const w of e.label.split(" ")) {
            const tryL = line ? line + " " + w : w;
            if (line && x + ctx.measureText(tryL).width > cw) { ops.push({ t:"item", x, y:lineY, label:line }); x = indent; lineY += LH; line = w; }
            else line = tryL;
          }
          const lw2 = ctx.measureText(line).width; ops.push({ t:"item", x, y:lineY, label:line, lw:lw2 }); x += lw2;
        });
        lineY += LH;
      });
      y = lineY + 18;
    }
    return { ops, h:y };
  }
  const laid = cols.map((c, i) => layout(c, widths[i]));
  const H = HEAD + Math.max(...laid.map(l => l.h)) + 120;
  cv.width = W; cv.height = H;
  // paper + halftone corner
  ctx.fillStyle = "#f4efe6"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,72,176,.55)";
  for (let y = 0; y < 320; y += 14) for (let x = W - 640; x < W; x += 14) {
    const kk = Math.max(0, 1 - Math.hypot(W - x, y) / 560); if (kk > .05) { ctx.beginPath(); ctx.arc(x, y, 4.4 * kk, 0, 7); ctx.fill(); }
  }
  // masthead: pink over an offset blue pass
  ctx.textBaseline = "alphabetic";
  ctx.font = '112px "Archivo Black"';
  ctx.fillStyle = "#0078bf"; ctx.fillText("INTO IT?", P + 5, P + 104);
  ctx.fillStyle = "#e0207f"; ctx.fillText("INTO IT?", P, P + 99);
  const titleW = ctx.measureText("INTO IT?").width;
  ctx.font = '600 36px "Work Sans"'; ctx.fillStyle = "#1d1a2e";
  const nameText = (name ? tf("{name}'s sheet", { name }) : t("My sheet")) + (S.pron ? ` (${S.pron})` : "");
  ctx.fillText(nameText, P + titleW + 40, P + 99);
  if (S.iam.length) {
    const nx = P + titleW + 40 + ctx.measureText(nameText).width;
    ctx.font = '30px "Archivo Black"'; ctx.fillStyle = "#e0207f";
    ctx.fillText(`  ·  ${tf("I'M A")} ${iamText(S.iam).toUpperCase()}`, nx, P + 99);
  }
  ctx.fillStyle = "#0078bf"; ctx.fillRect(P, HEAD - 40, W - P * 2, 4);
  // columns
  const ink = { 3:["#ff48b0","#1d1a2e"], 2:["#0078bf","#fffdf9"], 4:["#ffd3ea","#005f99"] };
  let cx = P;
  cols.forEach((c, i) => {
    const cw = widths[i], top = HEAD;
    for (const op of laid[i].ops) {
      const y = top + op.y;
      if (op.t === "label") {
        const label = ANS[c.a].label.toUpperCase() + "  " + c.count;
        let fs = 34; ctx.font = fs + 'px "Archivo Black"';
        while (fs > 20 && ctx.measureText(label).width + 28 > cw) { fs -= 2; ctx.font = fs + 'px "Archivo Black"'; }
        const tw = ctx.measureText(label).width + 28;
        ctx.fillStyle = ink[c.a][0]; ctx.fillRect(cx, y, tw, 56);
        if (c.a === 4) { ctx.fillStyle = "rgba(255,72,176,.55)"; for (let dy = 5; dy < 56; dy += 8) for (let dx = 5; dx < tw; dx += 8) { ctx.beginPath(); ctx.arc(cx + dx, y + dy, 1.6, 0, 7); ctx.fill(); } }
        ctx.strokeStyle = "#0078bf"; ctx.lineWidth = 4; ctx.strokeRect(cx, y, tw, 56);
        ctx.fillStyle = ink[c.a][1]; ctx.fillText(label, cx + 14, y + 28 + fs * .4);
      } else if (op.t === "cat") {
        ctx.font = F_CAT; ctx.fillStyle = "#0078bf"; ctx.fillText(op.text, cx, y + 20);
      } else if (op.t === "run") {
        ctx.font = F_RUN; const rw = ctx.measureText(op.text).width;
        ctx.fillStyle = "#ffd3ea"; ctx.fillRect(cx + op.x - 4, y + 5, rw + 8, 28);
        ctx.fillStyle = "#c0136a"; ctx.fillText(op.text, cx + op.x, y + 26);
      } else if (op.t === "sep") {
        ctx.font = F_ITEM; ctx.fillStyle = "#e0207f"; ctx.fillText(SEP, cx + op.x, y + 28);
      } else {
        ctx.font = F_ITEM; ctx.fillStyle = "#1d1a2e"; ctx.fillText(op.label, cx + op.x, y + 28);
      }
    }
    cx += cw + GAP;
    if (i < cols.length - 1) { ctx.fillStyle = "rgba(0,120,191,.35)"; ctx.fillRect(cx - GAP / 2 - 1, HEAD, 2, H - HEAD - 120); }
  });
  ctx.fillStyle = "#0078bf"; ctx.fillRect(P, H - 90, W - P * 2, 4);
  ctx.font = '500 26px "Work Sans"'; ctx.fillStyle = "#4a4560";
  ctx.fillText(tf("Make your own: ") + location.host + location.pathname.replace(/index\.html$/, ""), P, H - 42);

  const blob = await new Promise(res => cv.toBlob(res, "image/png"));
  const file = new File([blob], "into-it-sheet.png", { type:"image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files:[file] })) { await navigator.share({ files:[file], title:t("My Into It? sheet") }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "into-it-sheet.png";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Image saved.");
}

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
