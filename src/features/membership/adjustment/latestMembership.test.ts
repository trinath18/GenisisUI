import { describe, expect, it } from 'vitest'
import { hasSuffix, latestMembership } from './latestMembership'

describe('Adjustment Go without the * suffix', () => {
  const hits = ['WKHA2421262*02', 'WKHA2421262*04', 'WKHA2421262*01', 'WKHA24212620*09', 'WKHA2421262*03'].map((MBMNumber) => ({ MBMNumber }))

  it('opens the latest record of the number', () => {
    expect(latestMembership(' wkha2421262 ', hits)).toBe('WKHA2421262*04')
  })

  it('ignores longer numbers that only start the same', () => {
    expect(latestMembership('WKHA2421262', [{ MBMNumber: 'WKHA24212620*09' }])).toBeNull()
  })

  it('takes a number stored without a suffix when it is the only one', () => {
    expect(latestMembership('ABC123', [{ MBMNumber: 'ABC123' }])).toBe('ABC123')
  })

  it('opens a number typed with its suffix as it is', () => {
    expect(hasSuffix('WKHA2421262*02')).toBe(true)
    expect(hasSuffix('WKHA2421262')).toBe(false)
  })
})
