import { cleanup, concat, Cursor, decodeText } from './binary'
import { readTiff } from './exif'
import type { Field, Picture } from './types'
import { readXmp } from './xmp'

const signature = [137, 80, 78, 71, 13, 10, 26, 10]
const drop = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'])
const labels: Record<string, { label: string; group: Field['group'] }> = {
  Title: { label: 'Titel', group: 'Tekst' },
  Author: { label: 'Auteur', group: 'Tekst' },
  Description: { label: 'Beschrijving', group: 'Tekst' },
  Copyright: { label: 'Auteursrecht', group: 'Tekst' },
  Comment: { label: 'Opmerking', group: 'Tekst' },
  Software: { label: 'Software', group: 'Camera' },
  Source: { label: 'Bron', group: 'Tekst' },
  Disclaimer: { label: 'Voorbehoud', group: 'Tekst' },
  Warning: { label: 'Waarschuwing', group: 'Tekst' },
  'Creation Time': { label: 'Gemaakt', group: 'Opname' },
}

export async function readPng(bytes: Uint8Array): Promise<Picture> {
  if (!signature.every((byte, index) => bytes[index] === byte)) throw new Error('Dit bestand is beschadigd.')
  const file = new Cursor(bytes)
  const fields: Field[] = []
  const parts: Uint8Array[] = [bytes.subarray(0, 8)]
  let width: number | null = null
  let height: number | null = null
  let offset = 8

  while (offset + 12 <= bytes.length) {
    const length = file.u32(offset)
    const type = file.ascii(offset + 4, 4)
    const dataAt = offset + 8
    file.need(dataAt, length + 4)
    const data = bytes.subarray(dataAt, dataAt + length)
    if (type === 'IHDR' && length >= 8) {
      width = file.u32(dataAt)
      height = file.u32(dataAt + 4)
    }
    if (drop.has(type)) fields.push(...(await readChunk(type, data)))
    else parts.push(bytes.subarray(offset, dataAt + length + 4))
    offset = dataAt + length + 4
    if (type === 'IEND') break
  }

  return { format: 'PNG', mime: 'image/png', width, height, fields, stripped: concat(parts) }
}

async function readChunk(type: string, data: Uint8Array): Promise<Field[]> {
  if (type === 'eXIf') return readTiff(data)
  if (type === 'tIME' && data.length >= 7) {
    const file = new Cursor(data)
    const value = `${file.u16(0)}-${pad(data[2])}-${pad(data[3])} ${pad(data[4])}:${pad(data[5])}:${pad(data[6])}`
    return [{ group: 'Opname', label: 'Gemaakt', value }]
  }
  const split = data.indexOf(0)
  if (split <= 0) return []
  const keyword = decodeText(data.subarray(0, split))
  if (type === 'tEXt') return keywordFields(keyword, decodeText(data.subarray(split + 1)))
  if (type === 'zTXt') {
    const text = await inflate(data.subarray(split + 2))
    return keywordFields(keyword, text ?? 'Gecomprimeerde tekst')
  }
  if (type === 'iTXt') return readInternational(data, split)
  return []
}

async function readInternational(data: Uint8Array, keywordEnd: number): Promise<Field[]> {
  const keyword = decodeText(data.subarray(0, keywordEnd))
  let offset = keywordEnd + 1
  if (offset + 2 > data.length) return []
  const compressed = data[offset] === 1
  offset += 2
  const languageEnd = data.indexOf(0, offset)
  const translatedEnd = languageEnd === -1 ? -1 : data.indexOf(0, languageEnd + 1)
  if (translatedEnd === -1) return []
  const textBytes = data.subarray(translatedEnd + 1)
  const text = compressed ? await inflate(textBytes) : decodeText(textBytes)
  if (keyword === 'XML:com.adobe.xmp' && text) return readXmp(text)
  return keywordFields(keyword, text ?? 'Gecomprimeerde tekst')
}

function keywordFields(keyword: string, value: string): Field[] {
  const text = cleanup(value)
  if (!keyword || !text) return []
  if (keyword === 'XML:com.adobe.xmp') return readXmp(value)
  const known = labels[keyword]
  return [{ group: known?.group ?? 'Tekst', label: known?.label ?? keyword, value: text }]
}

async function inflate(data: Uint8Array) {
  for (const format of ['deflate', 'deflate-raw'] as const) {
    try {
      const stream = new Blob([data.slice()]).stream().pipeThrough(new DecompressionStream(format))
      return decodeText(new Uint8Array(await new Response(stream).arrayBuffer()))
    } catch {
      // The other deflate format may match this chunk.
    }
  }
  return null
}

function pad(value: number | undefined) {
  return String(value ?? 0).padStart(2, '0')
}
