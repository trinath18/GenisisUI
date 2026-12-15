import { describe, expect, it } from 'vitest'
import { canScroll, NO_DRAG } from './dragScroll'

describe('click and drag to move a panel', () => {
  it('moves only boxes that scroll and have more than they show', () => {
    expect(canScroll('auto', 900, 400)).toBe(true)
    expect(canScroll('scroll', 900, 400)).toBe(true)
    expect(canScroll('hidden', 900, 400)).toBe(false)
    expect(canScroll('visible', 900, 400)).toBe(false)
    expect(canScroll('auto', 400, 400)).toBe(false)
  })

  it('leaves the mouse to boxes, lists, buttons and links', () => {
    for (const tag of ['input', 'textarea', 'select', 'button', 'a', 'label']) expect(NO_DRAG.split(', ')).toContain(tag)
  })
})
