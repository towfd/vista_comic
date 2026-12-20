// Which pages of a chapter hold their image, free of the DOM and of Vue.
//
// The browser's own loading="lazy" decides by pixel distance, and on Safari
// that ran away: every page reserves a tall box until it loads, a loaded page
// is usually shorter, and Safari has no scroll anchoring -- so resuming near
// the end of a long chapter pinned the window to the bottom, each load above
// pulled the next box into range, and all 318 pages of a chapter decoded at
// once (~800 MB) until iOS killed the tab. Deciding by page index cannot run
// away: however the layout moves, only the pages around the ones on screen
// load. Pages that drift far off release their image again, so a long chapter
// read straight through holds a bounded number of pictures.

/** Pages loaded before the first one on screen, and after the last. */
export const LOAD_BEHIND = 2
export const LOAD_AHEAD = 5
/** A page already holding its image keeps it while within this distance. */
export const KEEP_BEHIND = 10
export const KEEP_AHEAD = 10

/** The 1-based pages on screen, first to last. */
export interface PageView {
  first: number
  last: number
}

export function pagesToHold(view: PageView, pageCount: number, held: ReadonlySet<number>): Set<number> {
  const next = new Set<number>()
  if (pageCount <= 0) return next
  const from = Math.max(1, view.first - LOAD_BEHIND)
  const to = Math.min(pageCount, view.last + LOAD_AHEAD)
  for (let page = from; page <= to; page++) next.add(page)
  for (const page of held) {
    if (page >= view.first - KEEP_BEHIND && page <= view.last + KEEP_AHEAD && page <= pageCount) next.add(page)
  }
  return next
}

/** The pages on screen, from the visible set; `null` when none is. */
export function viewOf(visiblePages: Iterable<number>): PageView | null {
  let first: number | null = null
  let last: number | null = null
  for (const page of visiblePages) {
    if (first === null || page < first) first = page
    if (last === null || page > last) last = page
  }
  return first === null || last === null ? null : { first, last }
}
