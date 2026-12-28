import { statusLabel } from '../memberRequests/requestRules'
import type { StatusLabel } from '../memberRequests/requestRules'
import type { MemberLetterRow } from './types'

type Decision = Pick<MemberLetterRow, 'status' | 'letterNo'>

export const admissionTypes: Record<string, string> = { Planned: 'Planned', DaySurgery: 'Day surgery', Maternity: 'Maternity' }

/** What the staff see: an issued letter wins over the stored status, as it does for the member. */
export const statusOf = ({ status, letterNo }: Decision): StatusLabel => (letterNo ? { label: 'Letter issued', tone: 'green' } : statusLabel(status))

/** Declined, or its letter is issued: the API refuses any further change. */
export const isDecided = ({ status, letterNo }: Decision) => status === 'D' || !!letterNo

export const overLimit = (estimate: number, limitLeft: number | null) => limitLeft !== null && estimate > limitLeft
