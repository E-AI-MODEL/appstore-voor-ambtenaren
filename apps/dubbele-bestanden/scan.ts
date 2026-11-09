import type { FileItem } from './read'

export type Group = {
  size: number
  hash: string
  paths: string[]
}

export type Report = {
  rootName: string
  total: number
  groups: Group[]
  failed: string[]
}

const listLimit = 100

export async function findDuplicates(
  rootName: string,
  files: FileItem[],
  onProgress: (done: number, total: number) => void,
) {
  const bySize = new Map<number, FileItem[]>()
  for (const item of files) {
    const list = bySize.get(item.file.size)
    if (list) list.push(item)
    else bySize.set(item.file.size, [item])
  }
  const candidates = [...bySize.values()].filter((group) => group.length > 1).flat()
  const hashes = new Map<string, FileItem[]>()
  const failed: string[] = []
  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index]
    try {
      const hash = await sha256(item.file)
      const list = hashes.get(hash)
      if (list) list.push(item)
      else hashes.set(hash, [item])
    } catch {
      failed.push(item.path)
    }
    if (index % 5 === 4 || index === candidates.length - 1) onProgress(index + 1, candidates.length)
    if (index % 8 === 7) await pause()
  }
  const groups: Group[] = []
  for (const [hash, items] of hashes) {
    if (items.length < 2) continue
    groups.push({
      size: items[0].file.size,
      hash,
      paths: items.map((item) => item.path).sort((left, right) => left.localeCompare(right, 'nl')),
    })
  }
  groups.sort((left, right) => {
    const waste = (right.paths.length - 1) * right.size - ((left.paths.length - 1) * left.size)
    if (waste !== 0) return waste
    return left.paths[0].localeCompare(right.paths[0], 'nl')
  })
  return { rootName, total: files.length, groups, failed }
}

export function summary(report: Report) {
  const duplicated = report.groups.reduce((sum, group) => sum + group.paths.length, 0)
  const unique = report.total - duplicated - report.failed.length
  const failed = failedSentence(report.failed.length)
  if (report.groups.length === 0) {
    const all = report.failed.length === report.total ? 'Geen bestanden gecontroleerd.' : `${countPhrase(report.total - report.failed.length, 'bestand is uniek', 'bestanden zijn allemaal verschillend')}.`
    return `Geen dubbele bestanden. ${all}${failed}`
  }
  const groups = countPhrase(report.groups.length, 'groep', 'groepen')
  const copies = countPhrase(duplicated, 'bestand', 'bestanden')
  const rest = unique > 0 ? ` ${countPhrase(unique, 'bestand is uniek', 'bestanden zijn uniek')}.` : ''
  return `${groups}, ${copies} met dezelfde inhoud.${rest}${failed}`
}

export function visiblePaths(paths: string[]) {
  return {
    paths: paths.slice(0, listLimit),
    extra: Math.max(0, paths.length - listLimit),
  }
}

export function reportText(report: Report) {
  const lines = [report.rootName, summary(report), '']
  report.groups.forEach((group, index) => {
    lines.push(`Groep ${index + 1}`, `${countPhrase(group.paths.length, 'bestand', 'bestanden')}, ${formatSize(group.size)}`, ...group.paths, '')
  })
  return `${lines.join('\n').trim()}\n`
}

export function reportCsv(report: Report) {
  const lines = ['groep,pad,bytes,sha256']
  report.groups.forEach((group, index) => {
    for (const path of group.paths) lines.push([String(index + 1), csvCell(path), String(group.size), group.hash].join(','))
  })
  return `${lines.join('\n')}\n`
}

export function listName(rootName: string, extension: 'txt' | 'csv') {
  const stem = rootName.replace(/[\\/:*?"<>|]/g, '-').trim() || 'bestanden'
  return `${stem}-dubbel.${extension}`
}

export function formatSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  const digits = unit === 0 || size >= 10 ? 0 : 1
  return `${size.toFixed(digits)} ${units[unit]}`
}

function failedSentence(count: number) {
  if (count === 0) return ''
  if (count === 1) return ' 1 bestand kon niet gelezen worden.'
  return ` ${count.toLocaleString('nl-NL')} bestanden konden niet gelezen worden.`
}

function countPhrase(count: number, singular: string, plural: string) {
  return `${count.toLocaleString('nl-NL')} ${count === 1 ? singular : plural}`
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

async function sha256(file: File) {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function pause() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}
