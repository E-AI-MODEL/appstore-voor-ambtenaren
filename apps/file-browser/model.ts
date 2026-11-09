export type Node = {
  path: string
  name: string
  kind: 'file' | 'folder'
  size: number | null
  file: File | null
  pathLower: string
}

export function makeFile(path: string, file: File): Node {
  return {
    path,
    name: file.name,
    kind: 'file',
    size: file.size,
    file,
    pathLower: path.toLowerCase(),
  }
}

export function makeFolder(path: string): Node {
  const name = path.split('/').pop() ?? path
  return { path, name, kind: 'folder', size: null, file: null, pathLower: path.toLowerCase() }
}

export function finishNodes(nodes: Node[]) {
  const map = new Map<string, Node>()
  for (const node of nodes) {
    if (!node.path || node.path.startsWith('/') || node.path.split('/').includes('..')) continue
    map.set(node.path, node)
  }
  for (const path of [...map.keys()]) {
    const parts = path.split('/')
    parts.pop()
    let prefix = ''
    for (const part of parts) {
      prefix = prefix ? `${prefix}/${part}` : part
      if (!map.has(prefix)) map.set(prefix, makeFolder(prefix))
    }
  }
  return [...map.values()].sort(compareNodes)
}

export function compareNodes(left: Node, right: Node) {
  if (left.kind !== right.kind) return left.kind === 'folder' ? -1 : 1
  return left.name.localeCompare(right.name, 'nl', { numeric: true })
}

export function parentPath(path: string) {
  const slash = path.lastIndexOf('/')
  return slash === -1 ? '' : path.slice(0, slash)
}

export function queryTerms(query: string) {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export function browseRows(nodes: Node[], dir: string) {
  return nodes.filter((node) => parentPath(node.path) === dir)
}

export function matchingRows(nodes: Node[], query: string, favoritesOnly: boolean, favorites: ReadonlySet<string>) {
  const terms = queryTerms(query)
  return nodes.filter((node) => {
    if (favoritesOnly && !favorites.has(node.path)) return false
    if (terms.length > 0 && !terms.every((term) => node.pathLower.includes(term))) return false
    return terms.length > 0 || favoritesOnly
  })
}

export function nodesToShow(nodes: Node[], dir: string, query: string, favoritesOnly: boolean, favorites: ReadonlySet<string>) {
  if (queryTerms(query).length > 0 || favoritesOnly) return matchingRows(nodes, query, favoritesOnly, favorites)
  return browseRows(nodes, dir)
}

export function nodesToSave(nodes: Node[], dir: string, query: string, favoritesOnly: boolean, favorites: ReadonlySet<string>) {
  if (queryTerms(query).length === 0 && !favoritesOnly) return subtree(nodes, dir)
  const rows = matchingRows(nodes, query, favoritesOnly, favorites)
  if (favoritesOnly) return expandFolders(rows, nodes)
  return [...rows].sort((left, right) => left.path.localeCompare(right.path, 'nl', { numeric: true }))
}

export function subtree(nodes: Node[], dir: string) {
  if (!dir) return nodes
  const prefix = `${dir}/`
  return nodes.filter((node) => node.path === dir || node.path.startsWith(prefix))
}

export function expandFolders(shown: Node[], all: Node[]) {
  const seen = new Set<string>()
  const picked: Node[] = []
  for (const node of shown) {
    const nested =
      node.kind === 'folder' ? all.filter((item) => item.path === node.path || item.path.startsWith(`${node.path}/`)) : [node]
    for (const item of nested) {
      if (seen.has(item.path)) continue
      seen.add(item.path)
      picked.push(item)
    }
  }
  return picked.sort((left, right) => left.path.localeCompare(right.path, 'nl', { numeric: true }))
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

export function formatCount(count: number) {
  return count.toLocaleString('nl-NL')
}

export function counted(count: number, singular: string, plural: string) {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`
}

export function listText(nodes: Node[]) {
  return `${nodes.map((node) => node.path).join('\n')}${nodes.length > 0 ? '\n' : ''}`
}

export function listCsv(nodes: Node[]) {
  const lines = ['pad,soort,bytes']
  for (const node of nodes) {
    const kind = node.kind === 'folder' ? 'map' : 'bestand'
    lines.push([csvCell(node.path), kind, node.size === null ? '' : String(node.size)].join(','))
  }
  return `${lines.join('\n')}\n`
}

export function downloadStem(rootName: string) {
  const stem = rootName.replace(/[\\/:*?"<>|]/g, '-').replace(/\.zip$/i, '').trim()
  return stem || 'bestanden'
}

export function favoriteKey(rootName: string, fileCount: number, bytes: number) {
  return `file-browser:${rootName}:${fileCount}:${bytes}`
}

export function loadFavorites(key: string) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

export function storeFavorites(key: string, paths: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(paths))
    return true
  } catch {
    return false
  }
}

export function storageAvailable() {
  try {
    const probe = 'file-browser:probe'
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return true
  } catch {
    return false
  }
}

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}
