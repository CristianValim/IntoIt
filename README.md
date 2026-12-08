# Into It?

A swipe-card wishlist for what you're into, and what you're not.

- Swipe right: **Yes** · left: **No** · up: **Love it** · down: **Curious**
- Buttons and arrow keys work on desktop (Backspace/Z undoes, S skips).
- Answers stay in the browser (localStorage). Nothing is sent anywhere.
- Share your sheet as an image (phone share sheet or download) or as a link. The link carries the answers in the URL, so anyone with it can see them, and someone with their own sheet can compare.

## Run locally

Open `index.html` in a browser, or serve the folder (`npx serve` or any static server).

Files (no build step; plain scripts, loaded in this order):

- `index.html`: markup only
- `styles.css`: all styles
- `js/data.js`: content and rules: `CATS`, `NEEDS`, `IAM`, `ANS`, `SOLO`, `SPLIT`, `SIDE`
- `js/i18n.js`: language pick, Portuguese dictionary (`PT_UI`, `PT_TF`) and per-id content translations
- `js/share.js`: share-link encoding (`FROZEN`, `encodeShort`, `decode`, `shareUrl`)
- `js/state.js`: answer slots and the saved state (localStorage)
- `js/helpers.js`: shared helpers (DOM shortcuts, dialogs, discreet cover, 18+ gate, EN/PT switch, toasts)
- `js/feedback.js`: the feedback box (`FEEDBACK_URL`)
- `js/intro.js`: start page
- `js/quickpick.js`: Quick pick
- `js/deck.js`: swipe deck
- `js/sheet.js`: sheet, shared sheet and compare
- `js/image.js`: share image (canvas)
- `js/app.js`: boot only; loaded last

v2 look (in test): `/v2/` loads the same files plus `styles-v2.css`. `v2/index.html` is generated: after changing `index.html`, run `python3 tools/make-v2.py`.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<user>.github.io/<repo>/`.

## Editing the list

Items live in the `CATS` array in `js/data.js`. Each item has a permanent numeric id used by share links: never renumber or reuse ids; give new items the next free id (currently 159). Retired ids, never to be reused: 6, 11, 18–22, 39, 49, 54, 59, 61, 62, 64, 70, 88, 90, 96, 97, 99, 104, 107–112, 122, 128, 132, 134, 145.

## Feedback relay

The "Give feedback" box posts only the typed text to a Google Apps Script web app, which forwards it to Telegram. Setup steps are at the top of `tools/feedback/Code.gs`. Paste the web app's `/exec` URL into `FEEDBACK_URL` in `js/feedback.js`; while it's empty the button stays hidden.
