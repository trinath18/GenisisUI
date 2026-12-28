import { describe, expect, it } from 'vitest'
import type { RequestStatus } from '../memberRequests/types'
import { isDecided, overLimit, statusOf } from './letterRules'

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
})
