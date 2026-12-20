import { describe, expect, it } from 'vitest'
import { KEEP_AHEAD, KEEP_BEHIND, LOAD_AHEAD, LOAD_BEHIND, pagesToHold, viewOf } from './pageWindow'

const sorted = (pages: Set<number>) => [...pages].sort((a, b) => a - b)
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

describe('pagesToHold', () => {
  it('loads a few pages behind and more ahead of the pages on screen', () => {
    expect(sorted(pagesToHold({ first: 100, last: 101 }, 318, new Set()))).toEqual(
      range(100 - LOAD_BEHIND, 101 + LOAD_AHEAD),
    )
  })

  it('loads every page on screen, however many short ones fit', () => {
    const held = pagesToHold({ first: 40, last: 52 }, 318, new Set())
    for (const page of range(40, 52)) expect(held.has(page)).toBe(true)
  })

  it('stays inside the chapter at both ends', () => {
    expect(sorted(pagesToHold({ first: 1, last: 1 }, 318, new Set()))).toEqual(range(1, 1 + LOAD_AHEAD))
    expect(sorted(pagesToHold({ first: 318, last: 318 }, 318, new Set()))).toEqual(range(318 - LOAD_BEHIND, 318))
  })

  it('holds a bounded number of pages after reading a long chapter straight through', () => {
    let held = new Set<number>()
    for (let page = 1; page <= 318; page++) held = pagesToHold({ first: page, last: page }, 318, held)
    expect(sorted(held)).toEqual(range(318 - KEEP_BEHIND, 318))
  })

  it('keeps a page that was holding its image while it is near', () => {
    const held = pagesToHold({ first: 100, last: 100 }, 318, new Set([100 - KEEP_BEHIND, 100 + KEEP_AHEAD]))
    expect(held.has(100 - KEEP_BEHIND)).toBe(true)
    expect(held.has(100 + KEEP_AHEAD)).toBe(true)
  })

  it('releases a page that has drifted far off', () => {
    const held = pagesToHold({ first: 100, last: 100 }, 318, new Set([100 - KEEP_BEHIND - 1, 100 + KEEP_AHEAD + 1]))
    expect(held.has(100 - KEEP_BEHIND - 1)).toBe(false)
    expect(held.has(100 + KEEP_AHEAD + 1)).toBe(false)
  })

  it('never loads past the window when resuming at the bottom of a chapter', () => {
    // Pinned at the end, a page-shaped box above keeps entering pixel range;
    // by index it never does.
    let held = new Set<number>()
    for (let i = 0; i < 50; i++) held = pagesToHold({ first: 318, last: 318 }, 318, held)
    expect(held.size).toBe(LOAD_BEHIND + 1)
  })

  it('drops pages beyond a chapter that shrank', () => {
    expect(pagesToHold({ first: 10, last: 10 }, 12, new Set([13, 14])).has(13)).toBe(false)
  })

  it('holds nothing in an empty chapter', () => {
    expect(pagesToHold({ first: 1, last: 1 }, 0, new Set([1])).size).toBe(0)
  })
})

describe('viewOf', () => {
  it('spans the first to the last page on screen', () => {
    expect(viewOf(new Set([12, 10, 11]))).toEqual({ first: 10, last: 12 })
  })

  it('is null with no page on screen', () => {
    expect(viewOf([])).toBeNull()
  })
})
