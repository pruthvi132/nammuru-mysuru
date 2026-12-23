import * as THREE from 'three'
import { fileUrl } from '@/lib/hosting'
import { C } from '@/lib/palette'

// Painted canvas textures. Flat color fields with soft, hand-made variation —
// never photo textures (design.md §5).

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function toTex(c: HTMLCanvasElement, repeat = true) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

const base = new Map<string, THREE.CanvasTexture>()
function once(key: string, make: () => THREE.CanvasTexture) {
  let t = base.get(key)
  if (!t) {
    t = make()
    base.set(key, t)
  }
  return t
}

/** Clone a shared base texture with its own repeat. */
export function repeated(t: THREE.Texture, rx: number, ry: number) {
  const c = t.clone()
  c.repeat.set(rx, ry)
  c.needsUpdate = true
  return c
}

function shade(hex: string, amt: number) {
  const c = new THREE.Color(hex)
  c.offsetHSL(0, 0, amt)
  return `#${c.getHexString()}`
}

function blotches(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, n: number, alpha: number, size: number) {
  const r = rng(seed)
  for (let i = 0; i < n; i++) {
    const x = r() * w
    const y = r() * h
    const rad = size * (0.4 + r())
    const light = r() > 0.5
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const col = light ? '255,250,235' : '20,18,30'
    g.addColorStop(0, `rgba(${col},${alpha})`)
    g.addColorStop(1, `rgba(${col},0)`)
    ctx.fillStyle = g
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      ctx.save()
      ctx.translate(ox, oy)
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
      ctx.restore()
    }
  }
}

/**
 * Asphalt — one tile covers 10m. One painted surface with only a hint of wear: a few large, faint
 * patches, as many darker as lighter, in the asphalt's own tones (not white and black, which made
 * cloudy blotches). No scribbled cracks; the road's detail is the placed tar patches (Ground.tsx).
 * The material adds a slow world-space variation on top, so the 10m repeat never shows.
 */
export function asphaltTex() {
  return once('asphalt', () => {
    const [c, ctx] = canvas(512, 512)
    ctx.fillStyle = C.ASPHALT
    ctx.fillRect(0, 0, 512, 512)
    const r = rng(3)
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')
    const lighter = rgb(shade(C.ASPHALT, 0.05))
    const darker = rgb(shade(C.ASPHALT, -0.05))
    for (let i = 0; i < 26; i++) {
      const x = r() * 512
      const y = r() * 512
      const rad = 70 + r() * 90
      const col = i % 2 ? lighter : darker
      for (const ox of [-512, 0, 512])
        for (const oy of [-512, 0, 512]) {
          const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad)
          g.addColorStop(0, `rgba(${col},0.35)`)
          g.addColorStop(1, `rgba(${col},0)`)
          ctx.fillStyle = g
          ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2)
        }
    }
    return toTex(c)
  })
}

/** Sidewalk pavers — one tile covers 1m (2 rows, running bond). */
export function paverTex() {
  return once('paver', () => {
    const S = 256
    const [c, ctx] = canvas(S, S)
    const r = rng(21)
    ctx.fillStyle = shade(C.PAVER, -0.08)
    ctx.fillRect(0, 0, S, S)
    const rows = 2
    const cols = 2
    const rh = S / rows
    const cw = S / cols
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? cw / 2 : 0
      for (let x = -1; x < cols + 1; x++) {
        ctx.fillStyle = shade(C.PAVER, (r() - 0.5) * 0.05)
        ctx.fillRect(x * cw + off + 3, y * rh + 3, cw - 6, rh - 6)
        ctx.fillStyle = 'rgba(255,255,255,0.08)'
        ctx.fillRect(x * cw + off + 3, y * rh + 3, cw - 6, 4)
      }
    }
    blotches(ctx, S, S, 22, 30, 0.05, 50)
    return toTex(c)
  })
}

/** Park lawn — one tile covers 4m. */
export function grassTex() {
  return once('grass', () => {
    const [c, ctx] = canvas(256, 256)
    ctx.fillStyle = C.GRASS
    ctx.fillRect(0, 0, 256, 256)
    blotches(ctx, 256, 256, 31, 90, 0.09, 40)
    return toTex(c)
  })
}

/** Mangalore clay tiles — one tile covers 2m. */
export function roofTileTex() {
  return once('roof', () => {
    const S = 256
    const [c, ctx] = canvas(S, S)
    const r = rng(41)
    const rows = 8
    const rh = S / rows
    const tw = S / 6
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? tw / 2 : 0
      for (let x = -1; x < 7; x++) {
        ctx.fillStyle = shade(C.ROOF_TILE, (r() - 0.5) * 0.07)
        ctx.fillRect(x * tw + off, y * rh, tw - 2, rh)
        ctx.fillStyle = 'rgba(255,230,200,0.12)'
        ctx.fillRect(x * tw + off, y * rh, tw - 2, 4)
      }
      ctx.fillStyle = 'rgba(60,20,10,0.35)'
      ctx.fillRect(0, y * rh + rh - 6, S, 6)
    }
    return toTex(c)
  })
}

/** Two-color canvas awning stripes — one tile covers 1m. */
export function stripeTex(a: string, b: string) {
  return once(`stripe|${a}|${b}`, () => {
    const [c, ctx] = canvas(256, 64)
    ctx.fillStyle = a
    ctx.fillRect(0, 0, 128, 64)
    ctx.fillStyle = b
    ctx.fillRect(128, 0, 128, 64)
    const g = ctx.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, 'rgba(255,255,255,0.06)')
    g.addColorStop(1, 'rgba(0,0,0,0.1)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 64)
    return toTex(c)
  })
}

/** Rolling shop shutter — horizontal corrugation. */
export function shutterTex() {
  return once('shutter', () => {
    const [c, ctx] = canvas(64, 64)
    for (let i = 0; i < 8; i++) {
      const g = ctx.createLinearGradient(0, i * 8, 0, i * 8 + 8)
      g.addColorStop(0, '#B4BCC4')
      g.addColorStop(0.5, '#98A2AC')
      g.addColorStop(1, '#7D8791')
      ctx.fillStyle = g
      ctx.fillRect(0, i * 8, 64, 8)
    }
    return toTex(c)
  })
}

/**
 * The face of a distant block, painted: one tile is 4 bays × 2 floors (12 m × 6.4 m). Window frames and grilles,
 * curtains, chajjas with their shadow, the odd balcony and AC unit, slim floor bands and rain streaks running down
 * from them. `glow` is the same tile after dark: about half the rooms lit, warm bulbs or white tubes, the rest black.
 */
export function farFacade(wall: string) {
  const make = () => {
    const S = 40 // px per metre
    const W = 12 * S
    const H = 6.4 * S
    const [c, g] = canvas(W, H)
    const [gc, gg] = canvas(W, H)
    const r = rng(parseInt(wall.slice(1), 16) % 9973)
    const trim = shade(wall, 0.12)
    g.fillStyle = wall
    g.fillRect(0, 0, W, H)
    gg.fillStyle = '#000'
    gg.fillRect(0, 0, W, H)
    // a soft unevenness in the paint
    blotches(g, W, H, 5, 18, 0.05, 60)
    const CURT = ['#8E2A3A', '#E2B547', '#9EC3D9', '#C8643C', '#F3EDE1', '#2E8B4E']
    for (let f = 0; f < 2; f++) {
      const top = f * 3.2 * S // canvas y grows down: floor 0 is the upper one
      for (let b = 0; b < 4; b++) {
        const cx = (b + 0.5) * 3 * S
        const balcony = r() < 0.22
        const ww = (balcony ? 1.0 : 1.3) * S
        const wh = (balcony ? 2.2 : 1.5) * S
        const wy = top + (balcony ? 0.95 : 0.75) * S
        const wx = cx - ww / 2
        // frame, glass with a sky reflection, curtain, grille
        g.fillStyle = trim
        g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8)
        const glass = g.createLinearGradient(wx, wy, wx + ww, wy + wh)
        glass.addColorStop(0, '#3E5770')
        glass.addColorStop(0.45, '#2A3A4A')
        glass.addColorStop(1, '#1E2832')
        g.fillStyle = glass
        g.fillRect(wx, wy, ww, wh)
        const curtain = r() < 0.6 ? CURT[Math.floor(r() * CURT.length)] : null
        if (curtain) {
          g.fillStyle = curtain
          g.globalAlpha = 0.85
          g.fillRect(wx + (r() < 0.5 ? 0 : ww * 0.55), wy, ww * 0.45, wh)
          g.globalAlpha = 1
        }
        g.fillStyle = trim
        g.fillRect(cx - 1.5, wy, 3, wh)
        if (!balcony && r() < 0.5) {
          g.fillStyle = 'rgba(30,32,38,0.85)'
          for (let k = 1; k < 6; k++) g.fillRect(wx + (k * ww) / 6 - 1, wy, 2, wh)
        }
        // lit or dark at night
        const lit = r()
        if (lit < 0.55) {
          gg.fillStyle = lit < 0.38 ? '#FFC27A' : '#E4EEF0'
          gg.fillRect(wx, wy, ww, wh)
          if (curtain) {
            gg.fillStyle = curtain
            gg.globalAlpha = 0.7
            gg.fillRect(wx + (r() < 0.5 ? 0 : ww * 0.55), wy, ww * 0.45, wh)
            gg.globalAlpha = 1
          }
        }
        // the chajja over it, and its shadow
        const sy = wy - 10
        const sh = g.createLinearGradient(0, sy + 6, 0, sy + 26)
        sh.addColorStop(0, 'rgba(20,15,10,0.35)')
        sh.addColorStop(1, 'rgba(20,15,10,0)')
        g.fillStyle = sh
        g.fillRect(wx - 14, sy + 6, ww + 28, 20)
        g.fillStyle = trim
        g.fillRect(wx - 14, sy, ww + 28, 6)
        // rain streaks from the chajja corners
        for (const ex of [wx - 12, wx + ww + 10]) {
          if (r() < 0.6) {
            const st = g.createLinearGradient(0, sy, 0, sy + 50 + r() * 40)
            st.addColorStop(0, 'rgba(40,40,36,0.28)')
            st.addColorStop(1, 'rgba(40,40,36,0)')
            g.fillStyle = st
            g.fillRect(ex, sy + 6, 3, 90)
          }
        }
        if (balcony) {
          // slab, low wall and rail
          g.fillStyle = trim
          g.fillRect(cx - 1.4 * S, wy + wh - 0.55 * S, 2.8 * S, 0.55 * S)
          g.fillStyle = 'rgba(0,0,0,0.25)'
          g.fillRect(cx - 1.4 * S, wy + wh, 2.8 * S, 5)
          g.fillStyle = '#3A3D46'
          g.fillRect(cx - 1.4 * S, wy + wh - 0.95 * S, 2.8 * S, 3)
          for (let k = 0; k <= 10; k++) g.fillRect(cx - 1.4 * S + (k * 2.8 * S) / 10, wy + wh - 0.95 * S, 2, 0.4 * S)
        } else if (r() < 0.25) {
          // an AC unit beside the window
          g.fillStyle = '#E4DFD6'
          g.fillRect(wx + ww + 14, wy + wh - 26, 34, 24)
          g.fillStyle = '#9A958C'
          g.fillRect(wx + ww + 18, wy + wh - 22, 18, 16)
        }
      }
      // the floor band at the foot of this floor, with its shadow and the streaks below it
      const by = top + 3.2 * S - 6
      g.fillStyle = trim
      g.fillRect(0, by, W, 6)
      g.fillStyle = 'rgba(20,15,10,0.2)'
      g.fillRect(0, by + 6, W, 3)
    }
    return [toTex(c), toTex(gc)] as const
  }
  const key = `farv2|${wall}`
  let pair = farPairs.get(key)
  if (!pair) farPairs.set(key, (pair = make()))
  return { map: pair[0], glow: pair[1] }
}
const farPairs = new Map<string, readonly [THREE.CanvasTexture, THREE.CanvasTexture]>()

// ---------------------------------------------------------------------------
// Signboards (Kannada + English, hand-painted)
// ---------------------------------------------------------------------------

/**
 * A place's own logo on its signboard (an image from public/logos). A crest or monogram (mark) stands beside the
 * lettering; a wordmark takes the name's place. plate puts a light panel behind it where the board's colour would
 * swallow it.
 */
export type SignLogo = { src: string; aspect: number; mark?: boolean; plate?: string }
export type SignSpec = { title: string; kn?: string; sub?: string; bg: string; fg: string; logo?: SignLogo }

export function fontVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'sans-serif'
}

let fontPromise: Promise<void> | null = null
let fontsReady = false

/** Suspends until the sign fonts are loaded, so canvas text never falls back. */
export function useFontsReady() {
  if (fontsReady) return
  fontPromise ??= Promise.all([
    document.fonts.load(`italic 800 64px ${fontVar('--font-display')}`, 'ABC'),
    document.fonts.load(`600 64px ${fontVar('--font-body')}`, 'ABC'),
    document.fonts.load(`700 64px ${fontVar('--font-kannada')}`, 'ನಮ್ಮ'),
  ]).then(
    () => {
      fontsReady = true
    },
    () => {
      fontsReady = true
    },
  )
  throw fontPromise
}

export function signTexture(spec: SignSpec, w: number, h: number) {
  let H = 320
  let W = Math.round((H * w) / h)
  if (W > 2048) {
    W = 2048
    H = Math.round((2048 * h) / w)
  }
  const [c, ctx] = canvas(W, H)
  const display = fontVar('--font-display')
  const body = fontVar('--font-body')
  const kn = fontVar('--font-kannada')

  ctx.fillStyle = spec.bg
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(255,255,255,0.10)')
  g.addColorStop(1, 'rgba(0,0,0,0.14)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  const bw = Math.round(H * 0.04)
  ctx.strokeStyle = spec.fg
  ctx.globalAlpha = 0.85
  ctx.lineWidth = bw * 0.6
  ctx.strokeRect(bw * 1.3, bw * 1.3, W - bw * 2.6, H - bw * 2.6)
  ctx.globalAlpha = 1

  type Line = { text: string; font: (s: number) => string; size: number; logo?: boolean }
  const logo = spec.logo
  const lines: Line[] = []
  if (spec.kn) lines.push({ text: spec.kn, font: (s) => `700 ${s}px ${kn}`, size: 0.25 })
  // a squarish wordmark needs more height than a long one to read
  const word = !!logo && !logo.mark
  const grow = word && logo.aspect < 2.5 ? 1.35 : 1
  lines.push({ text: spec.title, font: (s) => `italic 800 ${s}px ${display}`, size: (spec.kn || spec.sub ? 0.36 : 0.56) * grow, logo: word })
  if (spec.sub) lines.push({ text: spec.sub, font: (s) => `600 ${s}px ${body}`, size: 0.13 })
  const gap = 0.05
  const total = lines.reduce((a, l) => a + l.size, 0) + gap * (lines.length - 1)
  let y = ((1 - total) / 2) * H

  // a crest stands at the left; the lettering centres in what's left
  let left = 0
  let mark: [number, number, number, number] | null = null
  if (logo?.mark) {
    const bh = H * 0.62
    const bw = bh * Math.min(Math.max(logo.aspect, 0.7), 2.1)
    mark = [H * 0.16, (H - bh) / 2, bw, bh]
    left = mark[0] + bw + H * 0.08
  }
  const cx = (left + W) / 2
  let slot: [number, number, number] | null = null // a wordmark's place: centre y, height, max width

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const maxW = (W - left) * 0.86
  for (const l of lines) {
    if (l.logo) {
      slot = [y + (l.size * H) / 2, l.size * H * 1.18, maxW]
      y += (l.size + gap) * H
      continue
    }
    let size = l.size * H
    ctx.font = l.font(size)
    const m = ctx.measureText(l.text).width
    if (m > maxW) {
      size *= maxW / m
      ctx.font = l.font(size)
    }
    const cy = y + (l.size * H) / 2
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillText(l.text, cx + size * 0.03, cy + size * 0.05)
    ctx.fillStyle = spec.fg
    ctx.fillText(l.text, cx, cy)
    y += (l.size + gap) * H
  }

  // painted speckle
  const r = rng(spec.title.length * 131 + W)
  for (let i = 0; i < (W * H) / 900; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
    ctx.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3)
  }
  const tex = toTex(c, false)
  if (logo) {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      let x: number, top: number, dw: number, dh: number
      if (mark) {
        const [bx, by, bw, bh] = mark
        dh = Math.min(bh, bw / logo.aspect)
        dw = dh * logo.aspect
        x = bx + (bw - dw) / 2
        top = by + (bh - dh) / 2
      } else {
        const [sy, sh, sw] = slot!
        dh = Math.min(sh, sw / logo.aspect)
        dw = dh * logo.aspect
        x = cx - dw / 2
        top = sy - dh / 2
      }
      if (logo.plate) {
        const p = dh * 0.12
        ctx.fillStyle = logo.plate
        ctx.beginPath()
        ctx.roundRect(x - p, top - p, dw + p * 2, dh + p * 2, p * 1.2)
        ctx.fill()
      }
      ctx.drawImage(img, x, top, dw, dh)
      tex.needsUpdate = true
    }
    img.src = fileUrl(logo.src)
  }
  return tex
}

/**
 * A board carrying a business's own logo (an image from public/): the plate is drawn at once and the logo lands on
 * it when the image arrives. An icon without a wordmark gets the name lettered beside it.
 */
export function logoTexture(logo: { src: string; aspect: number; plate: string; ink?: string }, name: string, w: number, h: number) {
  let H = 384
  let W = Math.round((H * w) / h)
  if (W > 2048) {
    W = 2048
    H = Math.round((2048 * h) / w)
  }
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = logo.plate
  ctx.fillRect(0, 0, W, H)
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(255,255,255,0.06)')
  g.addColorStop(1, 'rgba(0,0,0,0.08)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const tex = toTex(c, false)
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    const pad = H * 0.13
    const boxW = W - pad * 2
    const boxH = H - pad * 2
    if (logo.ink) {
      // icon on the left, the name beside it
      const ih = boxH
      const iw = ih * logo.aspect
      ctx.drawImage(img, pad, pad, iw, ih)
      const display = fontVar('--font-display')
      const room = boxW - iw - pad * 0.6
      let size = H * 0.34
      ctx.font = `italic 800 ${size}px ${display}`
      const m = ctx.measureText(name.toUpperCase()).width
      if (m > room) {
        size *= room / m
        ctx.font = `italic 800 ${size}px ${display}`
      }
      ctx.fillStyle = logo.ink
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(name.toUpperCase(), pad + iw + pad * 0.6, H / 2)
    } else {
      const k = Math.min(boxW / logo.aspect, boxH)
      const dw = k * logo.aspect
      ctx.drawImage(img, (W - dw) / 2, (H - k) / 2, dw, k)
    }
    tex.needsUpdate = true
  }
  img.src = fileUrl(logo.src)
  return tex
}

/** A house's door number, on a little blue enamel plate (cached: the same number is the same texture). */
const doorPlates = new Map<string, THREE.CanvasTexture>()
export function doorNoTexture(text: string) {
  const hit = doorPlates.get(text)
  if (hit) return hit
  const [c, ctx] = canvas(176, 104)
  ctx.fillStyle = '#F4EFE4'
  ctx.beginPath()
  ctx.roundRect(0, 0, 176, 104, 14)
  ctx.fill()
  ctx.fillStyle = '#1F4E8C'
  ctx.beginPath()
  ctx.roundRect(7, 7, 162, 90, 10)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(13, 13, 150, 78, 7)
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = 54
  ctx.font = `700 ${size}px ${fontVar('--font-body')}`
  while (ctx.measureText(text).width > 136 && size > 24) ctx.font = `700 ${(size -= 2)}px ${fontVar('--font-body')}`
  ctx.fillText(text, 88, 55)
  const t = toTex(c, false)
  doorPlates.set(text, t)
  return t
}

// ---------------------------------------------------------------------------
// Ground decals (alpha-tested)
// ---------------------------------------------------------------------------

function decalTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Chalk kolam drawn at a doorstep each morning — dots, petals and loops. */
export function rangoliTex(seed: number) {
  return once(`rangoli|${seed}`, () => {
    const S = 512
    const [c, ctx] = canvas(S, S)
    const r = rng(seed)
    const cx = S / 2
    const accent = [C.FLAME, C.KERB_YELLOW, C.WALL_PINK, C.AUTO_GREEN][Math.floor(r() * 4)]
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // coloured fill petals
    const petals = 8
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2
      ctx.save()
      ctx.translate(cx, cx)
      ctx.rotate(a)
      ctx.fillStyle = i % 2 ? accent : C.KERB_YELLOW
      ctx.beginPath()
      ctx.ellipse(0, -120, 34, 70, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(cx, cx, 60, 0, Math.PI * 2)
    ctx.fill()
    // white chalk outlines
    ctx.strokeStyle = '#F7F1E4'
    ctx.lineWidth = 9
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2
      ctx.save()
      ctx.translate(cx, cx)
      ctx.rotate(a)
      ctx.beginPath()
      ctx.ellipse(0, -120, 34, 70, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    for (const rad of [60, 200, 232]) {
      ctx.beginPath()
      ctx.arc(cx, cx, rad, 0, Math.PI * 2)
      ctx.stroke()
    }
    // dot ring
    ctx.fillStyle = '#F7F1E4'
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * 216, cx + Math.sin(a) * 216, 7, 0, Math.PI * 2)
      ctx.fill()
    }
    // chalky breakup
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.5})`
      ctx.fillRect(r() * S, r() * S, 2 + r() * 4, 2 + r() * 4)
    }
    return decalTex(c)
  })
}

/** Fallen gulmohar petals under the tree. */
export function petalsTex() {
  return once('petals', () => {
    const S = 512
    const [c, ctx] = canvas(S, S)
    const r = rng(404)
    for (let i = 0; i < 520; i++) {
      const a = r() * Math.PI * 2
      const d = Math.pow(r(), 0.7) * S * 0.47
      const x = S / 2 + Math.cos(a) * d
      const y = S / 2 + Math.sin(a) * d
      ctx.fillStyle = r() > 0.25 ? C.FLAME : C.KERB_YELLOW
      ctx.beginPath()
      ctx.ellipse(x, y, 4 + r() * 4, 2.5 + r() * 2, r() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
    return decalTex(c)
  })
}

/** Dust and tyre grime collecting along the kerb. */
export function grimeTex() {
  return once('grime', () => {
    const [c, ctx] = canvas(256, 64)
    const g = ctx.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, 'rgba(120,104,82,0.55)')
    g.addColorStop(0.35, 'rgba(110,96,78,0.28)')
    g.addColorStop(1, 'rgba(110,96,78,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 64)
    const r = rng(17)
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(0,0,0,${r() * 0.5})`
      ctx.beginPath()
      ctx.arc(r() * 256, r() * 64, 2 + r() * 10, 0, Math.PI * 2)
      ctx.fill()
    }
    const t = decalTex(c)
    t.wrapS = THREE.RepeatWrapping
    return t
  })
}
