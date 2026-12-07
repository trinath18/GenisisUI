// The listing panel of a search screen: the record count, the list size (500 / 1000 / 1500 / 2000 / All rows, when the server caps the list), Export
// (Excel, PDF, CSV of the rows as sorted on screen) and the list itself, sorted by clicking a heading.

import { useMemo, useState } from 'react'
import { DataGrid } from './DataGrid'
import { fetchAllRows, startExportAll } from '../lib/backgroundExport'
import type { GridColumn } from './DataGrid'
import { ExportMenu } from './ExportMenu'
import { singleList } from '../lib/exportSpec'
import { LIST_SIZES, PAGE_ROWS, exportColumnsOf, listSizeLabel, sortRows } from '../lib/listPanel'
import type { ListSize } from '../lib/listPanel'

interface Props<T extends object> {
  /** The list's name: the export's title and file name, and the table's accessible name. */
  title: string
  columns: GridColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  /** The server stopped at `limit` rows. */
  truncated?: boolean
  limit?: number
  /** The list size chosen, and how to change it (shown only for lists the server caps). */
  size?: { value: number; onChange: (size: ListSize) => void }
  empty?: string
  selectedKey?: string | null
  onSelect?: (row: T) => void
  /** The list's search (its API and filter): when the list shows only part of it, Export offers every matching row, in the background. */
  exportAll?: { url: string; params?: object }
}

/** A search's results: count, list size, Export and the sortable list. */
export function ListPanel<T extends object>({
  title,
  columns,
  rows,
  rowKey,
  truncated,
  limit,
  size,
  empty = 'Record not found',
  selectedKey,
  onSelect,
  exportAll,
}: Props<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const sorted = useMemo(() => sortRows(rows, columns, sort), [rows, columns, sort])
  // The page shown of a list longer than PAGE_ROWS; a new search or sort goes back to the first page.
  const [paging, setPaging] = useState({ rows, sort, page: 0 })
  const pages = Math.ceil(rows.length / PAGE_ROWS)
  const page = paging.rows === rows && paging.sort === sort ? Math.min(paging.page, pages - 1) : 0
  const goTo = (p: number) => setPaging({ rows, sort, page: p })
  const shown = pages > 1 ? sorted.slice(page * PAGE_ROWS, (page + 1) * PAGE_ROWS) : sorted
  const fileName = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  return (
    <div className="list-panel">
      <div className="list-panel-bar">
        <span className="muted">
          {rows.length === 0 ? empty : `${rows.length.toLocaleString()} record(s)`}
          {truncated &&
            ` (showing the latest ${(limit ?? rows.length).toLocaleString()}; choose a bigger list, narrow the search, or use Export > All matching rows)`}
        </span>
        <span className="spacer" />
        {size && (
          <span className="list-size" role="group" aria-label="Rows to show">
            <span className="muted">Show</span>
            {LIST_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                className={s === size.value ? 'active' : undefined}
                aria-pressed={s === size.value}
                onClick={() => size.onChange(s)}
              >
                {listSizeLabel(s)}
              </button>
            ))}
          </span>
        )}
        <ExportMenu
          spec={() =>
            rows.length === 0
              ? 'Search first; there is nothing to export yet.'
              : singleList(fileName, title, exportColumnsOf(columns), sorted, `${rows.length.toLocaleString()} record(s)`)
          }
          allRows={
            exportAll && truncated
              ? {
                  heading: 'All matching rows',
                  hint: 'In the background',
                  onChoose: (format) =>
                    startExportAll({
                      key: `${title}:${exportAll.url}`,
                      title,
                      fileName: `${fileName}-all`,
                      format,
                      columns,
                      sort,
                      fetchRows: fetchAllRows<T>(exportAll.url, exportAll.params),
                    }),
                }
              : undefined
          }
        />
      </div>
      {pages > 1 && (
        <div className="list-panel-bar">
          <span className="muted">
            Rows {(page * PAGE_ROWS + 1).toLocaleString()}–{(page * PAGE_ROWS + shown.length).toLocaleString()} of {rows.length.toLocaleString()}
          </span>
          <span className="list-size" role="group" aria-label="Pages of the list">
            <button type="button" disabled={page === 0} onClick={() => goTo(page - 1)}>
              ‹ Previous
            </button>
            <span className="muted">
              Page {page + 1} of {pages}
            </span>
            <button type="button" disabled={page === pages - 1} onClick={() => goTo(page + 1)}>
              Next ›
            </button>
          </span>
        </div>
      )}
      {rows.length > 0 && (
        <DataGrid
          caption={title}
          columns={columns}
          rows={shown}
          rowKey={rowKey}
          selectedKey={selectedKey}
          onSelect={onSelect}
          sort={sort}
          onSortChange={setSort}
        />
      )}
    </div>
  )
}
