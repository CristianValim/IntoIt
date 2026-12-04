# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS in a single `index.html`, no build step, no backend. Deployed on GitHub Pages.

## Users

Adults (18+) exploring sexual preferences, alone or with a partner, mostly on their phone, often in a private moment. They want to say what they are into, and what they are not, without an awkward conversation.

## Product Purpose

An interactive preferences questionnaire in the spirit of kinksheet.com. Each item is one card; the person swipes it into one of four answers:

- right: **Yes**
- left: **No**
- up: **Love it**
- down: **If my partner wants**

Success: someone gets through the list quickly on a phone, then shares a clear, discreet result with a partner.

## Positioning

The original sheet is a dense grid of 4-dot radio rows. This product replaces it with one decision at a time, made by a swipe direction, so the long list feels light on mobile.

## Operating Context

- Used one-handed on a phone; desktop must also work (buttons and arrow keys).
- Items with two roles (Giving/Receiving, Self/Partner, Dom/Sub, etc.) are answered per role.
- Answers persist in the browser (localStorage).
- Sharing: (1) a generated image of the results grouped by answer (Love it, Yes, If my partner wants, No), shared through the phone share sheet or downloaded; (2) a link that opens a read-only results dashboard, with answers encoded in the URL (no server). A person with their own answers can compare with a partner's link.

## Capabilities and Constraints

- Interface language: English (whole site). Product name: English.
- Content: the full kinksheet item list (16 categories), in English.
- No backend, no accounts, no third-party upload. Hosting images on imgur-like services needs an API key; not done unless the user provides one.
- 18+ confirmation before starting.

## Evidence on Hand

Screenshots of kinksheet.com supplied by the user (category and item list). No testimonials, stats or claims exist; none may be invented.

## Product Principles

1. One decision at a time; never show the whole wall of items while answering.
2. Discretion first: nothing leaves the device unless the person shares it.
3. Every answer is reversible (undo, edit from results).
4. Comparison shows overlap, not rejection.
