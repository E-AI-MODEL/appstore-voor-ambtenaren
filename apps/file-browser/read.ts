import { finishNodes, makeFile, makeFolder, type Node } from './model'

export type Source = {
  rootName: string
  nodes: Node[]
}

type ItemWithEntry = DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }

export async function sourceFromTransfer(transfer: DataTransfer, onProgress: (count: number) => void) {
  const entries = [...transfer.items]
    .filter((item) => item.kind === 'file')
    .map((item) => (item as ItemWithEntry).webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => entry !== null)
  if (entries.length === 0) return sourceFromFileList([...transfer.files], onProgress)
  const only = entries.length === 1 ? asDirectory(entries[0]) : null
  if (only) {
    const nodes: Node[] = []
    await walkChildren(only, '', nodes, onProgress)
    return finishSource(only.name, nodes)
  }
  const nodes: Node[] = []
  for (const entry of entries) {
    const dir = asDirectory(entry)
    const file = asFile(entry)
    if (dir) {
      nodes.push(makeFolder(dir.name))
      await walkChildren(dir, dir.name, nodes, onProgress)
    } else if (file) {
      nodes.push(makeFile(file.name, await fileFromEntry(file)))
      onProgress(nodes.length)
    }
  }
  return finishSource('Neergezette bestanden', nodes)
}

export async function sourceFromFileList(files: File[], onProgress: (count: number) => void) {
  const relatives = files.map((file) => file.webkitRelativePath || file.name)
  const roots = new Set(relatives.map((path) => path.split('/')[0]))
  const oneFolder = relatives.every((path) => path.includes('/')) && roots.size === 1
  const rootName = oneFolder ? [...roots][0] : 'Neergezette bestanden'
  const nodes = files.flatMap((file, index) => {
    const relative = relatives[index]
    const path = oneFolder ? relative.split('/').slice(1).join('/') : relative
    onProgress(index + 1)
    return path ? [makeFile(path, file)] : []
  })
  return finishSource(rootName, nodes)
}

async function walkChildren(dir: FileSystemDirectoryEntry, prefix: string, out: Node[], onProgress: (count: number) => void) {
  const children = await readAll(dir.createReader())
  const files = children.filter((child): child is FileSystemFileEntry => child.isFile)
  for (let index = 0; index < files.length; index += 100) {
    const batch = files.slice(index, index + 100)
    const read = await Promise.all(batch.map((child) => fileFromEntry(child)))
    read.forEach((file, fileIndex) => {
      out.push(makeFile(joinPath(prefix, batch[fileIndex].name), file))
    })
    onProgress(out.length)
  }
  for (const child of children) {
    const nested = asDirectory(child)
    if (!nested) continue
    const path = joinPath(prefix, nested.name)
    out.push(makeFolder(path))
    onProgress(out.length)
    await walkChildren(nested, path, out, onProgress)
  }
}

function readAll(reader: FileSystemDirectoryReader) {
  return new Promise<FileSystemEntry[]>((resolve, reject) => {
    const all: FileSystemEntry[] = []
    const next = () => {
      reader.readEntries((batch) => {
        if (batch.length === 0) resolve(all)
        else {
          all.push(...batch)
          next()
        }
      }, reject)
    }
    next()
  })
}

function asFile(entry: FileSystemEntry) {
  return entry.isFile ? (entry as FileSystemFileEntry) : null
}

function asDirectory(entry: FileSystemEntry) {
  return entry.isDirectory ? (entry as FileSystemDirectoryEntry) : null
}

function fileFromEntry(entry: FileSystemFileEntry) {
  return new Promise<File>((resolve, reject) => {
    entry.file(resolve, reject)
  })
}

function finishSource(rootName: string, nodes: Node[]): Source {
  const finished = finishNodes(nodes)
  if (finished.length === 0) throw new Error(`${rootName} heeft geen bestanden.`)
  return { rootName, nodes: finished }
}

function joinPath(prefix: string, name: string) {
  return prefix ? `${prefix}/${name}` : name
}
