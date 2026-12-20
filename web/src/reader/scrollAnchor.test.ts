import { describe, expect, it } from 'vitest'
import { anchorShift } from './scrollAnchor'

describe('anchorShift', () => {
  it('follows a box above the window that shrank', () => {
    // Bottom at -100 before; 671 tall became 390.
    expect(anchorShift([{ top: -771, before: 671, after: 390 }])).toBe(-281)
  })

  it('follows a box that ended exactly at the top of the window', () => {
    // The resumed page is scrolled to the top, so the one before it ends there.
    expect(anchorShift([{ top: -671, before: 671, after: 390 }])).toBe(-281)
  })

  it('follows a box above the window that grew', () => {
    expect(anchorShift([{ top: -1000, before: 390, after: 671 }])).toBe(281)
  })

  it('leaves a box on screen alone', () => {
    expect(anchorShift([{ top: 200, before: 671, after: 390 }])).toBe(0)
  })

  it('leaves a box reaching into the window alone', () => {
    expect(anchorShift([{ top: -300, before: 671, after: 390 }])).toBe(0)
  })

  it('adds up several boxes above, measuring each from where it was', () => {
    // Both shrank by 281: the second's top moved up by the first's change.
    const resizes = [
      { top: -2000, before: 671, after: 390 },
      { top: -2000 + 390, before: 671, after: 390 },
    ]
    expect(anchorShift(resizes)).toBe(-562)
  })

  it('stops at the first box that reaches into the window', () => {
    const resizes = [
      { top: -1000, before: 671, after: 390 },
      { top: -610, before: 671, after: 390 },
      { top: 500, before: 671, after: 390 },
    ]
    expect(anchorShift(resizes)).toBe(-281)
  })

  it('is zero with nothing changed', () => {
    expect(anchorShift([])).toBe(0)
  })
})
