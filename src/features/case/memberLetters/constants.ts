import type { Option } from '../../../components/Field'

/** Longest message the API takes. */
export const NOTE_MAX = 1000
/** Longest case number the API takes. */
export const CASE_NO_MAX = 15
/** The API lists at most this many requests, the earliest admissions first. */
export const LIST_MAX = 200

export const SHOW_OPEN = 'open'
export const SHOW_ALL = 'all'
export const showOptions: Option[] = [
  { value: SHOW_OPEN, label: 'Still to be decided' },
  { value: SHOW_ALL, label: 'All requests' },
]

export const admissionTypes: Record<string, string> = { Planned: 'Planned', DaySurgery: 'Day surgery', Maternity: 'Maternity' }
