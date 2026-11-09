import { PDFDocument } from 'pdf-lib'
import { samplePdf } from '@shared/samplePdf'
import { markerColor, penColors, widths, type Stroke } from './draw'

export async function exampleDocument() {
  const file = await samplePdf('brief.pdf', ['Gemeentebrief', 'Onderwerp: vergunning'])
  const pdf = await PDFDocument.load(await file.arrayBuffer())
  const baseline = pdf.getPage(0).getHeight() - 72
  const strokes: Stroke[] = [
    {
      page: 0,
      tool: 'marker',
      color: markerColor,
      width: widths.marker[1],
      points: [
        { x: 68, y: baseline + 6 },
        { x: 230, y: baseline + 6 },
      ],
    },
    {
      page: 0,
      tool: 'pen',
      color: penColors[1].value,
      width: widths.pen[1],
      points: [
        { x: 90, y: baseline - 150 },
        { x: 250, y: baseline - 210 },
        { x: 430, y: baseline - 160 },
      ],
    },
  ]
  return { file, strokes }
}
