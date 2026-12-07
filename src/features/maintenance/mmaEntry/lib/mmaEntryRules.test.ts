import { describe, expect, it } from 'vitest'
import { nextFreeLine } from './mmaEntryRules'

describe('MMA entry > picking a code', () => {
  it('goes on the first empty line', () => {
    expect(nextFreeLine(['A1', ' ', '', 'B2', '', ''])).toBe(1)
    expect(nextFreeLine(['', '', '', '', '', ''])).toBe(0)
  })

  it('finds no line when all six are taken', () => {
    expect(nextFreeLine(['A', 'B', 'C', 'D', 'E', 'F'])).toBe(-1)
  })
})
