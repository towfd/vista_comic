// Scroll anchoring by hand, for browsers without it (Safari), free of the DOM.
//
// A page box above the window changing height -- a reserved box replaced by
// the shorter page that loads into it -- moves everything below it, the page
// being read included. Chrome and Firefox absorb that themselves
// (overflow-anchor); Safari does not, so the reader compensates by scrolling
// the same distance.

/** One page box whose height just changed, in document order. */
export interface PageResize {
  /** Its top relative to the window, measured after the change. */
  top: number
  before: number
  after: number
}

/**
 * How far to scroll so the page being read stays put: the total change of the
 * boxes that lay wholly above the window before the change. The boxes come
 * top to bottom; once one reaches into the window, none below it is above.
 */
export function anchorShift(resizes: readonly PageResize[]): number {
  let shift = 0
  for (const { top, before, after } of resizes) {
    // Every box above this one that changed has moved its top by `shift`.
    const topBefore = top - shift
    if (topBefore + before > 1) break
    shift += after - before
  }
  return shift
}
