export type FileItem = {
  path: string
  file: File
}

export type Source = {
  rootName: string
  files: FileItem[]
}

type ItemWithEntry = DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }

export async function sourceFromTransfer(transfer: DataTransfer, onProgress: (count: number) => void) {
  const entries = [...transfer.items]
    .filter((item) => item.kind === 'file')
    .map((item) => (item as ItemWithEntry).webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => entry !== null)
  if (entries.length === 0) return sourceFromFileList([...transfer.files], onProgress)
  const only = entries.length === 1 && entries[0].isDirectory ? (entries[0] as FileSystemDirectoryEntry) : null
  if (only) {
    const files: FileItem[] = []
    await walk(only, '', files, onProgress)
    return finish(only.name, files)
  }
  const files: FileItem[] = []
  for (const entry of entries) {
    if (entry.isDirectory) {
      await walk(entry as FileSystemDirectoryEntry, entry.name, files, onProgress)
    } else if (entry.isFile) {
      const fileEntry = entry as FileSystemFileEntry
      files.push({ path: fileEntry.name, file: await fileFromEntry(fileEntry) })
      onProgress(files.length)
    }
  }
  return finish('Neergezette bestanden', files)
}

export async function sourceFromFileList(files: File[], onProgress: (count: number) => void) {
  const relatives = files.map((file) => file.webkitRelativePath || file.name)
  const roots = new Set(relatives.map((path) => path.split('/')[0]))
  const oneFolder = relatives.every((path) => path.includes('/')) && roots.size === 1
  const rootName = oneFolder ? [...roots][0] : 'Neergezette bestanden'
  const items: FileItem[] = []
  for (let index = 0; index < files.length; index += 1) {
    const relative = relatives[index]
    const path = oneFolder ? relative.split('/').slice(1).join('/') : relative
    if (path) items.push({ path, file: files[index] })
    onProgress(index + 1)
  }
  return finish(rootName, items)
}

async function walk(dir: FileSystemDirectoryEntry, prefix: string, out: FileItem[], onProgress: (count: number) => void) {
  const children = await readAll(dir.createReader())
  const files = children.filter((child): child is FileSystemFileEntry => child.isFile)
  for (let index = 0; index < files.length; index += 100) {
    const batch = files.slice(index, index + 100)
    const read = await Promise.all(batch.map((child) => fileFromEntry(child)))
    read.forEach((file, fileIndex) => {
      out.push({ path: joinPath(prefix, batch[fileIndex].name), file })
    })
    onProgress(out.length)
  }
  for (const child of children) {
    if (!child.isDirectory) continue
    await walk(child as FileSystemDirectoryEntry, joinPath(prefix, child.name), out, onProgress)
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

function fileFromEntry(entry: FileSystemFileEntry) {
  return new Promise<File>((resolve, reject) => {
    entry.file(resolve, reject)
  })
}

function finish(rootName: string, files: FileItem[]): Source {
  if (files.length === 0) throw new Error(`${rootName || 'Deze map'} heeft geen bestanden.`)
  return { rootName: rootName || 'Bestanden', files }
}

function joinPath(prefix: string, name: string) {
  return prefix ? `${prefix}/${name}` : name
}
