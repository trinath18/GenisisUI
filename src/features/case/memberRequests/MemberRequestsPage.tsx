import { Fragment, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '../../../api/client'
import { Button } from '../../../components/Button'
import { DataGrid } from '../../../components/DataGrid'
import type { GridColumn } from '../../../components/DataGrid'
import { SelectField, TextField } from '../../../components/Field'
import { ActionBar, PageShell, Stat } from '../../../components/Screen'
import { LIST_MAX, SHOW_OPEN, showOptions } from './requestRules'
import type { RequestsApi } from './requestsApi'

interface Props<Row extends object, Detail> {
  title: string
  subtitle: string
  api: RequestsApi<Row, Detail>
  columns: GridColumn<Row>[]
  rowKey: (row: Row) => string
  /** "request" or "claim". */
  noun: string
  openLabel: string
  children: (detail: Detail, onChanged: () => Promise<unknown>) => ReactNode
}

/** The list of what members sent, with the details of the selected one below it. */
export function MemberRequestsPage<Row extends object, Detail>({ title, subtitle, api, columns, rowKey, noun, openLabel, children }: Props<Row, Detail>) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [show, setShow] = useState(SHOW_OPEN)
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<string | null>(null)

  const open = show === SHOW_OPEN
  // Colleagues and members change these all day, so what is shown is always read again.
  const list = useQuery({ queryKey: [...api.key, 'list', open, search], queryFn: () => api.list(open, search), staleTime: 0 })
  const detail = useQuery({
    queryKey: [...api.key, 'detail', selected],
    queryFn: () => api.get(selected ?? ''),
    enabled: selected !== null,
    staleTime: 0,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: api.key })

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
    <PageShell title={title} subtitle={subtitle}>
      <form onSubmit={submit} noValidate className="screen-form">
        <fieldset>
          <legend>Selection Criteria</legend>
          <SelectField
            label="Show"
            options={showOptions(openLabel, `All ${noun}s`)}
            blank={false}
            value={show}
            onChange={(e) => {
              setShow(e.target.value)
              setSelected(null)
            }}
          />
          <TextField
            label={`${noun[0].toUpperCase()}${noun.slice(1)}, Member or Case No`}
            maxLength={40}
            hint="The whole number"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </fieldset>

        <ActionBar label={`${title} actions`}>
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
            Loading the {noun}s…
          </p>
        ) : (
          <DataGrid
            caption={title}
            columns={columns}
            rows={rows}
            rowKey={rowKey}
            selectedKey={selected}
            onSelect={(r) => setSelected(rowKey(r))}
            empty={search ? 'No record found.' : open ? `No ${noun}s to decide.` : `No ${noun}s yet.`}
          />
        )}
        {rows.length >= LIST_MAX && (
          <p className="muted">
            Only the first {LIST_MAX} {noun}s are listed. Search by number to find another.
          </p>
        )}
      </form>

      {selected &&
        (detail.data ? (
          <Fragment key={selected}>{children(detail.data, refresh)}</Fragment>
        ) : detail.error ? (
          <p className="error" role="alert">
            {errorMessage(detail.error)}
          </p>
        ) : (
          <p className="muted" role="status">
            Loading {selected}…
          </p>
        ))}
    </PageShell>
  )
}
