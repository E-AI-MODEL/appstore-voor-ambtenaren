import { asFileList } from '@shared/exampleFill'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

const docxType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const pptxType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

export type SampleKind = 'pdf' | 'docx' | 'pptx'

export async function sampleWithImage(kind: SampleKind) {
  const png = await drawnPng()
  if (kind === 'pdf') return pdfFile(png)
  return officeFile(png, kind)
}

export function sampleList(kind: SampleKind) {
  return sampleWithImage(kind).then((file) => asFileList(file))
}

async function pdfFile(png: Uint8Array) {
  const pdf = await PDFDocument.create()
  const image = await pdf.embedPng(png)
  const page = pdf.addPage()
  page.drawImage(image, { x: 72, y: page.getHeight() - 200, width: 128, height: 128 })
  const bytes = await pdf.save()
  return new File([Uint8Array.from(bytes)], 'brief.pdf', { type: 'application/pdf' })
}

async function officeFile(png: Uint8Array, kind: 'docx' | 'pptx') {
  const zip = new JSZip()
  if (kind === 'docx') zip.file('word/media/logo.png', png)
  else zip.file('ppt/media/logo.png', png)
  const bytes = await zip.generateAsync({ type: 'uint8array' })
  const name = kind === 'docx' ? 'brief.docx' : 'presentatie.pptx'
  const type = kind === 'docx' ? docxType : pptxType
  return new File([bytes.slice()], name, { type })
}

function drawnPng() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Kon het voorbeeld niet maken.')
  context.fillStyle = '#154273'
  context.fillRect(0, 0, 128, 128)
  context.fillStyle = '#ffffff'
  context.font = '28px sans-serif'
  context.fillText('Logo', 28, 74)
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) reject(new Error('Kon het voorbeeld niet maken.'))
      else resolve(new Uint8Array(await blob.arrayBuffer()))
    }, 'image/png')
  })
}
