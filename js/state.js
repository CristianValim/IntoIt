"use strict";
/* Slot lookup (what each answer slot is) and the saved state in localStorage. */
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
const fresh = () => ({ v:1, name:"", pron:"", body:"", iam:[], iamAsked:false, adult:false, seenWho:false, answers:{}, mode:"swipe", cats:CATS.map(c => c.id), queue:[], pos:0, hist:[] });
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
