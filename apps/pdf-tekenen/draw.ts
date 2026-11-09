import { BlendMode, LineCapStyle, PDFDocument, rgb, type PDFPage } from 'pdf-lib'

export type Point = { x: number; y: number }

export type Stroke = {
  page: number
  tool: 'pen' | 'marker'
  color: string
  width: number
  points: Point[]
}

export const penColors = [
  { name: 'Zwart', value: '#1c1917' },
  { name: 'Rood', value: '#b42318' },
  { name: 'Blauw', value: '#154273' },
] as const

export const markerColor = '#ffe14a'

export const widths = {
  pen: [1.5, 2.6, 4.5],
  marker: [12, 20, 30],
  eraser: [8, 14, 22],
} as const

export async function burnStrokes(bytes: Uint8Array, strokes: Stroke[]) {
  const pdf = await PDFDocument.load(bytes.slice())
  const pages = pdf.getPages()
  for (const stroke of strokes) {
    const page = pages[stroke.page]
    if (!page || stroke.points.length === 0) continue
    drawStroke(page, stroke)
  }
  return pdf.save()
}

export function paintStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  project: (point: Point) => Point,
  scale: number,
) {
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue
    const points = stroke.points.map(project)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = stroke.color
    ctx.fillStyle = stroke.color
    ctx.lineWidth = Math.max(1, stroke.width * scale)
    if (stroke.tool === 'marker') ctx.globalCompositeOperation = 'multiply'
    ctx.beginPath()
    if (points.length === 1) {
      ctx.arc(points[0].x, points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.moveTo(points[0].x, points[0].y)
      for (const point of points.slice(1)) ctx.lineTo(point.x, point.y)
      ctx.stroke()
    }
    ctx.restore()
  }
}

export function hitsStroke(stroke: Stroke, point: Point, radius: number) {
  const reach = radius + stroke.width / 2
  if (stroke.points.length === 1) return distance(stroke.points[0], point) <= reach
  for (let index = 1; index < stroke.points.length; index += 1) {
    if (distanceToSegment(point, stroke.points[index - 1], stroke.points[index]) <= reach) return true
  }
  return false
}

function drawStroke(page: PDFPage, stroke: Stroke) {
  const color = pdfColor(stroke.color)
  const blendMode = stroke.tool === 'marker' ? BlendMode.Multiply : BlendMode.Normal
  if (stroke.points.length === 1) {
    const point = stroke.points[0]
    page.drawCircle({ x: point.x, y: point.y, size: stroke.width / 2, color, opacity: 1, blendMode })
    return
  }
  for (let index = 1; index < stroke.points.length; index += 1) {
    page.drawLine({
      start: stroke.points[index - 1],
      end: stroke.points[index],
      thickness: stroke.width,
      color,
      opacity: 1,
      blendMode,
      lineCap: LineCapStyle.Round,
    })
  }
}

function pdfColor(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16)
  return rgb(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255)
}

function distance(left: Point, right: Point) {
  return Math.hypot(left.x - right.x, left.y - right.y)
}

function distanceToSegment(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = dx * dx + dy * dy
  if (length === 0) return distance(point, start)
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length))
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy))
}
