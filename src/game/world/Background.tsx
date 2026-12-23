'use client'

import { C } from '@/lib/palette'
import { rbox } from '../geometry'
import { farFacadeMat, mat } from '../materials'
import { farFacade, rng } from '../textures'
import { RainTree } from './Trees'
import { Palace } from './mysuru/Palace'
import { FAR_STREETS, PALACE_COMPOUND } from '../districts/palace/osm'
import { inPoly, STREETS } from '../districts/palace/streets'
import { ChamundiHill, StPhilomenas } from './mysuru/Skyline'

// Midground → background depth layers (design.md §6.3). Simplified forms that
// dissolve into the horizon haze.

let SEED = 77
let palaceView = true
let lakeView = false
let plain: number | null = null

type Far = [x: number, z: number, w: number, d: number, h: number, wall: string, rot?: number]

const WALLS = [C.WALL_MINT, C.WALL_BUTTER, C.HERITAGE_CREAM, C.SANDSTONE, C.WALL_SALMON, C.WALL_WHITE, C.WALL_POWDER]

/** Distant blocks lining the roads beyond the playable area. */
function farBlocks(): Far[] {
  const r = rng(SEED)
  const out: Far[] = []
  const pick = () => WALLS[Math.floor(r() * WALLS.length)]
  for (const s of [1, -1]) {
    for (let a = 52; a < 118; a += 13) {
      for (const side of [1, -1]) {
        // Mysuru is low-rise: two to three storeys
        const h = 6.4 + Math.floor(r() * 2) * 3.2
        out.push([s * a, side * (14 + r() * 2), 11, 11, h, pick()])
        out.push([side * (14 + r() * 2), s * a + (s < 0 ? -12 : 0), 11, 11, h, pick()])
      }
    }
    for (let a = 26; a < 50; a += 12) {
      out.push([s * a + s * 8, -s * 34, 11, 11, 9.6, pick()])
      out.push([s * 34, s * a + s * 20, 11, 11, 6.4 + Math.floor(r() * 2) * 3.2, pick()])
    }
  }
  // from Chamundi Hill: only the plain in front of the hill
  if (plain !== null) return out.filter(([, z]) => z > plain!)
  // keep the lake clear
  if (lakeView) return out.filter(([, z]) => z > -6)
  return palaceView ? palaceBlocks() : out
}

/** Every street segment around the Palace Quarter (the walked ones and the ones beyond): [ax, az, bx, bz, hw]. */
function palaceSegments(): [number, number, number, number, number][] {
  const segs: [number, number, number, number, number][] = []
  for (const s of STREETS) for (let i = 1; i < s.pts.length; i++) segs.push([...s.pts[i - 1], ...s.pts[i], s.hw])
  for (const [hw, , ...c] of FAR_STREETS) for (let i = 2; i + 1 < c.length; i += 2) segs.push([c[i - 2], c[i - 1], c[i], c[i + 1], hw])
  return segs
}

function clearOfStreets(segs: [number, number, number, number, number][], x: number, z: number, r: number) {
  for (const [ax, az, bx, bz, hw] of segs) {
    const vx = bx - ax
    const vz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)))
    if (Math.hypot(x - ax - vx * t, z - az - vz * t) < hw + r) return false
  }
  return true
}

/** The real streets beyond the walkable quarter, lined with two- and three-storey blocks facing them. */
function palaceBlocks(): Far[] {
  const r = rng(SEED)
  const pick = () => WALLS[Math.floor(r() * WALLS.length)]
  const segs = palaceSegments()
  const out: Far[] = []
  for (const [ax, az, bx, bz, hw] of segs) {
    const l = Math.hypot(bx - ax, bz - az)
    if (l < 8) continue
    const ux = (bx - ax) / l
    const uz = (bz - az) / l
    for (let d = 6; d < l - 4; d += 12.5) {
      for (const side of [1, -1]) {
        const off = hw + 2.6 + 5
        const x = ax + ux * d + uz * off * side
        const z = az + uz * d - ux * off * side
        if (Math.abs(x) < 50 && Math.abs(z) < 50) continue
        if (Math.abs(x) > 126 || Math.abs(z) > 126) continue
        if (inPoly(x, z, PALACE_COMPOUND)) continue
        if (!clearOfStreets(segs, x, z, 5.2)) continue
        if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 9.5)) continue
        out.push([x, z, 10, 10, 6.4 + Math.floor(r() * 3) * 3.2, pick(), Math.atan2(ux, uz)])
      }
    }
  }
  return out
}

/** For the Palace Quarter: no tree masses on a street, nor on the palace itself. */
function palaceTreeOk(x: number, z: number) {
  if (x > -18 && x < 82 && z > 58 && z < 144) return false
  // nothing between the north gate and the palace front: that's the view
  if (Math.abs(x - 32.4) < 16 && z > 28 && z < 68) return false
  return clearOfStreets(palaceSegments(), x, z, 2.5)
}

function FarBlock({ b: [x, z, w, d, h, wall, rot = 0] }: { b: Far }) {
  const m = farFacadeMat(wall, w, h, farFacade(wall))
  const trim = mat(C.WALL_WHITE)
  const floors = Math.round(h / 3.2)
  const seed = Math.abs(Math.round(x * 7 + z * 13))
  const P = 0.9 // parapet height
  return (
    <group position={[x, 0.15, z]} rotation={[0, rot, 0]}>
      <mesh geometry={rbox(w, h, d, 0.02)} material={m} position={[0, h / 2, 0]} castShadow receiveShadow />
      {/* slim floor bands in relief, catching the light */}
      {Array.from({ length: floors - 1 }, (_, f) => (
        <mesh key={f} geometry={rbox(w + 0.1, 0.15, d + 0.1, 0.02)} material={trim} position={[0, (f + 1) * 3.2, 0]} />
      ))}
      {/* parapet round the roof, not a slab */}
      {[1, -1].map((s) => (
        <mesh key={`pz${s}`} geometry={rbox(w, P, 0.22, 0.02)} material={mat(wall, { grade: false })} position={[0, h + P / 2, (s * (d - 0.22)) / 2]} />
      ))}
      {[1, -1].map((s) => (
        <mesh key={`px${s}`} geometry={rbox(0.22, P, d - 0.44, 0.02)} material={mat(wall, { grade: false })} position={[(s * (w - 0.22)) / 2, h + P / 2, 0]} />
      ))}
      {/* roof clutter: the stair-head room, a water tank or two */}
      <mesh geometry={rbox(2.8, 2.5, 2.8, 0.02)} material={mat(wall, { grade: false })} position={[-w / 4, h + 1.25, d / 4]} castShadow />
      <mesh geometry={rbox(1.3, 1.4, 1.3, 0.3)} material={mat(C.TANK, { grade: false })} position={[w / 4, h + 0.7, -d / 4]} castShadow />
      {seed % 2 === 0 && <mesh geometry={rbox(1.3, 1.4, 1.3, 0.3)} material={mat(C.TANK, { grade: false })} position={[w / 4 - 1.8, h + 0.7, -d / 4]} />}
    </group>
  )
}

/** Tree masses that fill the gaps between distant blocks. */
function TreeMasses() {
  const r = rng(91)
  const pts: [number, number, number, number][] = []
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2
    const d = 58 + r() * 48
    const x = Math.cos(a) * d
    const z = Math.sin(a) * d
    if (palaceView ? !palaceTreeOk(x, z) : Math.abs(x) < 9 || Math.abs(z) < 9) continue
    if (lakeView && z < -8 && z > -75) continue // no trees standing in the lake
    if (plain !== null && z < plain) continue // nor inside Chamundi Hill
    pts.push([x, z, 1.1 + r() * 0.6, 200 + i])
  }
  return (
    <>
      {pts.map(([x, z, s, seed]) => (
        <RainTree key={seed} p={[x, 0.15, z]} s={s} seed={200 + (seed % 5)} detail={2} />
      ))}
    </>
  )
}

/**
 * Distant Mysuru. `seed` varies the far blocks; `palace` puts Amba Vilas and its fort wall at the end of
 * the street (Palace Quarter only). Chamundi Hill is on every horizon; St Philomena's spires where asked.
 */
export function Background({
  seed = 77,
  palace = false,
  church = true,
  hill,
  lake = false,
  noHill = false,
  plainFrom,
}: { seed?: number; palace?: boolean; church?: boolean; hill?: [number, number]; lake?: boolean; noHill?: boolean; plainFrom?: number } = {}) {
  SEED = seed
  palaceView = palace
  lakeView = lake
  plain = plainFrom ?? null
  return (
    <>
      {palace && <Palace />}
      {farBlocks().map((b, i) => (
        <FarBlock key={i} b={b} />
      ))}
      {!noHill && <ChamundiHill at={hill} />}
      {church && <StPhilomenas />}
      <TreeMasses />
    </>
  )
}
