import { describe, expect, it } from 'vitest'
import { buildXlsx, buildXlsxCompressed, zipStored } from './exportXlsx'
import { columnIndex, parseCsv, readSheet, readXlsx, SheetError } from './readSheet'

const file = (name: string, bytes: Uint8Array | string) => ({
  name,
  arrayBuffer: async () => {
    const b = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
  },
})

describe('readSheet', () => {
  const blocks = [
    {
      columns: [{ label: 'Hos Code' }, { label: 'Hospital Name' }, { label: 'Amount', numeric: true }],
      rows: [
        ['ALP', 'Alpha & <Sons> "Centre"', 12.5],
        ['B2', null, 3],
      ],
    },
  ]

  it('reads back what this app saves, stored or compressed', async () => {
    const expected = [
      ['Hos Code', 'Hospital Name', 'Amount'],
      ['ALP', 'Alpha & <Sons> "Centre"', '12.5'],
      ['B2', '', '3'],
    ]
    expect(await readXlsx(buildXlsx('Hospitals', blocks))).toEqual(expected)
    expect(await readSheet(file('h.xlsx', await buildXlsxCompressed('Hospitals', blocks)))).toEqual(expected)
  })

  it('reads shared strings, rich text runs, booleans and skipped cells as Excel saves them', async () => {
    const parts = {
      'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Panel" sheetId="1" r:id="rId7"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId7" Type="worksheet" Target="worksheets/panel.xml"/></Relationships>',
      'xl/sharedStrings.xml': '<sst><si><t>Hos Code</t></si><si><r><t>In </t></r><r><t xml:space="preserve">Panel</t></r></si><si><t>Y</t></si></sst>',
      'xl/worksheets/panel.xml':
        '<worksheet><sheetData><row r="2"><c r="A2" t="s"><v>0</v></c><c r="C2" t="s"><v>1</v></c></row>' +
        '<row r="3"><c r="A3" t="str"><v>AB&amp;C</v></c><c r="B3" t="b"><v>1</v></c><c r="C3" t="s"><v>2</v></c></row><row r="4"/></sheetData></worksheet>',
    }
    expect(await readXlsx(zipStored(parts))).toEqual([[], ['Hos Code', '', 'In Panel'], ['AB&C', 'TRUE', 'Y'], []])
  })

  it('reads CSV with quotes, commas, line breaks and a byte-order mark', async () => {
    expect(parseCsv('﻿a,"b, c","say ""hi"""\r\n1,"two\nlines",\n')).toEqual([
      ['a', 'b, c', 'say "hi"'],
      ['1', 'two\nlines', ''],
    ])
    expect(await readSheet(file('x.CSV', 'Hos Code,In Panel\nALP,Y'))).toEqual([
      ['Hos Code', 'In Panel'],
      ['ALP', 'Y'],
    ])
  })

  it('refuses a file that is neither a workbook nor CSV', async () => {
    await expect(readSheet(file('old.xls', 'not a zip'))).rejects.toBeInstanceOf(SheetError)
  })

  it('numbers the columns from A', () => {
    expect(['A1', 'Z9', 'AA10', 'AB1'].map(columnIndex)).toEqual([0, 25, 26, 27])
  })
})
