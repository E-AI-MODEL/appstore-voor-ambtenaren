import { samplePdf } from '@shared/samplePdf'
import { Document, Packer, Paragraph, TextRun } from 'docx'
import JSZip from 'jszip'
import type { InputKind } from './formats'

const docxType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const pptxType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

export async function sampleDocument(kind: InputKind) {
  if (kind === 'pdf') return samplePdf('brief.pdf', ['Dit is een korte brief.'])
  if (kind === 'docx') return docxFile()
  return pptxFile()
}

async function docxFile() {
  const doc = new Document({
    sections: [{ children: [new Paragraph({ children: [new TextRun('Dit is een korte brief.')] })] }],
  })
  const bytes = await Packer.toBlob(doc)
  return new File([bytes], 'brief.docx', { type: docxType })
}

async function pptxFile() {
  const zip = new JSZip()
  zip.file('ppt/slides/slide1.xml', slide('Welkom'))
  zip.file('ppt/slides/slide2.xml', slide('Dit is dia twee.'))
  const bytes = await zip.generateAsync({ type: 'uint8array' })
  return new File([bytes.slice()], 'presentatie.pptx', { type: pptxType })
}

function slide(text: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld>
</p:sld>`
}
