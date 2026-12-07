import { describe, expect, it } from 'vitest'
import { amountOf, emptyForm, formProblem, statusLabel, toForm, toRequest } from './hospitalRules'

describe('Entity > Hospital form', () => {
  it('starts a new hospital as Private and on the panel list', () => {
    const form = emptyForm()
    expect([form.code, form.status, form.panel, form.roomAndBoard]).toEqual(['', 'P', 'Y', ''])
  })

  it('needs a code of letters and digits and a name, each within its column', () => {
    const form = { ...emptyForm(), code: 'ZZ1', name: 'Zed' }
    expect(formProblem({ ...form, code: ' ' })).toBe('Please Enter Hospital Code!')
    expect(formProblem({ ...form, code: 'A B' })).toBe('Hospital Code can have only letters, digits, - and _.')
    expect(formProblem({ ...form, code: 'ABCDEFGHIJK' })).toBe('Hospital Code can have at most 10 characters.')
    expect(formProblem({ ...form, name: '' })).toBe('Please Enter Hospital Name!')
    expect(formProblem({ ...form, telNo: '1'.repeat(25) })).toBe('Tel No can have at most 24 characters.')
    expect(formProblem({ ...form, roomAndBoard: 'abc' })).toBe('Room and Board must be a number.')
    expect(formProblem({ ...form, minDeposit: '-5' })).toBe('Minimum Deposit cannot be negative.')
    expect(formProblem({ ...form, roomAndBoard: '1,250.50' })).toBeNull()
  })

  it('reads amounts with commas, blank as none', () => {
    expect([amountOf(''), amountOf(' 1,250.5 '), amountOf('x')]).toEqual([null, 1250.5, undefined])
  })

  it('turns a hospital into the form and back: blank is null, amounts are numbers', () => {
    const form = toForm({ code: 'ALP', name: 'Alpha', state: null, roomAndBoard: 150, minDeposit: null, status: 'G', email: 'NA' })
    expect([form.code, form.state, form.roomAndBoard, form.minDeposit, form.status, form.email]).toEqual(['ALP', '', '150', '', 'G', 'NA'])
    const body = toRequest({ ...form, name: ' Alpha Two ', town: '  ' })
    expect([body.code, body.name, body.town, body.roomAndBoard, body.minDeposit, body.status]).toEqual(['ALP', 'Alpha Two', null, 150, null, 'G'])
  })

  it('names the statuses', () => {
    expect(['P', 'g', 'O', null, 'X'].map(statusLabel)).toEqual(['Private', 'Government', 'Overseas', '', 'X'])
  })
})
