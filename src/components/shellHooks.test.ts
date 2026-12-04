import { describe, expect, it } from 'vitest'
import { stepZoom, zoomDirection, ZOOM_STEPS } from './shellHooks'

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
