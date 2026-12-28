// Case > Member Letter Requests (new, not in the desktop): the guarantee letter requests members send from the member portal.

import type { GridColumn } from '../../../components/DataGrid'
import { formatDate, formatMoney } from '../../../lib/format'
import { MemberRequestsPage } from '../memberRequests/MemberRequestsPage'
import { StatusBadge } from '../memberRequests/StatusBadge'
import { statusOf } from './letterRules'
import { memberLettersApi } from './memberLettersApi'
import { RequestDetail } from './RequestDetail'
import type { MemberLetterRow } from './types'

const columns: GridColumn<MemberLetterRow>[] = [
  { key: 'requestNo', label: 'Request No' },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={statusOf(r)} />, sortBy: (r) => statusOf(r).label },
  { key: 'admissionDate', label: 'Admission', value: (r) => formatDate(r.admissionDate), sortBy: (r) => r.admissionDate },
  { key: 'memberNo', label: 'Member No', value: (r) => `${r.memberNo}-${r.coverId}` },
  { key: 'patient', label: 'Patient' },
  { key: 'hospital', label: 'Hospital' },
  { key: 'estimate', label: 'Estimate', align: 'right', value: (r) => formatMoney(r.estimate), sortBy: (r) => r.estimate },
  { key: 'documents', label: 'Documents', align: 'right', sortBy: (r) => r.documents },
  { key: 'caseNo', label: 'Case No' },
  { key: 'createdAt', label: 'Sent', value: (r) => formatDate(r.createdAt), sortBy: (r) => r.createdAt },
]

export function MemberLettersPage() {
  return (
    <MemberRequestsPage
      title="Member Letter Requests"
      subtitle="Guarantee letters that members ask for in the member portal, the earliest admission first."
      api={memberLettersApi}
      columns={columns}
      rowKey={(r) => r.requestNo}
      noun="request"
      openLabel="Still to be decided"
    >
      {(detail, onChanged) => <RequestDetail detail={detail} onChanged={onChanged} />}
    </MemberRequestsPage>
  )
}
