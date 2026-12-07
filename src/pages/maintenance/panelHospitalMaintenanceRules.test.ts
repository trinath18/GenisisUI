import { describe, expect, it } from 'vitest'
import { allHospitals, allTicked, changeCount, codeMessage, codeProblem, columnsFor, IN_PANEL, rowKey, templateColumns, updateRequest, uploadPlan, uploadSummary } from './panelHospitalMaintenanceRules'
import type { Hospital } from './panelHospitalMaintenanceRules'

const rows: Hospital[] = [
  { code: 'H1', name: 'One', tel: '1', fax: null },
  { code: 'H2', name: 'Two', tel: null, fax: '2' },
  { code: 'H3', name: 'Three', tel: null, fax: null },
]

describe('Panel Hospital Maintenance', () => {
  it('needs a hospital panel code', () => {
    expect(codeMessage).toBe('Please Select Payor Code!')
    expect(codeProblem('  ')).toBe(codeMessage)
    expect(codeProblem('AXA1')).toBeNull()
  })

  it('lists the panels hospitals with their addresses and the hospitals that can be added with their phone and fax', () => {
    expect(columnsFor('edit').map((c) => c.label)).toEqual(['Hos Code', 'Hospital Name', 'Tel No', 'Fax No', 'Address 1', 'Address 2', 'Address 3', 'State', 'Town'])
    expect(columnsFor('add').map((c) => c.label)).toEqual(['Hos Code', 'Hospital Name', 'Tel No', 'Fax No'])
    expect(columnsFor('add').map((c) => c.value(rows[1]))).toEqual(['H2', 'Two', '', '2'])
  })

  it('shows the panel with every hospital ticked and takes out the ones that are unticked', () => {
    const ticked = allTicked(rows)
    expect([...ticked]).toEqual(['H1', 'H2', 'H3'])
    expect(updateRequest('edit', ' AXA1 ', rows, ticked)).toEqual({ code: 'AXA1', add: [], remove: [] })
    expect(updateRequest('edit', 'AXA1', rows, new Set(['H2']))).toEqual({ code: 'AXA1', add: [], remove: ['H1', 'H3'] })
    expect(rows.map(rowKey)).toEqual(['H1', 'H2', 'H3'])
  })

  it('adds the hospitals that are ticked in the Add list', () => {
    const request = updateRequest('add', 'AXA1', rows, new Set(['H3']))
    expect(request).toEqual({ code: 'AXA1', add: ['H3'], remove: [] })
    expect(changeCount(request)).toBe(1)
    expect(changeCount(updateRequest('add', 'AXA1', rows, new Set()))).toBe(0)
  })
})

describe('Panel Hospital Maintenance: download all hospitals and upload the panel', () => {
  const panel: Hospital[] = [
    { code: 'P2', name: 'Panel Two', tel: null, fax: null },
    { code: 'P1', name: 'Panel One', tel: '03', fax: null },
  ]
  const others: Hospital[] = [
    { code: 'O1', name: 'Other One', tel: null, fax: null },
    { code: 'O2', name: 'Other Two', tel: null, fax: null },
  ]
  const head = ['Hos Code', 'Hospital Name', 'Tel No', 'Fax No', IN_PANEL]

  it('downloads every hospital, the panel ones first marked Y', () => {
    const all = allHospitals(panel, others)
    expect(all.map((h) => templateColumns.map((c) => c.value(h)).join('|'))).toEqual([
      'P1|Panel One|03||Y',
      'P2|Panel Two|||Y',
      'O1|Other One|||N',
      'O2|Other Two|||N',
    ])
  })

  it('adds a hospital marked Y, removes one marked N or blank, and leaves the rest', () => {
    const sheet = [['Panel hospitals'], head, ['p1', '', '', '', 'n'], ['O1', '', '', '', 'Yes'], ['O2', '', '', '', ''], ['P2', '', '', '', 'Y'], ['ZZ9', '', '', '', 'Y'], ['', '', '', '', 'Y']]
    const plan = uploadPlan(sheet, panel, others)
    if (typeof plan === 'string') throw new Error(plan)
    expect(plan.rows.map((r) => `${r.change} ${r.code}`)).toEqual(['Add O1', 'Remove P1'])
    expect(plan.unknown).toEqual(['ZZ9'])
    expect(plan.read).toBe(4)
    expect(uploadSummary(plan)).toBe('From the sheet: 1 hospital(s) to add and 1 to remove. Untick any you do not want, then press Update. Not hospitals in the system, left out: ZZ9.')
  })

  it('reports In Panel values that are not Y or N, and a sheet without the headings', () => {
    const plan = uploadPlan([head, ['O1', '', '', '', 'maybe']], panel, others)
    if (typeof plan === 'string') throw new Error(plan)
    expect(plan.rows).toEqual([])
    expect(uploadSummary(plan)).toBe('The sheet (1 hospital(s)) matches the panel; nothing to change. In Panel (Y/N) must be Y or N; left out: O1 ("maybe").')
    expect(uploadPlan([['Code', 'Name']], panel, others)).toMatch(/needs a "Hos Code" column/)
  })

  it('updates with the ticked changes of the upload', () => {
    const plan = uploadPlan([head, ['O1', '', '', '', 'Y'], ['O2', '', '', '', 'Y'], ['P1', '', '', '', 'N']], panel, others)
    if (typeof plan === 'string') throw new Error(plan)
    expect(updateRequest('upload', ' AX ', plan.rows, new Set(['O2', 'P1']))).toEqual({ code: 'AX', add: ['O2'], remove: ['P1'] })
    expect(columnsFor('upload')[0].value(plan.rows[0])).toBe('Add to panel')
  })
})
