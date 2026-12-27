import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { errorMessage } from '../../../../api/client'
import { Button } from '../../../../components/Button'
import { DataGrid } from '../../../../components/DataGrid'
import type { GridColumn } from '../../../../components/DataGrid'
import { TextAreaField, TextField } from '../../../../components/Field'
import { FieldGrid } from '../../../../components/FieldGrid'
import { ActionBar } from '../../../../components/Screen'
import { saveBlob } from '../../../../lib/download'
import { formatDate, formatMoney } from '../../../../lib/format'
import { ask, notify } from '../../../../lib/notifyStore'
import { memberLettersApi } from '../api/memberLettersApi'
import { admissionTypes, CASE_NO_MAX, NOTE_MAX } from '../constants'
import { eventLabel, fileSize, formatDateTime, isDecided, overLimit } from '../letterRules'
import type { MemberLetterDetail, MemberLetterDocument, MemberLetterEvent } from '../types'
import { StatusBadge } from './StatusBadge'

type HistoryRow = MemberLetterEvent & { index: number }

const historyColumns: GridColumn<HistoryRow>[] = [
  { key: 'at', label: 'Date', value: (e) => formatDateTime(e.at), sortBy: (e) => e.at },
  { key: 'what', label: 'What', value: (e) => eventLabel(e, e.index) },
  { key: 'byUser', label: 'By', value: (e) => e.byUser ?? 'Member' },
  { key: 'note', label: 'Message' },
]

/** One request with the staff's actions. Render it with a key per request, so the boxes start empty. */
export function RequestDetail({ detail, onChanged }: { detail: MemberLetterDetail; onChanged: () => Promise<unknown> }) {
  const { request, events, documents } = detail
  const [note, setNote] = useState('')
  const [caseNo, setCaseNo] = useState('')
  const [downloading, setDownloading] = useState<number | null>(null)

  // A refused change usually means a colleague was first, so the request is read again either way.
  const change = useMutation({
    mutationFn: (send: () => Promise<string>) => send(),
    onSuccess: (message) => {
      notify(message, 'success')
      setNote('')
      setCaseNo('')
    },
    onError: (error) => notify(errorMessage(error), 'error'),
    onSettled: onChanged,
  })
  const busy = change.isPending

  function askMember() {
    if (!note.trim()) return notify('Please Enter a Message for the Member')
    change.mutate(() => memberLettersApi.ask(request.requestNo, note))
  }

  async function decline() {
    if (!note.trim()) return notify('Please Enter a Message for the Member')
    if (
      !(await ask(`Decline request ${request.requestNo} for ${request.patient ?? 'this patient'}?\nThe member will read your message. This cannot be undone.`))
    )
      return
    change.mutate(() => memberLettersApi.decline(request.requestNo, note))
  }

  function linkCase() {
    if (!caseNo.trim()) return notify('Please Enter Case No')
    change.mutate(() => memberLettersApi.linkCase(request.requestNo, caseNo.trim()))
  }

  async function download(document: MemberLetterDocument) {
    setDownloading(document.documentId)
    try {
      saveBlob(await memberLettersApi.document(request.requestNo, document.documentId), document.fileName)
    } catch (error) {
      notify(errorMessage(error), 'error')
    } finally {
      setDownloading(null)
    }
  }

  const documentColumns: GridColumn<MemberLetterDocument>[] = [
    { key: 'fileName', label: 'File Name' },
    { key: 'bytes', label: 'Size', align: 'right', value: (d) => fileSize(d.bytes), sortBy: (d) => d.bytes },
    { key: 'uploadedAt', label: 'Received', value: (d) => formatDateTime(d.uploadedAt), sortBy: (d) => d.uploadedAt },
    {
      key: 'download',
      label: 'Download',
      sortable: false,
      render: (d) => (
        <Button
          variant="link"
          aria-label={`Download ${d.fileName}`}
          busy={downloading === d.documentId}
          busyLabel="Downloading…"
          disabled={downloading !== null}
          onClick={() => void download(d)}
        >
          Download
        </Button>
      ),
    },
  ]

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
          <StatusBadge request={request} />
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

      <fieldset>
        <legend>Documents</legend>
        <p className="muted">Sent by the member and not checked for viruses.</p>
        <DataGrid caption="Documents" columns={documentColumns} rows={documents} rowKey={(d) => String(d.documentId)} empty="No documents." />
      </fieldset>

      {isDecided(request) ? (
        <p className="muted">{request.letterNo ? `Guarantee letter ${request.letterNo} is issued. The member can see it.` : 'This request is declined.'}</p>
      ) : (
        <>
          <fieldset disabled={busy}>
            <legend>Case for this Request</legend>
            <p className="muted">
              Register the case in{' '}
              <a href="/case/registration" target="_blank" rel="noopener">
                Case Registration
              </a>{' '}
              (opens in a new tab), then link it here. The member sees the letter once it is issued on the case.
            </p>
            <TextField label="Case No" maxLength={CASE_NO_MAX} value={caseNo} onChange={(e) => setCaseNo(e.target.value)} />
            <ActionBar label="Case actions">
              <Button variant="primary" busy={busy} onClick={linkCase}>
                {request.caseNo ? 'Change Case' : 'Link Case'}
              </Button>
            </ActionBar>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Message to the Member</legend>
            <TextAreaField
              label="Message"
              wide
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              hint="The member reads this text: say what is needed, or why the request is declined."
            />
            <ActionBar label="Message actions">
              <Button variant="primary" busy={busy} onClick={askMember}>
                Ask for Information
              </Button>
              <Button variant="danger" busy={busy} onClick={() => void decline()}>
                Decline Request
              </Button>
            </ActionBar>
          </fieldset>
        </>
      )}

      <fieldset>
        <legend>History</legend>
        <DataGrid caption="History" columns={historyColumns} rows={events.map((e, index) => ({ ...e, index }))} rowKey={(e) => String(e.index)} />
      </fieldset>
    </section>
  )
}
