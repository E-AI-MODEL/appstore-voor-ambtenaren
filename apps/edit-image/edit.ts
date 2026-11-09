export const maxSide = 8000

export type ImageKind = 'png' | 'jpeg' | 'webp' | 'gif'
export type OutputId = 'png' | 'jpeg' | 'webp'
export type Quarter = 0 | 1 | 2 | 3

export type Adjustments = {
  quarter: Quarter
  flipX: boolean
  flipY: boolean
  straighten: number
  width: number
  height: number
  lock: boolean
  brightness: number
  contrast: number
  saturation: number
  grayscale: boolean
}

export const outputs = [
  { id: 'png', label: 'PNG', mime: 'image/png', extension: 'png', detail: 'Houdt transparantie.' },
  { id: 'jpeg', label: 'JPEG', mime: 'image/jpeg', extension: 'jpg', detail: 'Doorzichtige pixels worden wit.' },
  { id: 'webp', label: 'WebP', mime: 'image/webp', extension: 'webp', detail: 'Houdt transparantie en is meestal kleiner.' },
] as const

const byType: Record<string, ImageKind> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const byExtension: Record<string, ImageKind> = {
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  webp: 'webp',
  gif: 'gif',
}

export function detectImage(file: File): ImageKind | null {
  return byType[file.type] ?? byExtension[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? null
}

export function suggestedOutput(kind: ImageKind): OutputId {
  if (kind === 'jpeg') return 'jpeg'
  if (kind === 'webp') return 'webp'
  return 'png'
}

export function outputOf(id: OutputId) {
  return outputs.find((output) => output.id === id) ?? outputs[0]
}

export function outputName(filename: string, extension: string) {
  const stem = filename.replace(/\.[^.]+$/, '') || 'afbeelding'
  return `${stem}-bewerkt.${extension}`
}

export function neutral(width: number, height: number): Adjustments {
  return {
    quarter: 0,
    flipX: false,
    flipY: false,
    straighten: 0,
    width,
    height,
    lock: true,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    grayscale: false,
  }
}

export function turnQuarter(quarter: Quarter, direction: 1 | -1): Quarter {
  return ((quarter + direction + 4) % 4) as Quarter
}

export function aspect(width: number, height: number, quarter: number) {
  const orientedWidth = quarter % 2 ? height : width
  const orientedHeight = quarter % 2 ? width : height
  return orientedWidth / orientedHeight || 1
}

export function sizeError(width: number, height: number) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    return 'Vul een breedte en hoogte in pixels in.'
  }
  if (width > maxSide || height > maxSide) {
    return `Breedte en hoogte mogen hoogstens ${maxSide} pixels zijn.`
  }
  return null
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

export function previewCopy(image: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, 1600 / Math.max(width, height, 1))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Kon de afbeelding niet tekenen.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function previewPixels(width: number, height: number) {
  const longest = Math.max(width, height, 1)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const target = Math.min(1600, Math.max(longest, 1200) * dpr)
  const scale = target / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function paintEdit(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource,
  edit: Adjustments,
  pixelWidth: number,
  pixelHeight: number,
  fillWhite: boolean,
) {
  canvas.width = pixelWidth
  canvas.height = pixelHeight
  const context = canvas.getContext('2d')
  if (!context) return false
  drawEdit(context, image, edit, pixelWidth, pixelHeight, fillWhite)
  return true
}

export function exportEdit(image: CanvasImageSource, edit: Adjustments, mime: string, quality: number) {
  const problem = sizeError(edit.width, edit.height)
  if (problem) return Promise.reject(new Error(problem))
  const canvas = document.createElement('canvas')
  if (!paintEdit(canvas, image, edit, edit.width, edit.height, mime === 'image/jpeg')) {
    return Promise.reject(new Error('Kon de afbeelding niet maken.'))
  }
  const amount = Math.min(1, Math.max(0, quality))
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Kon de afbeelding niet maken.'))
      },
      mime,
      amount,
    )
  })
}

function drawEdit(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  edit: Adjustments,
  width: number,
  height: number,
  fillWhite: boolean,
) {
  context.clearRect(0, 0, width, height)
  if (fillWhite) {
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
  }
  const straighten = Math.min(45, Math.max(-45, edit.straighten || 0))
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.filter = filterOf(edit)
  context.save()
  const cover = coverScale(width, height, straighten)
  context.translate(width / 2, height / 2)
  context.rotate((straighten * Math.PI) / 180)
  context.scale(cover, cover)
  context.scale(edit.flipX ? -1 : 1, edit.flipY ? -1 : 1)
  context.rotate((edit.quarter * Math.PI) / 2)
  const swapped = edit.quarter % 2 === 1
  const drawWidth = swapped ? height : width
  const drawHeight = swapped ? width : height
  context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
  context.restore()
}

function filterOf(edit: Adjustments) {
  const brightness = clampPercent(edit.brightness)
  const contrast = clampPercent(edit.contrast)
  const saturation = clampPercent(edit.saturation)
  const parts = [`brightness(${brightness}%)`, `contrast(${contrast}%)`, `saturate(${saturation}%)`]
  if (edit.grayscale) parts.push('grayscale(1)')
  return parts.join(' ')
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 100
  return Math.min(200, Math.max(0, Math.round(value)))
}

function coverScale(width: number, height: number, degrees: number) {
  if (!degrees || width < 1 || height < 1) return 1
  const radians = (Math.abs(degrees) * Math.PI) / 180
  const cos = Math.abs(Math.cos(radians))
  const sin = Math.abs(Math.sin(radians))
  return Math.max(cos + (sin * height) / width, cos + (sin * width) / height)
}
