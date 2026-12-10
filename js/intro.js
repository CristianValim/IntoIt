"use strict";
/* Start page: name, pronouns, body pick, categories, start / resume. */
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
  const qi = queueItems(), pickMode = S.mode === "pick";
  /* Quick pick: items still blank in the chosen categories; cards: what is left in the deck */
  const left = pickMode ? pickCats().reduce((k, c) => k + c.items.filter(([id]) => { const sl = itemSlots(c, id); return sl.length && sl.some(s => !S.answers[s]); }).length, 0)
    : qi.total - qi.at;
  /* one primary, one secondary: fresh → swipe + quick pick; mid-list → continue + sheet; done → sheet + answer the rest */
  const done = n > 0 && left <= 0, start = $("#start"), sheet = $("#toResults");
  start.textContent = n > 0 && left > 0 ? tf("Continue · {n} left", { n:left }) : n > 0 ? "Answer the rest" : "Start swiping";
  start.classList.toggle("primary", !done);
  sheet.classList.toggle("primary", done);
  sheet.hidden = n === 0;
  if (done) start.before(sheet); else start.after(sheet);
  $("#quick").hidden = n > 0;
  $("#quickAlt").hidden = !(n > 0 && left > 0);
  $("#quickLink").textContent = pickMode ? t("or swipe cards") : t("or use Quick pick");
  $("#restartRow").hidden = n === 0;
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
/* the other mode: from cards to Quick pick, or from Quick pick back to cards */
$("#quickLink").onclick = () => {
  if (S.mode !== "pick") { $("#quick").onclick(); return; }
  if (!S.adult) { ageGate(); return; }
  beginSwipe();
};
