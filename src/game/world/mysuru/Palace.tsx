'use client'

import * as THREE from 'three'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { C } from '@/lib/palette'
import { sphere } from '../../geometry'
import { mat } from '../../materials'
import { daylight } from '../../scene/time'
import { palaceGlow, palaceLitTarget } from '../../scene/illumination'
import { useGame } from '../../store'
import { Box, Cyl, type V3 } from '../kit'
import { BASTIONS, FORT_RUNS, NORTH_GATE, PALACE_AT } from '../../districts/palace/streets'

// AMBA VILAS — Mysore Palace, south of Albert Victor Road behind the fort wall, seen through the north gate.
// Background only: you see it through the gate and over the wall, never walk to it.
// Three storeys of grey granite, deep pink marble domes on the towers, and a five-storey central
// tower under a gilded dome. Facade faces +Z (toward the city). Everything is built from the kit, so
// StaticMerge bakes it with the rest of the district; the bulbs are one InstancedMesh outside the merge.

/** Real proportions (about 75 m × 48 m, the tower ~45 m), scaled up by `s` so it holds its own at the end of the street. */
export const PALACE = { x: 0, z: -150, w: 74, d: 46, h: 17, s: 1.3 }
/** The palace's front, on the ground, for the halo and the paved approach. */
export const palaceFront = (extra = 0) => {
  const f = (PALACE.d / 2 + 4 + extra) * PALACE.s
  return { x: PALACE_AT.x + Math.sin(PALACE_AT.rot) * f, z: PALACE_AT.z + Math.cos(PALACE_AT.rot) * f }
}

const P0 = 1.6 // plinth height
const GRANITE = C.PALACE_GRANITE
const BAND = '#D8D2C8'
const RECESS = '#4B4040'
const PORCH = { w: 46, d: 4 }
const ARCHES = [-18, -12, -6, 0, 6, 12, 18]
const archW = (x: number) => (x === 0 ? 5.2 : 4.2)
const ARCH_H = 9.5

/** Dark arched opening on a wall facing +Z: rectangle + half-disc top. */
function Arch({ x, y, z, w, h, c = RECESS }: { x: number; y: number; z: number; w: number; h: number; c?: string }) {
  const rect = h - w / 2
  return (
    <>
      <Box s={[w, rect, 0.3]} p={[x, y + rect / 2, z]} c={c} grade={false} shadow={false} />
      <Cyl rt={w / 2} h={0.3} p={[x, y + rect, z]} r={[Math.PI / 2, 0, 0]} c={c} grade={false} shadow={false} seg={20} />
    </>
  )
}

/** Onion-ish marble dome on a drum, with a gold finial. Origin = base of the drum. */
function Dome({ p, r, c = C.PALACE_DOME, drum = true }: { p: V3; r: number; c?: string; drum?: boolean }) {
  const dh = drum ? r * 0.45 : 0
  return (
    <group position={p}>
      {drum && <Cyl rt={r * 0.88} h={dh} p={[0, dh / 2, 0]} c={BAND} seg={16} />}
      <mesh geometry={sphere(r, 18, 12)} material={mat(c, { rough: 0.55 })} position={[0, dh + r * 0.35, 0]} scale={[1, 1.22, 1]} castShadow />
      <Cyl rt={r * 0.06} rb={r * 0.14} h={r * 0.7} p={[0, dh + r * 1.55, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
    </group>
  )
}

/** Small domed pavilion (chhatri) for the roofline. Origin = floor. */
function Chhatri({ p, s = 1 }: { p: V3; s?: number }) {
  const h = 2.2 * s
  const a = 0.9 * s
  return (
    <group position={p}>
      {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Box key={`${i}${j}`} s={[0.32 * s, h, 0.32 * s]} p={[i * a, h / 2, j * a]} c={BAND} />))}
      <Box s={[2.4 * s, 0.3 * s, 2.4 * s]} p={[0, h + 0.15 * s, 0]} c={BAND} />
      <Dome p={[0, h + 0.3 * s, 0]} r={1.15 * s} drum={false} />
    </group>
  )
}

function Windows({ x0, x1, y, z, step = 3, w = 1.3, h = 2.4 }: { x0: number; x1: number; y: number; z: number; step?: number; w?: number; h?: number }) {
  const xs: number[] = []
  for (let x = x0; x <= x1 + 1e-6; x += step) xs.push(x)
  return (
    <>
      {xs.map((x) => (
        <Arch key={x} x={x} y={y} z={z} w={w} h={h} />
      ))}
    </>
  )
}

// --- shape of the palace, shared by the stone and the bulbs ----------------------------------------

const { w: W, d: D, h: H } = PALACE
const FRONT = D / 2
const TOWERS_FRONT: [number, number][] = [
  [-(W / 2 - 3.5), FRONT - 3.5],
  [W / 2 - 3.5, FRONT - 3.5],
]
const TOWERS_BACK: [number, number][] = [
  [-(W / 2 - 3.5), -(FRONT - 3.5)],
  [W / 2 - 3.5, -(FRONT - 3.5)],
]
const TOWER = { s: 7, hf: 27, hb: 23 }
const CT = { base: 11, h1: 12, mid: 8.6, h2: 5, z: FRONT - 5.5 } // central tower
const CT_TOP = P0 + H + CT.h1 + CT.h2
const PORCH_TOP = P0 + H - 3

function Stone() {
  return (
    <group>
      {/* plinth, main block and its bands */}
      <Box s={[W + 6, P0, D + 6]} p={[0, P0 / 2, 0]} c={C.PALACE_GRANITE_DARK} />
      <Box s={[W, H, D]} p={[0, P0 + H / 2, 0]} c={GRANITE} />
      {[P0 + 6, P0 + 11.5, P0 + H].map((y) => (
        <Box key={y} s={[W + 0.6, 0.5, D + 0.6]} p={[0, y, 0]} c={BAND} />
      ))}
      {/* parapet with little merlons */}
      {Array.from({ length: 31 }, (_, i) => -W / 2 + 1.2 + i * ((W - 2.4) / 30)).map((x) => (
        <Box key={x} s={[0.7, 1.0, 0.5]} p={[x, P0 + H + 0.75, FRONT + 0.05]} c={BAND} shadow={false} />
      ))}

      {/* the porch: seven great arches on tall pillars, the middle one widest */}
      <Box s={[PORCH.w, PORCH_TOP - P0, PORCH.d]} p={[0, (PORCH_TOP + P0) / 2, FRONT + PORCH.d / 2]} c={GRANITE} />
      <Box s={[PORCH.w + 0.6, 0.6, PORCH.d + 0.6]} p={[0, PORCH_TOP, FRONT + PORCH.d / 2]} c={BAND} />
      {ARCHES.map((x) => (
        <Arch key={x} x={x} y={P0} z={FRONT + PORCH.d + 0.02} w={archW(x)} h={x === 0 ? ARCH_H + 1 : ARCH_H} />
      ))}
      {[-21, -15, -9, -3, 3, 9, 15, 21].map((x) => (
        <Cyl key={x} rt={0.55} h={ARCH_H + 0.6} p={[x, P0 + (ARCH_H + 0.6) / 2, FRONT + PORCH.d + 0.5]} c={BAND} seg={12} />
      ))}
      {/* the two smaller domes flanking the central arch */}
      {[-8.5, 8.5].map((x) => (
        <Dome key={x} p={[x, PORCH_TOP + 0.3, FRONT + PORCH.d / 2]} r={1.9} />
      ))}

      {/* rows of arched windows */}
      <Windows x0={-19.5} x1={19.5} y={P0 + 12.4} z={FRONT + PORCH.d + 0.02} step={3} w={1.4} h={2.6} />
      {[P0 + 1.2, P0 + 6.8, P0 + 12.2].map((y) => (
        <group key={y}>
          <Windows x0={-W / 2 + 9} x1={-PORCH.w / 2 - 1.5} y={y} z={FRONT + 0.02} />
          <Windows x0={PORCH.w / 2 + 1.5} x1={W / 2 - 9} y={y} z={FRONT + 0.02} />
        </group>
      ))}

      {/* corner towers, five storeys, under pink marble domes */}
      {[...TOWERS_FRONT.map((t) => [...t, TOWER.hf] as const), ...TOWERS_BACK.map((t) => [...t, TOWER.hb] as const)].map(([x, z, th]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <Box s={[TOWER.s, th, TOWER.s]} p={[0, P0 + th / 2, 0]} c={GRANITE} />
          {[P0 + 6, P0 + 11.5, P0 + 17, P0 + th].map((y) => (
            <Box key={y} s={[TOWER.s + 0.5, 0.45, TOWER.s + 0.5]} p={[0, y, 0]} c={BAND} />
          ))}
          {[P0 + 18.2, ...(th > 25 ? [P0 + 22.6] : [])].map((y) => (
            <group key={y}>
              <Arch x={0} y={y} z={TOWER.s / 2 + 0.02} w={1.5} h={2.8} />
            </group>
          ))}
          <Dome p={[0, P0 + th + 0.25, 0]} r={3.1} />
          {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Dome key={`${i}${j}`} p={[i * 3.1, P0 + th + 0.25, j * 3.1]} r={0.75} drum={false} />))}
        </group>
      ))}

      {/* central tower: two tiers, then the gilded dome */}
      <group position={[0, 0, CT.z]}>
        <Box s={[CT.base, CT.h1, CT.base]} p={[0, P0 + H + CT.h1 / 2, 0]} c={GRANITE} />
        {[P0 + H + 5.5, P0 + H + CT.h1].map((y) => (
          <Box key={y} s={[CT.base + 0.6, 0.5, CT.base + 0.6]} p={[0, y, 0]} c={BAND} />
        ))}
        <Arch x={0} y={P0 + H + 1.2} z={CT.base / 2 + 0.02} w={2.6} h={3.8} />
        <Arch x={0} y={P0 + H + 6.6} z={CT.base / 2 + 0.02} w={2.2} h={3.6} />
        {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Dome key={`${i}${j}`} p={[i * (CT.base / 2 - 0.2), P0 + H + CT.h1 + 0.25, j * (CT.base / 2 - 0.2)]} r={0.95} drum={false} />))}
        <Box s={[CT.mid, CT.h2, CT.mid]} p={[0, P0 + H + CT.h1 + CT.h2 / 2, 0]} c={GRANITE} />
        <Box s={[CT.mid + 0.5, 0.45, CT.mid + 0.5]} p={[0, CT_TOP, 0]} c={BAND} />
        <Dome p={[0, CT_TOP + 0.2, 0]} r={4.3} c={C.PALACE_GOLD} />
      </group>

      {/* chhatris along the roofline */}
      {[-30, -20, 20, 30].map((x) => (
        <Chhatri key={x} p={[x, P0 + H + 0.25, FRONT - 1.6]} />
      ))}
    </group>
  )
}

const WALL = '#C7A574'
const WALL_H = 4.2
const runAngle = (x0: number, z0: number, x1: number, z1: number) => Math.atan2(-(z1 - z0), x1 - x0)

/** The fort wall as OSM draws the compound's north edge, with its two bastions and the north gate between. */
function FortWalls() {
  const g = NORTH_GATE
  const pier = 1.6
  return (
    <>
      {FORT_RUNS.map(([x0, z0, x1, z1], i) => {
        const l = Math.hypot(x1 - x0, z1 - z0)
        const n = Math.floor(l / 2.2)
        return (
          <group key={i} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} rotation={[0, runAngle(x0, z0, x1, z1), 0]}>
            <Box s={[l, WALL_H, 1.6]} p={[0, WALL_H / 2, 0]} c={WALL} />
            <Box s={[l + 0.2, 0.3, 1.9]} p={[0, WALL_H, 0]} c={BAND} shadow={false} />
            {Array.from({ length: n }, (_, k) => -l / 2 + 1.1 + k * 2.2).map((x) => (
              <Box key={x} s={[1.1, 0.9, 1.6]} p={[x, WALL_H + 0.6, 0]} c={WALL} shadow={false} />
            ))}
          </group>
        )
      })}
      {BASTIONS.map(([x0, x1, z0, z1], i) => (
        <group key={i} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]}>
          <Box s={[x1 - x0, 6, z1 - z0]} p={[0, 3, 0]} c={WALL} />
          <Box s={[x1 - x0 + 0.5, 0.5, z1 - z0 + 0.5]} p={[0, 6, 0]} c={BAND} />
          <Dome p={[0, 6.25, -(z1 - z0) / 2 + 1.5]} r={1.3} />
        </group>
      ))}
      {/* the gateway: two piers, the lintel, a pink dome over the arch, the royal crest */}
      <group position={[g.x, 0, g.z]}>
        {[-1, 1].map((sx) => (
          <Box key={sx} s={[pier, 8, 2.6]} p={[sx * (g.open / 2 + pier / 2), 4, 0]} c={WALL} />
        ))}
        <Box s={[g.open + pier * 2, 2, 2.6]} p={[0, 8.6, 0]} c={WALL} />
        <Box s={[g.open + pier * 2 + 0.6, 0.4, 3]} p={[0, 9.8, 0]} c={BAND} />
        <Dome p={[0, 10, 0]} r={1.8} />
        <Box s={[2.2, 1.3, 0.2]} p={[0, 8.6, -1.4]} c={C.PALACE_GOLD} metal={0.5} rough={0.4} grade={false} shadow={false} />
      </group>
    </>
  )
}

/** Amba Vilas and the fort wall (static: goes inside StaticMerge). The lawns and the gate walk are on the ground. */
export function Palace() {
  return (
    <>
      <FortWalls />
      <group position={[PALACE_AT.x, 0, PALACE_AT.z]} rotation={[0, PALACE_AT.rot, 0]} scale={PALACE.s}>
        <Stone />
      </group>
    </>
  )
}

// --- the bulbs ---------------------------------------------------------------------------------------

function line(out: V3[], a: V3, b: V3, step = 0.6) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
  }
}

function archLine(out: V3[], x: number, y: number, z: number, w: number, h: number) {
  const rect = h - w / 2
  line(out, [x - w / 2 - 0.25, y, z], [x - w / 2 - 0.25, y + rect, z], 0.45)
  line(out, [x + w / 2 + 0.25, y, z], [x + w / 2 + 0.25, y + rect, z], 0.45)
  const r = w / 2 + 0.25
  const n = Math.max(6, Math.round((Math.PI * r) / 0.42))
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI
    out.push([x + Math.cos(a) * r, y + rect + Math.sin(a) * r, z])
  }
}

function domeLines(out: V3[], cx: number, by: number, cz: number, r: number, drum = true) {
  const dh = drum ? r * 0.45 : 0
  const cy = by + dh + r * 0.35
  const ry = r * 1.22
  const ribs = r > 2 ? 16 : 8
  for (let k = 0; k < ribs; k++) {
    const az = (k / ribs) * Math.PI * 2
    const steps = Math.max(5, Math.round(r * 3))
    for (let i = 0; i <= steps; i++) {
      const el = -0.25 + (i / steps) * (Math.PI / 2 + 0.25)
      out.push([cx + Math.cos(az) * Math.cos(el) * (r + 0.1), cy + Math.sin(el) * (ry + 0.1), cz + Math.sin(az) * Math.cos(el) * (r + 0.1)])
    }
  }
  out.push([cx, by + dh + r * 1.95, cz])
}

function bulbPoints(): V3[] {
  const out: V3[] = []
  const f = FRONT + 0.35
  const pf = FRONT + PORCH.d + 0.35
  // main block: roofline and floor bands on the front, roofline down the sides
  for (const y of [P0 + 6, P0 + 11.5, P0 + H + 0.3]) {
    line(out, [-W / 2, y, f], [-PORCH.w / 2, y, f])
    line(out, [PORCH.w / 2, y, f], [W / 2, y, f])
  }
  for (const s of [-1, 1]) line(out, [s * (W / 2 + 0.35), P0 + H + 0.3, FRONT], [s * (W / 2 + 0.35), P0 + H + 0.3, -FRONT])
  // porch: outline, every arch, the top
  line(out, [-PORCH.w / 2, PORCH_TOP + 0.35, pf], [PORCH.w / 2, PORCH_TOP + 0.35, pf])
  line(out, [-PORCH.w / 2, P0 + ARCH_H + 1.8, pf], [PORCH.w / 2, P0 + ARCH_H + 1.8, pf])
  for (const s of [-1, 1]) line(out, [s * (PORCH.w / 2 + 0.35), P0, pf], [s * (PORCH.w / 2 + 0.35), PORCH_TOP, pf])
  for (const x of ARCHES) archLine(out, x, P0, pf + 0.2, archW(x), x === 0 ? ARCH_H + 1 : ARCH_H)
  for (const x of [-8.5, 8.5]) domeLines(out, x, PORCH_TOP + 0.3, FRONT + PORCH.d / 2, 1.9)
  // corner towers: front edges, bands, domes
  for (const [x, z] of TOWERS_FRONT) {
    const zf = z + TOWER.s / 2 + 0.35
    for (const s of [-1, 1]) line(out, [x + s * (TOWER.s / 2 + 0.35), P0 + H, zf], [x + s * (TOWER.s / 2 + 0.35), P0 + TOWER.hf, zf])
    for (const y of [P0 + 17, P0 + TOWER.hf]) line(out, [x - TOWER.s / 2, y + 0.3, zf], [x + TOWER.s / 2, y + 0.3, zf])
    domeLines(out, x, P0 + TOWER.hf + 0.25, z, 3.1)
  }
  for (const [x, z] of TOWERS_BACK) domeLines(out, x, P0 + TOWER.hb + 0.25, z, 3.1)
  // central tower and the gilded dome
  const cz = CT.z + CT.base / 2 + 0.35
  for (const s of [-1, 1]) line(out, [s * (CT.base / 2 + 0.35), P0 + H, cz], [s * (CT.base / 2 + 0.35), P0 + H + CT.h1, cz])
  for (const y of [P0 + H + 5.5, P0 + H + CT.h1]) line(out, [-CT.base / 2, y + 0.3, cz], [CT.base / 2, y + 0.3, cz])
  for (const s of [-1, 1]) line(out, [s * (CT.mid / 2 + 0.35), P0 + H + CT.h1, CT.z + CT.mid / 2 + 0.35], [s * (CT.mid / 2 + 0.35), CT_TOP, CT.z + CT.mid / 2 + 0.35])
  domeLines(out, 0, CT_TOP + 0.2, CT.z, 4.3)
  // chhatris
  for (const x of [-30, -20, 20, 30]) domeLines(out, x, P0 + H + 0.25 + 2.5, FRONT - 1.6, 1.15, false)
  const s = PALACE.s
  const c = Math.cos(PALACE_AT.rot)
  const n = Math.sin(PALACE_AT.rot)
  return out.map(([x, y, z]) => [PALACE_AT.x + (x * c + z * n) * s, y * s, PALACE_AT.z + (-x * n + z * c) * s] as V3)
}

function fortBulbs(): V3[] {
  const out: V3[] = []
  // along the top of each wall, on its street (north) side
  for (const [x0, z0, x1, z1] of FORT_RUNS) {
    const l = Math.hypot(x1 - x0, z1 - z0)
    const nx = (z1 - z0) / l
    const nz = -(x1 - x0) / l
    const o = 1.05
    line(out, [x0 + nx * o, WALL_H + 0.95, z0 + nz * o], [x1 + nx * o, WALL_H + 0.95, z1 + nz * o], 1.1)
  }
  const g = NORTH_GATE
  const zf = g.z - 1.45
  for (const sx of [-1, 1]) {
    line(out, [g.x + sx * (g.open / 2 + 1.7), 0.3, zf], [g.x + sx * (g.open / 2 + 1.7), 9.6, zf], 0.7)
    line(out, [g.x + sx * (g.open / 2 + 0.1), 0.3, zf], [g.x + sx * (g.open / 2 + 0.1), 7.6, zf], 0.7)
  }
  line(out, [g.x - g.open / 2 - 1.7, 10, zf], [g.x + g.open / 2 + 1.7, 10, zf], 0.7)
  domeLines(out, g.x, 10, g.z, 1.8)
  for (const [x0, x1, z0, z1] of BASTIONS) domeLines(out, (x0 + x1) / 2, 6.25, (z0 + z1) / 2 - (z1 - z0) / 2 + 1.5, 1.3)
  return out
}

const BULB = new THREE.Color(C.BULB)

/**
 * Nearly a hundred thousand bulbs in the real palace; a few thousand here, tracing every arch, dome and
 * edge you can see from the street. Dark by day; on Sunday evenings at seven they come on together.
 */
export function PalaceLights() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const pts = useMemo(() => [...bulbPoints(), ...fortBulbs()], [])
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }), [])
  const geometry = useMemo(() => new THREE.BoxGeometry(0.36, 0.36, 0.36), [])
  const halo = useMemo(() => haloMaterial(), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    pts.forEach((p, i) => ref.current.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2])))
    ref.current.instanceMatrix.needsUpdate = true
  }, [pts])
  const announced = useRef(false)
  useFrame((_, dt) => {
    const target = palaceLitTarget(daylight.hour)
    // say so once per evening, the moment it switches on while you're in the city
    if (target && !announced.current && useGame.getState().phase === 'play') {
      announced.current = true
      useGame.getState().showToast('AMBA VILAS IS LIT · LOOK THROUGH THE NORTH GATE', 'good')
    }
    if (!target) announced.current = false
    const v = palaceGlow.value
    // on together, like the real switch-on (a breath of warm-up); off a touch slower
    palaceGlow.value = target > v ? Math.min(1, v + dt / 0.8) : Math.max(0, v - dt / 1.6)
    const g = palaceGlow.value
    ref.current.visible = g > 0.001
    material.color.copy(BULB).multiplyScalar(9 * g * g)
    halo.opacity = 0.34 * g
  })
  const front = palaceFront(0.8)
  const hw = (PALACE.w / 2 + 4) * PALACE.s
  return (
    <>
      <instancedMesh ref={ref} args={[geometry, material, pts.length]} frustumCulled={false} />
      {/* the warm haze the bulbs throw on the granite and the air in front of it */}
      <mesh material={halo} position={[front.x, 30, front.z]} rotation={[0, PALACE_AT.rot, 0]} frustumCulled={false}>
        <planeGeometry args={[hw * 2.2, 80]} />
      </mesh>
    </>
  )
}

/** Soft gold glow, brightest low and in the middle, added over the facade while the bulbs are on. */
function haloMaterial() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(128, 80, 4, 128, 80, 128)
  grad.addColorStop(0, 'rgba(255,196,110,1)')
  grad.addColorStop(0.45, 'rgba(255,170,80,0.55)')
  grad.addColorStop(1, 'rgba(255,150,60,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
}
