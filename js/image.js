"use strict";
/* Share image: the sheet drawn on a canvas in the riso style. */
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
