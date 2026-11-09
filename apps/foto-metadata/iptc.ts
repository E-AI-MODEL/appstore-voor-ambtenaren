import { cleanup, Cursor, decodeText } from './binary'
import type { Field } from './types'

const datasets: Record<number, { label: string; group: Field['group'] }> = {
  5: { label: 'Titel', group: 'Tekst' },
  40: { label: 'Instructie', group: 'Tekst' },
  80: { label: 'Auteur', group: 'Tekst' },
  85: { label: 'Functie', group: 'Tekst' },
  90: { label: 'Plaats', group: 'Locatie' },
  92: { label: 'Deelgebied', group: 'Locatie' },
  95: { label: 'Provincie', group: 'Locatie' },
  101: { label: 'Land', group: 'Locatie' },
  105: { label: 'Kop', group: 'Tekst' },
  110: { label: 'Credit', group: 'Tekst' },
  115: { label: 'Bron', group: 'Tekst' },
  116: { label: 'Auteursrecht', group: 'Tekst' },
  120: { label: 'Beschrijving', group: 'Tekst' },
}

export function readIptc(payload: Uint8Array) {
  const fields: Field[] = []
  const keywords: string[] = []
  let offset = 0
  while (offset + 8 < payload.length) {
    if (payload[offset] !== 0x38 || payload[offset + 1] !== 0x42 || payload[offset + 2] !== 0x49 || payload[offset + 3] !== 0x4d) {
      offset += 1
      continue
    }
    offset += 4
    if (offset + 7 > payload.length) break
    const id = (payload[offset] << 8) | payload[offset + 1]
    const nameLength = payload[offset + 2]
    offset += 3 + nameLength
    if ((1 + nameLength) % 2 === 1) offset += 1
    if (offset + 4 > payload.length) break
    const size = new Cursor(payload).u32(offset)
    offset += 4
    if (offset + size > payload.length) break
    if (id === 0x0404) readIim(payload.subarray(offset, offset + size), fields, keywords)
    offset += size + (size % 2)
  }
  if (keywords.length > 0) fields.push({ group: 'Tekst', label: 'Trefwoorden', value: keywords.join(', ') })
  return fields
}

function readIim(data: Uint8Array, fields: Field[], keywords: string[]) {
  const utf8 = data.includes(0x1b) && new TextDecoder('latin1').decode(data).includes('%G')
  let offset = 0
  while (offset + 5 <= data.length) {
    if (data[offset] !== 0x1c) {
      offset += 1
      continue
    }
    const dataset = data[offset + 2]
    let length = (data[offset + 3] << 8) | data[offset + 4]
    offset += 5
    if ((length & 0x8000) !== 0) {
      const width = length & 0x7fff
      if (offset + width > data.length) return
      length = 0
      for (let index = 0; index < width; index += 1) length = length * 256 + data[offset + index]
      offset += width
    }
    if (offset + length > data.length) return
    const text = textOf(data.subarray(offset, offset + length), utf8)
    offset += length
    if (!text) continue
    if (dataset === 25) {
      keywords.push(text)
      continue
    }
    const slot = datasets[dataset]
    if (slot) fields.push({ group: slot.group, label: slot.label, value: text })
  }
}

function textOf(bytes: Uint8Array, utf8: boolean) {
  if (!utf8) return decodeText(bytes)
  try {
    return cleanup(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return decodeText(bytes)
  }
}
