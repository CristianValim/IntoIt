"use strict";
/* Feedback box: the only request the site makes on its own, and only on Send. */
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
