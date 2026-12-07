import { describe, expect, it } from 'vitest'
import { policyYear } from './policyYear'

describe('Membership Enquiry > policy year', () => {
  it('shows the member’s own policy year first', () => {
    expect(policyYear({ MBMPolicyYear: 3 }, { casePolicyYear: { PolicyYear: 7, CaseNumber: 'ST1' } })).toBe('3')
  })

  it('falls back to the latest case of the cover period, naming it', () => {
    expect(policyYear({ MBMPolicyYear: null }, { casePolicyYear: { PolicyYear: 7, CaseNumber: 'ST00075582' } })).toBe('7 (from case ST00075582)')
  })

  it('is blank when neither has one', () => {
    expect(policyYear({ MBMPolicyYear: null }, { casePolicyYear: null })).toBe('')
    expect(policyYear({}, {})).toBe('')
  })
})
