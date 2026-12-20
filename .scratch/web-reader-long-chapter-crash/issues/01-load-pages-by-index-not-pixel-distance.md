# 01 — Load reader pages by index, not by pixel distance

**Status:** resolved in code 2026-12-20 — awaiting device confirmation

## Report

2026-12-20, iPhone: opening chapter 92 of *Làm Nông Dân Trong Tòa Tháp Thử Thách*
(`/comic/5ecb382414817d63/chapter/165b87cba3ef00fb`, 318 pages, saved at page 309)
shows only "A problem repeatedly occurred on …" — the tab's web process crashed,
Safari reloaded it, and it crashed again.

## Cause

Every page reserves a 900:1549 box until its image loads; 306 of this chapter's
318 pages are 800×800, so each load shrinks its box. Safari has no scroll
anchoring (`CSS.supports('overflow-anchor', 'auto')` is false). Resuming nine
pages from the end, the first loads pushed the window to the bottom of the
document; pinned there, every load above shortened the document and pulled the
next reserved box into `loading="lazy"` range. Measured in WebKitGTK at 390×844:
all 318 images loaded within 10 s (~812 MB decoded) and the view ended on page
318. Chrome, with anchoring, loaded 10. The reload resumes at page 309 again,
hence "repeatedly". Any long chapter resumed near its end does the same.

## What changed

- `reader/pageWindow.ts`: the pages holding an image are chosen by index — two
  before the first page on screen to five after the last — and a held page keeps
  its image while within ten pages, then releases it. Replaces `loading="lazy"`.
- `ReaderPage.vue`: takes `active`; remembers its natural size once loaded, so a
  released or reloading page keeps exactly that box.
- `reader/scrollAnchor.ts` + `ReaderView.vue`: where the browser has no scroll
  anchoring, a ResizeObserver scrolls by the change of page boxes wholly above
  the window, so the page being read stays put.

## Verification (this machine)

- `npm run typecheck`, `npx vitest run`: 557 tests pass (new: `pageWindow.test.ts`, `scrollAnchor.test.ts`).
- WebKitGTK, the reported chapter, after the change: 11 images (~28 MB), page 309
  stays within 3 px of the top. Scrolling up ~70 pages and back: 15–19 images
  held throughout, document height unchanged on the way back, page 309 moved 0 px.
- Chrome (anchoring native, hand anchoring off): 11 images, same position as before.

Not verifiable here: memory on a real iPhone.

## Device checklist (repo owner)

- [ ] The reported chapter opens on iPhone and lands on page 309
- [ ] Reading down from there to 「本話完」 shows every page, none stuck grey
- [ ] Scrolling back up a few dozen pages shows them load, with no jump in the page being read
- [ ] A short chapter (e.g. ch. 93, 23 pages) still opens and resumes normally
- [ ] A fast flick through a long chapter: grey boxes fill in once the scroll settles
- [ ] Tapping a speech bubble still opens its translation card
- [ ] Desktop Chrome: resuming a chapter still lands where it did before

## Comments

Pre-existing, not changed here: in Chrome the resumed page lands with its top
~281 px above the window (Chrome anchors to the page below it while the resumed
page itself shrinks). Same before and after this change.
