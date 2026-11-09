import JSZip from 'jszip'
import { emptyResult, type PullResult } from './types'

const extensions = new Set(['png', 'jpg', 'jpeg', 'gif', 'bmp', 'tif', 'tiff', 'webp', 'svg', 'emf', 'wmf'])

export async function imagesFromOffice(bytes: ArrayBuffer, kind: 'word' | 'powerpoint'): Promise<PullResult> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(bytes)
  } catch {
    throw new Error(kind === 'word' ? 'Kon dit Word-bestand niet openen.' : 'Kon deze PowerPoint niet openen.')
  }
  const prefix = kind === 'word' ? 'word/media/' : 'ppt/media/'
  const entries = Object.values(zip.files)
    .filter((entry) => !entry.dir && entry.name.startsWith(prefix))
    .sort((a, b) => a.name.localeCompare(b.name, 'nl'))
  const result = emptyResult()
  const seen = new Set<string>()
  const used = new Set<string>()
  for (const entry of entries) {
    const ext = extension(entry.name)
    if (!extensions.has(ext)) continue
    const bytes = await entry.async('uint8array')
    if (bytes.length === 0) continue
    const mark = fingerprint(bytes)
    if (seen.has(mark)) {
      result.duplicates += 1
      continue
    }
    seen.add(mark)
    result.images.push({
      name: uniqueName(fileName(entry.name), used),
      type: mime(ext),
      bytes,
    })
  }
  return result
}

export function fingerprint(bytes: Uint8Array) {
  let hash = 2166136261
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= bytes[index]
    hash = Math.imul(hash, 16777619)
  }
  return `${bytes.length}:${hash >>> 0}`
}

function fileName(path: string) {
  return path.slice(path.lastIndexOf('/') + 1)
}

function extension(path: string) {
  const name = fileName(path).toLowerCase()
  const dot = name.lastIndexOf('.')
  return dot < 0 ? '' : name.slice(dot + 1)
}

function uniqueName(name: string, used: Set<string>) {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  let count = 2
  let next = `${stem}-${count}${ext}`
  while (used.has(next)) {
    count += 1
    next = `${stem}-${count}${ext}`
  }
  used.add(next)
  return next
}

function mime(ext: string) {
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'tif' || ext === 'tiff') return 'image/tiff'
  if (ext === 'svg') return 'image/svg+xml'
  if (ext === 'emf') return 'image/emf'
  if (ext === 'wmf') return 'image/wmf'
  return `image/${ext}`
}

export function canPreview(type: string) {
  return type === 'image/png' || type === 'image/jpeg' || type === 'image/gif' || type === 'image/webp' || type === 'image/bmp' || type === 'image/svg+xml'
}
