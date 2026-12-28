import { useState } from 'react'
import { errorMessage } from '../../../api/client'
import { Button } from '../../../components/Button'
import { DataGrid } from '../../../components/DataGrid'
import type { GridColumn } from '../../../components/DataGrid'
import { saveBlob } from '../../../lib/download'
import { notify } from '../../../lib/notifyStore'
import { eventLabel, fileSize, formatDateTime } from './requestRules'
import type { RequestActions } from './requestsApi'
import type { MemberRequestDocument, MemberRequestEvent } from './types'

type HistoryRow = MemberRequestEvent & { index: number }

const historyColumns = (sent?: string): GridColumn<HistoryRow>[] => [
  { key: 'at', label: 'Date', value: (e) => formatDateTime(e.at), sortBy: (e) => e.at },
  { key: 'what', label: 'What', value: (e) => eventLabel(e, e.index, sent) },
  { key: 'byUser', label: 'By', value: (e) => e.byUser ?? 'Member' },
  { key: 'note', label: 'Message' },
]

export function RequestHistory({ events, sent }: { events: MemberRequestEvent[]; sent?: string }) {
  return (
    <fieldset>
      <legend>History</legend>
      <DataGrid caption="History" columns={historyColumns(sent)} rows={events.map((e, index) => ({ ...e, index }))} rowKey={(e) => String(e.index)} />
    </fieldset>
  )
}

interface DocumentsProps {
  no: string
  documents: MemberRequestDocument[]
  api: Pick<RequestActions, 'document'>
}

export function RequestDocuments({ no, documents, api }: DocumentsProps) {
  const [downloading, setDownloading] = useState<number | null>(null)

  async function download(document: MemberRequestDocument) {
    setDownloading(document.documentId)
    try {
      saveBlob(await api.document(no, document.documentId), document.fileName)
    } catch (error) {
      notify(errorMessage(error), 'error')
    } finally {
      setDownloading(null)
    }
  }

  const documentColumns: GridColumn<MemberRequestDocument>[] = [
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

  return (
    <fieldset>
      <legend>Documents</legend>
      <p className="muted">Sent by the member and not checked for viruses.</p>
      <DataGrid caption="Documents" columns={documentColumns} rows={documents} rowKey={(d) => String(d.documentId)} empty="No documents." />
    </fieldset>
  )
}
