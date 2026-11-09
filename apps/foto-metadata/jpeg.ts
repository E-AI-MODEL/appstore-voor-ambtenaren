import { concat, Cursor, decodeText } from './binary'
import { readTiff } from './exif'
import { readIptc } from './iptc'
import type { Field, Picture } from './types'
import { readXmp } from './xmp'

const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])

export function readJpeg(bytes: Uint8Array): Picture {
  const file = new Cursor(bytes)
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Dit bestand is beschadigd.')
  const fields: Field[] = []
  const parts: Uint8Array[] = [bytes.subarray(0, 2)]
  let width: number | null = null
  let height: number | null = null
  let offset = 2

  while (offset < bytes.length) {
    const markerStart = offset
    if (bytes[offset] !== 0xff) throw new Error('Dit bestand is beschadigd.')
    offset += 1
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1
    if (offset >= bytes.length) break
    const marker = bytes[offset]
    offset += 1
    if (marker === 0xd9) {
      parts.push(bytes.subarray(markerStart, offset))
      break
    }
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.subarray(markerStart, offset))
      continue
    }
    if (marker === 0xda) {
      parts.push(bytes.subarray(markerStart))
      break
    }
    const length = file.u16(offset)
    if (length < 2) throw new Error('Dit bestand is beschadigd.')
    file.need(offset, length)
    const payload = bytes.subarray(offset + 2, offset + length)
    if (frameMarkers.has(marker) && payload.length >= 5) {
      height = file.u16(offset + 3)
      width = file.u16(offset + 5)
    }
    if (keepSegment(marker, payload)) parts.push(bytes.subarray(markerStart, offset + length))
    else fields.push(...readSegment(marker, payload))
    offset += length
  }

  return { format: 'JPEG', mime: 'image/jpeg', width, height, fields, stripped: concat(parts) }
}

function keepSegment(marker: number, payload: Uint8Array) {
  if (marker === 0xfe || marker === 0xe1 || marker === 0xed) return false
  if (marker === 0xe0 || marker === 0xee) return true
  if (marker === 0xe2) return new Cursor(payload).starts(0, 'ICC_PROFILE')
  if (marker >= 0xe0 && marker <= 0xef) return false
  return true
}

function readSegment(marker: number, payload: Uint8Array) {
  const file = new Cursor(payload)
  if (marker === 0xfe) return textField(decodeText(payload))
  if (marker === 0xe1 && file.starts(0, 'Exif\0\0')) return readTiff(payload.subarray(6))
  if (marker === 0xe1 && file.starts(0, 'http://ns.adobe.com/xap/1.0/\0')) return readXmp(latin(payload.subarray(29)))
  if (marker === 0xe1 && file.starts(0, 'http://ns.adobe.com/xmp/extension/\0')) {
    return [{ group: 'Tekst' as const, label: 'XMP-vervolg', value: 'Aanwezig' }]
  }
  if (marker === 0xed) return readIptc(payload)
  return []
}

function textField(value: string): Field[] {
  return value ? [{ group: 'Tekst', label: 'Opmerking', value }] : []
}

function latin(bytes: Uint8Array) {
  return new TextDecoder('utf-8').decode(bytes)
}
