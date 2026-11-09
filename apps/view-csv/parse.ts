export type Table = {
  delimiter: Delimiter
  header: string[]
  rows: string[][]
}

export type Delimiter = ',' | ';' | '\t'

const labels: Record<Delimiter, string> = {
  ',': 'Komma',
  ';': 'Puntkomma',
  '\t': 'Tab',
}

export function delimiterLabel(delimiter: Delimiter) {
  return labels[delimiter]
}

export function parseTable(text: string, header: boolean, delimiter = detectDelimiter(text)): Table {
  const grid = parseCsv(text.replace(/^\uFEFF/, ''), delimiter)
  if (grid.length === 0) return { delimiter, header: [], rows: [] }
  const width = Math.max(...grid.map((row) => row.length))
  const padded = grid.map((row) => {
    const next = row.slice()
    while (next.length < width) next.push('')
    return next
  })
  if (!header) {
    return {
      delimiter,
      header: padded[0].map((_, index) => `Kolom ${index + 1}`),
      rows: padded,
    }
  }
  return { delimiter, header: padded[0], rows: padded.slice(1) }
}

export function detectDelimiter(text: string): Delimiter {
  const sample = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? ''
  const counts: Record<Delimiter, number> = { ',': 0, ';': 0, '\t': 0 }
  let quoted = false
  for (let index = 0; index < sample.length; index += 1) {
    const char = sample[index]
    if (char === '"') {
      if (quoted && sample[index + 1] === '"') index += 1
      else quoted = !quoted
      continue
    }
    if (!quoted && (char === ',' || char === ';' || char === '\t')) counts[char] += 1
  }
  const order: Delimiter[] = [';', '\t', ',']
  return order.sort((left, right) => counts[right] - counts[left])[0]
}

export function selectionTable(table: Table, rowIndexes: number[], columns: boolean[]) {
  const header = table.header.filter((_, index) => columns[index])
  const rows = rowIndexes.map((index) => table.rows[index].filter((_, column) => columns[column]))
  return [header, ...rows]
}

export function toDelimited(rows: string[][], delimiter: string) {
  return rows.map((row) => row.map((cell) => escapeCell(cell, delimiter)).join(delimiter)).join('\n')
}

function escapeCell(value: string, delimiter: string) {
  if (value.includes('"') || value.includes('\n') || value.includes('\r') || value.includes(delimiter)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

function parseCsv(text: string, delimiter: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"'
          index += 1
        } else quoted = false
      } else cell += char
      continue
    }
    if (char === '"') {
      quoted = true
      continue
    }
    if (char === delimiter) {
      row.push(cell)
      cell = ''
      continue
    }
    if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      continue
    }
    if (char !== '\r') cell += char
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  if (rows.length > 0 && rows[rows.length - 1].every((value) => value === '')) rows.pop()
  return rows
}
