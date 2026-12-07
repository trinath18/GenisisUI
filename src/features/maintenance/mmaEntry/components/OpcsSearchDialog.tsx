// Maintenance > MMA: "Search Procedure" (legacy frmSearchCPT): find OPCS codes by the start of the code or a part of the narrative,
// and pick one for the next empty line.

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../../../api/client'
import { Button } from '../../../../components/Button'
import { Modal } from '../../../../components/Modal'

interface Option {
  code: string
  narrative: string | null
}

export function OpcsSearchDialog({ onPick, onClose }: { onPick: (code: string) => void; onClose: () => void }) {
  const [code, setCode] = useState('')
  const [narrative, setNarrative] = useState('')
  const [filter, setFilter] = useState<{ code: string; narrative: string } | null>(null)
  const search = useQuery({
    queryKey: ['mma-entry', 'procedures', filter],
    enabled: filter !== null,
    queryFn: async () =>
      (
        await api.get<{ rows: Option[]; truncated: boolean }>('/api/maintenance/mma-entry/procedures', {
          params: { code: filter!.code || undefined, narrative: filter!.narrative || undefined },
        })
      ).data,
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setFilter({ code: code.trim(), narrative: narrative.trim() })
  }

  return (
    <Modal title="Search Procedure" onClose={onClose} wide>
      <form className="search" onSubmit={submit}>
        <input aria-label="OPCS code starts with" placeholder="OPCS code starts with" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} data-autofocus />
        <input aria-label="Narrative contains" placeholder="Narrative contains" value={narrative} onChange={(e) => setNarrative(e.target.value)} />
        <Button variant="primary" type="submit">
          Search
        </Button>
      </form>
      {search.isFetching && <p className="muted">Searching…</p>}
      {search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {search.data && search.data.rows.length === 0 && <p className="muted">Record not found.</p>}
      {search.data && search.data.rows.length > 0 && (
        <>
          <p className="muted">
            {search.data.rows.length} code(s){search.data.truncated ? ' (the first ones only: narrow the search)' : ''}. Click a code to put it on the next empty line.
          </p>
          <div className="table-wrap" style={{ maxHeight: '50vh' }}>
            <table className="grid">
              <thead>
                <tr>
                  <th>OPCS Code</th>
                  <th>Narrative</th>
                </tr>
              </thead>
              <tbody>
                {search.data.rows.map((r) => (
                  <tr
                    key={r.code}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => onPick(r.code)}
                    onKeyDown={(e) => e.key === 'Enter' && onPick(r.code)}
                  >
                    <td>{r.code}</td>
                    <td className="wrap">{r.narrative}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  )
}
