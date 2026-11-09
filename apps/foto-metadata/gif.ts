import { concat, Cursor, decodeText } from './binary'
import type { Field, Picture } from './types'

const trailer = xmpTrailer()

export function readGif(bytes: Uint8Array): Picture {
  const file = new Cursor(bytes)
  const mark = file.ascii(0, 6)
  if (mark !== 'GIF87a' && mark !== 'GIF89a') throw new Error('Dit bestand is beschadigd.')
  const packed = file.u8(10)
  const globalColors = packed & 0x80 ? 3 * (2 << (packed & 7)) : 0
  let offset = 13 + globalColors
  const parts: Uint8Array[] = [bytes.subarray(0, offset)]
  const fields: Field[] = []

  while (offset < bytes.length) {
    const kind = bytes[offset]
    if (kind === 0x3b) {
      parts.push(bytes.subarray(offset, offset + 1))
      break
    }
    if (kind === 0x2c) {
      const end = endOfImage(bytes, offset)
      parts.push(bytes.subarray(offset, end))
      offset = end
      continue
    }
    if (kind === 0x21) {
      const label = bytes[offset + 1]
      if (label === 0xfe) {
        const block = readBlocks(bytes, offset + 2)
        const text = decodeText(block.bytes)
        if (text) fields.push({ group: 'Tekst', label: 'Opmerking', value: text })
        offset = block.end
        continue
      }
      if (label === 0xff && file.starts(offset + 3, 'XMP DataXMP')) {
        const end = findTrailer(bytes, offset + 14)
        if (end !== -1) {
          fields.push({ group: 'Tekst', label: 'XMP', value: 'Aanwezig' })
          offset = end
          continue
        }
      }
      const end = endOfExtension(bytes, offset)
      parts.push(bytes.subarray(offset, end))
      offset = end
      continue
    }
    throw new Error('Dit bestand is beschadigd.')
  }

  return {
    format: 'GIF',
    mime: 'image/gif',
    width: file.u16(6, true),
    height: file.u16(8, true),
    fields,
    stripped: concat(parts),
  }
}

function endOfImage(bytes: Uint8Array, offset: number) {
  if (offset + 10 > bytes.length) throw new Error('Dit bestand is beschadigd.')
  const colors = bytes[offset + 9] & 0x80 ? 3 * (2 << (bytes[offset + 9] & 7)) : 0
  return endOfBlocks(bytes, offset + 11 + colors)
}

function endOfExtension(bytes: Uint8Array, offset: number) {
  return endOfBlocks(bytes, offset + 2)
}

function endOfBlocks(bytes: Uint8Array, offset: number) {
  return readBlocks(bytes, offset).end
}

function readBlocks(bytes: Uint8Array, offset: number) {
  const parts: Uint8Array[] = []
  while (offset < bytes.length) {
    const size = bytes[offset]
    offset += 1
    if (size === 0) return { bytes: concat(parts), end: offset }
    if (offset + size > bytes.length) throw new Error('Dit bestand is beschadigd.')
    parts.push(bytes.subarray(offset, offset + size))
    offset += size
  }
  throw new Error('Dit bestand is beschadigd.')
}

function findTrailer(bytes: Uint8Array, from: number) {
  for (let offset = from; offset + trailer.length <= bytes.length; offset += 1) {
    let same = true
    for (let index = 0; index < trailer.length; index += 1) {
      if (bytes[offset + index] !== trailer[index]) {
        same = false
        break
      }
    }
    if (same) return offset + trailer.length
  }
  return -1
}

function xmpTrailer() {
  const bytes = new Uint8Array(258)
  bytes[0] = 0x01
  for (let index = 0; index < 256; index += 1) bytes[1 + index] = 255 - index
  bytes[257] = 0x00
  return bytes
}
