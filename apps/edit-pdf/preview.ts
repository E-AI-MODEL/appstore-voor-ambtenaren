import { getDocument, VerbosityLevel } from 'pdfjs-dist'
import { WorkerMessageHandler } from 'pdfjs-dist/build/pdf.worker.mjs'

globalThis.pdfjsWorker = { WorkerMessageHandler }

const previewCap = 40

export async function renderPreviews(bytes: Uint8Array) {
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
    const count = Math.min(pdf.numPages, previewCap)
    const urls: string[] = []
    for (let number = 1; number <= count; number += 1) {
      const page = await pdf.getPage(number)
      const viewport = page.getViewport({ scale: 0.35 })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(viewport.width))
      canvas.height = Math.max(1, Math.floor(viewport.height))
      const context = canvas.getContext('2d')
      if (!context) continue
      await page.render({ canvas, canvasContext: context, viewport }).promise
      urls.push(canvas.toDataURL('image/jpeg', 0.7))
    }
    return { urls, hidden: pdf.numPages - count }
  } finally {
    await task.destroy()
  }
}
