import { statusOf } from '../letterRules'
import type { MemberLetterRow } from '../types'

export function StatusBadge({ request }: { request: Pick<MemberLetterRow, 'status' | 'letterNo'> }) {
  const { label, tone } = statusOf(request)
  return <span className={`badge ${tone}`}>{label}</span>
}
