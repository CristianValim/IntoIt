---
name: Into It?
description: A two-ink riso zine you file one page at a time with a swipe.
colors:
  paper: "#f4efe6"
  sheet: "#fffdf9"
  fluoro-pink: "#ff48b0"
  pink-deep: "#e0207f"
  pink-tint: "#ffd3ea"
  riso-blue: "#0078bf"
  blue-deep: "#005f99"
  blue-tint: "#d4e8f5"
  ink: "#1d1a2e"
  ink-soft: "#4a4560"
typography:
  display:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "clamp(64px, 22vw, 112px)"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "clamp(46px, 14vw, 76px)"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  card-name:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "56px"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  title-sm:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  body-lead:
    fontFamily: "Work Sans, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Work Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  body-strong:
    fontFamily: "Work Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  label:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "0.05em"
  label-sm:
    fontFamily: "Archivo Black, Arial Black, sans-serif"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.04em"
rounded:
  none: "0px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  gutter: "18px"
  xl: "22px"
  2xl: "30px"
components:
  button:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.riso-blue}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "54px"
  button-primary:
    backgroundColor: "{colors.fluoro-pink}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "54px"
  button-blue:
    backgroundColor: "{colors.riso-blue}"
    textColor: "{colors.sheet}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "54px"
  button-blue-hover:
    backgroundColor: "{colors.blue-deep}"
  button-small:
    padding: "0 14px"
    height: "44px"
  tab-no:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "64px"
  tab-if-they-want:
    backgroundColor: "{colors.pink-tint}"
    textColor: "{colors.blue-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "64px"
  tab-love-it:
    backgroundColor: "{colors.fluoro-pink}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "64px"
  tab-yes:
    backgroundColor: "{colors.riso-blue}"
    textColor: "{colors.sheet}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    height: "64px"
  chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.riso-blue}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "40px"
  chip-selected:
    backgroundColor: "{colors.riso-blue}"
    textColor: "{colors.sheet}"
  tag:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 9px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "52px"
  segmented:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.riso-blue}"
    typography: "{typography.label}"
    height: "46px"
  segmented-selected:
    backgroundColor: "{colors.riso-blue}"
    textColor: "{colors.sheet}"
  zine-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 18px 20px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "12px 18px"
---

# Design System: Into It?

## Overview

**Creative North Star: "The Riso Pleasure Zine"**

Every surface is a page from a two-ink risograph zine printed on warm newsprint. Fluoro pink and medium blue are the only inks; they print as two passes that slip slightly off register, the way a real riso pass does. Texture is printed, never rendered: a faint paper grain under everything, a pink halftone screen that thickens down each card, blue hatching, and dot fills. Nothing is rounded and nothing glows.

The interaction is filing pages. One card fills the phone, the person swipes it in one of four directions, and the answer is stamped across the page in that answer's ink before it flies off. Results come back as the same zine: the answers grouped under big overprinted heads, each item a small printed tag in its answer ink. The density is low on the deck (one decision per screen) and moderate on results (wrapped tags, ruled rows).

The world rejects the white dating-app card with round pastel buttons. Heavy grotesk caps, 3px blue rules and square printed tabs do the work that softness and gradients would do elsewhere.

**Key Characteristics:**
- Two inks (fluoro pink, riso blue) plus near-black ink for small text, on warm newsprint.
- Misregistered display caps: pink on top, a blue copy offset down-right behind it.
- Printed textures (grain, graded halftone, hatch, dot fill) instead of gradients or glows.
- Square corners and 3px blue rules everywhere.
- Four answer inks, applied identically on every surface that shows an answer.

## Colors

A riso press loaded with two inks on off-white stock: one hot, one cool, and everything else is paper or a dilution of those inks.

### Primary
- **Fluoro Pink** (fluoro-pink): the top ink. The top layer of display type, the halftone tone on cards, the "Love it" answer fill, the primary button, selection, focus ring, and the checked age box.
- **Pink Deep** (pink-deep): pink as a readable text colour for display-weight words (the "Love it" edge hint, error copy, the stamp on "Love it"), and the caret.
- **Pink Tint** (pink-tint): the paper colour of the "Curious" answer, always under a pink dot screen.

### Secondary
- **Riso Blue** (riso-blue): the structural ink. Every rule, border, progress fill, chip, link and icon, the offset under-layer of display type, and the solid "Yes" answer.
- **Blue Deep** (blue-deep): blue-button hover and the text on the "Curious" ink.
- **Blue Tint** (blue-tint): secondary text inside solid blue tags.

### Neutral
- **Newsprint** (paper): the page ground of every screen, carrying the grain texture; also the share image ground and the browser theme colour.
- **Sheet** (sheet): the lighter stock for anything printed on top of the page: cards, inputs, buttons, chips, tags, panels.
- **Press Black** (ink): body text, text on pink, the "No" answer text and stamp, and the toast ground.
- **Soft Ink** (ink-soft): secondary copy, counts, role descriptions, fine print.

The two cards stacked beneath the top card take faint ink-washed sheets (#fdf3f8 pink-washed, #f1f6fa blue-washed); they are paper variants for depth only, never surfaces for content.

### Named Rules
**The Two Inks Rule.** Pink and blue are the only hues. Press Black is for small text, never for fills except the toast. No third accent, ever.

**The Overprint Rule.** Translucent ink layers that sit over the page (drag tints, stamps) use `mix-blend-mode: multiply`, so they print into the paper and halftone instead of covering them. Display type does not multiply: its pink stays pink.

**The Answer Ink Rule.** Each answer owns one ink and it is the same everywhere it appears (tabs, tally bar, legend swatches, tags, mini badges, the drag tint, the stamp, the share image): No = blue hatching on sheet with ink text; Yes = solid blue with sheet text; Love it = solid pink with ink text; Curious = pink tint under a pink dot screen with blue-deep text.

## Typography

**Display Font:** Archivo Black (with Arial Black, sans-serif), self-hosted
**Body Font:** Work Sans variable 400–700 (with system-ui, sans-serif), self-hosted

**Character:** A blunt poster grotesk that only ever prints in caps, against a friendly humanist sans for anything you read in sentences.

### Hierarchy
- **Display** (400, clamp(64px, 22vw, 112px), 0.92): the intro masthead only, overprinted with the largest offset.
- **Headline** (400, clamp(46px, 14vw, 76px), 0.92): the results title ("Sam's sheet").
- **Card Name** (400, 56px, 0.92; 44px on short viewports): the item name at the foot of each zine card, overprinted.
- **Title** (400, 30px): answer-group heads on results, overprinted, followed by a Work Sans count.
- **Title Small** (400, 22px): section heads ("What to cover", category heads in results).
- **Body Lead** (Work Sans 400, 18px, 1.5, max 30ch): the intro paragraph.
- **Body** (Work Sans 400, 16px, 1.5): all running copy; descriptions cap at 34–40ch. Semibold 600 for item names, field labels, links and counts.
- **Label** (Archivo Black, 12–15px, letter-spacing 0.03–0.06em, uppercase): buttons, tabs, segmented control, card header, role badge, edge hints (11px).
- **Label Small** (Archivo Black, 10px, 0.04em, uppercase): mini answer badges and edit options.

### Named Rules
**The Printed Caps Rule.** Archivo Black is always uppercase and always weight 400; Work Sans never goes uppercase. Counts and page numbers use tabular figures.

**The Misregistration Rule.** Display type at title size and up is set twice: pink (pink-deep for contrast) on top, and a blue copy behind it (`::after`, `z-index:-1` inside an isolated `.ov`), pushed down-right. The offset scales with size: about 1.5px on the wordmark, 2.5px/2px default, 3px/2.5px on card names, 4px/3px on the masthead. On the masthead the second line swaps inks: blue on top, pink behind.

## Layout

A single centred column, max 560px wide (the deck narrows to 520px on screens 700px and wider), with an 18px side gutter and safe-area padding top and bottom. The deck is a full-height grid: top bar, progress strip, the card stage taking all remaining height, a skip row, then four equal answer tabs. The card sits inset 24px from the stage (42px at the bottom) so the four edge hints can sit outside it, the side hints set vertically. Intro and results are vertical stacks with 30px and 22px section gaps. Spacing steps are 6, 8, 10, 14, 18, 22, 30px. Short viewports (max-height 680px) shrink the card name to 44px and tabs to 54px.

## Elevation & Depth

Depth is paper, not light. The deck shows a stack of three sheets: the two below the top card are offset and rotated a degree or so, on ink-washed stock, with their content hidden. Texture carries the rest of the dimensionality (grain, halftone, hatch). One soft drop shadow lifts the top card off the stack, and the toast carries a similar one; nothing else casts a shadow.

### Shadow Vocabulary
- **Sheet lift** (`box-shadow: 0 10px 24px -14px rgba(29,26,46,.45)`): the zine card only.
- **Toast lift** (`box-shadow: 0 8px 20px -8px rgba(29,26,46,.5)`): the transient toast only.

### Named Rules
**The Paper Stack Rule.** To show something is above something else, stack and rotate a sheet of paper. Do not reach for a new shadow.

## Shapes

Every corner is square (0px radius), inputs included. Edges are drawn as printed rules in riso blue: 3px for primary containers (cards, buttons, tabs, inputs, panels, progress and tally frames, section dividers), 2px for secondary pieces (chips, tags, mini badges, card header underline, legend swatches), and 1.5px at 35% blue for list row dividers. The only non-rectangular shapes are the -12° rotated rubber stamp and the slight rotation of stacked and illustrative cards. Icons are line icons at 2.4px stroke with round caps, inline SVG.

## Components

### Buttons
Printed slabs: heavy caps, a 3px blue frame, square.
- **Shape:** square (0px), 3px riso blue border, 54px tall, 22px side padding; small variant 44px tall, 14px padding.
- **Default:** sheet ground, blue label.
- **Primary:** fluoro pink ground, Press Black label. One per screen (Start swiping, Share image).
- **Blue:** solid blue ground, sheet label; hover darkens to Blue Deep.
- **Press:** drops 2px on `:active` (0.15s, the house ease). Disabled at 40% opacity.
- **Link:** Work Sans 600 in blue, 2px underline offset 3px, 44px hit area.
- **Icon button:** 44px square, blue icon, a 2px blue frame appears on hover.

### Answer Tabs (signature)
The deck's fallback controls, one per answer, in answer order No, Curious, Love it, Yes.
- **Style:** four equal columns, 8px gap, 64px tall, 3px blue frame, 22px icon over a 12px caps label, each tab filled with its answer ink.
- **Press:** 2px drop on `:active`.

### Chips
- **Style:** sheet ground, 2px blue border, blue Work Sans 600 14px, 40px tall; a lighter count in a `small`.
- **Selected:** solid blue with sheet text (`aria-pressed`).

### Result Tags and Mini Badges
- **Tag:** 2px blue frame, 5px 9px padding, Work Sans 500 15px, filled with the item's answer ink; role suffix in a smaller soft-ink (or tint) span.
- **Mini badge:** 28px tall, 2px blue frame, 10px caps, answer ink fill; unanswered shows a dashed border in soft ink on no fill.

### Zine Card (signature)
- **Corner Style:** square.
- **Background:** sheet stock with paper grain, overlaid by a pink halftone tone whose dots grow from 0.35px to 2.65px radius down the page.
- **Border:** 3px riso blue. **Shadow:** sheet lift.
- **Internal Padding:** 16px 18px 20px.
- **Anatomy:** a header strip (category name in blue caps left, page count right, 2px blue underline); a role badge (solid blue caps block) with a soft-ink role description; the item name overprinted at the bottom; an optional description on a translucent sheet backing.
- **Drag:** as the card is dragged, a multiplied tint of the answer ink rises over the page, the matching edge hint lights while the others fade to 25%, and a rotated stamp (5px border in the answer's ink, dashed for "Curious") prints the answer word, settling from 1.15 to 1.0 scale.
- **Release:** stamped, then flies off in the swipe direction with a rotation (300ms swipe, 420ms button, accelerating curve). New cards drop in from 40px above with a -3° tilt. Reduced motion replaces the fly-off with a fade. Undo brings the card back from the side it left, still stamped (420ms, house ease), the stamp lifting off as it lands; a skipped card drops in like a new one. Under reduced motion it only fades in.

### Inputs / Fields
- **Style:** sheet ground, 3px blue frame, square, 52px tall, 17px text, pink-deep caret.
- **Checkbox:** 28px square in the same frame; checked fills pink with a Press Black tick.
- **Focus:** every focusable element gets a 3px fluoro pink outline offset 3px.

### Navigation
- **Top bar:** back icon button, the overprinted wordmark at 20px, a tabular blue counter, undo and list icon buttons.
- **Progress:** 10px strip with a 2px blue frame on sheet, filled solid blue.
- **Segmented control:** two halves inside a 3px blue frame, 46px tall, caps labels; selected half is solid blue.

### Tally Bar
A 34px strip in a 3px blue frame, divided by 2px blue rules, each segment an answer ink sized by its count, with a two-column legend of 18px ink swatches below.

## Do's and Don'ts

### Do:
- **Do** print every answer in its answer ink, identically on every surface (The Answer Ink Rule).
- **Do** set display caps pink on top with a blue copy offset down-right behind it, scaling the offset with size.
- **Do** frame containers with 3px riso blue rules and square corners.
- **Do** make texture from dots, hatch and grain: the graded pink halftone on cards, dot screens for "Curious", blue -45° hatching for "No".
- **Do** put small blue or pink text on Sheet rather than directly on Newsprint where possible; Sheet gives the inks more contrast.
- **Do** keep motion short and physical with the house ease `cubic-bezier(.16,1,.3,1)`, no bounce, and collapse it under reduced motion.

### Don't:
- **Don't** round any corner.
- **Don't** add a third hue or use Press Black as a large fill.
- **Don't** fill surfaces with smooth colour gradients or glows; tone is built from dots.
- **Don't** add shadows beyond the sheet lift and toast lift; show depth by stacking paper.
- **Don't** set Archivo Black in lowercase or Work Sans in caps.


## Since the first brief (December 2026)

The look is unchanged; the product grew. Keep these in the same two-ink system:

- **Curious** replaced "If my partner wants" (same down swipe, same blue-outline-over-pink-halftone ink, magnifier icon).
- **One card per side**: two-sided items are two cards in a row, each a sentence from your point of view ("Spitting in your partner's mouth" / "Your partner spitting in your mouth"), with a side tag above the title (blue for the first side, pink for the second). Quick pick shows the two sentences as two tags (the second dashed). Mutual items (69, mutual masturbation) stay one card. The sentences live in SPLIT in js/data.js (en + pt per side).
- **Quick pick**: one category per screen as tags that cycle Yes > Love it > Curious > clear; a full-bleed bar with a blue top rule holds Back / Next.
- **Cards and dialogs** (18+, I have a, I'm a…, tap hint, feedback, reset) share one dialog style: sheet paper, 3px blue rule, caps kicker, pink display heading with blue misregistration, a primary printed tab and a text link.
- **Zine card halftone** swells toward the middle and thins out at the bottom so the pink title and the description sit on near-plain paper.
- **Start page**: the actions come first; name, pronouns and categories fold into one "Name, pronouns & categories" panel. Category chips say their state with ✓ / + (unselected chips are dashed on paper).
- **Dark mode**: the same inks printed on near-black stock; text-only shades (--blue-txt, --pink-txt) keep small text at AA in light mode.
- **Motion**: title prints on load (plates slide into register), dot confetti on Love it, ink progress bar with a shine per finished category; all skipped with reduced motion.

## v2 look (in test at /v2/, December 2026)

Direction: intimate and editorial, less cute, more sexy. Served at `/IntoIt/v2/` from the same scripts; the classic look stays at `/IntoIt/`.

- **Stock**: dark only (no light mode). Near-black `#0e0b0c`, cards `#171213`, cream text `#efe6dc`, muted `#b5a89e`.
- **Inks**: crimson `#c4123b` (text shade `#e8455f`) and skin `#c98f78`. A low crimson light from the top right and a fine film grain replace the halftone and overprint.
- **Type**: Instrument Serif for titles (italic for the name "Into it?", with the "?" in crimson), Work Sans for text; small labels in Work Sans caps with wide tracking. No all-caps display type.
- **Answers**: Love it crimson solid · Yes skin solid · Curious skin outline with grain · No faint grey stripes. Icons stay.
- **Shapes**: rounded cards (22px), pill buttons and tags, thin 1–1.5px rules.
- **Motion**: the name develops from a blur; Love it gives one soft crimson glow; the progress bar is a thin crimson line.
- **Files**: `styles-v2.css` (every rule scoped to `html[data-v="2"]`, loaded after `styles.css`), `v2/index.html` (built from `index.html` by `tools/make-v2.py`; run it after any change to `index.html`), `assets/icons-v2/`, `assets/og-image-v2.png`, `assets/fonts/instrument-serif-*.woff` (OFL). In JS, `V2` and `WORD` (helpers.js) switch the few things CSS can't: the halftone, light mode, the Love it effect and the share image palette.
