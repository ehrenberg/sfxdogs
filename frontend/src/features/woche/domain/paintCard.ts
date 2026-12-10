import type { DrawOp } from './weekCard'

export interface Painter {
  fillStyle: string | CanvasGradient | CanvasPattern
  strokeStyle: string | CanvasGradient | CanvasPattern
  lineWidth: number
  lineCap: CanvasLineCap
  lineJoin: CanvasLineJoin
  font: string
  textAlign: CanvasTextAlign
  beginPath: () => void
  roundRect: (x: number, y: number, width: number, height: number, radius: number) => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  arc: (x: number, y: number, radius: number, start: number, end: number) => void
  fill: () => void
  stroke: () => void
  fillText: (text: string, x: number, y: number) => void
  measureText: (text: string) => { width: number }
}

export function measureWith(painter: Painter): (text: string, font: string) => number {
  return (text, font) => {
    painter.font = font
    return painter.measureText(text).width
  }
}

export function paintCard(painter: Painter, ops: readonly DrawOp[]): void {
  for (const op of ops) {
    if (op.kind === 'rect') {
      painter.fillStyle = op.color
      painter.beginPath()
      painter.roundRect(op.x, op.y, op.width, op.height, op.radius)
      painter.fill()
    } else if (op.kind === 'text') {
      painter.fillStyle = op.color
      painter.font = op.font
      painter.textAlign = op.align
      painter.fillText(op.text, op.x, op.y)
    } else if (op.kind === 'path') {
      painter.strokeStyle = op.color
      painter.lineWidth = op.width
      painter.lineCap = 'round'
      painter.lineJoin = 'round'
      painter.beginPath()
      op.points.forEach(([x, y], index) => {
        if (index === 0) {
          painter.moveTo(x, y)
        } else {
          painter.lineTo(x, y)
        }
      })
      painter.stroke()
    } else {
      painter.fillStyle = op.fill
      painter.beginPath()
      painter.arc(op.x, op.y, op.radius, 0, Math.PI * 2)
      painter.fill()
      if (op.stroke !== null) {
        painter.strokeStyle = op.stroke
        painter.lineWidth = 6
        painter.stroke()
      }
    }
  }
}
