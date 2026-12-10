"use strict";
/* Quick pick: one category per screen, tags to tap. */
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
  S.mode = "pick"; save();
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
  /* Continue resumes the mode used last (cards or Quick pick) */
  if (S.mode === "pick" && answeredCount(myAns()) > 0) beginPick(); else beginSwipe();
};
function beginSwipe() {
  if (!S.body) { askBody(); return; }
  S.mode = "swipe"; save();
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
