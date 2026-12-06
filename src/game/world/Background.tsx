'use client'

import { C } from '@/lib/palette'
import { rbox } from '../geometry'
import { mat, texMat } from '../materials'
import { farFacadeTex, repeated, rng } from '../textures'
import { RainTree } from './Trees'
import { MAIDAN_Z, Palace } from './mysuru/Palace'
import { ChamundiHill, StPhilomenas } from './mysuru/Skyline'

// Midground → background depth layers (design.md §6.3). Simplified forms that
// dissolve into the horizon haze.

let SEED = 77
let palaceView = true
let lakeView = false
let plain: number | null = null

type Far = [x: number, z: number, w: number, d: number, h: number, wall: string]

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
  // keep clear of the palace grounds at the end of Palace Road
  if (lakeView) return out.filter(([, z]) => z > -6)
  return palaceView ? out.filter(([, z]) => z > MAIDAN_Z + 5.5) : out
}

function FarBlock({ b: [x, z, w, d, h, wall] }: { b: Far }) {
  const m = texMat(`far|${wall}|${w}|${h}`, () => repeated(farFacadeTex(wall), w / 6, h / 6.4), { rough: 0.9, grade: true })
  return (
    <group position={[x, 0.15, z]}>
      <mesh geometry={rbox(w, h, d, 0.15)} material={m} position={[0, h / 2, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(w + 0.2, 0.7, d + 0.2, 0.08)} material={mat(C.WALL_WHITE)} position={[0, h + 0.35, 0]} />
      <mesh geometry={rbox(1.4, 1.4, 1.4, 0.3)} material={mat(C.TANK, { grade: false })} position={[w / 4, h + 1.4, -d / 4]} />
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
    if (Math.abs(x) < 9 || Math.abs(z) < 9) continue
    if (palaceView && z < MAIDAN_Z + 4) continue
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
