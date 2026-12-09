import type { Place } from './nammuru/places'

// Passport stamps that look pressed in ink: each place gets a shape, an ink by district, its name, the date it was
// stamped and a small mark for what it is, then the ink is roughed up (speckles, a lighter edge where the pressure
// was uneven) so no two look printed. Everything is seeded by the place, so a stamp always comes out the same.

/** Inks by district, the colours real entry stamps come in. */
export const INKS: Record<string, string> = {
  palace: '#A62B24',
  gokulam: '#23704A',
  market: '#55358A',
  manasagangotri: '#1E4C97',
  chamundi: '#6E3A1C',
}
const INK_FALLBACK = '#2E2A4A'

type Shape = 'circle' | 'rect' | 'oval' | 'octagon'
const SHAPES: Shape[] = ['circle', 'rect', 'oval', 'octagon']

/** A small deterministic random stream from a string. */
export function seeded(seed: string) {
  let h = 2166136261
  for (const c of seed) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Fonts = { display: string; body: string }

/** The families next/font gave the page (their names are generated), loaded before anything is drawn. */
export async function stampFonts(): Promise<Fonts> {
  const css = getComputedStyle(document.documentElement)
  const display = css.getPropertyValue('--font-display').trim() || 'sans-serif'
  const body = css.getPropertyValue('--font-body').trim() || 'sans-serif'
  await Promise.all([
    document.fonts.load(`800 italic 40px ${display}`),
    document.fonts.load(`800 40px ${display}`),
    document.fonts.load(`700 40px ${display}`),
    document.fonts.load(`600 30px ${body}`),
  ]).catch(() => {})
  return { display, body }
}

export const stampDate = (ms: number) => {
  const d = new Date(ms)
  const m = d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase().slice(0, 3)
  return `${String(d.getDate()).padStart(2, '0')} ${m} ${d.getFullYear()}`
}

/** How the stamp sits: its tilt, in radians. */
export const stampTilt = (id: string) => (seeded(`${id}:tilt`)() - 0.5) * 0.55

const KIND_WORD: Record<Place['kind'], string> = {
  heritage: 'HERITAGE',
  college: 'CAMPUS',
  food: 'FOOD',
  street: 'STREET',
  nature: 'NATURE',
  stay: 'STAY',
  work: 'WORK',
}

// small marks, in a 24-unit box
const ICONS: Record<Place['kind'], string[]> = {
  heritage: ['M11.4 1.5h1.2v3h-1.2z', 'M12 4.2c3.6.8 5.6 3.4 5.6 6.4H6.4c0-3 2-5.6 5.6-6.4z', 'M7 11.2h10v1.6H7z', 'M4.5 13.6h15v7.4h-15z'],
  food: ['M7 4h10l-1.4 12H8.4z', 'M3.5 16.5h17v1.8a2.2 2.2 0 0 1-2.2 2.2H5.7a2.2 2.2 0 0 1-2.2-2.2z'],
  nature: ['M4.5 20.5C4.5 11 10.5 4.5 20.5 3.5c-.8 10-7 16.5-16 17z'],
  college: ['M12 3.5l10.5 5.2L12 14 1.5 8.7z', 'M5.5 11.5v4.6c3.6 2.6 9.4 2.6 13 0v-4.6L12 14.8z', 'M20.6 9.6h1v6h-1z'],
  street: ['M11 2.5h2v19h-2z', 'M4 5h12.5l3 2.8-3 2.8H4z', 'M20 12.5H7.5l-3 2.8 3 2.8H20z'],
  stay: ['M2.5 11.2 12 3.5l9.5 7.7v9.8h-19z'],
  // a laptop on a desk
  work: ['M5 5h14a1 1 0 0 1 1 1v9H4V6a1 1 0 0 1 1-1z', 'M1.5 16.5h21l-1.6 3H3.1z'],
}
const ICON_CUTS: Partial<Record<Place['kind'], string>> = {
  heritage: 'M6.6 21v-3.4a1.3 1.3 0 0 1 2.6 0V21zM10.7 21v-3.8a1.3 1.3 0 0 1 2.6 0V21zM14.8 21v-3.4a1.3 1.3 0 0 1 2.6 0V21z',
  nature: 'M6.5 18.6 17.8 6.4l.5.5L7 19.1z',
  stay: 'M10 21v-5.5h4V21z',
  work: 'M6 7h12v6H6z',
}

function icon(ctx: CanvasRenderingContext2D, kind: Place['kind'], x: number, y: number, size: number, ink: string) {
  ctx.save()
  ctx.translate(x - size / 2, y - size / 2)
  ctx.scale(size / 24, size / 24)
  ctx.fillStyle = ink
  for (const d of ICONS[kind]) ctx.fill(new Path2D(d))
  const cut = ICON_CUTS[kind]
  if (cut) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fill(new Path2D(cut))
  }
  ctx.restore()
}

/** The biggest size (down to `min`) at which `text` fits in `max` px. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, min: number, font: (s: number) => string) {
  let s = size
  ctx.font = font(s)
  while (ctx.measureText(text).width > max && s > min) {
    s -= 1
    ctx.font = font(s)
  }
  return s
}

/** One or two lines of the name, as big as fits. */
function nameBlock(ctx: CanvasRenderingContext2D, name: string, cx: number, cy: number, maxW: number, size: number, f: Fonts, ink: string) {
  const font = (s: number) => `800 italic ${s}px ${f.display}`
  const one = fit(ctx, name, maxW, size, size * 0.62, font)
  const words = name.split(' ')
  let lines = [name]
  let s = one
  if (ctx.measureText(name).width > maxW && words.length > 1) {
    // two lines, split where they come out most even
    let best = 1
    let bestD = Infinity
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length)
      if (d < bestD) [best, bestD] = [i, d]
    }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')]
    s = Math.min(fit(ctx, lines[0], maxW, size * 0.9, size * 0.5, font), fit(ctx, lines[1], maxW, size * 0.9, size * 0.5, font))
  }
  ctx.font = font(s)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * s * 0.98))
  return s * lines.length
}

/** Text round an arc, centred on `at` (radians, 0 = top), reading clockwise; `inside` flips it for the bottom. */
function arcText(ctx: CanvasRenderingContext2D, text: string, r: number, at: number, size: number, f: Fonts, ink: string, bottom = false) {
  ctx.save()
  ctx.font = `800 ${size}px ${f.display}`
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const spacing = size * 0.12
  const widths = [...text].map((ch) => ctx.measureText(ch).width + spacing)
  const total = widths.reduce((a, b) => a + b, 0) - spacing
  let a = at + ((bottom ? 1 : -1) * total) / 2 / r
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i]
    const mid = a + ((bottom ? -1 : 1) * (w - spacing)) / 2 / r
    ctx.save()
    // a glyph at angle θ (clockwise from the top): turned to face out at the top, upright for the reader at the bottom
    if (bottom) {
      ctx.rotate(mid - Math.PI)
      ctx.translate(0, r)
    } else {
      ctx.rotate(mid)
      ctx.translate(0, -r)
    }
    ctx.fillText([...text][i], 0, 0)
    ctx.restore()
    a += ((bottom ? -1 : 1) * w) / r
  }
  ctx.restore()
}

function octagon(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.closePath()
}

function roundRect(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, r)
}

/** Rough the ink up: speckles where it didn't take, a lighter side, a scuff or two. */
function distress(ctx: CanvasRenderingContext2D, size: number, rand: () => number) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  const n = Math.round((size * size) / 70)
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.35 + rand() * 0.65
    ctx.beginPath()
    ctx.arc(rand() * size, rand() * size, 0.4 + rand() * rand() * size * 0.012, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.18 + rand() * 0.3
    ctx.beginPath()
    ctx.arc(rand() * size, rand() * size, size * (0.02 + rand() * 0.05), 0, Math.PI * 2)
    ctx.fill()
  }
  // uneven pressure: one side lighter
  const a = rand() * Math.PI * 2
  const g = ctx.createLinearGradient(
    size / 2 + Math.cos(a) * size * 0.5,
    size / 2 + Math.sin(a) * size * 0.5,
    size / 2 - Math.cos(a) * size * 0.5,
    size / 2 - Math.sin(a) * size * 0.5,
  )
  g.addColorStop(0, 'rgba(0,0,0,0.55)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.08)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = 1
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  // a scuff across
  ctx.globalAlpha = 0.5
  ctx.lineWidth = size * 0.006
  ctx.beginPath()
  const y = size * (0.2 + rand() * 0.6)
  ctx.moveTo(0, y)
  ctx.quadraticCurveTo(size / 2, y + (rand() - 0.5) * size * 0.2, size, y + (rand() - 0.5) * size * 0.15)
  ctx.stroke()
  ctx.restore()
}

/**
 * Draw a place's stamp onto its own canvas, `size` px square, transparent outside the ink. The caller places it
 * (and tilts it, with stampTilt) on whatever page it's going on.
 */
export function stampCanvas(p: Place, at: number, size: number, f: Fonts): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = Math.round(size)
  const ctx = c.getContext('2d')!
  const rand = seeded(p.id)
  const ink = INKS[p.district] ?? INK_FALLBACK
  const shape = SHAPES[Math.floor(rand() * SHAPES.length)]
  const name = (p.name ?? p.label).toUpperCase()
  const date = stampDate(at)
  const s = size
  ctx.translate(s / 2, s / 2)
  ctx.strokeStyle = ink
  ctx.fillStyle = ink

  if (shape === 'circle') {
    ctx.lineWidth = s * 0.03
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = s * 0.011
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.395, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.255, 0, Math.PI * 2)
    ctx.stroke()
    // the name round the top, the city round the bottom
    const r = s * 0.325
    const room = r * Math.PI * 1.15
    ctx.font = `800 ${s * 0.085}px ${f.display}`
    const nameSize = Math.max(s * 0.05, Math.min(s * 0.085, (s * 0.085 * room) / (ctx.measureText(name).width * 1.12)))
    arcText(ctx, name, r, 0, nameSize, f, ink)
    arcText(ctx, 'NAMMA MYSURU', r, Math.PI, s * 0.062, f, ink, true)
    for (const sx of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(sx * r, 0, s * 0.012, 0, Math.PI * 2)
      ctx.fill()
    }
    icon(ctx, p.kind, 0, -s * 0.07, s * 0.15, ink)
    ctx.font = `800 ${s * 0.06}px ${f.display}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(date, 0, s * 0.085)
  } else if (shape === 'rect') {
    const w = s * 0.92
    const h = s * 0.6
    ctx.lineWidth = s * 0.028
    roundRect(ctx, w, h, s * 0.04)
    ctx.stroke()
    ctx.lineWidth = s * 0.01
    roundRect(ctx, w - s * 0.06, h - s * 0.06, s * 0.025)
    ctx.stroke()
    ctx.font = `800 ${s * 0.055}px ${f.display}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`NAMMA MYSURU · ${KIND_WORD[p.kind]}`, 0, -h * 0.3)
    nameBlock(ctx, name, 0, -h * 0.02, w * 0.8, s * 0.1, f, ink)
    ctx.lineWidth = s * 0.008
    ctx.beginPath()
    ctx.moveTo(-w * 0.36, h * 0.2)
    ctx.lineTo(w * 0.36, h * 0.2)
    ctx.stroke()
    ctx.font = `800 ${s * 0.058}px ${f.display}`
    ctx.fillText(`ARRIVED  ${date}`, 0, h * 0.32)
  } else if (shape === 'oval') {
    ctx.lineWidth = s * 0.028
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.47, s * 0.32, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = s * 0.01
    ctx.beginPath()
    ctx.ellipse(0, 0, s * 0.425, s * 0.275, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = `800 ${s * 0.05}px ${f.display}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('★  MYSURU  ★', 0, -s * 0.19)
    nameBlock(ctx, name, 0, -s * 0.03, s * 0.66, s * 0.095, f, ink)
    ctx.font = `800 ${s * 0.056}px ${f.display}`
    ctx.fillText(date, 0, s * 0.15)
  } else {
    ctx.lineWidth = s * 0.028
    octagon(ctx, s * 0.47)
    ctx.stroke()
    ctx.lineWidth = s * 0.01
    octagon(ctx, s * 0.415)
    ctx.stroke()
    icon(ctx, p.kind, 0, -s * 0.24, s * 0.12, ink)
    ctx.font = `800 ${s * 0.052}px ${f.display}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`${KIND_WORD[p.kind]} · MYSURU`, 0, -s * 0.13)
    nameBlock(ctx, name, 0, s * 0.02, s * 0.66, s * 0.09, f, ink)
    ctx.font = `800 ${s * 0.06}px ${f.display}`
    ctx.fillText(date, 0, s * 0.2)
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  distress(ctx, s, rand)
  return c
}

/**
 * A word stamp for a passport page: a framed box (OPEN TO WORK) or bare letters (SPECIMEN), roughed up like the
 * place stamps. `w` × `h` px.
 */
export function wordStampCanvas(text: string, ink: string, w: number, h: number, f: Fonts, framed = true): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.round(w)
  c.height = Math.round(h)
  const ctx = c.getContext('2d')!
  ctx.translate(w / 2, h / 2)
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  if (framed) {
    ctx.lineWidth = h * 0.07
    roundRect(ctx, w * 0.94, h * 0.84, h * 0.1)
    ctx.stroke()
    ctx.lineWidth = h * 0.025
    roundRect(ctx, w * 0.94 - h * 0.17, h * 0.84 - h * 0.17, h * 0.06)
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const size = fit(ctx, text, w * (framed ? 0.78 : 0.96), h * (framed ? 0.42 : 0.8), 8, (s) => `800 ${s}px ${f.display}`)
  ctx.font = `800 ${size}px ${f.display}`
  ctx.fillText(text, 0, h * 0.03)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  distress(ctx, Math.max(w, h), seeded(text))
  return c
}

const words = new Map<string, Promise<string>>()
/** A word stamp as an image (cached). */
export function wordStampURL(text: string, ink: string, framed = true, w = 360, h = 120): Promise<string> {
  const key = `${text}:${ink}:${framed}:${w}x${h}`
  let u = words.get(key)
  if (!u) {
    u = stampFonts().then((f) => wordStampCanvas(text, ink, w, h, f, framed).toDataURL('image/png'))
    words.set(key, u)
  }
  return u
}

const urls = new Map<string, Promise<string>>()
/** A stamp as an image for the page (cached per place and date). */
export function stampURL(p: Place, at: number, size = 300): Promise<string> {
  const key = `${p.id}:${at}:${size}`
  let u = urls.get(key)
  if (!u) {
    u = stampFonts().then((f) => stampCanvas(p, at, size, f).toDataURL('image/png'))
    urls.set(key, u)
  }
  return u
}
