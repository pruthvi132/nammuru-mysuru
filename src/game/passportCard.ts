import { SITE_URL } from '@/lib/site'
import { STAMPABLE, type Stamps } from './passport'
import { seeded, stampCanvas, stampFonts, stampTilt } from './stampArt'

// The passport as a picture to share: story-sized (1080 × 1920), drawn in the browser. A passport page lies on a
// dark table, with the stamps you've collected pressed into it in their inks, newest on top.

const W = 1080
const H = 1920
const INK = '#22171F'
const CREAM = '#FFF6E5'
const TAN = '#C99263'
const BROWN = '#8A5530'
const PAPER = '#EFE4CC'
const PAGE_INK = '#4A3A2E'
/** Stamps shown on the page; the rest are counted in a line at the foot. */
const MAX_SHOWN = 16

// the site icon's palace, in its own 64-unit box
const PALACE = ['M31 6h2v7h-2z', 'M32 12 C41 14 46 21 46 29 H18 C18 21 23 14 32 12 Z', 'M20 30h24v4H20z', 'M13 36h38v19H13z']
const DOORS = 'M18 55 V45 A4 4 0 0 1 26 45 V55 Z M28 55 V44 A4 4 0 0 1 36 44 V55 Z M38 55 V45 A4 4 0 0 1 46 45 V55 Z'

function palace(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string, doors: string | null) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 44, size / 44)
  ctx.translate(-10, -4)
  ctx.fillStyle = fill
  for (const d of PALACE) ctx.fill(new Path2D(d))
  if (doors) {
    ctx.fillStyle = doors
    ctx.fill(new Path2D(DOORS))
  }
  ctx.restore()
}

/** Rows × columns for n stamps, filling the page without making them tiny. */
function gridFor(n: number): [number, number] {
  if (n <= 1) return [1, 1]
  if (n <= 2) return [2, 1]
  if (n <= 4) return [2, 2]
  if (n <= 6) return [3, 2]
  if (n <= 9) return [3, 3]
  if (n <= 12) return [4, 3]
  return [4, 4]
}

export async function makePassportCard(stamps: Stamps, name: string | null): Promise<Blob> {
  const f = await stampFonts()
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  // the table
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, H * 0.55, 100, W / 2, H * 0.55, H * 0.75)
  glow.addColorStop(0, 'rgba(138, 85, 48, 0.22)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // what this is
  const got = STAMPABLE.filter((p) => stamps[p.id]).length
  palace(ctx, 80, 84, 48, TAN, INK)
  ctx.fillStyle = TAN
  ctx.font = `800 italic 40px ${f.display}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('NAMMA MYSURU', 144, 126)
  ctx.fillStyle = CREAM
  ctx.font = `800 italic 104px ${f.display}`
  ctx.fillText('MY MYSURU', 76, 252)
  ctx.fillText('PASSPORT', 76, 350)
  ctx.textAlign = 'right'
  ctx.fillStyle = TAN
  ctx.font = `800 italic 170px ${f.display}`
  ctx.fillText(String(got), W - 80, 300)
  ctx.fillStyle = CREAM
  ctx.font = `800 30px ${f.display}`
  ctx.fillText(`OF ${STAMPABLE.length} PLACES`, W - 80, 346)
  ctx.textAlign = 'left'

  // the page, a little askew on the table
  const px = 80
  const py = 410
  const pw = W - 160
  const ph = 1300
  ctx.save()
  ctx.translate(px + pw / 2, py + ph / 2)
  ctx.rotate(-0.018)
  ctx.translate(-pw / 2, -ph / 2)
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, pw, ph)
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, pw, ph)
  ctx.clip()
  // security print: fine rings from two corners, and a faint palace in the middle
  ctx.lineWidth = 1
  for (const [cx, cy, col, step] of [
    [pw * 0.15, ph * 0.1, 'rgba(30, 76, 151, 0.07)', 9],
    [pw * 0.9, ph * 0.85, 'rgba(166, 43, 36, 0.06)', 11],
  ] as const) {
    ctx.strokeStyle = col
    for (let r = step; r < ph * 1.2; r += step) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 0.06
  palace(ctx, pw / 2 - 210, ph / 2 - 250, 420, PAGE_INK, null)
  ctx.globalAlpha = 1
  // the fold, where the page meets the spine
  const fold = ctx.createLinearGradient(0, 0, 46, 0)
  fold.addColorStop(0, 'rgba(74, 58, 46, 0.32)')
  fold.addColorStop(1, 'rgba(74, 58, 46, 0)')
  ctx.fillStyle = fold
  ctx.fillRect(0, 0, 46, ph)
  // the page's own print
  ctx.fillStyle = PAGE_INK
  ctx.font = `800 26px ${f.display}`
  ctx.fillText('ENTRIES', 64, 64)
  ctx.globalAlpha = 0.7
  ctx.font = `700 22px ${f.display}`
  ctx.fillText(`HOLDER · ${(name?.split(' ')[0] ?? 'A VISITOR').toUpperCase()}`, 64, 96)
  ctx.textAlign = 'right'
  ctx.fillText('NAMMA MYSURU PASSPORT', pw - 50, 64)
  ctx.font = `800 26px ${f.display}`
  ctx.fillText(String(Math.max(1, Math.ceil(got / MAX_SHOWN))).padStart(2, '0'), pw - 50, ph - 40)
  ctx.textAlign = 'left'
  ctx.globalAlpha = 1
  ctx.strokeStyle = 'rgba(74, 58, 46, 0.3)'
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(64, 120)
  ctx.lineTo(pw - 50, 120)
  ctx.stroke()
  ctx.setLineDash([])

  // the stamps: the newest MAX_SHOWN, in the order they were got, each pressed somewhere in its own cell
  const got_ = STAMPABLE.filter((p) => stamps[p.id]).sort((a, b) => stamps[a.id] - stamps[b.id])
  const shown = got_.slice(-MAX_SHOWN)
  const top = 150
  const bottom = got_.length > MAX_SHOWN ? 90 : 60
  if (!shown.length) {
    ctx.fillStyle = PAGE_INK
    ctx.globalAlpha = 0.6
    ctx.textAlign = 'center'
    ctx.font = `800 italic 52px ${f.display}`
    ctx.fillText('NO STAMPS YET', pw / 2, ph / 2 - 10)
    ctx.font = `600 30px ${f.body}`
    ctx.fillText('Walk Mysuru to collect them', pw / 2, ph / 2 + 40)
    ctx.textAlign = 'left'
    ctx.globalAlpha = 1
  } else {
    const [rows, cols] = gridFor(shown.length)
    const cw = (pw - 90) / cols
    const ch = (ph - top - bottom) / rows
    // one stamp alone stays stamp-sized; a full page packs them so they just touch, like a well-used passport
    const size = shown.length === 1 ? 600 : Math.min(cw, ch) * (shown.length > 9 ? 1.16 : 1.04)
    shown.forEach((p, i) => {
      const rand = seeded(`${p.id}:card`)
      const col = i % cols
      const row = Math.floor(i / cols)
      const cx = 45 + cw * (col + 0.5) + (rand() - 0.5) * cw * 0.16
      const cy = top + ch * (row + 0.5) + (rand() - 0.5) * ch * 0.16
      const art = stampCanvas(p, stamps[p.id], Math.round(size), f)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(stampTilt(p.id))
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.92
      ctx.drawImage(art, -size / 2, -size / 2, size, size)
      ctx.restore()
    })
    if (got_.length > MAX_SHOWN) {
      ctx.fillStyle = PAGE_INK
      ctx.globalAlpha = 0.75
      ctx.textAlign = 'center'
      ctx.font = `800 26px ${f.display}`
      ctx.fillText(`+ ${got_.length - MAX_SHOWN} MORE STAMPS IN MY PASSPORT`, pw / 2, ph - 40)
      ctx.textAlign = 'left'
      ctx.globalAlpha = 1
    }
  }
  ctx.restore()
  ctx.restore()

  // the way in
  const by = 1772
  ctx.fillStyle = BROWN
  ctx.beginPath()
  ctx.moveTo(80 + 10, by)
  ctx.lineTo(W - 80 + 10, by)
  ctx.lineTo(W - 80, by + 86)
  ctx.lineTo(80, by + 86)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = CREAM
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 italic 40px ${f.display}`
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
