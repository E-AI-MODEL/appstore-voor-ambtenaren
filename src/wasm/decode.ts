const chunkSize = 4096 * 4

export function decodeBase64(value: string): Uint8Array {
  const cleaned = value.replace(/\s/g, '')
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0
  const bytes = new Uint8Array((cleaned.length / 4) * 3 - padding)
  let offset = 0
  for (let index = 0; index < cleaned.length; index += chunkSize) {
    const binary = atob(cleaned.slice(index, index + chunkSize))
    for (let cursor = 0; cursor < binary.length; cursor += 1) {
      bytes[offset] = binary.charCodeAt(cursor)
      offset += 1
    }
  }
  return bytes
}
