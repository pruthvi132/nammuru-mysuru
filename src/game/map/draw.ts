// Shared marks for the mini-map and the full map: the route, place pins, and you.

export type ToPx = (x: number, z: number) => [number, number]

const ROUTE = '#2F7FE0'

/** The walk you asked for: a blue line with a white casing, like a maps app. */
export function drawRoute(ctx: CanvasRenderingContext2D, path: [number, number][], to: ToPx, width: number) {
  if (path.length < 2) return
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  path.forEach(([x, z], i) => {
    const [px, py] = to(x, z)
    if (i) ctx.lineTo(px, py)
    else ctx.moveTo(px, py)
  })
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = width + 3
  ctx.stroke()
  ctx.strokeStyle = ROUTE
  ctx.lineWidth = width
  ctx.stroke()
  ctx.restore()
}

/** A place: a dot in its kind's colour, ringed white; stamped ones carry a tick. */
export function drawPin(ctx: CanvasRenderingContext2D, px: number, py: number, colour: string, r: number, stamped: boolean, selected = false) {
  ctx.save()
  if (selected) {
    ctx.fillStyle = 'rgba(47, 127, 224, 0.25)'
    ctx.beginPath()
    ctx.arc(px, py, r * 2.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = colour
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = Math.max(1.2, r * 0.32)
  ctx.beginPath()
  ctx.arc(px, py, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  if (stamped) {
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = Math.max(1.2, r * 0.3)
    ctx.beginPath()
    ctx.moveTo(px - r * 0.45, py)
    ctx.lineTo(px - r * 0.1, py + r * 0.38)
    ctx.lineTo(px + r * 0.5, py - r * 0.35)
    ctx.stroke()
  }
  ctx.restore()
}

/** The destination: a blue teardrop pin standing on its point. */
export function drawDest(ctx: CanvasRenderingContext2D, px: number, py: number, s: number) {
  ctx.save()
  ctx.translate(px, py)
  ctx.fillStyle = ROUTE
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = Math.max(1.5, s * 0.12)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-s * 0.55, -s * 0.75, -s * 0.5, -s * 1.45, 0, -s * 1.45)
  ctx.bezierCurveTo(s * 0.5, -s * 1.45, s * 0.55, -s * 0.75, 0, 0)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(0, -s * 0.98, s * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** You: a dot with a soft cone the way the camera looks (angle clockwise from north). */
export function drawYou(ctx: CanvasRenderingContext2D, px: number, py: number, angle: number, s: number) {
  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(angle)
  const cone = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 3.2)
  cone.addColorStop(0, 'rgba(47, 127, 224, 0.42)')
  cone.addColorStop(1, 'rgba(47, 127, 224, 0)')
  ctx.fillStyle = cone
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, s * 3.2, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = ROUTE
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = Math.max(1.5, s * 0.3)
  ctx.beginPath()
  ctx.arc(0, 0, s, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // a small arrowhead on the dot, pointing ahead
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.moveTo(0, -s * 0.62)
  ctx.lineTo(s * 0.42, s * 0.36)
  ctx.lineTo(0, s * 0.12)
  ctx.lineTo(-s * 0.42, s * 0.36)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** A road's name, lettered on the map, small caps with a light halo so it reads over anything. */
export function drawRoadName(ctx: CanvasRenderingContext2D, text: string, px: number, py: number, angle: number, size: number, font: string): [number, number, number, number] {
  ctx.save()
  ctx.font = `600 ${size}px ${font}`
  const half = ctx.measureText(text).width / 2 + 2
  // the box the turned text covers, for keeping place names off it
  const ex = Math.abs(Math.cos(angle)) * half + Math.abs(Math.sin(angle)) * size * 0.7
  const ey = Math.abs(Math.sin(angle)) * half + Math.abs(Math.cos(angle)) * size * 0.7
  const box: [number, number, number, number] = [px - ex, py - ey, px + ex, py + ey]
  ctx.translate(px, py)
  ctx.rotate(angle)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(253, 251, 246, 0.95)'
  ctx.lineWidth = size * 0.35
  ctx.strokeText(text, 0, 0)
  ctx.fillStyle = '#7A6A55'
  ctx.fillText(text, 0, 0)
  ctx.restore()
  return box
}

type Box = [number, number, number, number]
const hits = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/**
 * A place's name beside its pin, right of it if there's room, else left; skipped when it would sit on a name
 * already drawn (pass the same `taken` list for every label on one map).
 */
export function drawPlaceName(ctx: CanvasRenderingContext2D, text: string, px: number, py: number, r: number, size: number, font: string, taken: Box[], S: number, bold = false) {
  const t = text.length > 24 ? text.slice(0, 23) + '…' : text
  ctx.save()
  ctx.font = `${bold ? 800 : 700} ${size}px ${font}`
  const w = ctx.measureText(t).width
  const h = size * 1.15
  // a pin at the very edge still gets its name inside the map
  py = Math.min(S - h / 2 - 2, Math.max(h / 2 + 2, py))
  const right: Box = [px + r + 3, py - h / 2, px + r + 3 + w, py + h / 2]
  const left: Box = [px - r - 3 - w, py - h / 2, px - r - 3, py + h / 2]
  const fits = (b: Box) => b[0] > 2 && b[2] < S - 2 && !taken.some((x) => hits(x, b))
  const box = fits(right) ? right : fits(left) ? left : bold ? right : null
  if (box) {
    taken.push(box)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.lineWidth = size * 0.38
    ctx.strokeText(t, box[0], py)
    ctx.fillStyle = bold ? '#1D5AA6' : '#4A3B2C'
    ctx.fillText(t, box[0], py)
  }
  ctx.restore()
}
