import { FieldGrid } from '../../../components/FieldGrid'
import { formatDate, formatMoney } from '../../../lib/format'
import { RequestActions } from '../memberRequests/RequestActions'
import { RequestDocuments, RequestHistory } from '../memberRequests/RequestRecords'
import { StatusBadge } from '../memberRequests/StatusBadge'
import { admissionTypes, isDecided, overLimit, statusOf } from './letterRules'
import { memberLettersApi } from './memberLettersApi'
import type { MemberLetterDetail } from './types'

/** One request with the staff's actions. */
export function RequestDetail({ detail, onChanged }: { detail: MemberLetterDetail; onChanged: () => Promise<unknown> }) {
  const { request, events, documents } = detail
  const admission = [
    formatDate(request.admissionDate),
    request.admissionType && (admissionTypes[request.admissionType] ?? request.admissionType),
    `${request.nights} ${request.nights === 1 ? 'night' : 'nights'}`,
  ]
  return (
    <section className="screen-form" aria-label={`Request ${request.requestNo}`}>
      <fieldset>
        <legend>Request {request.requestNo}</legend>
        <p className="cr-badges">
          <StatusBadge status={statusOf(request)} />
          {overLimit(request.estimate, request.limitLeft) && <span className="badge amber">Estimate above the limit left</span>}
        </p>
        <FieldGrid
          row={{}}
          fields={[
            { label: 'Member No', value: () => request.memberNo },
            { label: 'Cover ID', value: () => request.coverId },
            { label: 'Patient', value: () => request.patient ?? '' },
            { label: 'Contact Phone', value: () => request.phone ?? '' },
            { label: 'Hospital', value: () => [request.hospitalCode, request.hospital].filter(Boolean).join(' - ') },
            { label: 'Admission', value: () => admission.filter(Boolean).join(', ') },
            { label: 'Treating Doctor', value: () => request.doctor ?? '' },
            { label: 'Hospital’s Estimate', value: () => formatMoney(request.estimate) },
            { label: 'Limit Left When Sent', value: () => (request.limitLeft === null ? 'No annual limit' : formatMoney(request.limitLeft)) },
            { label: 'Case No', value: () => request.caseNo ?? '' },
            { label: 'Guarantee Letter', value: () => request.letterNo ?? '' },
            { label: 'Reason for Admission', value: () => request.reason ?? '', wide: true },
          ]}
        />
      </fieldset>

      <RequestDocuments no={request.requestNo} documents={documents} api={memberLettersApi} />

      {isDecided(request) ? (
        <p className="muted">{request.letterNo ? `Guarantee letter ${request.letterNo} is issued. The member can see it.` : 'This request is declined.'}</p>
      ) : (
        <RequestActions
          no={request.requestNo}
          noun="request"
          patient={request.patient}
          caseNo={request.caseNo}
          canDecline
          afterLink="The member sees the letter once it is issued on the case."
          api={memberLettersApi}
          onChanged={onChanged}
        />
      )}

      <RequestHistory events={events} />
    </section>
  )
}
