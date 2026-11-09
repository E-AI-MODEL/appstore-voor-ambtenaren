export type Incoming = {
  file: File
  path: string
}

type ItemWithEntry = DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }

export function filesFromList(list: FileList | null): Incoming[] {
  return [...(list ?? [])].flatMap((file) => keep(file, file.webkitRelativePath || file.name))
}

export async function filesFromTransfer(transfer: DataTransfer) {
  const entries = [...transfer.items]
    .filter((item) => item.kind === 'file')
    .map((item) => (item as ItemWithEntry).webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => entry !== null)
  if (entries.length === 0) return filesFromList(transfer.files)
  const found: Incoming[] = []
  for (const entry of entries) {
    if (entry.isDirectory) await walk(entry as FileSystemDirectoryEntry, '', found)
    else if (entry.isFile) {
      const file = await fileFromEntry(entry as FileSystemFileEntry)
      found.push(...keep(file, entry.name))
    }
  }
  return found
}

function keep(file: File, path: string) {
  const name = path.slice(path.lastIndexOf('/') + 1)
  if (!name || name.startsWith('.')) return []
  return [{ file, path }]
}

async function walk(dir: FileSystemDirectoryEntry, prefix: string, out: Incoming[]) {
  const children = await readAll(dir.createReader())
  for (const child of children) {
    if (child.name.startsWith('.')) continue
    const path = prefix ? `${prefix}/${child.name}` : child.name
    if (child.isFile) out.push(...keep(await fileFromEntry(child as FileSystemFileEntry), path))
    else if (child.isDirectory) await walk(child as FileSystemDirectoryEntry, path, out)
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
