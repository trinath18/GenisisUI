import { describe, expect, it } from 'vitest'
import type { GridColumn } from '../components/DataGrid'
import { compareCells, exportColumnsOf, listSizeLabel, sortRows } from './listPanel'

interface Row {
  code: string
  amount: number | null
}

const columns: GridColumn<Row>[] = [
  { key: 'code', label: 'Code' },
  { key: 'amount', label: 'Amount', align: 'right', value: (r) => (r.amount == null ? '' : r.amount.toFixed(2)), sortBy: (r) => r.amount ?? 0 },
  { key: 'actions', label: '', sortable: false, render: () => null },
]
const rows: Row[] = [
  { code: 'B10', amount: 5 },
  { code: 'b2', amount: null },
  { code: 'A1', amount: 100 },
]

describe('list panel', () => {
  it('names the sizes, 0 being All', () => {
    expect([500, 0].map(listSizeLabel)).toEqual(['500', 'All'])
  })

  it('exports every column but the actions, amounts as numbers', () => {
    const out = exportColumnsOf(columns)
    expect(out.map((c) => c.label)).toEqual(['Code', 'Amount'])
    expect(out[1].numeric).toBe(true)
    expect(out.map((c) => c.value(rows[0]))).toEqual(['B10', 5])
  })

  it('sorts like the list: text naturally and case-blind, numbers by value', () => {
    expect(sortRows(rows, columns, null)).toBe(rows)
    expect(sortRows(rows, columns, { key: 'code', dir: 'asc' }).map((r) => r.code)).toEqual(['A1', 'b2', 'B10'])
    expect(sortRows(rows, columns, { key: 'amount', dir: 'desc' }).map((r) => r.code)).toEqual(['A1', 'B10', 'b2'])
  })
})

describe('compareCells', () => {
  it('orders numbers by value and text naturally', () => {
    expect(compareCells(2, 10)).toBeLessThan(0)
    expect(compareCells('A2', 'a10')).toBeLessThan(0)
    expect(compareCells('abc', 'ABC')).toBe(0)
  })
})
