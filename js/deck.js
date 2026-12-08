"use strict";
/* Swipe deck: the card pile, dragging, answering, undo. */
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
  if (V2) { glow(x, y, host); return; }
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
/* v2: one soft crimson glow that swells and fades where Love it was picked */
function glow(x, y, host) {
  host = host || document.body;
  let ox = 0, oy = 0, pos = "fixed";
  if (host !== document.body) { const hb = host.getBoundingClientRect(); ox = hb.left - host.scrollLeft; oy = hb.top - host.scrollTop; pos = "absolute"; }
  const d = document.createElement("i");
  d.className = "glowfx";
  d.style.cssText = `position:${pos};left:${x - ox}px;top:${y - oy}px`;
  host.appendChild(d);
  d.animate([
    { transform:"translate(-50%,-50%) scale(.35)", opacity:0 },
    { transform:"translate(-50%,-50%) scale(1)", opacity:.9, offset:.35 },
    { transform:"translate(-50%,-50%) scale(1.25)", opacity:0 },
  ], { duration:900, easing:"cubic-bezier(.2,.7,.3,1)" }).onfinish = () => d.remove();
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
