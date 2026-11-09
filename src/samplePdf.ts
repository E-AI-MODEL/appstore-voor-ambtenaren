import { PDFDocument, StandardFonts } from 'pdf-lib'

export async function samplePdf(name: string, lines: readonly string[]) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  for (const line of lines) {
    const page = pdf.addPage()
    page.drawText(line, { x: 72, y: page.getHeight() - 72, size: 18, font })
  }
  const bytes = await pdf.save()
  return new File([Uint8Array.from(bytes)], name, { type: 'application/pdf' })
}
