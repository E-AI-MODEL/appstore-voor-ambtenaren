import { sampleImage } from '@shared/sampleImage'

export async function samplePhoto() {
  const photo = await sampleImage('straat.jpg', 'image/jpeg', 80, 60, (context) => {
    context.fillStyle = '#d6e4f0'
    context.fillRect(0, 0, 80, 60)
    context.fillStyle = '#154273'
    context.fillRect(18, 16, 44, 28)
  })
  const jpeg = new Uint8Array(await photo.arrayBuffer())
  const extra = concat(exifSegment(), commentSegment('intern'))
  const bytes = concat(jpeg.subarray(0, 2), extra, jpeg.subarray(2))
  return new File([bytes], 'straat.jpg', { type: 'image/jpeg' })
}

function exifSegment() {
  const tiff = exifTiff()
  const payload = concat(bytesOf('Exif\0\0'), tiff)
  return segment(0xe1, payload)
}

function commentSegment(text: string) {
  return segment(0xfe, bytesOf(text))
}

function segment(marker: number, payload: Uint8Array) {
  const length = payload.length + 2
  return concat(new Uint8Array([0xff, marker, length >> 8, length & 255]), payload)
}

function exifTiff() {
  const description = bytesOf('Straatfoto\0')
  const header = 8
  const ifd0 = header
  const ifd0Size = 2 + 3 * 12 + 4
  const descriptionAt = ifd0 + ifd0Size
  const gpsAt = descriptionAt + description.length
  const gpsSize = 2 + 4 * 12 + 4
  const ratiosAt = gpsAt + gpsSize
  const body = new Uint8Array(ratiosAt + 6 * 8)
  const view = new DataView(body.buffer)
  body[0] = 0x49
  body[1] = 0x49
  view.setUint16(2, 42, true)
  view.setUint32(4, 8, true)
  view.setUint16(ifd0, 3, true)
  writeEntry(view, ifd0 + 2, 0x013b, 2, 4, inlineAscii('Ann'))
  writeEntry(view, ifd0 + 14, 0x010e, 2, description.length, descriptionAt)
  writeEntry(view, ifd0 + 26, 0x8825, 4, 1, gpsAt)
  body.set(description, descriptionAt)
  view.setUint16(gpsAt, 4, true)
  writeEntry(view, gpsAt + 2, 1, 2, 2, inlineAscii('N'))
  writeEntry(view, gpsAt + 14, 2, 5, 3, ratiosAt)
  writeEntry(view, gpsAt + 26, 3, 2, 2, inlineAscii('E'))
  writeEntry(view, gpsAt + 38, 4, 5, 3, ratiosAt + 24)
  writeRational(view, ratiosAt, 52, 1)
  writeRational(view, ratiosAt + 8, 22, 1)
  writeRational(view, ratiosAt + 16, 12, 1)
  writeRational(view, ratiosAt + 24, 4, 1)
  writeRational(view, ratiosAt + 32, 53, 1)
  writeRational(view, ratiosAt + 40, 42, 1)
  return body
}

function writeEntry(view: DataView, offset: number, tag: number, type: number, count: number, value: number) {
  view.setUint16(offset, tag, true)
  view.setUint16(offset + 2, type, true)
  view.setUint32(offset + 4, count, true)
  view.setUint32(offset + 8, value, true)
}

function writeRational(view: DataView, offset: number, numerator: number, denominator: number) {
  view.setUint32(offset, numerator, true)
  view.setUint32(offset + 4, denominator, true)
}

function inlineAscii(text: string) {
  const raw = bytesOf(`${text}\0`)
  let value = 0
  for (let index = 0; index < 4; index += 1) value |= (raw[index] ?? 0) << (8 * index)
  return value
}

function bytesOf(text: string) {
  return new TextEncoder().encode(text)
}

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}
