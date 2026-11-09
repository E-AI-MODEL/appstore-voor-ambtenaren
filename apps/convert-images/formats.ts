export type InputKind = 'png' | 'jpeg' | 'webp' | 'gif'
export type OutputId = 'png' | 'jpeg' | 'webp'

export const inputLabels: Record<InputKind, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  gif: 'GIF',
}

export const outputs = [
  {
    id: 'png',
    label: 'PNG',
    mime: 'image/png',
    extension: 'png',
    example: 'foto.jpg → foto.png',
    detail: 'Houdt transparantie.',
  },
  {
    id: 'jpeg',
    label: 'JPEG',
    mime: 'image/jpeg',
    extension: 'jpg',
    example: 'scan.png → scan.jpg',
    detail: 'Geen transparantie. Doorzichtige pixels worden wit.',
  },
  {
    id: 'webp',
    label: 'WebP',
    mime: 'image/webp',
    extension: 'webp',
    example: 'foto.png → foto.webp',
    detail: 'Houdt transparantie en is meestal kleiner.',
  },
] as const

const byType: Record<string, InputKind> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const byExtension: Record<string, InputKind> = {
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  webp: 'webp',
  gif: 'gif',
}

export function detectInput(file: File): InputKind | null {
  const fromType = byType[file.type]
  if (fromType) return fromType
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return byExtension[extension] ?? null
}

export function outputName(filename: string, extension: string) {
  const stem = filename.replace(/\.[^.]+$/, '') || 'afbeelding'
  return `${stem}.${extension}`
}

export function suggestedOutput(kind: InputKind): OutputId {
  if (kind === 'jpeg') return 'png'
  return 'jpeg'
}

export function convertImage(file: File, mime: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(url)
        reject(new Error('Kon de afbeelding niet lezen.'))
        return
      }
      if (mime === 'image/jpeg') {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
      }
      context.drawImage(image, 0, 0)
      URL.revokeObjectURL(url)
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Deze browser kan dat formaat niet schrijven.'))
            return
          }
          resolve(blob)
        },
        mime,
        0.92,
      )
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Kon de afbeelding niet lezen.'))
    }
    image.src = url
  })
}
