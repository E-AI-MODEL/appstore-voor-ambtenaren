import { readGif } from './gif'
import { readJpeg } from './jpeg'
import { readPng } from './png'
import type { Field } from './types'
import { readWebp } from './webp'

const limit = 80 * 1024 * 1024
const groups: Field['group'][] = ['Camera', 'Opname', 'Locatie', 'Tekst', 'Bestand']

export type Inspection = {
  format: string
  mime: string
  width: number | null
  height: number | null
  fields: Field[]
  stripped: Uint8Array
  removed: number
}

export async function inspectFile(file: File) {
  if (file.size > limit) throw new Error('Dit bestand is te groot. Het maximum is 80 MB.')
  return inspectBytes(new Uint8Array(await file.arrayBuffer()))
}

export async function inspectBytes(bytes: Uint8Array): Promise<Inspection> {
  if (isHeif(bytes)) {
    throw new Error('HEIC en AVIF worden hier niet gelezen. Zet de foto eerst om naar JPEG of PNG.')
  }
  const picture = isJpeg(bytes)
    ? readJpeg(bytes)
    : isPng(bytes)
      ? await readPng(bytes)
      : isWebp(bytes)
        ? readWebp(bytes)
        : isGif(bytes)
          ? readGif(bytes)
          : null
  if (!picture) throw new Error('Dit is geen PNG, JPEG, WebP of GIF.')
  return {
    format: picture.format,
    mime: picture.mime,
    width: picture.width,
    height: picture.height,
    fields: order(dedupe(picture.fields)),
    stripped: picture.stripped,
    removed: Math.max(0, bytes.length - picture.stripped.length),
  }
}

export function strippedName(name: string) {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return `${name}-zonder-metadata`
  return `${name.slice(0, dot)}-zonder-metadata${name.slice(dot)}`
}

function dedupe(fields: Field[]) {
  const seen = new Set<string>()
  const unique: Field[] = []
  for (const field of fields) {
    const key = `${field.label}\0${field.value}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(field)
  }
  return unique
}

function order(fields: Field[]) {
  return fields.sort((left, right) => groups.indexOf(left.group) - groups.indexOf(right.group) || left.label.localeCompare(right.label, 'nl'))
}

function isJpeg(bytes: Uint8Array) {
  return bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8
}

function isPng(bytes: Uint8Array) {
  return bytes.length > 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71
}

function isWebp(bytes: Uint8Array) {
  return bytes.length > 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP'
}

function isGif(bytes: Uint8Array) {
  const mark = ascii(bytes, 0, 6)
  return mark === 'GIF87a' || mark === 'GIF89a'
}

function isHeif(bytes: Uint8Array) {
  if (ascii(bytes, 4, 4) !== 'ftyp') return false
  const brand = ascii(bytes, 8, 4)
  return ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'avif'].includes(brand)
}

function ascii(bytes: Uint8Array, offset: number, length: number) {
  if (offset + length > bytes.length) return ''
  return new TextDecoder('latin1').decode(bytes.subarray(offset, offset + length))
}
