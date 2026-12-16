import { describe, expect, it } from 'vitest'
import { fitZoom, keepsPagingKeys, MENU_FIT_FLOOR, pageDirection, stepZoom, zoomDirection, ZOOM_STEPS } from './shellHooks'

const key = (key: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; code: string }> = {}) => ({
  key,
  code: mods.code ?? '',
  ctrlKey: mods.ctrlKey ?? true,
  metaKey: mods.metaKey ?? false,
  altKey: mods.altKey ?? false,
})

describe('the panel zoom', () => {
  it('reads Ctrl +, Ctrl -, Ctrl 0 and the keypad, and nothing else', () => {
    expect(zoomDirection(key('='))).toBe(1)
    expect(zoomDirection(key('+'))).toBe(1)
    expect(zoomDirection(key('-'))).toBe(-1)
    expect(zoomDirection(key('0'))).toBe(0)
    expect(zoomDirection(key('x', { code: 'NumpadAdd' }))).toBe(1)
    expect(zoomDirection(key('=', { ctrlKey: false, metaKey: true }))).toBe(1)
    expect(zoomDirection(key('=', { ctrlKey: false }))).toBeNull()
    expect(zoomDirection(key('=', { altKey: true }))).toBeNull()
    expect(zoomDirection(key('s'))).toBeNull()
  })

  it('steps through the sizes and stops at the ends', () => {
    expect(stepZoom(1, 1)).toBe(1.1)
    expect(stepZoom(1.1, -1)).toBe(1)
    expect(stepZoom(1, -1)).toBe(0.9)
    expect(stepZoom(1.75, 0)).toBe(1)
    expect(stepZoom(ZOOM_STEPS.at(-1)!, 1)).toBe(ZOOM_STEPS.at(-1))
    expect(stepZoom(ZOOM_STEPS[0], -1)).toBe(ZOOM_STEPS[0])
  })
})

describe('the menu fit', () => {
  it('keeps the chosen size when the menu fits', () => {
    expect(fitZoom(1, 800, 600)).toBe(1)
    expect(fitZoom(0.67, 800, 1000)).toBe(0.67)
  })

  it('draws the menu smaller when its list would not fit, as Ctrl - would', () => {
    expect(fitZoom(1, 400, 800)).toBe(0.5)
    expect(fitZoom(1.5, 600, 800)).toBe(0.75)
    expect(fitZoom(0.67, 300, 500)).toBe(0.6)
  })

  it('stops at the floor and scrolls below it, but never draws larger than chosen', () => {
    expect(fitZoom(1, 100, 800)).toBe(MENU_FIT_FLOOR)
    expect(fitZoom(0.4, 100, 800)).toBe(0.4)
  })

  it('ignores a menu not yet laid out', () => {
    expect(fitZoom(1.25, 0, 800)).toBe(1.25)
    expect(fitZoom(1.25, 500, 0)).toBe(1.25)
  })
})

describe('Page Up / Page Down', () => {
  const key = (k: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
    key: k,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...mods,
  })

  it('moves the screen a screenful down or up', () => {
    expect(pageDirection(key('PageDown'))).toBe(1)
    expect(pageDirection(key('PageUp'))).toBe(-1)
  })

  it('leaves other keys and modified presses alone', () => {
    expect(pageDirection(key('ArrowDown'))).toBeNull()
    expect(pageDirection(key('PageDown', { ctrlKey: true }))).toBeNull()
    expect(pageDirection(key('PageUp', { shiftKey: true }))).toBeNull()
  })

  it('leaves the key to nothing focused', () => {
    expect(keepsPagingKeys(null)).toBe(false)
  })
})
