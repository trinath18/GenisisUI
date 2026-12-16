import { describe, expect, it } from 'vitest'
import { patientValue, payTypeText, stayTypeText } from './caseEnquiryRules'

describe('Case Enquiry > patient', () => {
  it('uses the member’s own details when the patient is the principal (cover 00)', () => {
    const r = { MBMPatientCovID: '00', MBMCName: null, MBMName: 'AHMAD', MBMCPLNCode: '', PLNCode: 'O247' }
    expect([patientValue(r, 'MBMCName', 'MBMName'), patientValue(r, 'MBMCPLNCode', 'PLNCode')]).toEqual(['AHMAD', 'O247'])
  })

  it('keeps the covered person’s details, and never shows the member’s for a dependant', () => {
    expect(patientValue({ MBMPatientCovID: '01', MBMCName: 'SITI', MBMName: 'AHMAD' }, 'MBMCName', 'MBMName')).toBe('SITI')
    expect(patientValue({ MBMPatientCovID: '01', MBMCName: null, MBMName: 'AHMAD' }, 'MBMCName', 'MBMName')).toBe('')
  })
})

describe('case detail codes', () => {
  it('shows the pay type and stay type as the old screen did, and an unknown code as it is', () => {
    expect([payTypeText('C'), payTypeText('R '), payTypeText(null), payTypeText('X')]).toEqual(['Cashless', 'Reimb', '', 'X'])
    expect([stayTypeText('I'), stayTypeText('o'), stayTypeText('D'), stayTypeText('')]).toEqual(['IP', 'OP', 'DC', ''])
  })
})
