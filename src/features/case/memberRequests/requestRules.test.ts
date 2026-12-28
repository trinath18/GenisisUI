import { describe, expect, it } from 'vitest'
import { eventLabel, fileSize, formatDateTime } from './requestRules'
import type { MemberRequestEvent, RequestStatus } from './types'

describe('what members send', () => {
  it('says who did what', () => {
    const event = (status: RequestStatus, byUser: string | null): MemberRequestEvent => ({ status, byUser, note: null, at: '' })
    const history = [event('S', null), event('I', 'STAFF1'), event('S', null), event('V', 'STAFF1'), event('D', 'STAFF1')]
    expect(history.map((e, i) => eventLabel(e, i))).toEqual(['Request sent', 'Information asked', 'Member answered', 'Case linked', 'Declined'])
    expect(eventLabel(history[0], 0, 'Claim sent')).toBe('Claim sent')
  })
  it('formats sizes and times', () => {
    expect([fileSize(12), fileSize(2048), fileSize(1.5 * 1024 * 1024)]).toEqual(['1 KB', '2 KB', '1.5 MB'])
    expect(formatDateTime('2026-12-27T21:05:33.12')).toBe('27/12/2026 21:05')
  })
})
