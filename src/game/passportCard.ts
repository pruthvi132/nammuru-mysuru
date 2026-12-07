import { SITE_URL } from '@/lib/site'
import { STAMPABLE, type Stamps } from './passport'
import { seeded, stampCanvas, stampDate, stampFonts, stampTilt, wordStampCanvas, type Fonts } from './stampArt'
import { mrz, passportNo, splitName } from './passportId'
import { getCharacter } from './characters/roster'
import { placeLabel } from './districts/registry'

// The passport as a picture to share: story-sized (1080 × 1920), drawn in the browser.
// A resident's card is the passport lying open on a dark table: the photo page above, the stamped page below.
// Without a profile, it's the stamped page on its own.

const W = 1080
const H = 1920
const INK = '#22171F'
const CREAM = '#FFF6E5'
const TAN = '#C99263'
const BROWN = '#8A5530'
const PAPER = '#EFE4CC'
const PAGE_INK = '#4A3A2E'
const LABEL = '#7A6A5A'
const TEXT = '#2B211B'

/** Who the passport belongs to, for the photo page. */
export type CardHolder = {
  id: string
  name: string
  role: string
  company?: string
  location: string
  college?: string
  character: string
  openToWork?: boolean
  since?: number
  /** Their character's passport photo (a data URL), if it could be taken. */
  photo?: string | null
}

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
function gridFor(n: number, max: number): [number, number] {
  if (n <= 1) return [1, 1]
  if (n <= 2) return [2, 1]
  if (n <= 4) return [2, 2]
  if (max <= 9 || n <= 6) return n <= 6 ? [3, 2] : [3, 3]
  if (n <= 9) return [3, 3]
  if (n <= 12) return [4, 3]
  return [4, 4]
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())

/** A sheet of passport paper at (0, 0): the shadow it casts on the table, the security print, the fold. */
function paper(ctx: CanvasRenderingContext2D, pw: number, ph: number, watermark: boolean) {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.roundRect(0, 0, pw, ph, 14)
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(0, 0, pw, ph, 14)
  ctx.clip()
  ctx.lineWidth = 1
  for (const [cx, cy, col, step] of [
    [pw * 0.15, ph * 0.1, 'rgba(30, 76, 151, 0.07)', 9],
    [pw * 0.9, ph * 0.85, 'rgba(166, 43, 36, 0.06)', 11],
  ] as const) {
    ctx.strokeStyle = col
    for (let r = step; r < Math.max(pw, ph) * 1.3; r += step) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  if (watermark) {
    ctx.globalAlpha = 0.06
    const size = Math.min(pw, ph) * 0.55
    palace(ctx, pw / 2 - size / 2, ph / 2 - size * 0.6, size, PAGE_INK, null)
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

/** The stamped page: your stamps in the order you got them (the newest `max`), each pressed somewhere in its cell. */
function stampsPage(ctx: CanvasRenderingContext2D, pw: number, ph: number, stamps: Stamps, holder: string, page: string, max: number, f: Fonts) {
  paper(ctx, pw, ph, true)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(0, 0, pw, ph, 14)
  ctx.clip()
  const fold = ctx.createLinearGradient(0, 0, 46, 0)
  fold.addColorStop(0, 'rgba(74, 58, 46, 0.32)')
  fold.addColorStop(1, 'rgba(74, 58, 46, 0)')
  ctx.fillStyle = fold
  ctx.fillRect(0, 0, 46, ph)
  ctx.fillStyle = PAGE_INK
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 26px ${f.display}`
  ctx.fillText('ENTRIES', 64, 60)
  ctx.globalAlpha = 0.7
  ctx.font = `700 22px ${f.display}`
  ctx.fillText(`HOLDER · ${holder}`, 64, 90)
  ctx.textAlign = 'right'
  ctx.fillText('NAMMA MYSURU PASSPORT', pw - 50, 60)
  ctx.font = `800 26px ${f.display}`
  ctx.fillText(page, pw - 50, ph - 34)
  ctx.textAlign = 'left'
  ctx.globalAlpha = 1
  ctx.strokeStyle = 'rgba(74, 58, 46, 0.3)'
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(64, 112)
  ctx.lineTo(pw - 50, 112)
  ctx.stroke()
  ctx.setLineDash([])

  const got = STAMPABLE.filter((p) => stamps[p.id]).sort((a, b) => stamps[a.id] - stamps[b.id])
  const shown = got.slice(-max)
  const top = 136
  const bottom = got.length > max ? 84 : 54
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
    const [rows, cols] = gridFor(shown.length, max)
    const cw = (pw - 90) / cols
    const ch = (ph - top - bottom) / rows
    // one stamp alone stays stamp-sized; a full page packs them so they just touch, like a well-used passport
    const size = shown.length === 1 ? Math.min(560, ch * 0.95) : Math.min(cw, ch) * (shown.length > 9 ? 1.16 : 1.04)
    shown.forEach((p, i) => {
      const rand = seeded(`${p.id}:card`)
      const cx = 45 + cw * ((i % cols) + 0.5) + (rand() - 0.5) * cw * 0.16
      const cy = top + ch * (Math.floor(i / cols) + 0.5) + (rand() - 0.5) * ch * 0.16
      const art = stampCanvas(p, stamps[p.id], Math.round(size), f)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(stampTilt(p.id))
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.92
      ctx.drawImage(art, -size / 2, -size / 2, size, size)
      ctx.restore()
    })
    if (got.length > max) {
      ctx.fillStyle = PAGE_INK
      ctx.globalAlpha = 0.75
      ctx.textAlign = 'center'
      ctx.font = `800 26px ${f.display}`
      ctx.fillText(`+ ${got.length - max} MORE STAMPS IN MY PASSPORT`, pw / 2, ph - 34)
      ctx.textAlign = 'left'
      ctx.globalAlpha = 1
    }
  }
  ctx.restore()
}

/** Fit text into `max` px, shrinking from `size`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, max: number, size: number, font: (s: number) => string, min = 12) {
  let s = size
  ctx.font = font(s)
  while (ctx.measureText(text).width > max && s > min) {
    s -= 1
    ctx.font = font(s)
  }
  return s
}

/** The photo page: portrait, names as a passport writes them, signature, details and the machine-readable lines. */
function photoPage(ctx: CanvasRenderingContext2D, pw: number, ph: number, h: CardHolder, photo: HTMLImageElement | null, stamped: number | null, kannada: string, f: Fonts) {
  paper(ctx, pw, ph, false)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(0, 0, pw, ph, 14)
  ctx.clip()
  const look = getCharacter(h.character)
  const pad = 44

  // header
  palace(ctx, pad, 30, 40, BROWN, PAPER)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = PAGE_INK
  ctx.font = `800 30px ${f.display}`
  ctx.fillText('NAMMA MYSURU', pad + 56, 58)
  ctx.fillStyle = BROWN
  ctx.font = `700 22px ${kannada}`
  ctx.fillText('ಪಾಸ್‌ಪೋರ್ಟ್', pad + 56, 88)
  ctx.textAlign = 'right'
  ctx.fillStyle = PAGE_INK
  ctx.font = `800 30px ${f.display}`
  ctx.fillText('PASSPORT', pw - pad, 58)
  ctx.fillStyle = BROWN
  ctx.font = `800 22px ${f.display}`
  ctx.fillText(`No. ${passportNo(h.id)}`, pw - pad, 88)
  ctx.textAlign = 'left'
  ctx.strokeStyle = 'rgba(74, 58, 46, 0.35)'
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(pad, 110)
  ctx.lineTo(pw - pad, 110)
  ctx.stroke()
  ctx.setLineDash([])

  // the photo
  const px = pad
  const py = 134
  const pwid = 220
  const phei = 276
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(px, py, pwid, phei, 6)
  ctx.clip()
  ctx.fillStyle = '#D9E1E6'
  ctx.fillRect(px, py, pwid, phei)
  if (photo) {
    ctx.filter = 'sepia(0.12) saturate(0.92) contrast(0.96)'
    const k = Math.max(pwid / photo.width, phei / photo.height)
    const dw = photo.width * k
    const dh = photo.height * k
    ctx.drawImage(photo, px + (pwid - dw) / 2, py + (phei - dh) / 2, dw, dh)
    ctx.filter = 'none'
  } else {
    ctx.fillStyle = look.accent
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.arc(px + pwid / 2, py + phei * 0.38, pwid * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(px + pwid / 2, py + phei, pwid * 0.46, phei * 0.32, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.restore()
  ctx.strokeStyle = 'rgba(74, 58, 46, 0.3)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(px, py, pwid, phei, 6)
  ctx.stroke()

  // names and signature
  const nx = px + pwid + 34
  const nw = pw - nx - pad
  const { surname, given } = splitName(h.name)
  ctx.fillStyle = LABEL
  ctx.font = `800 17px ${f.display}`
  ctx.fillText('SURNAME', nx, py + 20)
  ctx.fillStyle = TEXT
  fitFont(ctx, surname, nw, 60, (s) => `800 italic ${s}px ${f.display}`)
  ctx.fillText(surname, nx, py + 76)
  let y = py + 76
  if (given) {
    ctx.fillStyle = LABEL
    ctx.font = `800 17px ${f.display}`
    ctx.fillText('GIVEN NAMES', nx, y + 40)
    ctx.fillStyle = TEXT
    fitFont(ctx, given, nw, 46, (s) => `800 italic ${s}px ${f.display}`)
    ctx.fillText(given, nx, y + 86)
    y += 86
  }
  ctx.save()
  ctx.translate(nx, py + phei - 34)
  ctx.rotate(-0.07)
  ctx.fillStyle = '#1E4C97'
  fitFont(ctx, titleCase(h.name), nw * 0.95, 40, (s) => `italic 600 ${s}px ${f.body}`)
  ctx.fillText(titleCase(h.name), 4, 0)
  ctx.restore()
  ctx.strokeStyle = 'rgba(74, 58, 46, 0.45)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(nx, py + phei - 18)
  ctx.lineTo(nx + nw, py + phei - 18)
  ctx.stroke()
  ctx.fillStyle = LABEL
  ctx.font = `800 15px ${f.display}`
  ctx.fillText('HOLDER’S SIGNATURE', nx, py + phei + 2)

  // details, two columns
  const fy = py + phei + 44
  const colW = (pw - pad * 2 - 30) / 2
  const fields: [string, string, boolean][] = [
    ['ROLE', [h.role, h.company].filter(Boolean).join(' · ') || '—', true],
    ['HOME DISTRICT', placeLabel(h.location), false],
    ['STUDIED AT', h.college || '—', false],
    ['RESIDENT SINCE', h.since ? stampDate(h.since) : '—', false],
    stamped === null ? ['PLAYS AS', titleCase(look.name), false] : ['STAMPS', `${stamped} of ${STAMPABLE.length} places`, false],
  ]
  let col = 0
  let row = fy
  for (const [k, v, wide] of fields) {
    const x = wide ? pad : pad + col * (colW + 30)
    ctx.fillStyle = LABEL
    ctx.font = `800 17px ${f.display}`
    ctx.fillText(k, x, row)
    ctx.fillStyle = TEXT
    fitFont(ctx, v, wide ? pw - pad * 2 : colW, 30, (s) => `600 ${s}px ${f.body}`)
    ctx.fillText(v, x, row + 36)
    if (wide) row += 70
    else if (col === 1) {
      col = 0
      row += 70
    } else col = 1
  }

  // the machine-readable lines, across the foot of the page
  const [l1, l2] = mrz(h.id, h.name, h.since)
  const mh = 104
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)'
  ctx.fillRect(0, ph - mh, pw, mh)
  ctx.fillStyle = TEXT
  const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
  let ms = 40
  ctx.font = `500 ${ms}px ${mono}`
  while (ctx.measureText(l1).width > pw - pad * 2 && ms > 10) {
    ms -= 1
    ctx.font = `500 ${ms}px ${mono}`
  }
  ctx.fillText(l1, pad, ph - mh + 42)
  ctx.fillText(l2, pad, ph - mh + 84)

  // OPEN TO WORK, pressed beside the name
  if (h.openToWork) {
    const st = wordStampCanvas('OPEN TO WORK', '#23704A', 330, 110, f)
    ctx.save()
    ctx.translate(pw - pad - 150, py + 150)
    ctx.rotate(-0.19)
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.88
    ctx.drawImage(st, -165, -55)
    ctx.restore()
  }
  ctx.restore()
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image()
    im.onload = () => res(im)
    im.onerror = () => res(null)
    im.src = src
  })
}

export async function makePassportCard(stamps: Stamps, holder: CardHolder | null): Promise<Blob> {
  const f = await stampFonts()
  const kannada = getComputedStyle(document.documentElement).getPropertyValue('--font-kannada').trim() || 'sans-serif'
  await document.fonts.load(`700 22px ${kannada}`, 'ಪಾಸ್‌ಪೋರ್ಟ್').catch(() => {})
  const photo = holder?.photo ? await loadImage(holder.photo) : null

  const { c, ctx } = table()
  const got = STAMPABLE.filter((p) => stamps[p.id]).length
  const holderName = (holder?.name.split(' ')[0] ?? 'A VISITOR').toUpperCase()
  ctx.textBaseline = 'alphabetic'

  if (holder) {
    // the open passport: a slim title, the photo page, the stamped page
    palace(ctx, 80, 58, 40, TAN, INK)
    ctx.fillStyle = TAN
    ctx.font = `800 italic 38px ${f.display}`
    ctx.fillText('NAMMA MYSURU · MY PASSPORT', 136, 92)
    ctx.textAlign = 'right'
    ctx.fillStyle = CREAM
    ctx.font = `800 30px ${f.display}`
    ctx.fillText(`${got} / ${STAMPABLE.length} STAMPS`, W - 80, 92)
    ctx.textAlign = 'left'

    ctx.save()
    ctx.translate(W / 2, 140 + 390)
    ctx.rotate(0.012)
    ctx.translate(-460, -390)
    photoPage(ctx, 920, 780, holder, photo, got, kannada, f)
    ctx.restore()

    ctx.save()
    ctx.translate(W / 2, 960 + 380)
    ctx.rotate(-0.016)
    ctx.translate(-460, -380)
    stampsPage(ctx, 920, 760, stamps, holderName, '02', 9, f)
    ctx.restore()
  } else {
    // just the stamped page, with the title above it
    palace(ctx, 80, 84, 48, TAN, INK)
    ctx.fillStyle = TAN
    ctx.font = `800 italic 40px ${f.display}`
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

    ctx.save()
    ctx.translate(80 + 460, 410 + 650)
    ctx.rotate(-0.018)
    ctx.translate(-460, -650)
    stampsPage(ctx, 920, 1300, stamps, holderName, '01', 16, f)
    ctx.restore()
  }

  cta(ctx, 'COLLECT YOURS', f)
  return await jpeg(c)
}

/** The dark table the passport lies on. */
function table() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, H * 0.55, 100, W / 2, H * 0.55, H * 0.75)
  glow.addColorStop(0, 'rgba(138, 85, 48, 0.22)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
  return { c, ctx }
}

/** The way in, along the foot of the card. */
function cta(ctx: CanvasRenderingContext2D, ask: string, f: Fonts) {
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
  ctx.fillText(`${ask} · ${new URL(SITE_URL).host.replace(/^www\./, '').toUpperCase()}`, W / 2, by + 45)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

const jpeg = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/jpeg', 0.9))

/** The district on its own ("Gokulam"), for the line that tells people where to find you. */
const districtOf = (location: string) => placeLabel(location).replace(/,\s*Mysuru$/i, '')

/**
 * Your profile as a picture to share: the passport's photo page on its own, lying on the open cover, under a line
 * that tells people where to find you in the city.
 */
export async function makeProfileCard(holder: CardHolder): Promise<Blob> {
  const f = await stampFonts()
  const kannada = getComputedStyle(document.documentElement).getPropertyValue('--font-kannada').trim() || 'sans-serif'
  await document.fonts.load(`700 22px ${kannada}`, 'ಪಾಸ್‌ಪೋರ್ಟ್').catch(() => {})
  const photo = holder.photo ? await loadImage(holder.photo) : null
  const { c, ctx } = table()
  const first = holder.name.trim().split(/\s+/)[0]

  palace(ctx, 80, 84, 48, TAN, INK)
  ctx.fillStyle = TAN
  ctx.font = `800 italic 40px ${f.display}`
  ctx.fillText('NAMMA MYSURU', 144, 126)
  ctx.fillStyle = CREAM
  ctx.font = `800 italic 128px ${f.display}`
  ctx.fillText('FIND ME IN', 76, 460)
  ctx.fillText('MYSURU', 76, 582)
  ctx.fillStyle = 'rgba(255, 246, 229, 0.78)'
  const line = `I’m in ${districtOf(holder.location)}. Search “${first}” in the city and walk over.`
  fitFont(ctx, line, W - 160, 38, (s) => `600 ${s}px ${f.body}`)
  ctx.fillText(line, 80, 658)

  // the photo page, on the inside of the cover
  const pw = 920
  const ph = 780
  const k = 1.06
  ctx.save()
  ctx.translate(W / 2, 730 + (ph * k) / 2)
  ctx.rotate(-0.014)
  ctx.scale(k, k)
  ctx.translate(-pw / 2, -ph / 2)
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 14
  ctx.fillStyle = '#4A2B1C'
  ctx.beginPath()
  ctx.roundRect(-16, -16, pw + 32, ph + 32, 22)
  ctx.fill()
  ctx.restore()
  photoPage(ctx, pw, ph, holder, photo, null, kannada, f)
  ctx.restore()

  cta(ctx, 'COME SAY HI', f)
  return await jpeg(c)
}

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed'

export function sharePassportCard(card: Blob, got: number): Promise<ShareResult> {
  const text = `I’ve stamped ${got} of ${STAMPABLE.length} places in Namma Mysuru. Collect yours: ${SITE_URL}`
  return shareCard(card, 'mysuru-passport.jpg', text)
}

export function shareProfileCard(card: Blob, holder: Pick<CardHolder, 'name' | 'location'>): Promise<ShareResult> {
  const first = holder.name.trim().split(/\s+/)[0]
  const text = `I live in Namma Mysuru now. Find me in ${districtOf(holder.location)}: search “${first}” and walk over. ${SITE_URL}`
  return shareCard(card, 'mysuru-profile.jpg', text)
}

/**
 * Share the card through the phone's share sheet (WhatsApp, Instagram…), or save it where sharing files isn't
 * possible. Nothing is awaited before share(): iPhones only allow it straight after the tap.
 */
async function shareCard(card: Blob, name: string, text: string): Promise<ShareResult> {
  const file = new File([card], name, { type: 'image/jpeg' })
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
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    return 'saved'
  } catch {
    return 'failed'
  }
}
