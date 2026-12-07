import { SITE_URL } from '@/lib/site'
import { DISTRICTS } from './districts/registry'
import { STAMPABLE, type Stamps } from './passport'

// The passport as a picture to share: story-sized (1080 × 1920), drawn on a canvas in the browser.
// Every place in the guide is a circle; the ones you've been to are stamped with their name.

const W = 1080
const H = 1920
const INK = '#22171F'
const INK_2 = '#33232E'
const CREAM = '#FFF6E5'
const TAN = '#C99263'
const BROWN = '#8A5530'

// the site icon's palace, in its own 64-unit box
const PALACE = [
  'M31 6h2v7h-2z',
  'M32 12 C41 14 46 21 46 29 H18 C18 21 23 14 32 12 Z',
  'M20 30h24v4H20z',
  'M13 36h38v19H13z',
]
const DOORS = 'M18 55 V45 A4 4 0 0 1 26 45 V55 Z M28 55 V44 A4 4 0 0 1 36 44 V55 Z M38 55 V45 A4 4 0 0 1 46 45 V55 Z'

/** The font families next/font gave the page (their names are generated). */
function family(v: string, fallback: string) {
  const f = getComputedStyle(document.documentElement).getPropertyValue(v).trim()
  return f || fallback
}

/** Break a label into at most three lines that fit `max` px. */
function lines(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(/\s+/)
  const out: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (ctx.measureText(next).width <= max || !cur) cur = next
    else {
      out.push(cur)
      cur = w
    }
  }
  if (cur) out.push(cur)
  return out.slice(0, 3)
}

function tiltOf(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0
  return ((((h % 15) + 15) % 15) - 7) * (Math.PI / 180)
}

export async function makePassportCard(stamps: Stamps, name: string | null): Promise<Blob> {
  const display = family('--font-display', 'sans-serif')
  const body = family('--font-body', 'sans-serif')
  const kannada = family('--font-kannada', 'sans-serif')
  await Promise.all([
    document.fonts.load(`800 italic 100px ${display}`),
    document.fonts.load(`700 40px ${display}`),
    document.fonts.load(`600 30px ${body}`),
    document.fonts.load(`700 40px ${kannada}`, 'ಮೈಸೂರು'),
  ]).catch(() => {})

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, H)
  // a passport-page frame
  ctx.strokeStyle = 'rgba(201, 146, 99, 0.35)'
  ctx.lineWidth = 3
  ctx.strokeRect(40, 40, W - 80, H - 80)

  // the mark and the name
  ctx.save()
  ctx.translate(86, 92)
  ctx.scale(1.25, 1.25)
  ctx.translate(-10, -4)
  ctx.fillStyle = TAN
  for (const d of PALACE) ctx.fill(new Path2D(d))
  ctx.fillStyle = INK
  ctx.fill(new Path2D(DOORS))
  ctx.restore()
  ctx.fillStyle = TAN
  ctx.font = `800 italic 40px ${display}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('NAMMA MYSURU', 160, 148)

  // title, Kannada, holder
  ctx.fillStyle = CREAM
  ctx.font = `800 italic 128px ${display}`
  ctx.fillText('MYSURU', 80, 330)
  ctx.fillText('PASSPORT', 80, 450)
  ctx.fillStyle = TAN
  ctx.font = `700 44px ${kannada}`
  ctx.fillText('ಮೈಸೂರು ಪಾಸ್‌ಪೋರ್ಟ್', 84, 520)
  ctx.fillStyle = 'rgba(255, 246, 229, 0.7)'
  ctx.font = `700 34px ${display}`
  ctx.fillText(`HOLDER · ${(name?.split(' ')[0] ?? 'A VISITOR').toUpperCase()}`, 84, 580)

  // the count, top right
  const got = STAMPABLE.filter((p) => stamps[p.id]).length
  ctx.textAlign = 'right'
  ctx.fillStyle = TAN
  ctx.font = `800 italic 230px ${display}`
  ctx.fillText(String(got), W - 84, 450)
  ctx.fillStyle = CREAM
  ctx.font = `700 34px ${display}`
  ctx.fillText(`OF ${STAMPABLE.length} PLACES`, W - 84, 510)
  ctx.textAlign = 'left'

  // every place, in guide order by district: stamped, or a faint empty circle
  const order = DISTRICTS.filter((d) => d.built).flatMap((d) => STAMPABLE.filter((p) => p.district === d.id))
  const COLS = 8
  const cell = (W - 140) / COLS
  const r = cell * 0.42
  const top = 660
  order.forEach((p, i) => {
    const cx = 70 + cell * (i % COLS) + cell / 2
    const cy = top + cell * Math.floor(i / COLS) + cell / 2
    ctx.save()
    ctx.translate(cx, cy)
    if (stamps[p.id]) {
      ctx.rotate(tiltOf(p.id))
      ctx.fillStyle = INK_2
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = TAN
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(0, 0, r - 7, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = CREAM
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      let size = 16
      ctx.font = `800 ${size}px ${display}`
      let ls = lines(ctx, p.label, r * 1.6)
      while (ls.some((l) => ctx.measureText(l).width > r * 1.7) && size > 11) {
        size -= 1
        ctx.font = `800 ${size}px ${display}`
        ls = lines(ctx, p.label, r * 1.6)
      }
      ls.forEach((l, k) => ctx.fillText(l, 0, (k - (ls.length - 1) / 2) * (size + 2)))
    } else {
      ctx.setLineDash([6, 8])
      ctx.strokeStyle = 'rgba(201, 146, 99, 0.28)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  })

  // the way in
  const rows = Math.ceil(order.length / COLS)
  const by = Math.min(H - 150, top + rows * cell + 34)
  ctx.fillStyle = BROWN
  ctx.beginPath()
  ctx.moveTo(84 + 10, by)
  ctx.lineTo(W - 84 + 10, by)
  ctx.lineTo(W - 84, by + 86)
  ctx.lineTo(84, by + 86)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = CREAM
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 italic 40px ${display}`
  ctx.fillText(`COLLECT YOURS · ${new URL(SITE_URL).host.replace(/^www\./, '').toUpperCase()}`, W / 2, by + 45)

  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed'

/**
 * Share the card through the phone's share sheet (WhatsApp, Instagram…), or save it where sharing files isn't
 * possible. Nothing is awaited before share(): iPhones only allow it straight after the tap.
 */
export async function sharePassportCard(card: Blob, got: number): Promise<ShareResult> {
  const file = new File([card], 'mysuru-passport.png', { type: 'image/png' })
  const text = `I’ve stamped ${got} of ${STAMPABLE.length} places in Namma Mysuru. Collect yours: ${SITE_URL}`
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text })
      return 'shared'
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
  }
  try {
    const url = URL.createObjectURL(card)
    const a = document.createElement('a')
    a.href = url
    a.download = 'mysuru-passport.png'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    return 'saved'
  } catch {
    return 'failed'
  }
}
