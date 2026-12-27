import type { MemberLetterEvent, MemberLetterRow } from './types'

export type BadgeTone = 'green' | 'red' | 'amber' | 'blue'

type Decision = Pick<MemberLetterRow, 'status' | 'letterNo'>

/** What the staff see: an issued letter wins over the stored status, as it does for the member. */
export function statusOf({ status, letterNo }: Decision): { label: string; tone: BadgeTone } {
  if (letterNo) return { label: 'Letter issued', tone: 'green' }
  if (status === 'D') return { label: 'Declined', tone: 'red' }
  if (status === 'I') return { label: 'Waiting for member', tone: 'amber' }
  if (status === 'V') return { label: 'Case linked', tone: 'blue' }
  return { label: 'New', tone: 'blue' }
}

/** Declined, or its letter is issued: the API refuses any further change. */
export const isDecided = ({ status, letterNo }: Decision) => status === 'D' || !!letterNo

export const overLimit = (estimate: number, limitLeft: number | null) => limitLeft !== null && estimate > limitLeft

/** What happened, for the history. The member's first event is the request itself; the later ones are answers. */
export function eventLabel(event: MemberLetterEvent, index: number): string {
  if (!event.byUser) return index === 0 ? 'Request sent' : 'Member answered'
  if (event.status === 'I') return 'Information asked'
  if (event.status === 'D') return 'Declined'
  return 'Case linked'
}

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

/** dd/mm/yyyy hh:mm of an API date and time, without a time zone. */
export function formatDateTime(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year} ${value.slice(11, 16)}`.trim()
}
