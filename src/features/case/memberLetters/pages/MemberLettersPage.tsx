// Case > Member Letter Requests (new, not in the desktop): the guarantee letter requests members send from the member portal.

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '../../../../api/client'
import { Button } from '../../../../components/Button'
import { DataGrid } from '../../../../components/DataGrid'
import type { GridColumn } from '../../../../components/DataGrid'
import { SelectField, TextField } from '../../../../components/Field'
import { ActionBar, PageShell, Stat } from '../../../../components/Screen'
import { formatDate, formatMoney } from '../../../../lib/format'
import { memberLettersApi, memberLettersKeys } from '../api/memberLettersApi'
import { RequestDetail } from '../components/RequestDetail'
import { StatusBadge } from '../components/StatusBadge'
import { LIST_MAX, SHOW_OPEN, showOptions } from '../constants'
import { statusOf } from '../letterRules'
import type { MemberLetterRow } from '../types'

const columns: GridColumn<MemberLetterRow>[] = [
  { key: 'requestNo', label: 'Request No' },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge request={r} />, sortBy: (r) => statusOf(r).label },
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
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [show, setShow] = useState(SHOW_OPEN)
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string | null>(null)

  const open = show === SHOW_OPEN
  // Colleagues and members change these all day, so what is shown is always read again.
  const list = useQuery({ queryKey: memberLettersKeys.list(open, search), queryFn: () => memberLettersApi.list(open, search), staleTime: 0 })
  const detail = useQuery({
    queryKey: memberLettersKeys.detail(selected ?? ''),
    queryFn: () => memberLettersApi.get(selected ?? ''),
    enabled: selected !== null,
    staleTime: 0,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: memberLettersKeys.all })

  function submit(event: FormEvent) {
    event.preventDefault()
    setSelected(null)
    if (text.trim() === search) void list.refetch()
    else setSearch(text.trim())
  }

  function clear() {
    setShow(SHOW_OPEN)
    setText('')
    setSearch('')
    setSelected(null)
  }

  const rows = list.data ?? []
  return (
    <PageShell title="Member Letter Requests" subtitle="Guarantee letters that members ask for in the member portal, the earliest admission first.">
      <form onSubmit={submit} noValidate className="screen-form">
        <fieldset>
          <legend>Selection Criteria</legend>
          <SelectField
            label="Show"
            options={showOptions}
            blank={false}
            value={show}
            onChange={(e) => {
              setShow(e.target.value)
              setSelected(null)
            }}
          />
          <TextField label="Request, Member or Case No" maxLength={40} hint="The whole number" value={text} onChange={(e) => setText(e.target.value)} />
        </fieldset>

        <ActionBar label="Member letter request actions">
          <Button variant="primary" type="submit" busy={list.isFetching} busyLabel="Searching…">
            Search
          </Button>
          <Button variant="link" onClick={clear}>
            Clear
          </Button>
          <span className="spacer" />
          <Stat label="Record(s)" value={rows.length} />
          <Button variant="link" onClick={() => navigate('/')}>
            Close
          </Button>
        </ActionBar>

        {list.error ? (
          <p className="error" role="alert">
            {errorMessage(list.error)}
          </p>
        ) : list.isPending ? (
          <p className="muted" role="status">
            Loading the requests…
          </p>
        ) : (
          <DataGrid
            caption="Member letter requests"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.requestNo}
            selectedKey={selected}
            onSelect={(r) => setSelected(r.requestNo)}
            empty={search ? 'No record found.' : open ? 'No requests to decide.' : 'No requests yet.'}
          />
        )}
        {rows.length >= LIST_MAX && <p className="muted">Only the first {LIST_MAX} requests are listed. Search by number to find another.</p>}
      </form>

      {selected &&
        (detail.data ? (
          <RequestDetail key={selected} detail={detail.data} onChanged={refresh} />
        ) : detail.error ? (
          <p className="error" role="alert">
            {errorMessage(detail.error)}
          </p>
        ) : (
          <p className="muted" role="status">
            Loading request {selected}…
          </p>
        ))}
    </PageShell>
  )
}
