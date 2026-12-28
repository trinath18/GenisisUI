import { describe, expect, it } from 'vitest'
import { canDecline, isDeclined } from './claimRules'

describe('claims from members', () => {
  it('can be changed until declined, and declined until registered', () => {
    expect((['S', 'V', 'I', 'D'] as const).map((status) => isDeclined({ status }))).toEqual([false, false, false, true])
    expect([canDecline({ caseNo: null }), canDecline({ caseNo: 'ZZ1' })]).toEqual([true, false])
  })
})
