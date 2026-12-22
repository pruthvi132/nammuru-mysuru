'use client'

import { useEffect, useRef } from 'react'
import { useGame } from '../store'
import { active } from '../districts/active'
import { player } from '../people/bodies'
import { look } from '../player/input'
import { PLACES } from '../nammuru/places'
import { usePassport } from '../passport'
import { useNammuru, openPanel } from '../nammuru/platform'
import { baseMap, EXTENT, KIND_COLOUR } from '../map/basemap'
import { drawDest, drawPin, drawRoute, drawYou } from '../map/draw'
import { useRoute } from '../map/route'

/** Metres across the mini-map. */
const SPAN = 54

/**
 * The corner map: north up, centred on you, the way you're looking as a cone. Places are pins, your route a blue
 * line. Tap it (or press R) for the whole district.
 */
export function MiniMap() {
  const phase = useGame((s) => s.phase)
  const hidden = useGame((s) => s.paused || !!s.travel || s.portalOpen || s.searchOpen || s.profileOpen || s.statusOpen || s.connectOpen || s.invitesOpen || !!s.openId)
  const panel = useNammuru((s) => s.panel)
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (phase !== 'play') return
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 66) return // about 15 a second is plenty for a map
      last = t
      const pos = player.pos
      const def = active.def
      if (!pos || !def) return
      const S = c.clientWidth
      if (!S) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (c.width !== Math.round(S * dpr)) c.width = c.height = Math.round(S * dpr)
      const base = baseMap(def)
      const zoom = S / SPAN
      const to = (x: number, z: number): [number, number] => [S / 2 + (x - pos.x) * zoom, S / 2 + (z - pos.z) * zoom]

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, S, S)
      ctx.save()
      ctx.beginPath()
      ctx.arc(S / 2, S / 2, S / 2 - 1.5, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = '#E4D8C4'
      ctx.fillRect(0, 0, S, S)
      const [ox, oy] = to(-EXTENT, -EXTENT)
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(base, ox, oy, EXTENT * 2 * zoom, EXTENT * 2 * zoom)

      const { path, dest } = useRoute.getState()
      if (dest) drawRoute(ctx, path, to, 3)
      const stamps = usePassport.getState().stamps
      for (const p of PLACES) {
        if (p.district !== def.id || p.quiet) continue
        const [px, py] = to(p.stand[0], p.stand[1])
        if (px < -6 || py < -6 || px > S + 6 || py > S + 6) continue
        drawPin(ctx, px, py, KIND_COLOUR[p.kind] ?? '#555', 3.6, !!stamps[p.id])
      }
      if (dest) {
        const [dx, dy] = to(dest.x, dest.z)
        drawDest(ctx, Math.min(S - 8, Math.max(8, dx)), Math.min(S - 2, Math.max(14, dy)), 9)
      }
      drawYou(ctx, S / 2, S / 2, -look.yaw, 5)
      ctx.restore()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  if (phase !== 'play') return null
  return (
    <button
      className={`minimap${hidden || panel === 'map' ? ' minimap--off' : ''}`}
      onClick={() => openPanel(useNammuru.getState().panel === 'map' ? null : 'map')}
      aria-label="Open the map of this part of Mysuru"
    >
      <canvas ref={ref} />
      <span className="minimap-n" aria-hidden>
        N
      </span>
      <span className="minimap-key keycap" aria-hidden>
        MAP · R
      </span>
    </button>
  )
}
