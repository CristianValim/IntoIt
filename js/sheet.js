"use strict";
/* Sheet (ficha): my answers, a shared sheet, compare with one or more people. */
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
