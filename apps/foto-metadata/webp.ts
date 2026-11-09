import { concat, Cursor } from './binary'
import { readTiff } from './exif'
import type { Field, Picture } from './types'
import { readXmp } from './xmp'

export function readWebp(bytes: Uint8Array): Picture {
  const file = new Cursor(bytes)
  if (!file.starts(0, 'RIFF') || !file.starts(8, 'WEBP')) throw new Error('Dit bestand is beschadigd.')
  const fields: Field[] = []
  const chunks: Uint8Array[] = []
  let width: number | null = null
  let height: number | null = null
  let extended = -1
  let offset = 12

  while (offset + 8 <= bytes.length) {
    const type = file.ascii(offset, 4)
    const size = file.u32(offset + 4, true)
    const dataAt = offset + 8
    file.need(dataAt, size)
    const next = dataAt + size + (size % 2)
    if (type === 'VP8X' && size >= 10) {
      width = 1 + (bytes[dataAt + 4] | (bytes[dataAt + 5] << 8) | (bytes[dataAt + 6] << 16))
      height = 1 + (bytes[dataAt + 7] | (bytes[dataAt + 8] << 8) | (bytes[dataAt + 9] << 16))
      extended = chunks.length
    }
    if (type === 'EXIF') {
      const data = bytes.subarray(dataAt, dataAt + size)
      fields.push(...readTiff(file.starts(dataAt, 'Exif\0\0') ? data.subarray(6) : data))
    } else if (type === 'XMP ') {
      fields.push(...readXmp(new TextDecoder('utf-8').decode(bytes.subarray(dataAt, dataAt + size))))
    } else {
      chunks.push(bytes.subarray(offset, Math.min(next, bytes.length)))
    }
    offset = next
  }

  if (extended >= 0) {
    const chunk = new Uint8Array(chunks[extended])
    chunk[8] &= ~0x0c
    chunks[extended] = chunk
  }

  const body = concat(chunks)
  const out = new Uint8Array(12 + body.length)
  out.set(bytes.subarray(0, 4))
  new DataView(out.buffer).setUint32(4, body.length + 4, true)
  out.set(bytes.subarray(8, 12), 8)
  out.set(body, 12)
  return { format: 'WebP', mime: 'image/webp', width, height, fields, stripped: out }
}
