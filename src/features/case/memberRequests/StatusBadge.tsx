import type { StatusLabel } from './requestRules'

export function StatusBadge({ status }: { status: StatusLabel }) {
  return <span className={`badge ${status.tone}`}>{status.label}</span>
}
