import { cleanup, Cursor, decodeText } from './binary'
import type { Field } from './types'

const typeSize: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }

const orientation: Record<number, string> = {
  1: 'Normaal',
  2: 'Horizontaal gespiegeld',
  3: '180 graden gedraaid',
  4: 'Verticaal gespiegeld',
  5: '90 graden en gespiegeld',
  6: '90 graden rechtsom',
  7: '270 graden en gespiegeld',
  8: '90 graden linksom',
}

type Slot = { label: string; group: Field['group']; kind?: 'date' | 'orientation' | 'exposure' | 'aperture' | 'focal' | 'comment' }

const mainTags: Record<number, Slot> = {
  0x010e: { label: 'Beschrijving', group: 'Tekst' },
  0x010f: { label: 'Merk', group: 'Camera' },
  0x0110: { label: 'Model', group: 'Camera' },
  0x0112: { label: 'Stand', group: 'Opname', kind: 'orientation' },
  0x0131: { label: 'Software', group: 'Camera' },
  0x0132: { label: 'Gewijzigd', group: 'Opname', kind: 'date' },
  0x013b: { label: 'Auteur', group: 'Tekst' },
  0x8298: { label: 'Auteursrecht', group: 'Tekst' },
  0x829a: { label: 'Sluitertijd', group: 'Opname', kind: 'exposure' },
  0x829d: { label: 'Diafragma', group: 'Opname', kind: 'aperture' },
  0x8827: { label: 'ISO', group: 'Opname' },
  0x9003: { label: 'Gemaakt', group: 'Opname', kind: 'date' },
  0x9004: { label: 'Gedigitaliseerd', group: 'Opname', kind: 'date' },
  0x920a: { label: 'Brandpuntsafstand', group: 'Opname', kind: 'focal' },
  0x9286: { label: 'Opmerking', group: 'Tekst', kind: 'comment' },
  0xa420: { label: 'Beeld-id', group: 'Bestand' },
  0xa431: { label: 'Serienummer', group: 'Camera' },
  0xa433: { label: 'Merk lens', group: 'Camera' },
  0xa434: { label: 'Lens', group: 'Camera' },
  0xa435: { label: 'Serienummer lens', group: 'Camera' },
  0xc62f: { label: 'Serienummer', group: 'Camera' },
}

type Gps = {
  lat?: number[]
  latRef?: string
  lon?: number[]
  lonRef?: string
  alt?: number
  altRef?: number
  time?: number[]
  date?: string
}

export function readTiff(bytes: Uint8Array) {
  if (bytes.length < 8) return []
  const file = new Cursor(bytes)
  const order = file.ascii(0, 2)
  if (order !== 'II' && order !== 'MM') return []
  const le = order === 'II'
  if (file.u16(2, le) !== 42) return []
  const fields: Field[] = []
  const gps: Gps = {}
  walk(file, file.u32(4, le), le, 'main', fields, gps, new Set())
  const location = formatGps(gps)
  if (location) fields.push({ group: 'Locatie', label: 'Locatie', value: location })
  return fields
}

function walk(file: Cursor, ifd: number, le: boolean, space: 'main' | 'gps', fields: Field[], gps: Gps, seen: Set<number>) {
  if (ifd <= 0 || seen.has(ifd) || ifd + 2 > file.bytes.length) return
  seen.add(ifd)
  const count = file.u16(ifd, le)
  for (let index = 0; index < count; index += 1) {
    const entry = ifd + 2 + index * 12
    if (entry + 12 > file.bytes.length) return
    const tag = file.u16(entry, le)
    const type = file.u16(entry + 2, le)
    const total = file.u32(entry + 4, le)
    const unit = typeSize[type] ?? 0
    const size = unit * total
    if (unit === 0 || size <= 0 || size > 2_000_000) continue
    const valueAt = size <= 4 ? entry + 8 : file.u32(entry + 8, le)
    if (valueAt < 0 || valueAt + size > file.bytes.length) continue
    if (space === 'main' && (tag === 0x8769 || tag === 0x8825)) {
      walk(file, file.u32(entry + 8, le), le, tag === 0x8825 ? 'gps' : 'main', fields, gps, seen)
      continue
    }
    if (space === 'gps') {
      readGps(file, tag, type, total, valueAt, le, gps)
      continue
    }
    const slot = mainTags[tag]
    if (!slot) continue
    const value = format(slot, file, type, total, valueAt, le)
    if (value) fields.push({ group: slot.group, label: slot.label, value })
  }
}

function readGps(file: Cursor, tag: number, type: number, count: number, offset: number, le: boolean, gps: Gps) {
  if (tag === 1 && type === 2) gps.latRef = decodeText(file.bytes.subarray(offset, offset + count))
  if (tag === 3 && type === 2) gps.lonRef = decodeText(file.bytes.subarray(offset, offset + count))
  if (tag === 2 && type === 5) gps.lat = rationals(file, offset, count, le)
  if (tag === 4 && type === 5) gps.lon = rationals(file, offset, count, le)
  if (tag === 5 && type === 1) gps.altRef = file.u8(offset)
  if (tag === 6 && type === 5) gps.alt = rational(file, offset, le)
  if (tag === 7 && type === 5) gps.time = rationals(file, offset, count, le)
  if (tag === 29 && type === 2) gps.date = decodeText(file.bytes.subarray(offset, offset + count))
}

function format(slot: Slot, file: Cursor, type: number, count: number, offset: number, le: boolean) {
  if (slot.kind === 'comment') return userComment(file.bytes.subarray(offset, offset + count), le)
  if (slot.kind === 'orientation') {
    const value = numberValue(file, type, offset, le)
    return value === null ? '' : orientation[value] ?? String(value)
  }
  if (slot.kind === 'exposure' || slot.kind === 'aperture' || slot.kind === 'focal') {
    const value = type === 5 ? rational(file, offset, le) : numberValue(file, type, offset, le)
    if (value === null) return ''
    if (slot.kind === 'exposure') return exposure(value)
    if (slot.kind === 'aperture') return `f/${trim(value)}`
    return `${trim(value)} mm`
  }
  if (type === 2) return dateMaybe(slot, decodeText(file.bytes.subarray(offset, offset + count)))
  const value = numberValue(file, type, offset, le)
  return value === null ? '' : dateMaybe(slot, String(value))
}

function dateMaybe(slot: Slot, value: string) {
  if (slot.kind !== 'date') return cleanup(value)
  const match = /^(\d{4}):(\d{2}):(\d{2})(.*)$/.exec(value)
  return cleanup(match ? `${match[1]}-${match[2]}-${match[3]}${match[4]}` : value)
}

function numberValue(file: Cursor, type: number, offset: number, le: boolean) {
  if (type === 1) return file.u8(offset)
  if (type === 3) return file.u16(offset, le)
  if (type === 4) return file.u32(offset, le)
  if (type === 5) return rational(file, offset, le)
  if (type === 9) return file.view.getInt32(offset, le)
  if (type === 10) return srational(file, offset, le)
  return null
}

function rationals(file: Cursor, offset: number, count: number, le: boolean) {
  const values = []
  for (let index = 0; index < count; index += 1) values.push(rational(file, offset + index * 8, le))
  return values
}

function rational(file: Cursor, offset: number, le: boolean) {
  const denominator = file.u32(offset + 4, le)
  if (denominator === 0) return 0
  return file.u32(offset, le) / denominator
}

function srational(file: Cursor, offset: number, le: boolean) {
  const denominator = file.view.getInt32(offset + 4, le)
  if (denominator === 0) return 0
  return file.view.getInt32(offset, le) / denominator
}

function exposure(value: number) {
  if (value <= 0) return ''
  if (value < 1) return `1/${Math.round(1 / value)} s`
  return `${trim(value)} s`
}

function trim(value: number) {
  return String(Math.round(value * 100) / 100)
}

function userComment(bytes: Uint8Array, le: boolean) {
  if (bytes.length < 8) return decodeText(bytes)
  const code = new TextDecoder('latin1').decode(bytes.subarray(0, 8))
  const rest = bytes.subarray(8)
  if (code.startsWith('UNICODE')) {
    const bomLe = rest[0] === 0xff && rest[1] === 0xfe
    const bomBe = rest[0] === 0xfe && rest[1] === 0xff
    const text = new TextDecoder(bomBe ? 'utf-16be' : bomLe || le ? 'utf-16le' : 'utf-16be').decode(bomLe || bomBe ? rest.subarray(2) : rest)
    return cleanup(text.replace(/\u0000/g, ' '))
  }
  if (code.startsWith('ASCII') || code === '\0\0\0\0\0\0\0\0') return decodeText(rest)
  return decodeText(bytes)
}

function formatGps(gps: Gps) {
  const parts: string[] = []
  if (gps.lat && gps.lat.length >= 3 && gps.latRef && gps.lon && gps.lon.length >= 3 && gps.lonRef) {
    parts.push(`${degrees(gps.lat, gps.latRef)}, ${degrees(gps.lon, gps.lonRef)}`)
  }
  if (gps.alt !== undefined) {
    parts.push(`${trim(Math.abs(gps.alt))} m${gps.altRef === 1 ? ' onder zeeniveau' : ''}`)
  }
  if (gps.date || gps.time) {
    const date = gps.date ? gps.date.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3') : ''
    const time = gps.time ? gps.time.map((part) => String(Math.floor(part)).padStart(2, '0')).join(':') : ''
    parts.push(`${date} ${time}`.trim())
  }
  const value = cleanup(parts.join(' · '))
  return value || null
}

function degrees(parts: number[], ref: string) {
  const [degree, minute, second] = parts
  const sign = ref === 'S' || ref === 'W' ? -1 : 1
  const value = sign * (degree + minute / 60 + second / 3600)
  return `${value.toFixed(5)}° ${ref}`
}
