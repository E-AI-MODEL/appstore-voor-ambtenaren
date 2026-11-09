export class Cursor {
  readonly view: DataView

  constructor(readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  }

  u8(offset: number) {
    this.need(offset, 1)
    return this.bytes[offset]
  }

  u16(offset: number, le = false) {
    this.need(offset, 2)
    return this.view.getUint16(offset, le)
  }

  u32(offset: number, le = false) {
    this.need(offset, 4)
    return this.view.getUint32(offset, le)
  }

  ascii(offset: number, length: number) {
    this.need(offset, length)
    return new TextDecoder('latin1').decode(this.bytes.subarray(offset, offset + length))
  }

  starts(offset: number, text: string) {
    if (offset < 0 || offset + text.length > this.bytes.length) return false
    return this.ascii(offset, text.length) === text
  }

  need(offset: number, size: number) {
    if (offset < 0 || size < 0 || offset + size > this.bytes.length) {
      throw new Error('Dit bestand is beschadigd.')
    }
  }
}

export function decodeText(bytes: Uint8Array) {
  let end = bytes.length
  for (let index = 0; index < bytes.length; index += 1) {
    if (bytes[index] === 0) {
      end = index
      break
    }
  }
  const slice = bytes.subarray(0, end)
  try {
    return cleanup(new TextDecoder('utf-8', { fatal: true }).decode(slice))
  } catch {
    return cleanup(new TextDecoder('latin1').decode(slice))
  }
}

export function cleanup(value: string) {
  const text = value.replace(/\s+/g, ' ').trim()
  if (text === '' || !readable(text)) return ''
  return text.length > 500 ? `${text.slice(0, 500)}…` : text
}

export function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.length
  }
  return out
}

function readable(value: string) {
  let controls = 0
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 && char !== '\n' && char !== '\t') controls += 1
  }
  return controls * 10 < value.length
}
