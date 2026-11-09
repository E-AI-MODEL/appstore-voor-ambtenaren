type Filler = () => boolean | void | Promise<boolean | void>

const fillers = new Map<string, Filler>()

export function setExampleFiller(id: string, next: Filler) {
  fillers.set(id, next)
  return () => {
    if (fillers.get(id) === next) fillers.delete(id)
  }
}

export function runExample(id = 'default') {
  const filler = fillers.get(id)
  if (!filler) return false
  const result = filler()
  if (result instanceof Promise) {
    void result.catch(() => undefined)
    return true
  }
  return result !== false
}

export function asFileList(...files: File[]) {
  const transfer = new DataTransfer()
  for (const file of files) transfer.items.add(file)
  return transfer.files
}
