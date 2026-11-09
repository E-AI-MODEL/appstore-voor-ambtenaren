export interface Range {
  start: number
  end: number
}

export function cover(ranges: readonly Range[]): Range[] {
  const sorted = ranges
    .filter((range) => range.end > range.start)
    .map((range) => ({ start: range.start, end: range.end }))
    .sort((a, b) => a.start - b.start || b.end - a.end)
  const merged: Range[] = []
  for (const range of sorted) {
    const prev = merged[merged.length - 1]
    if (prev && range.start <= prev.end) prev.end = Math.max(prev.end, range.end)
    else merged.push(range)
  }
  return merged
}

export function paint(raw: string, ranges: readonly Range[]) {
  let text = ''
  let cursor = 0
  let count = 0
  for (const range of cover(ranges)) {
    const start = Math.max(0, Math.min(range.start, raw.length))
    const end = Math.max(start, Math.min(range.end, raw.length))
    if (end <= start || start < cursor) continue
    text += raw.slice(cursor, start)
    text += '█'.repeat(end - start)
    cursor = end
    count += 1
  }
  return { text: `${text}${raw.slice(cursor)}`, count }
}
