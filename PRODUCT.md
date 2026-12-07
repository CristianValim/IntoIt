# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS (`index.html`, `styles.css`, `js/data.js`, `js/i18n.js`, `js/share.js` and one file per screen in `js/`), no build step, no backend. Deployed on GitHub Pages.

## Users

Adults (18+) exploring sexual preferences, alone or with a partner, mostly on their phone, often in a private moment. They want to say what they are into, and what they are not, without an awkward conversation. This is a queer app: never assume relationships are heterosexual, or that gender predicts anatomy. Wording stays neutral about genders and pairings; body-specific questions go by the pole/hole pick, never by gender.

## Product Purpose

An interactive preferences questionnaire. Each item is one card; the person swipes it into one of four answers:

- right: **Yes**
- left: **No**
- up: **Love it**
- down: **Curious** (want to try or explore; was "If my partner wants", same stored value)

Success: someone gets through the list quickly on a phone, then shares a clear, discreet result with a partner.

## Positioning

Preference sheets are usually a dense grid of radio rows. This product uses one decision at a time, made by a swipe direction, so the long list feels light on mobile.

## Operating Context

- Used one-handed on a phone; desktop must also work (buttons and arrow keys).
- Items with two roles (Giving/Receiving, Self/Partner, Dom/Sub, etc.) start with a "who" card (left neither, right both, up role 1, down role 2); if anyone is picked, a second card asks how much on the usual scale. A short explainer shows the first time. Answers are still stored per role.
- When answering starts, a card asks "I have a: pole / hole", or "Both / show me everything" (no filtering) (abstract two-ink drawings); it can be changed from the start page. Role slots that don't fit that body (e.g. receiving a blowjob with a hole, receiving cunnilingus with a pole). Only acts that need that body are filtered: anyone can penetrate (fingers, toys, strap-on), give oral to any body, and so on are left out of the deck, the sheet and the share link. Rules live in `NEEDS` in js/data.js.
- Two ways to answer, sharing the same answers: swipe cards one by one, or Quick pick (one category per screen as tags; tap cycles Yes > Love it > Curious > clear; two-role items open a small card per role; blanks count as No when moving to the next category, and "Make the rest No" fills every remaining blank). A one-time hint explains the taps. Double-tap zoom is off site-wide (touch-action: manipulation); pinch zoom stays.
- After the body card, an optional multi-select "I'm a…" card: Dom, Sub, Switch (in charge) and Top, Bottom, Vers, Side, Giver (in bed). It is a self-label shown on the sheet, the share image, the link (`r=`) and the compare; it never filters or pre-fills questions.
- Counts are in items (cards), not per-role answers, everywhere: deck counter, intro, results.
- Languages: English and Brazilian Portuguese (pt-BR). The device's first preferred language picks it; an EN/PT button on the start page and results flips it and is remembered on the device. Portuguese uses neutral language (elu/delu, -e endings: curiose, parceire, ambes, penetrade). Pole / hole stay as is; back door is "porta dos fundos"; Top / Bottom / Vers are Ative / Passive / Versátil. Links carry ids, so EN and PT sheets compare with each other. Translations live in js/i18n.js (PT_UI, PT_TF and the per-id content map); a new item needs its Portuguese label and description there too.
- Discreet mode: tapping the INTO IT? title on any screen covers it with plain paper and gives the tab a neutral title (Notes / Notas); tap the cover to come back. Keys are ignored while covered.
- Quick pick has its own undo (button, Z or Backspace), including undoing a Next that filled blanks with No.
- Optional pronouns next to the name (free text, 24 chars): shown on the sheet, the share image, the link (`p=`) and the compare.
- Copy never assumes a single partner ("your partners, or anyone you play with"); unnamed people are "Someone" / "Them".
- Feedback: a "Give feedback" link (start page and sheet) opens a text box. Pressing Send posts only the typed text and the UI language to a Google Apps Script web app that forwards it to the owner's Telegram (tools/feedback/Code.gs). This is the one network call the site makes on its own, and only on Send. Hidden while FEEDBACK_URL in js/feedback.js is empty. One message a minute per device; the script caps 20 an hour.
- Compare: two people (open a shared link, or paste one from your own sheet) or a group (add more links from the compare screen). The group view shows items everyone is into, with each person's roles; people can be removed. Group members live only in memory for that visit.
- "Who fits": I'm a… labels that pair up (Dom + Sub, Switch + Dom/Sub/Switch, Top + Bottom, Vers + Top/Bottom/Vers, Side + Side) are shown in the compare and, pair by pair, in the group view.
- Restore: a shared sheet can be made your own on this device ("This is my sheet: restore it"), for when a browser lost its data.
- The start-page title "prints" on load (each word inks in, its second plate slides into register); skipped with reduced motion.
- 18+ gate: on the first visit to any page (shared links included) a card says the site is for adults; "I'm 18 or older" is remembered on the device, "Leave" goes back. Esc can't dismiss it. It replaces the old checkbox on the start page.
- Switching language fades out, reloads and comes back to the same screen (sheet, Quick pick or deck) and scroll position.
- The first time someone finishes (end of the deck, Quick pick Done or Make the rest No), the feedback box opens once with "You made it to the end!". Never again on that device.
- Search: the site is indexable (no noindex). Canonical is the English page; `?lang=pt` is the Portuguese page (hreflang en / pt-BR / x-default, its own title, description and canonical). `?lang=` wins over the saved choice; switching language drops it. sitemap.xml lists both. Answers are never indexed: they live after the # in links.
- Items that are mutual by nature (69, Mutual masturbation) have a single answer even inside a category with roles: one card, one tag, no side tag. The list is SOLO in js/data.js.
- Answers persist in the browser (localStorage).
- Sharing: (1) a generated image of the results grouped by answer (Love it, Yes, Curious, No), shared through the phone share sheet or downloaded; (2) a link that opens a read-only results dashboard, with answers encoded in the URL (no server). A person with their own answers can compare with a partner's link.

## Capabilities and Constraints

- Interface language: English (whole site). Product name: English.
- Content: 16 categories, 126 items, in English and Brazilian Portuguese. Wording is queer-inclusive: anatomy is "pole" / "hole" (and "back door"), never tied to gender.
- No backend, no accounts, no third-party upload. Hosting images on imgur-like services needs an API key; not done unless the user provides one.
- 18+ confirmation before starting.

## Evidence on Hand

The category and item list supplied by the user. No testimonials, stats or claims exist; none may be invented.

## Product Principles

1. One decision at a time; never show the whole wall of items while answering.
2. Discretion first: nothing leaves the device unless the person shares it.
3. Every answer is reversible (undo, edit from results).
4. Comparison shows overlap, not rejection.

- Two-sided items are asked as two separate cards, one per side, each phrased from the person's point of view (SPLIT in js/data.js holds the en and pt sentences). Answers keep the same slots as before, so old links and saved sheets still work.

- Body card (I have a): drawings only, no words; everywhere else the site says penis / vulva (pênis / vulva). Internal keys stay "pole" / "hole" (S.body, NEEDS, link param).
