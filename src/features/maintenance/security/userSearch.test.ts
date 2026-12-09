import { describe, expect, it } from 'vitest'
import { describeSearch, searchOf } from './userSearch'

describe('the users search', () => {
  it('searches on the boxes that have something typed in them', () => {
    expect(searchOf({ code: ' ad ', name: '', department: 'IT', lgCode: '', serviceProvider: '01' })).toEqual({ search: 'ad', department: 'IT', serviceProvider: '01' })
    expect(searchOf({ code: '', name: '  ', department: '' })).toEqual({})
  })
  it('reads the criteria back in the screen’s words', () => {
    expect(describeSearch({ search: 'AD', name: 'Ali', department: 'IT' }, true)).toBe('User ID contains AD, Staff Name contains Ali, Department IT')
    expect(describeSearch({ name: 'Ali', department: 'IT' }, false)).toBe('User Name contains Ali, Group IT')
    expect(describeSearch({}, true)).toBe('')
  })
})
