"use strict";
/* ============================================================
   SHARE LINK ENCODING: 2 slots per char, value 0..4 each.
   ============================================================ */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/* short links: every answer is a base-5 digit, packed into one big number and written in base 64.
   The slot list is frozen (ids 0-158 as they were in Dec 2026: 1 = first side, 2 = second, 3 = both),
   and any newer id adds its two slots at the end, so links keep working when items are added,
   retired or merged. Links start with "." so the older one-letter-per-item links still read. */
const FROZEN = "011111011330113313000001333333333313333033311113303333033330300303333303333333333333113303033333003011110110000001111333330333330333030333333333303311111111133";
function shortSlots() {
  const list = [];
  for (let id = 0; id < FROZEN.length; id++) { const m = +FROZEN[id]; if (m & 1) list.push(id * 2); if (m & 2) list.push(id * 2 + 1); }
  for (let s = FROZEN.length * 2; s <= MAX_SLOT + 1; s++) list.push(s);
  return list;
}
function encodeShort(answers) {
  let n = 0n;
  const list = shortSlots();
  for (let i = list.length - 1; i >= 0; i--) n = n * 5n + BigInt(answers[list[i]] || 0);
  let out = "";
  while (n > 0n) { out += B64[Number(n % 64n)]; n /= 64n; }
  return "." + out;
}
function decodeShort(str) {
  let n = 0n;
  for (let i = str.length - 1; i >= 1; i--) { const k = B64.indexOf(str[i]); if (k < 0) throw new Error("bad"); n = n * 64n + BigInt(k); }
  const a = {};
  for (const s of shortSlots()) { const v = Number(n % 5n); n /= 5n; if (v && (SLOTS.has(s) || SOLO.has(s >> 1))) a[s] = v; }
  return mergeSolo(a);
}
function encode(answers) {
  let out = "";
  for (let s = 0; s <= MAX_SLOT + 1; s += 2) out += B64[(answers[s] || 0) * 5 + (answers[s + 1] || 0)];
  return out.replace(/A+$/, "");
}
function decode(str) {
  if (str[0] === ".") return decodeShort(str);
  const a = {};
  for (let i = 0; i < str.length; i++) {
    const n = B64.indexOf(str[i]);
    if (n < 0 || n > 24) throw new Error("bad");
    const x = Math.floor(n / 5), y = n % 5, s = i * 2;
    if (x && SLOTS.has(s)) a[s] = x;
    if (y && (SLOTS.has(s + 1) || SOLO.has(s / 2))) a[s + 1] = y;
  }
  return mergeSolo(a);
}
function shareUrl() {
  const u = new URL(location.href);
  u.hash = "";
  const p = new URLSearchParams();
  if (S.name) p.set("n", S.name);
  if (S.pron) p.set("p", S.pron);
  if (S.iam.length) p.set("r", S.iam.join("."));
  p.set("s", encodeShort(myAns()));
  return u.toString().replace(/#$/, "") + "#" + p.toString().replace(/%2F/gi, "/");
}

