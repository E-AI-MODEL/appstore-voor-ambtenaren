import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'

export type WatermarkColor = 'red' | 'gray'
export type WatermarkStrength = 'light' | 'normal' | 'strong'
export type WatermarkScope = 'all' | 'page'

export type WatermarkOptions = {
  text: string
  color: WatermarkColor
  strength: WatermarkStrength
  scope: WatermarkScope
  pageIndex: number
}

const colorOf = {
  red: rgb(180 / 255, 35 / 255, 24 / 255),
  gray: rgb(87 / 255, 83 / 255, 78 / 255),
}

const opacityOf = {
  light: 0.18,
  normal: 0.34,
  strong: 0.55,
}

const tilt = 32

export function watermarkLabel(text: string) {
  return text.replace(/\s+/g, ' ').trim()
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
    throw new Error(openError(cause))
  }
}

export async function stampPdf(bytes: Uint8Array, options: WatermarkOptions) {
  const pdf = await PDFDocument.load(bytes.slice())
  await paintWatermark(pdf, options)
  return pdf.save()
}

export async function previewPdf(bytes: Uint8Array, pageIndex: number, options: WatermarkOptions) {
  const src = await PDFDocument.load(bytes.slice())
  const out = await PDFDocument.create()
  const [page] = await out.copyPages(src, [pageIndex])
  out.addPage(page)
  if (watermarkLabel(options.text) && (options.scope === 'all' || options.pageIndex === pageIndex)) {
    await paintWatermark(out, { ...options, scope: 'all', pageIndex: 0 })
  }
  return out.save()
}

async function paintWatermark(pdf: PDFDocument, options: WatermarkOptions) {
  const label = watermarkLabel(options.text)
  if (!label) throw new Error('Vul een tekst in.')
  const font = await pdf.embedFont(StandardFonts.HelveticaBold)
  let widthAtSize1: number
  try {
    widthAtSize1 = font.widthOfTextAtSize(label, 1)
  } catch (cause) {
    throw new Error(characterError(cause))
  }
  const pages = pdf.getPages()
  const page = pages[options.pageIndex]
  if (options.scope === 'page' && !page) throw new Error('Die pagina bestaat niet.')
  const targets = options.scope === 'page' && page ? [page] : pages
  for (const target of targets) paintPage(target, label, widthAtSize1, font, options)
}

function paintPage(page: PDFPage, label: string, widthAtSize1: number, font: PDFFont, options: WatermarkOptions) {
  const box = page.getCropBox()
  if (box.width < 20 || box.height < 20) return
  const shortSide = Math.min(box.width, box.height)
  let size = shortSide / 6
  if (widthAtSize1 * size > shortSide * 0.78) size = (shortSide * 0.78) / widthAtSize1
  size = Math.max(16, size)
  const textWidth = widthAtSize1 * size
  const rotation = quarterTurn(page.getRotation().angle)
  // /Rotate is clockwise on screen. drawText rotates counter-clockwise.
  const angle = tilt + rotation
  const rad = (angle * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const gapX = textWidth + size * 0.65
  const gapY = size * 2.5
  const cols = textWidth < shortSide * 0.62 ? [-1, 0, 1] : [0]
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  for (const row of [-1, 0, 1]) {
    for (const col of cols) {
      const along = col * gapX - textWidth / 2
      const across = row * gapY
      page.drawText(label, {
        x: cx + along * cos - across * sin,
        y: cy + along * sin + across * cos,
        size,
        font,
        color: colorOf[options.color],
        opacity: opacityOf[options.strength],
        rotate: degrees(angle),
      })
    }
  }
}

function quarterTurn(angle: number) {
  return (((Math.round(angle / 90) % 4) + 4) % 4) * 90
}

function characterError(cause: unknown) {
  const message = cause instanceof Error ? cause.message : ''
  const match = /cannot encode "([^"]*)"/.exec(message)
  if (!match) return 'Kon het watermerk niet zetten.'
  return `Dit teken kan niet in het watermerk: ${match[1] || 'dit teken'}.`
}

function openError(cause: unknown) {
  const message = cause instanceof Error ? cause.message.toLowerCase() : ''
  if (message.includes('encrypt')) return 'Een beveiligde PDF gaat niet open.'
  return 'Kon deze PDF niet openen.'
}
