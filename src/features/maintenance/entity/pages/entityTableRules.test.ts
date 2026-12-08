import { describe, expect, it } from 'vitest'
import { editable, emptyForm, formProblem, keyOf, optionsOf, sectionsOf, toRequest } from './entityTableRules'
import type { EntityField, EntityTable } from './entityTableRules'

const field = (f: Partial<EntityField> & { key: string }): EntityField => ({
  label: f.key,
  max: 50,
  kind: 'Text',
  required: null,
  choices: null,
  lookup: null,
  isKey: false,
  generated: false,
  fixedOnEdit: false,
  section: 'Details',
  ...f,
})

const payor: EntityTable = {
  name: 'payors',
  title: 'Payor Info',
  procedure: 'Payor',
  fields: [
    field({ key: 'health', required: 'Please Enter Health Type', lookup: 'health', fixedOnEdit: true }),
    field({ key: 'code', label: 'Payor Code', max: 2, required: 'Please Enter Payor Code', isKey: true }),
    field({ key: 'name', required: 'Please Enter Payor Name' }),
    field({ key: 'effectiveDate', label: 'Effective Date', kind: 'Date', section: 'Settings' }),
    field({ key: 'conversion', choices: ['N - No', 'Y - Yes'], section: 'Settings' }),
    field({ key: 'id', isKey: false, generated: true }),
  ],
  search: [],
  columns: [],
  canDelete: true,
  note: null,
}

describe('entity table rules', () => {
  it('checks the mandatory fields in the desktop order, then the formats', () => {
    const form = emptyForm(payor)
    expect(formProblem(payor, form, true)).toBe('Please Enter Health Type')
    form.health = 'S'
    expect(formProblem(payor, form, true)).toBe('Please Enter Payor Code')
    form.code = 'ZZ'
    expect(formProblem(payor, form, true)).toBe('Please Enter Payor Name')
    form.name = 'X'
    expect(formProblem(payor, form, true)).toBeNull()
    form.effectiveDate = '31/02/2026'
    expect(formProblem(payor, form, true)).toBe('Effective Date: Invalid Date Format!')
    form.effectiveDate = '28/02/2026'
    form.code = 'ZZZ'
    expect(formProblem(payor, form, true)).toBe('Payor Code can have at most 2 characters.')
  })

  it('locks keys and edit-locked fields on edit and never sends generated ones', () => {
    expect(editable(payor.fields[1], true)).toBe(true)
    expect(editable(payor.fields[1], false)).toBe(false)
    expect(editable(payor.fields[0], false)).toBe(false)
    expect(editable(payor.fields[2], false)).toBe(true)
    expect(Object.keys(toRequest(payor, { ...emptyForm(payor), name: ' x ' }).values)).not.toContain('id')
    expect(toRequest(payor, { ...emptyForm(payor), name: ' x ' }).values.name).toBe('x')
    expect(keyOf(payor, { code: 'AX', name: 'A' })).toEqual({ code: 'AX' })
  })

  it('builds options from choices or a lookup and groups the sections', () => {
    expect(optionsOf(payor.fields[4], undefined)).toEqual([
      { value: 'N', label: 'N - No' },
      { value: 'Y', label: 'Y - Yes' },
    ])
    expect(optionsOf(payor.fields[0], { health: [{ code: 'S', name: 'SIHAT' }] })).toEqual([{ value: 'S', label: 'S - SIHAT' }])
    expect(sectionsOf(payor).map((s) => s.title)).toEqual(['Details', 'Settings'])
  })
})
