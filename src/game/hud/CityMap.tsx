'use client'

import { useEffect, useRef, useState } from 'react'
import { useGame } from '../store'
import { active } from '../districts/active'
import { districtInfo } from '../districts/registry'
import { player } from '../people/bodies'
import { look, tapGoal } from '../player/input'
import { findPath } from '../nav'
import { PLACES, KIND_LABEL, type Place } from '../nammuru/places'
import { usePassport } from '../passport'
import { openPanel } from '../nammuru/platform'
import { fontVar } from '../textures'
import { baseMap, EXTENT, KIND_COLOUR, ROAD_LABELS } from '../map/basemap'
import { drawDest, drawPin, drawPlaceName, drawRoadName, drawRoute, drawYou } from '../map/draw'
import { metres, minutesFor, pathLength, useRoute } from '../map/route'

type Pick = { kind: 'place'; place: Place } | { kind: 'point'; x: number; z: number }

/** The walk from where you stand to (x, z), or null when there's no way through. */
function walkTo(x: number, z: number) {
  const pos = player.pos
  if (!pos) return null
  const path = findPath(pos.x, pos.z, x, z)
  if (!path) return null
  path.push([x, z])
  return { path, m: pathLength(path) }
}

/**
 * The whole district as a map: north up, its roads named, every place a pin, you as a blue dot. Tap a pin (or any
 * open ground) for how far it is on foot, then get directions or let your feet take you.
 */
export function CityMap() {
  const district = useGame((s) => s.district)
  const info = districtInfo(district)
  const ref = useRef<HTMLCanvasElement>(null)
  const [pick, setPick] = useState<Pick | null>(null)
  const pickRef = useRef(pick)
  pickRef.current = pick
  const view = useRef({ S: 0, scale: 0 })

  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    const font = fontVar('--font-body')
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 50) return
      last = t
      const def = active.def
      if (!def) return
      const S = c.clientWidth
      if (!S) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (c.width !== Math.round(S * dpr)) c.width = c.height = Math.round(S * dpr)
      const scale = S / (EXTENT * 2)
      view.current = { S, scale }
      const to = (x: number, z: number): [number, number] => [(x + EXTENT) * scale, (z + EXTENT) * scale]
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(baseMap(def), 0, 0, S, S)

      const size = Math.max(9, S / 62)
      const roads = (ROAD_LABELS[def.id] ?? []).map((l) => {
        const [px, py] = to(l.x, l.z)
        return drawRoadName(ctx, l.name, px, py, l.angle ?? (l.alongX ? 0 : -Math.PI / 2), size, font)
      })
      const { path, dest } = useRoute.getState()
      if (dest) drawRoute(ctx, path, to, Math.max(3, S / 150))
      const stamps = usePassport.getState().stamps
      const sel = pickRef.current
      const r = Math.max(5, S / 95)
      const here = PLACES.filter((p) => p.district === def.id && !p.quiet)
      for (const p of here) {
        const [px, py] = to(p.stand[0], p.stand[1])
        drawPin(ctx, px, py, KIND_COLOUR[p.kind] ?? '#555', r, !!stamps[p.id], sel?.kind === 'place' && sel.place.id === p.id)
      }
      // names beside the pins: the one you picked first, then the rest where they fit
      const taken: [number, number, number, number][] = [
        ...roads,
        ...here.map((p): [number, number, number, number] => {
          const [px, py] = to(p.stand[0], p.stand[1])
          return [px - r, py - r, px + r, py + r]
        }),
      ]
      const label = Math.max(9, Math.min(12, S / 56))
      const order = sel?.kind === 'place' ? [sel.place, ...here.filter((p) => p.id !== sel.place.id)] : here
      for (const p of order) {
        const [px, py] = to(p.stand[0], p.stand[1])
        drawPlaceName(ctx, p.name ?? p.label, px, py, r, label, font, taken, S, sel?.kind === 'place' && sel.place.id === p.id)
      }
      if (sel?.kind === 'point') {
        const [px, py] = to(sel.x, sel.z)
        drawDest(ctx, px, py, r * 2.2)
      } else if (dest) {
        const [px, py] = to(dest.x, dest.z)
        drawDest(ctx, px, py, r * 2.2)
      }
      const pos = player.pos
      if (pos) {
        const [px, py] = to(pos.x, pos.z)
        drawYou(ctx, px, py, -look.yaw, r * 1.1)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const { scale } = view.current
    if (!scale) return
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    const x = px / scale - EXTENT
    const z = py / scale - EXTENT
    // the nearest pin within a fingertip, else the ground you tapped
    let best: Place | null = null
    let bestD = 22
    for (const p of PLACES) {
      if (p.district !== active.def.id || p.quiet) continue
      const d = Math.hypot((p.stand[0] + EXTENT) * scale - px, (p.stand[1] + EXTENT) * scale - py)
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
    if (best) setPick({ kind: 'place', place: best })
    else if (Math.abs(x) < EXTENT - 4 && Math.abs(z) < EXTENT - 4) setPick({ kind: 'point', x, z })
    else setPick(null)
  }

  const target = pick ? (pick.kind === 'place' ? { x: pick.place.stand[0], z: pick.place.stand[1], label: pick.place.name ?? pick.place.label } : { x: pick.x, z: pick.z, label: 'DROPPED PIN' }) : null
  const walk = target ? walkTo(target.x, target.z) : null

  const directions = (andWalk: boolean) => {
    if (!target) return
    useRoute.getState().go({ ...target, district: active.def.id })
    if (andWalk) Object.assign(tapGoal, { x: target.x, z: target.z, on: true, path: [], best: Infinity, bestT: performance.now() })
    openPanel(null)
  }

  return (
    <div className="nm-map" onKeyDown={(e) => e.stopPropagation()}>
      <div className="nm-map-card">
        <header className="nm-map-top">
          <div>
            <h2>{info.title}</h2>
            <p className="nm-kn" lang="kn">
              {info.kn} · ನಕ್ಷೆ
            </p>
          </div>
          <span className="nm-map-north" aria-label="North is up">
            ▲ N
          </span>
          <button className="nm-x" onClick={() => openPanel(null)} aria-label="Close the map">
            ✕
          </button>
        </header>
        <canvas ref={ref} className="nm-map-canvas" onPointerUp={onTap} />
        <footer className="nm-map-foot">
          {target ? (
            <>
              <div className="nm-map-what">
                {pick?.kind === 'place' && <span className={`nm-kind nm-kind--${pick.place.kind}`}>{KIND_LABEL[pick.place.kind]}</span>}
                <h3>{target.label}</h3>
                <p>{walk ? `${metres(walk.m)} · ${minutesFor(walk.m)} MIN WALK` : 'NO WAY THROUGH FROM HERE'}</p>
              </div>
              {walk && (
                <div className="nm-map-acts">
                  <button className="btn-primary slant" onClick={() => directions(false)}>
                    <span className="unslant">DIRECTIONS ▸</span>
                  </button>
                  <button className="chip slant" onClick={() => directions(true)}>
                    <span className="unslant chip-name">WALK ME THERE</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="nm-map-hint">Tap a place, or anywhere on the street, for directions.</p>
          )}
        </footer>
        {district === 'palace' && (
          <p className="nm-map-credit">
            Streets from{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              © OpenStreetMap contributors
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
