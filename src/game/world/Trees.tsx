'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { canopyGeo, cyl } from '../geometry'
import { leafMat, mat } from '../materials'
import { BASE, TREES, colliders, type AABB } from '../layout'
import { rng } from '../textures'
import { Cyl, type V3 } from './kit'

function rainBlobs(seed: number) {
  const r = rng(seed)
  const b: number[][] = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3
    const rad = 3.3 + r() * 0.6
    b.push([Math.cos(a) * rad, 5.4 + r() * 0.6, Math.sin(a) * rad, 1.8 + r() * 0.5])
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r()
    b.push([Math.cos(a) * 1.6, 6.3 + r() * 0.4, Math.sin(a) * 1.6, 2.0 + r() * 0.4])
  }
  b.push([0, 6.9, 0, 2.0])
  return b
}

function gulmoharBlobs(seed: number) {
  const r = rng(seed)
  const b: number[][] = []
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r() * 0.4
    b.push([Math.cos(a) * 2.3, 4.5 + r() * 0.5, Math.sin(a) * 2.3, 1.45 + r() * 0.35])
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + r()
    b.push([Math.cos(a) * 1.0, 5.2 + r() * 0.3, Math.sin(a) * 1.0, 1.6])
  }
  return b
}

/**
 * Street trees grow out over the road, not into the house behind them. Given the buildings around a tree
 * (its district's colliders), lean the canopy away from the nearest walls and, if there still isn't room,
 * narrow it on that axis, so no leaves come through a wall. Low things (benches, counters, compound walls
 * under the canopy) and thin posts don't count.
 */
type Fit = { dx: number; dz: number; kx: number; kz: number }
const FREE: Fit = { dx: 0, dz: 0, kx: 1, kz: 1 }

export function fitCanopy(x: number, z: number, s: number, kind: 'rain' | 'gulmohar', room?: AABB[]): Fit {
  if (!room) return FREE
  const R = (kind === 'rain' ? 5.9 : 3.9) * s
  const under = (kind === 'rain' ? 3.6 : 3.0) * s
  let fl = Infinity
  let fr = Infinity
  let fb = Infinity
  let ff = Infinity
  for (const b of room) {
    if (b.max[1] < under + 0.3) continue
    if (b.max[0] - b.min[0] < 1.4 && b.max[2] - b.min[2] < 1.4) continue
    const nx = Math.min(Math.max(x, b.min[0]), b.max[0])
    const nz = Math.min(Math.max(z, b.min[2]), b.max[2])
    const vx = x - nx
    const vz = z - nz
    if (Math.hypot(vx, vz) > R - 0.2 || (vx === 0 && vz === 0)) continue
    if (Math.abs(vx) >= Math.abs(vz)) {
      if (nx > x) fr = Math.min(fr, nx - x)
      else fl = Math.min(fl, x - nx)
    } else if (nz > z) ff = Math.min(ff, nz - z)
    else fb = Math.min(fb, z - nz)
  }
  const axis = (lowFree: number, highFree: number) => {
    const lo = -(lowFree - 0.4)
    const hi = highFree - 0.4
    let d = hi - lo >= 2 * R ? Math.min(Math.max(0, lo + R), hi - R) : (lo + hi) / 2
    d = Math.max(-0.45 * R, Math.min(0.45 * R, isFinite(d) ? d : 0))
    const k = Math.max(0.55, Math.min(1, (d - lo) / R, (hi - d) / R))
    return [d, k] as const
  }
  const [dx, kx] = axis(fl, fr)
  const [dz, kz] = axis(fb, ff)
  return { dx: dx / s, dz: dz / s, kx, kz }
}

function Branches({ seed, n, y, len, rad, tilt }: { seed: number; n: number; y: number; len: number; rad: number; tilt: number }) {
  const r = rng(seed + 7)
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + r() * 0.6
        const t = tilt + (r() - 0.5) * 0.2
        const dir = new THREE.Vector3(Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t))
        const p = dir.clone().multiplyScalar(len / 2).add(new THREE.Vector3(0, y, 0))
        return (
          <mesh
            key={i}
            geometry={cyl(rad * 0.55, rad, len, 10)}
            material={mat(C.TRUNK, { rough: 0.9, grade: false })}
            position={p}
            rotation={new THREE.Euler(t, a, 0, 'YXZ')}
            castShadow
          />
        )
      })}
    </>
  )
}

/** Rain tree — the great umbrella canopy that shades Mysuru's streets. */
export function RainTree({ p, s = 1, seed, detail = 4, room }: { p: V3; s?: number; seed: number; detail?: number; room?: AABB[] }) {
  const geo = useMemo(
    () => canopyGeo(rainBlobs(seed), { seed, deep: C.LEAF_DEEP, mid: C.LEAF_MID, light: C.LEAF_LIGHT, detail }),
    [seed, detail],
  )
  const fit = useMemo(() => fitCanopy(p[0], p[2], s, 'rain', room), [p[0], p[2], s, room])
  return (
    <group position={p} scale={s}>
      <Cyl rt={0.3} rb={0.5} h={3.4} p={[0, 1.7, 0]} c={C.TRUNK} rough={0.9} />
      <Branches seed={seed} n={4} y={2.9} len={3.2} rad={0.24} tilt={0.75} />
      <mesh geometry={geo} material={leafMat()} position={[fit.dx, 0, fit.dz]} scale={[fit.kx, 1, fit.kz]} castShadow receiveShadow />
    </group>
  )
}

/** Gulmohar — flame-orange blossoms over green. */
export function Gulmohar({ p, s = 1, seed, room }: { p: V3; s?: number; seed: number; room?: AABB[] }) {
  const geo = useMemo(
    () =>
      canopyGeo(gulmoharBlobs(seed), {
        seed,
        deep: C.LEAF_DEEP,
        mid: C.LEAF_MID,
        light: C.LEAF_LIGHT,
        flower: C.FLAME,
        flowerAmt: 0.9,
      }),
    [seed],
  )
  const fit = useMemo(() => fitCanopy(p[0], p[2], s, 'gulmohar', room), [p[0], p[2], s, room])
  return (
    <group position={p} scale={s}>
      <Cyl rt={0.2} rb={0.34} h={3.0} p={[0, 1.5, 0]} c={C.TRUNK} rough={0.9} />
      <Branches seed={seed} n={3} y={2.6} len={2.2} rad={0.16} tilt={0.85} />
      <mesh geometry={geo} material={leafMat()} position={[fit.dx, 0, fit.dz]} scale={[fit.kx, 1, fit.kz]} castShadow receiveShadow />
    </group>
  )
}

export function Bush({ p, s = 1, seed, flower }: { p: V3; s?: number; seed: number; flower?: string }) {
  const geo = useMemo(() => {
    const r = rng(seed)
    const blobs = Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * Math.PI * 2 + r()
      return [Math.cos(a) * 0.55, 0.15 + r() * 0.25, Math.sin(a) * 0.45, 0.55 + r() * 0.2]
    })
    blobs.push([0, 0.45, 0, 0.6])
    return canopyGeo(blobs, { seed, deep: C.LEAF_DEEP, mid: C.LEAF_MID, light: C.LEAF_LIGHT, flower, flowerAmt: 0.9, detail: 3 })
  }, [seed, flower])
  return <mesh geometry={geo} material={leafMat()} position={p} scale={s} castShadow receiveShadow />
}

export function StreetTrees() {
  return (
    <>
      {TREES.map((t) =>
        t.kind === 'rain' ? (
          <RainTree key={t.seed} p={[t.x, BASE, t.z]} s={t.s} seed={t.seed} room={colliders} />
        ) : (
          <Gulmohar key={t.seed} p={[t.x, BASE, t.z]} s={t.s} seed={t.seed} room={colliders} />
        ),
      )}
    </>
  )
}
