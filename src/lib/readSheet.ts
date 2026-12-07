// Reads the first sheet of an uploaded spreadsheet as rows of text: an Excel workbook (.xlsx, as Excel or this app saves it) or a
// CSV file. No library: an .xlsx is a zip of XML parts, unpacked with the browser's DecompressionStream.

/** The cells of the first sheet, row by row (a blank cell is ''); rows keep their places, so blank rows stay as []. */
export type SheetRows = string[][]

export class SheetError extends Error {}

/** A spreadsheet file's first sheet: .csv as CSV, anything else as an Excel workbook. */
export async function readSheet(file: { name: string; arrayBuffer: () => Promise<ArrayBuffer> }): Promise<SheetRows> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (/\.csv$/i.test(file.name)) return parseCsv(new TextDecoder().decode(bytes))
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b)
    throw new SheetError('The file is not an Excel workbook (.xlsx) or a CSV file. In Excel, use Save As > Excel Workbook.')
  return readXlsx(bytes)
}

/** CSV text as rows: commas between cells, quotes around a cell that holds a comma, a quote ("") or a line break. */
export function parseCsv(text: string): SheetRows {
  const rows: SheetRows = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

/** The files of a zip archive, unpacked (stored or deflated entries). */
export async function unzip(bytes: Uint8Array): Promise<Record<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i
      break
    }
  }
  if (end < 0) throw new SheetError('The workbook could not be read (it is not a complete .xlsx file).')
  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  const files: Record<string, Uint8Array> = {}
  for (let n = 0; n < count; n++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new SheetError('The workbook could not be read (its file list is damaged).')
    const method = view.getUint16(at + 10, true)
    const packedSize = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const extraLength = view.getUint16(at + 30, true)
    const commentLength = view.getUint16(at + 32, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const packed = bytes.slice(start, start + packedSize)
    if (method === 0) files[name] = packed
    else if (method === 8)
      files[name] = new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
    else throw new SheetError('The workbook uses a compression this screen cannot read. In Excel, use Save As > Excel Workbook.')
    at += 46 + nameLength + extraLength + commentLength
  }
  return files
}

const xmlDecode = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')

/** The text of the <t> runs in a piece of XML (a shared string, or an inline string), joined. */
const runs = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => xmlDecode(m[1])).join('')

const attr = (attrs: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1]

/** The zero-based column of a cell reference ("C12" is 2). */
export function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/i.exec(ref)?.[0].toUpperCase() ?? ''
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

/** The first sheet of an Excel workbook (.xlsx). */
export async function readXlsx(bytes: Uint8Array): Promise<SheetRows> {
  const files = await unzip(bytes)
  const text = (path: string) => (files[path] ? new TextDecoder().decode(files[path]) : null)

  // The first sheet's part: workbook.xml names it, its relationships give the path.
  let sheetPath = 'xl/worksheets/sheet1.xml'
  const workbook = text('xl/workbook.xml')
  const rels = text('xl/_rels/workbook.xml.rels')
  const firstId = workbook ? /<sheet\b[^>]*\br:id="([^"]+)"/.exec(workbook)?.[1] : undefined
  if (firstId && rels) {
    const rel = [...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => m[1]).find((a) => attr(a, 'Id') === firstId)
    const target = rel ? attr(rel, 'Target') : undefined
    if (target) sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`
  }
  const sheet = text(sheetPath)
  if (!sheet) throw new SheetError('The workbook has no sheet to read.')

  const sharedXml = text('xl/sharedStrings.xml')
  const shared = sharedXml ? [...sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => runs(m[1])) : []

  const rows: SheetRows = []
  for (const rowMatch of sheet.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowNumber = Number(attr(rowMatch[1], 'r') ?? rows.length + 1)
    const cells: string[] = []
    let next = 0
    for (const c of (rowMatch[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attr(c[1], 'r')
      const col = ref ? columnIndex(ref) : next
      next = col + 1
      const type = attr(c[1], 't')
      const body = c[2] ?? ''
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
      let value = ''
      if (type === 's') value = shared[Number(v)] ?? ''
      else if (type === 'inlineStr') value = runs(body)
      else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE'
      else if (v !== undefined) value = xmlDecode(v)
      while (cells.length < col) cells.push('')
      cells[col] = value
    }
    while (rows.length < rowNumber - 1) rows.push([])
    rows[rowNumber - 1] = cells
  }
  return rows
}
