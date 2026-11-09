export type DiffRow = { kind: 'same' | 'added' | 'removed'; text: string }
export type DiffItem = DiffRow | { kind: 'skip'; count: number }

const lineCap = 4000
const showAllUntil = 400

export function compareTexts(left: string, right: string) {
  const leftLines = lines(left)
  const rightLines = lines(right)
  const truncated = leftLines.length > lineCap || rightLines.length > lineCap
  const rows = diffLines(leftLines.slice(0, lineCap), rightLines.slice(0, lineCap))
  let same = 0
  let added = 0
  let removed = 0
  for (const row of rows) {
    if (row.kind === 'same') same += 1
    else if (row.kind === 'added') added += 1
    else removed += 1
  }
  return { rows, items: present(rows), same, added, removed, truncated }
}

function lines(text: string) {
  if (text === '') return []
  return text.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n')
}

function diffLines(left: string[], right: string[]) {
  const width = right.length + 1
  const scores = new Uint16Array((left.length + 1) * width)
  for (let row = left.length - 1; row >= 0; row -= 1) {
    for (let column = right.length - 1; column >= 0; column -= 1) {
      const index = row * width + column
      scores[index] =
        left[row] === right[column]
          ? scores[index + width + 1] + 1
          : Math.max(scores[index + width], scores[index + 1])
    }
  }
  const result: DiffRow[] = []
  let row = 0
  let column = 0
  while (row < left.length && column < right.length) {
    if (left[row] === right[column]) {
      result.push({ kind: 'same', text: left[row] })
      row += 1
      column += 1
    } else if (scores[(row + 1) * width + column] >= scores[row * width + column + 1]) {
      result.push({ kind: 'removed', text: left[row] })
      row += 1
    } else {
      result.push({ kind: 'added', text: right[column] })
      column += 1
    }
  }
  while (row < left.length) {
    result.push({ kind: 'removed', text: left[row] })
    row += 1
  }
  while (column < right.length) {
    result.push({ kind: 'added', text: right[column] })
    column += 1
  }
  return result
}

function present(rows: DiffRow[]): DiffItem[] {
  if (rows.length <= showAllUntil) return rows
  const items: DiffItem[] = []
  let skipped = 0
  for (const row of rows) {
    if (row.kind === 'same') {
      skipped += 1
      continue
    }
    if (skipped > 0) {
      items.push({ kind: 'skip', count: skipped })
      skipped = 0
    }
    items.push(row)
  }
  if (skipped > 0) items.push({ kind: 'skip', count: skipped })
  return items
}
