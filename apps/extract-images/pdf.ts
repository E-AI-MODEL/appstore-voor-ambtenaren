import { getDocument, OPS, VerbosityLevel } from 'pdfjs-dist'
import { WorkerMessageHandler } from 'pdfjs-dist/build/pdf.worker.mjs'
import type { PDFPageProxy } from 'pdfjs-dist'
import { fingerprint } from './office'
import { emptyResult, type PullResult } from './types'

globalThis.pdfjsWorker = { WorkerMessageHandler }

const minimum = 8

type RawImage = {
  width?: number
  height?: number
  kind?: number
  data?: Uint8Array | Uint8ClampedArray | null
  bitmap?: ImageBitmap | null
}

export async function imagesFromPdf(bytes: ArrayBuffer): Promise<PullResult> {
  const task = getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    useWasm: false,
    disableWorkerRendering: true,
    disableFontFace: true,
    isOffscreenCanvasSupported: false,
    verbosity: VerbosityLevel.ERRORS,
  })
  try {
    const pdf = await task.promise
    const result = emptyResult()
    const seen = new Set<string>()
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number)
      let kept = 0
      try {
        const ops = await page.getOperatorList()
        for (let index = 0; index < ops.fnArray.length; index += 1) {
          const image = await imageAt(page, ops.fnArray[index], ops.argsArray[index])
          if (!image) continue
          const width = image.bitmap?.width ?? image.width ?? 0
          const height = image.bitmap?.height ?? image.height ?? 0
          if (width > 0 && height > 0 && width < minimum && height < minimum) {
            result.skippedSmall += 1
            continue
          }
          const encoded = await encode(image)
          if (!encoded) {
            result.unreadable += 1
            continue
          }
          const mark = fingerprint(encoded)
          if (seen.has(mark)) {
            result.duplicates += 1
            continue
          }
          seen.add(mark)
          kept += 1
          result.images.push({
            name: `pagina-${number}-${kept}.png`,
            type: 'image/png',
            bytes: encoded,
          })
        }
      } catch {
        result.partial = true
      } finally {
        page.cleanup()
      }
    }
    return result
  } catch {
    throw new Error('Kon deze PDF niet openen. Een beveiligde PDF gaat niet.')
  } finally {
    await task.destroy()
  }
}

async function imageAt(page: PDFPageProxy, fn: number, args: unknown[]) {
  if (fn === OPS.paintInlineImageXObject || fn === OPS.paintInlineImageXObjectGroup || fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
    return resolveImage(page, args?.[0])
  }
  return null
}

async function resolveImage(page: PDFPageProxy, arg: unknown): Promise<RawImage | null> {
  if (typeof arg === 'string') return readObject(page, arg)
  if (arg && typeof arg === 'object') return arg as RawImage
  return null
}

function readObject(page: PDFPageProxy, name: string) {
  const store = page.objs.has(name) ? page.objs : page.commonObjs.has(name) ? page.commonObjs : null
  if (!store) return Promise.resolve(null)
  return new Promise<RawImage | null>((resolve) => {
    store.get(name, (data: RawImage | null) => resolve(data ?? null), () => resolve(null))
  })
}

async function encode(image: RawImage) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return null
  if (image.bitmap) {
    canvas.width = image.bitmap.width
    canvas.height = image.bitmap.height
    context.drawImage(image.bitmap, 0, 0)
    return canvasToPng(canvas)
  }
  const width = image.width ?? 0
  const height = image.height ?? 0
  const rgba = image.data ? toRgba(image.data, width, height, image.kind ?? 3) : null
  if (!rgba) return null
  canvas.width = width
  canvas.height = height
  context.putImageData(new ImageData(rgba, width, height), 0, 0)
  return canvasToPng(canvas)
}

function toRgba(data: Uint8Array | Uint8ClampedArray, width: number, height: number, kind: number) {
  const count = width * height
  if (count === 0) return null
  if (kind === 3 && data.length >= count * 4) return new Uint8ClampedArray(data.slice(0, count * 4))
  if (kind === 2 && data.length >= count * 3) {
    const rgba = new Uint8ClampedArray(count * 4)
    for (let index = 0; index < count; index += 1) {
      rgba[index * 4] = data[index * 3]
      rgba[index * 4 + 1] = data[index * 3 + 1]
      rgba[index * 4 + 2] = data[index * 3 + 2]
      rgba[index * 4 + 3] = 255
    }
    return rgba
  }
  if (kind === 1) {
    const rgba = new Uint8ClampedArray(count * 4)
    const rowBytes = Math.ceil(width / 8)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const byte = data[y * rowBytes + (x >> 3)] ?? 0
        const bit = (byte >> (7 - (x & 7))) & 1
        const value = bit ? 255 : 0
        const index = (y * width + x) * 4
        rgba[index] = value
        rgba[index + 1] = value
        rgba[index + 2] = value
        rgba[index + 3] = 255
      }
    }
    return rgba
  }
  return null
}

function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Uint8Array | null>((resolve) => {
    canvas.toBlob(async (blob) => {
      resolve(blob ? new Uint8Array(await blob.arrayBuffer()) : null)
    }, 'image/png')
  })
}
