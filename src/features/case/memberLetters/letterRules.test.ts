import { describe, expect, it } from 'vitest'
import { eventLabel, fileSize, formatDateTime, isDecided, overLimit, statusOf } from './letterRules'
import type { MemberLetterEvent, RequestStatus } from './types'

const row = (status: RequestStatus, letterNo: string | null = null) => ({ status, letterNo })

describe('request status', () => {
  it('names every status, and an issued letter wins', () => {
    expect((['S', 'V', 'I', 'D'] as const).map((s) => statusOf(row(s)).label)).toEqual(['New', 'Case linked', 'Waiting for member', 'Declined'])
    expect(statusOf(row('V', 'LZZ1-1'))).toEqual({ label: 'Letter issued', tone: 'green' })
  })
  it('allows changes until it is declined or the letter is issued', () => {
    expect([row('S'), row('V'), row('I'), row('D'), row('V', 'LZZ1-1')].map(isDecided)).toEqual([false, false, false, true, true])
  })
})

describe('request details', () => {
  it('compares the estimate with the limit only when the plan has one', () => {
    expect([overLimit(100, 99), overLimit(100, 100), overLimit(100, null)]).toEqual([true, false, false])
  })
  it('says who did what', () => {
    const event = (status: RequestStatus, byUser: string | null): MemberLetterEvent => ({ status, byUser, note: null, at: '' })
    const history = [event('S', null), event('I', 'STAFF1'), event('S', null), event('V', 'STAFF1'), event('D', 'STAFF1')]
    expect(history.map(eventLabel)).toEqual(['Request sent', 'Information asked', 'Member answered', 'Case linked', 'Declined'])
  })
  it('formats sizes and times', () => {
    expect([fileSize(12), fileSize(2048), fileSize(1.5 * 1024 * 1024)]).toEqual(['1 KB', '2 KB', '1.5 MB'])
    expect(formatDateTime('2026-12-27T21:05:33.12')).toBe('27/12/2026 21:05')
  })
})
