import { getDocument, VerbosityLevel, type PDFDocumentProxy, type PageViewport } from 'pdfjs-dist'
import { WorkerMessageHandler } from 'pdfjs-dist/build/pdf.worker.mjs'
import { PDFDocument } from 'pdf-lib'

globalThis.pdfjsWorker = { WorkerMessageHandler }

export type { PageViewport, PDFDocumentProxy }

export function openDocument(bytes: Uint8Array) {
  return getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    useWasm: false,
    disableWorkerRendering: true,
    disableFontFace: true,
    isOffscreenCanvasSupported: false,
    verbosity: VerbosityLevel.ERRORS,
  })
}

export async function loadPdf(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  try {
    const pdf = await PDFDocument.load(bytes)
    const pages = pdf.getPageCount()
    if (pages === 0) throw new Error('Deze PDF heeft geen pagina\'s.')
    return { bytes, pages }
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'Deze PDF heeft geen pagina\'s.') throw cause
    const message = cause instanceof Error ? cause.message.toLowerCase() : ''
    if (message.includes('encrypt')) throw new Error('Een beveiligde PDF gaat niet open.')
    throw new Error('Kon deze PDF niet openen.')
  }
}

export async function drawPage(pdf: PDFDocumentProxy, pageNumber: number, cssWidth: number, cssHeight: number) {
  const page = await pdf.getPage(pageNumber)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const base = page.getViewport({ scale: 1 })
  const fit = Math.min(cssWidth / Math.max(base.width, 1), cssHeight / Math.max(base.height, 1))
  const scale = Math.min(Math.max(fit, 0.2), 2) * dpr
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Kon de pagina niet tonen.')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: context, viewport }).promise
  return { canvas, viewport }
}

export function frameSize(stage: HTMLElement) {
  const style = getComputedStyle(stage)
  const padX = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0)
  return {
    width: Math.max(280, stage.clientWidth - padX),
    height: Math.max(360, window.innerHeight * 0.68),
  }
}
