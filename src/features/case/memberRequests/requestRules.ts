import type { Option } from '../../../components/Field'
import type { MemberRequestEvent, RequestStatus } from './types'

/** Longest message the API takes. */
export const NOTE_MAX = 1000
/** Longest case number the API takes. */
export const CASE_NO_MAX = 15
/** The API lists at most this many. */
export const LIST_MAX = 200

export const SHOW_OPEN = 'open'

export const showOptions = (openLabel: string, allLabel: string): Option[] => [
  { value: SHOW_OPEN, label: openLabel },
  { value: 'all', label: allLabel },
]

export type BadgeTone = 'green' | 'red' | 'amber' | 'blue'

export interface StatusLabel {
  label: string
  tone: BadgeTone
}

const statuses: Record<RequestStatus, StatusLabel> = {
  S: { label: 'New', tone: 'blue' },
  V: { label: 'Case linked', tone: 'blue' },
  I: { label: 'Waiting for member', tone: 'amber' },
  D: { label: 'Declined', tone: 'red' },
}

export const statusLabel = (status: RequestStatus) => statuses[status]

/** What happened, for the history. The member's first event is the request or claim itself; the later ones are answers. */
export function eventLabel(event: MemberRequestEvent, index: number, sent = 'Request sent'): string {
  if (!event.byUser) return index === 0 ? sent : 'Member answered'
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
