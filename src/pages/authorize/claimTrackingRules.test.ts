import { describe, expect, it } from 'vitest'
import { blankKey, defaultValues, fieldOf, hasSelections, keysOf, requestOf, selectionOf, typesOf } from './claimTrackingRules'
import type { ReportType } from './claimTrackingRules'

const types: ReportType[] = [
  {
    index: 0,
    name: 'Date',
    selections: [
      { index: 0, name: 'By Invoice No', criteria: ['healthType', 'payor', 'doa', 'dayInsured', 'memberType'] },
      { index: 1, name: 'By Case No', criteria: ['healthType'] },
    ],
  },
  { index: 1, name: 'CLM Value Control', selections: [{ index: 0, name: '', criteria: ['caseStatus'] }] },
]

describe('Claim Tracking rules', () => {
  it('knows the boxes of each field', () => {
    expect(keysOf('doa')).toEqual(['doaFrom', 'doaTo', 'blankDoa'])
    expect(keysOf('memberType')).toEqual(['memberType', 'supplementaryType', 'blankMemberType'])
    expect(keysOf('pending')).toEqual(['casePending', 'blankPending'])
    expect(keysOf('patientName')).toEqual(['patientName'])
    expect(blankKey('pending')).toBe('blankPending')
  })

  it('opens with Case Status 1 and every tick clear', () => {
    const v = defaultValues()
    expect(v.caseStatus).toBe('1')
    expect(v.blankDoa).toBe(false)
    expect(v.doaFrom).toBe('')
  })

  it('gives Claim Report 4 the "All ..." claimability groups', () => {
    expect(fieldOf(4, 'claimability')?.options).toContainEqual({ value: '1A', label: '1A - All Accepted' })
    expect(fieldOf(3, 'claimability')?.options).not.toContainEqual(expect.objectContaining({ value: '1A' }))
  })

  it('picks the selection, or a type’s only one', () => {
    expect(selectionOf(types, '0', '1')?.name).toBe('By Case No')
    expect(selectionOf(types, '1', '5')?.criteria).toEqual(['caseStatus'])
    expect(hasSelections(types[0])).toBe(true)
    expect(hasSelections(types[1])).toBe(false)
  })

  it('sends only the fields of the list, dates as ISO and codes alone', () => {
    const values = {
      ...defaultValues(),
      healthType: 'N',
      payor: 'P01 - Some Payor',
      doaFrom: '31/01/2024',
      dayInsuredTo: '7',
      blankMemberType: true,
      patientName: 'ignored',
    }
    expect(requestOf(values, types[0].selections[0].criteria)).toEqual({
      reportType: 0,
      selection: 0,
      criteria: { healthType: 'N', payor: 'P01', doaFrom: '2024-01-31', dayInsuredTo: '7', blankMemberType: 'true' },
    })
  })

  it('splits Claim Report 1 types by Claim / Case and sends the mode', () => {
    const both: ReportType[] = [
      { index: 0, name: 'Acc/IIness', mode: 'claim', selections: [] },
      { index: 0, name: 'Acc/IIness', mode: 'case', selections: [] },
      { index: 19, name: 'Bordx', mode: 'case', selections: [] },
    ]
    expect(typesOf(both, 'case').map((t) => t.index)).toEqual([0, 19])
    expect(typesOf(both, 'claim')).toHaveLength(1)
    expect(typesOf(types, '')).toHaveLength(2)
    const values = { ...defaultValues(), mode: 'case', actualFrom: '1,500.50', doaYear: '2024', proCat: 'H - Hospital', blankRace: true }
    expect(requestOf(values, ['actual', 'doaYear', 'proCat', 'race'], 'case')).toEqual({
      reportType: 0,
      selection: 0,
      mode: 'case',
      criteria: { actualFrom: '1500.50', doaYear: '2024', proCat: 'H', blankRace: 'true' },
    })
    expect(fieldOf(1, 'claimability')?.options).toContainEqual({ value: '1R', label: '1R - All Repudiated' })
    expect(fieldOf(1, 'clmClaimability')?.options).toContainEqual(expect.objectContaining({ value: 'XR' }))
  })

  it('stops on a bad amount or year', () => {
    expect(() => requestOf({ ...defaultValues(), approvedTo: '12.345' }, ['approved'])).toThrow(/Approved \(RM\) to must be an amount/)
    expect(() => requestOf({ ...defaultValues(), dodYear: '20x4' }, ['dodYear'])).toThrow(/DOD Year must be a whole number/)
  })

  it('stops on a bad date or day count', () => {
    expect(() => requestOf({ ...defaultValues(), doaTo: '31/02/2024' }, ['doa'])).toThrow(/DOA to/)
    expect(() => requestOf({ ...defaultValues(), dayInsuredFrom: 'x' }, ['dayInsured'])).toThrow(/whole number/)
  })
})
