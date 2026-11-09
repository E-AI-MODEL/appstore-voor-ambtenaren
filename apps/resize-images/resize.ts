export type ImageKind = 'png' | 'jpeg' | 'webp' | 'gif'

const maxSide = 8000

export function detectImage(file: File): ImageKind | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (file.type === 'image/png' || extension === 'png') return 'png'
  if (file.type === 'image/jpeg' || extension === 'jpg' || extension === 'jpeg') return 'jpeg'
  if (file.type === 'image/webp' || extension === 'webp') return 'webp'
  if (file.type === 'image/gif' || extension === 'gif') return 'gif'
  return null
}

export function outputFor(kind: ImageKind) {
  if (kind === 'jpeg') return { mime: 'image/jpeg', extension: 'jpg' }
  if (kind === 'webp') return { mime: 'image/webp', extension: 'webp' }
  if (kind === 'gif') return { mime: 'image/png', extension: 'png' }
  return { mime: 'image/png', extension: 'png' }
}

export function outputName(filename: string, extension: string, width: number, height: number) {
  const stem = filename.replace(/\.[^.]+$/, '') || 'afbeelding'
  return `${stem}-${width}x${height}.${extension}`
}

export function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Kon de afbeelding niet lezen.'))
    }
    image.src = url
  })
}

export function resizeImage(image: HTMLImageElement, width: number, height: number, mime: string) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    return Promise.reject(new Error('Vul een breedte en hoogte in pixels in.'))
  }
  if (width > maxSide || height > maxSide) {
    return Promise.reject(new Error(`Breedte en hoogte mogen hoogstens ${maxSide} pixels zijn.`))
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return Promise.reject(new Error('Kon de afbeelding niet maken.'))
  context.drawImage(image, 0, 0, width, height)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Kon de afbeelding niet maken.'))
      },
      mime,
      0.92,
    )
  })
}
