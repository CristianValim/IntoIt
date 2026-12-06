/**
 * Into It? feedback relay: the site posts a short text here, this script sends it to your Telegram.
 * Nothing else is received: no answers, no name, no IP is forwarded.
 *
 * Setup (once):
 *   1. In Telegram, talk to @BotFather, /newbot, and copy the bot token.
 *   2. Here: Project Settings > Script properties > add BOT_TOKEN = <your token>.
 *   3. Send any message (e.g. "hi") to your new bot in Telegram.
 *   4. Run the function findChatId once (Run button above). It saves CHAT_ID for you.
 *   5. Deploy > New deployment > type "Web app": Execute as "Me", Who has access "Anyone". Copy the /exec URL.
 *   6. Put that URL in FEEDBACK_URL in index.html.
 */
const MAX_LEN = 1000;      // characters kept from each message
const MAX_PER_HOUR = 20;   // simple guard against spam floods

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return ok(); }
  const text = String(body.text || "").trim().slice(0, MAX_LEN);
  if (!text || body.hp) return ok();                       // empty, or the hidden bot trap was filled

  const cache = CacheService.getScriptCache();
  const n = Number(cache.get("count") || 0);
  if (n >= MAX_PER_HOUR) return ok();
  cache.put("count", String(n + 1), 3600);

  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("BOT_TOKEN"), chat = props.getProperty("CHAT_ID");
  if (!token || !chat) return ok();
  const lang = body.lang === "pt" ? "PT" : "EN";
  UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ chat_id: chat, text: "💬 Into It? feedback (" + lang + ")\n\n" + text }),
    muteHttpExceptions: true,
  });
  return ok();
}

function ok() { return ContentService.createTextOutput("ok"); }

/* Run once after sending a message to your bot: finds your chat id and saves it. */
function findChatId() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty("BOT_TOKEN");
  if (!token) throw new Error("Add BOT_TOKEN in Script properties first.");
  const data = JSON.parse(UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/getUpdates").getContentText());
  const last = (data.result || []).filter(u => u.message).pop();
  if (!last) throw new Error("No messages yet: send something to your bot in Telegram, then run this again.");
  props.setProperty("CHAT_ID", String(last.message.chat.id));
  Logger.log("CHAT_ID saved: " + last.message.chat.id);
}

/* Optional: run to check the whole path. You should get a Telegram message. */
function testSend() {
  doPost({ postData: { contents: JSON.stringify({ text: "Test from the Apps Script editor", lang: "en" }) } });
}
