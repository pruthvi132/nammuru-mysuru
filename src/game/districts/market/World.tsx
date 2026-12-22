'use client'

import * as THREE from 'three'
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { C } from '@/lib/palette'
import { BASE } from '../../layout'
import { applyRoomLight, glassMat, lampMat, mat, texMat } from '../../materials'
import { cyl, gable, plane, rbox, sphere, torus } from '../../geometry'
import { asphaltTex, paverTex, repeated, rng, roofTileTex, useFontsReady, type SignSpec } from '../../textures'
import { Awning, Box, Cyl, Door, Parapet, Pot, Shutter, Sign, Tank, Win, type V3, DoorNo, doorNumber } from '../../world/kit'
import { Gulmohar, RainTree } from '../../world/Trees'
import { Background } from '../../world/Background'
import { StaticMerge } from '../../world/StaticMerge'
import { Portal } from '../../world/Portal'
import { Bicycle, Scooter } from '../../world/Props'
import { GardenHostel } from '../../world/GardenHostel'
import { KerbLines } from '../gokulam/World'
import { dialTexture } from '../../world/mysuru/Street'
import { LOGOS } from '../../logos'
import {
  mkColliders,
  CART,
  CHIKKA,
  SODA,
  EATERIES,
  GATE,
  GURU,
  LEDGE,
  MARKET,
  MARKET_FRONT,
  MK_PORTAL,
  MK_TREES,
  PLAZA,
  POTS,
  ROAD,
  RAHEES,
  ROAMBAY,
  ROAMBAY_BIKES,
  XPLOREST,
  SCOOTERS,
  SHOP_FRONT,
  STALLS,
  STALL_Z,
  eatery,
  type Eatery,
} from './layout'

const EXT = 120
const KOTA = '#CFC6B4'
const RED_OXIDE = '#8A3A2C'
const CREAM = '#F1E6CC'
const MARKET_WALL = '#E4C47E' // the market's old ochre
const DARK_IN = '#3A2E25'
const STEEL = { c: C.STEEL, metal: 0.8, rough: 0.25, grade: false } as const

/** Matte by day, a lit room after dusk: shop and arcade openings. */
function useRoom(color: string, room: 'warm' | 'tube') {
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95 })
    applyRoomLight(m, room)
    return m
  }, [color, room])
}

function slab(x0: number, x1: number, z0: number, z1: number, m: THREE.Material, y = BASE) {
  return <mesh geometry={rbox(x1 - x0, y, z1 - z0, 0.03)} material={m} position={[(x0 + x1) / 2, y / 2, (z0 + z1) / 2]} receiveShadow />
}

function Ground() {
  const road = texMat('asphalt', () => repeated(asphaltTex(), (EXT * 2) / 10, (EXT * 2) / 10), { rough: 0.92, vary: true })
  const walk = texMat('mk-pavers', () => repeated(paverTex(), EXT, EXT / 2), { rough: 0.9 })
  const paint = mat(C.ROAD_PAINT, { rough: 0.9, grade: false })
  const kota = mat(KOTA, { rough: 0.85 })
  const dashes: number[] = []
  for (let x = -EXT; x < EXT; x += 6) dashes.push(x)
  return (
    <>
      <mesh geometry={plane(1400, 1400)} material={mat('#AFA787', { grade: false })} position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={plane(EXT * 2, ROAD * 2)} material={road} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {dashes.map((x) => (
        <mesh key={x} geometry={plane(3, 0.16)} material={paint} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}
      {slab(-EXT, EXT, MARKET_FRONT - 22, -ROAD, walk)}
      {slab(-EXT, PLAZA.x0, ROAD, SHOP_FRONT + 14, walk)}
      {slab(PLAZA.x1, EXT, ROAD, SHOP_FRONT + 14, walk)}
      {slab(PLAZA.x0, PLAZA.x1, ROAD, SHOP_FRONT, walk)}
      {slab(PLAZA.x0, PLAZA.x1, SHOP_FRONT, SHOP_FRONT + 12, kota, BASE + 0.01)}
      {slab(GATE.x - GATE.w / 2, GATE.x + GATE.w / 2, MARKET_FRONT - 3.3, MARKET_FRONT, kota, BASE + 0.01)}
      {EATERIES.map((e) => (
        <group key={e.id}>{slab(e.x - e.w / 2, e.x + e.w / 2, SHOP_FRONT, SHOP_FRONT + 1.25, mat(RED_OXIDE, { rough: 0.6 }), BASE + 0.02)}</group>
      ))}
    </>
  )
}

// --- Devaraja Market ---------------------------------------------------------------------------------

const GROUND_H = 4.4
const MARKET_H = 7.6
const BAY = 3.2

/** One arched bay of the arcade: pilasters either side, the dark arch, a window above. */
function Bay({ x, arch, win }: { x: number; arch: THREE.Material; win: THREE.Material }) {
  const z = MARKET_FRONT
  return (
    <>
      <Box s={[2.1, 2.7, 0.06]} p={[x, BASE + 1.35, z + 0.03]} material={arch} shadow={false} />
      <mesh geometry={cyl(1.05, 1.05, 0.06, 18)} material={arch} position={[x, BASE + 2.7, z + 0.03]} rotation={[Math.PI / 2, 0, 0]} />
      <Box s={[0.42, GROUND_H - 0.3, 0.34]} p={[x + BAY / 2, BASE + (GROUND_H - 0.3) / 2, z + 0.17]} c={CREAM} />
      {/* upper floor: a tall window with a little hood */}
      <Box s={[1.1, 1.7, 0.06]} p={[x, BASE + GROUND_H + 1.45, z + 0.03]} material={win} shadow={false} />
      <Box s={[1.4, 0.14, 0.4]} p={[x, BASE + GROUND_H + 2.42, z + 0.2]} c={CREAM} />
      <Box s={[1.3, 0.1, 0.24]} p={[x, BASE + GROUND_H + 0.55, z + 0.12]} c={CREAM} />
    </>
  )
}

function Urn({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Box s={[0.5, 0.5, 0.5]} p={[0, 0.25, 0]} c={CREAM} />
      <mesh geometry={sphere(0.26, 12, 9)} material={mat(CREAM)} position={[0, 0.7, 0]} castShadow />
      <Cyl rt={0.04} rb={0.1} h={0.3} p={[0, 1.05, 0]} c={CREAM} seg={8} />
    </group>
  )
}

function Market() {
  const arch = useRoom(DARK_IN, 'warm')
  const win = useRoom('#3B3A36', 'tube')
  const d = MARKET.depth
  const zc = MARKET_FRONT - d / 2
  const gx0 = GATE.x - GATE.w / 2
  const gx1 = GATE.x + GATE.w / 2
  const sx0 = GURU.x - GURU.w / 2
  const sx1 = GURU.x + GURU.w / 2
  const bays: number[] = []
  for (let x = MARKET.x0 + BAY / 2; x < MARKET.x1; x += BAY) {
    if (x + 1.2 > gx0 - 1.4 && x - 1.2 < gx1 + 1.4) continue
    if (x + 1.2 > sx0 && x - 1.2 < sx1) continue
    bays.push(x)
  }
  const spec: SignSpec = { title: 'DEVARAJA MARKET', kn: 'ದೇವರಾಜ ಮಾರುಕಟ್ಟೆ', sub: 'FLOWERS · FRUIT · SPICES · SINCE THE 1880s', bg: C.SILK_MAROON, fg: C.SILK_GOLD }
  return (
    <group>
      {/* the long body, cut for the gate and for Guru Sweet Mart's open front */}
      <Box s={[gx0 - MARKET.x0, MARKET_H, d]} p={[(MARKET.x0 + gx0) / 2, BASE + MARKET_H / 2, zc]} c={MARKET_WALL} />
      <Box s={[sx0 - gx1, MARKET_H, d]} p={[(gx1 + sx0) / 2, BASE + MARKET_H / 2, zc]} c={MARKET_WALL} />
      <Box s={[MARKET.x1 - sx1, MARKET_H, d]} p={[(sx1 + MARKET.x1) / 2, BASE + MARKET_H / 2, zc]} c={MARKET_WALL} />
      <Box s={[GURU.w, MARKET_H - 3.5, d]} p={[GURU.x, BASE + 3.5 + (MARKET_H - 3.5) / 2, zc]} c={MARKET_WALL} />
      <Box s={[GURU.w, 3.5, d - 2.8]} p={[GURU.x, BASE + 1.75, zc - 1.4]} c={MARKET_WALL} />
      {/* bands: plinth, the cornice between floors, the top cornice and parapet */}
      {[
        [MARKET.x0 - 0.2, gx0 - 1.5],
        [gx1 + 1.5, MARKET.x1 + 0.2],
      ].map(([a, b]) => (
        <group key={a}>
          <Box s={[b - a, 0.5, 0.3]} p={[(a + b) / 2, BASE + 0.25, MARKET_FRONT + 0.15]} c={C.PALACE_GRANITE} />
          <Box s={[b - a, 0.32, 0.62]} p={[(a + b) / 2, BASE + GROUND_H, MARKET_FRONT + 0.2]} c={CREAM} />
        </group>
      ))}
      <Box s={[MARKET.x1 - MARKET.x0 + 0.5, 0.36, 0.7]} p={[(MARKET.x0 + MARKET.x1) / 2, BASE + MARKET_H, MARKET_FRONT + 0.22]} c={CREAM} />
      <Box s={[MARKET.x1 - MARKET.x0, 0.8, 0.26]} p={[(MARKET.x0 + MARKET.x1) / 2, BASE + MARKET_H + 0.58, MARKET_FRONT + 0.05]} c={MARKET_WALL} />
      {bays.map((x) => (
        <Bay key={x} x={x} arch={arch} win={win} />
      ))}
      {[MARKET.x0 + 0.2, ...bays.filter((_, i) => i % 2 === 0).map((x) => x + BAY / 2), MARKET.x1 - 0.2].map((x) => (
        <Urn key={x} p={[x, BASE + MARKET_H + 0.98, MARKET_FRONT + 0.05]} />
      ))}

      {/* the gate: two towers with domes, the passage, the name over it */}
      {[gx0 - 0.7, gx1 + 0.7].map((x) => (
        <group key={x} position={[x, BASE, MARKET_FRONT + 0.35]}>
          <Box s={[1.6, MARKET_H + 2.4, 1.3]} p={[0, (MARKET_H + 2.4) / 2, 0]} c={CREAM} />
          <Box s={[1.9, 0.3, 1.6]} p={[0, MARKET_H + 2.5, 0]} c={C.PALACE_GRANITE} />
          <mesh geometry={sphere(0.72, 16, 12)} material={mat(C.PALACE_DOME, { rough: 0.55 })} position={[0, MARKET_H + 3.1, 0]} scale={[1, 1.3, 1]} castShadow />
          <Cyl rt={0.03} rb={0.08} h={0.6} p={[0, MARKET_H + 4.25, 0]} c={C.SILK_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
          <Box s={[0.8, 1.4, 0.06]} p={[0, MARKET_H + 0.4, 0.66]} material={win} shadow={false} />
        </group>
      ))}
      <Box s={[GATE.w, MARKET_H + 1.4 - 5.2, 3.3]} p={[GATE.x, BASE + 5.2 + (MARKET_H + 1.4 - 5.2) / 2, MARKET_FRONT - 1.65]} c={MARKET_WALL} />
      <Box s={[GATE.w + 0.4, 0.3, 0.5]} p={[GATE.x, BASE + 5.15, MARKET_FRONT + 0.1]} c={CREAM} />
      <Box s={[GATE.w + 0.6, 0.36, 0.7]} p={[GATE.x, BASE + MARKET_H + 1.4, MARKET_FRONT - 0.1]} c={CREAM} />
      <mesh geometry={gable(GATE.w + 0.2, 1.3, 0.4)} material={mat(CREAM)} position={[GATE.x, BASE + MARKET_H + 1.58, MARKET_FRONT - 0.05]} castShadow />
      <Sign p={[GATE.x, BASE + 6.6, MARKET_FRONT + 0.06]} w={GATE.w - 0.6} h={1.6} spec={spec} frame={C.PALACE_GRANITE} depth={0.08} />
      {/* the passage: a lit hall at the back, ledges of baskets either side, garlands hung from the beam */}
      <Box s={[GATE.w, 5.2, 0.2]} p={[GATE.x, BASE + 2.6, MARKET_FRONT - 3.3]} material={arch} />
      {[gx0, gx1].map((edge, i) => {
        const s = i === 0 ? 1 : -1
        return (
          <group key={edge}>
            <Box s={[0.2, 5.2, 3.3]} p={[edge, BASE + 2.6, MARKET_FRONT - 1.65]} c={MARKET_WALL} />
            <Box s={[LEDGE, 0.6, 3.1]} p={[edge + (s * LEDGE) / 2, BASE + 0.3, MARKET_FRONT - 1.6]} c={C.PALACE_GRANITE} />
            {[0.5, 1.4, 2.4].map((dz, k) => (
              <group key={dz}>
                <Cyl rt={0.36} rb={0.28} h={0.22} p={[edge + (s * LEDGE) / 2, BASE + 0.71, MARKET_FRONT - dz]} c="#A07A44" rough={0.95} seg={12} />
                <Heap p={[edge + (s * LEDGE) / 2, BASE + 0.8, MARKET_FRONT - dz]} c={['#F2A51A', '#FFF7E8', '#C4252F'][(k + i) % 3]} r={0.32} h={0.2} />
              </group>
            ))}
          </group>
        )
      })}
      {Array.from({ length: 9 }, (_, i) => (
        <Cyl key={i} rt={0.045} h={1.5} p={[gx0 + 0.6 + i * ((GATE.w - 1.2) / 8), BASE + 4.3, MARKET_FRONT - 0.3]} c={i % 2 ? '#F2A51A' : '#FFF7E8'} grade={false} seg={6} shadow={false} />
      ))}
    </group>
  )
}

function Heap({ p, c, r = 0.32, h = 0.4 }: { p: V3; c: string; r?: number; h?: number }) {
  return <mesh geometry={cyl(0.01, r, h, 10)} material={mat(c, { rough: 0.95 })} position={[p[0], p[1] + h / 2, p[2]]} castShadow />
}

/** Guru Sweet Mart: an open shopfront in the market's corner, trays of Mysore Pak on the counter. */
function GuruSweets() {
  const back = useRoom('#E8D6B0', 'tube')
  const pak = mat('#E2A83A', { rough: 0.7 })
  const pakDark = mat('#C98A2B', { rough: 0.7 })
  const { x, w } = GURU
  const z = MARKET_FRONT
  const trays: [number, number][] = []
  for (let i = 0; i < 5; i++) trays.push([x - w / 2 + 1.3 + i * 1.35, z + 0.35])
  return (
    <group>
      <Box s={[w - 0.6, 3.3, 0.1]} p={[x, BASE + 1.65, z - 2.75]} material={back} />
      {[-1, 1].map((s) => (
        <Box key={s} s={[0.45, 3.5, 2.8]} p={[x + s * (w / 2 - 0.22), BASE + 1.75, z - 1.4]} c={CREAM} />
      ))}
      {/* shelves of boxed sweets */}
      {[1.2, 1.9, 2.6].map((y) =>
        Array.from({ length: 9 }, (_, i) => (
          <Box key={`${y}-${i}`} s={[0.6, 0.32, 0.3]} p={[x - w / 2 + 1.0 + i * 0.75, BASE + y, z - 2.55]} c={['#C4252F', '#F2E3B8', '#E8B21C'][(i + Math.round(y * 10)) % 3]} grade={false} shadow={false} />
        )),
      )}
      <Box s={[w - 0.8, 0.95, 0.78]} p={[x, BASE + 0.48, z + 0.36]} c="#5A3B22" rough={0.6} />
      <Box s={[w - 0.8, 0.06, 0.82]} p={[x, BASE + 0.98, z + 0.36]} {...STEEL} />
      <Box s={[w - 0.8, 0.42, 0.06]} p={[x, BASE + 1.22, z + 0.06]} material={glassMat()} shadow={false} />
      {trays.map(([tx, tz], i) => (
        <group key={i} position={[tx, BASE + 1.02, tz]}>
          <Box s={[1.1, 0.04, 0.62]} {...STEEL} />
          {Array.from({ length: 12 }, (_, k) => (
            <mesh key={k} geometry={rbox(0.22, 0.12, 0.17, 0.02)} material={k % 5 === 0 ? pakDark : pak} position={[-0.38 + (k % 4) * 0.25, 0.08, -0.19 + Math.floor(k / 4) * 0.19]} castShadow />
          ))}
        </group>
      ))}
      <Sign
        p={[x, BASE + 3.85, z + 0.08]}
        w={w - 1.0}
        h={0.72}
        spec={{ title: 'GURU SWEET MART', kn: 'ಗುರು ಸ್ವೀಟ್ ಮಾರ್ಟ್', sub: 'MYSORE PAK', bg: '#1F4E3D', fg: '#F4D27A' }}
        frame={C.WOOD}
        depth={0.06}
      />
      <Box s={[0.9, 0.08, 0.2]} p={[x - 2, BASE + 3.2, z - 0.4]} material={lampMat()} shadow={false} />
      <Box s={[0.9, 0.08, 0.2]} p={[x + 2, BASE + 3.2, z - 0.4]} material={lampMat()} shadow={false} />
    </group>
  )
}

// --- the sellers on the market footpath ------------------------------------------------------------

const CLOTH: Record<(typeof STALLS)[number][1], [string, string]> = {
  mallige: ['#2F6B4F', '#F3E6C8'],
  betel: ['#C4252F', '#F3E6C8'],
  banana: ['#1F4E8C', '#F3E6C8'],
  kumkum: ['#E07A1F', '#F3E6C8'],
}

function Stall({ x, kind }: { x: number; kind: (typeof STALLS)[number][1] }) {
  const cloth = CLOTH[kind]
  const r = rng(Math.round(x * 13) + 5)
  return (
    <group position={[x, BASE, STALL_Z]}>
      <Box s={[4.2, 0.9, 1.6]} p={[0, 0.45, 0]} c={C.WOOD} rough={0.8} />
      <Box s={[4.4, 0.06, 1.8]} p={[0, 0.93, 0]} c={cloth[1]} grade={false} />
      {[-2, 2].map((s) => (
        <group key={s}>
          <Cyl rt={0.05} h={2.6} p={[s, 1.3, -0.7]} c="#4B3A2A" seg={6} />
          <Cyl rt={0.05} h={2.2} p={[s, 1.1, 0.8]} c="#4B3A2A" seg={6} />
        </group>
      ))}
      <Box s={[4.1, 0.06, 0.06]} p={[0, 2.18, 0.8]} c="#4B3A2A" grade={false} />
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} s={[0.55, 0.04, 2.0]} p={[-1.92 + i * 0.55, 2.42, 0.05]} r={[0.18, 0, 0]} c={cloth[i % 2]} grade={false} shadow={false} />
      ))}
      {kind === 'mallige' && (
        <>
          {Array.from({ length: 8 }, (_, i) => (
            <Heap key={i} p={[-1.6 + (i % 4) * 1.05, 0.96, i < 4 ? 0.32 : -0.3]} c={['#FFFBF0', '#FFFBF0', '#F28C28', '#6E9E5A'][i % 4]} r={0.34} h={0.2} />
          ))}
          {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((hx) => (
            <Cyl key={hx} rt={0.04} h={1.0} p={[hx, 1.66, 0.82]} c={hx > 0.5 ? '#F28C28' : '#FFFBF0'} grade={false} seg={6} shadow={false} />
          ))}
        </>
      )}
      {kind === 'betel' &&
        Array.from({ length: 10 }, (_, i) => {
          const bx = -1.6 + (i % 5) * 0.8
          const bz = i < 5 ? 0.32 : -0.3
          return i % 5 === 4 ? (
            <Heap key={i} p={[bx, 0.96, bz]} c="#8A5A2B" r={0.28} h={0.2} />
          ) : (
            <group key={i}>
              {Array.from({ length: 3 + Math.floor(r() * 3) }, (_, k) => (
                <Box key={k} s={[0.5, 0.05, 0.34]} p={[bx, 0.99 + k * 0.055, bz]} r={[0, (k % 2) * 0.25, 0]} c={k % 2 ? '#4E8A3E' : '#5E9A44'} grade={false} shadow={false} />
              ))}
            </group>
          )
        })}
      {kind === 'banana' && (
        <>
          {[-1.4, -0.45, 0.5, 1.45].map((hx, i) => (
            <group key={hx} position={[hx, 1.5, 0.78]}>
              <Cyl rt={0.03} h={0.5} p={[0, 0.45, 0]} c="#5A4A2A" seg={6} />
              <Cyl rt={0.2} rb={0.3} h={0.75} p={[0, -0.1, 0]} c={i === 2 ? '#9DB64A' : '#E5C547'} rough={0.7} seg={10} />
            </group>
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <Box key={i} s={[0.32, 0.09, 0.12]} p={[-1.5 + (i % 6) * 0.6, 1.0, i < 6 ? 0.25 : -0.25]} r={[0, r() * 0.6, 0]} radius={0.04} c="#E9CB4E" grade={false} shadow={false} />
          ))}
        </>
      )}
      {kind === 'kumkum' &&
        Array.from({ length: 10 }, (_, i) => (
          <Heap key={i} p={[-1.7 + (i % 5) * 0.85, 0.96, i < 5 ? 0.35 : -0.3]} c={['#C4252F', '#E8B21C', '#C4252F', '#8E2A6A', '#E8B21C'][i % 5]} r={0.28} h={0.42 + r() * 0.1} />
        ))}
    </group>
  )
}

// --- the eateries ----------------------------------------------------------------------------------

type EateryLook = { wall: string; trim: string; h: number; roof: 'tile' | 'flat'; spec: SignSpec; awning?: [string, string]; room: 'warm' | 'tube' }

const LOOKS: Record<Eatery['id'], EateryLook> = {
  gtr: {
    wall: '#BCD6C1',
    trim: '#FFFDF6',
    h: 4.8,
    roof: 'tile',
    room: 'tube',
    spec: { title: 'GAYATHRI TIFFIN ROOM', kn: 'ಗಾಯತ್ರಿ ಟಿಫಿನ್ ರೂಂ', sub: 'MASALA DOSE · BISI BELE BATH · COFFEE', bg: '#F6EBD0', fg: '#7A2E1F' },
  },
  rrr: {
    wall: '#EADFC6',
    trim: '#2F6B4F',
    h: 6.8,
    roof: 'flat',
    room: 'tube',
    awning: ['#2F6B4F', '#F3E6C8'],
    spec: { title: 'HOTEL RRR', kn: 'ಹೋಟೆಲ್ ಆರ್ ಆರ್ ಆರ್', sub: 'ANDHRA MEALS · BIRYANI', bg: '#2F6B4F', fg: '#FFF6E5' },
  },
  hanumanthu: {
    wall: '#E9BD92',
    trim: '#FFFDF6',
    h: 6.6,
    roof: 'flat',
    room: 'warm',
    awning: ['#C4252F', '#F3E6C8'],
    spec: { title: 'HOTEL HANUMANTHU', kn: 'ಹನುಮಂತು ಹೋಟೆಲ್', sub: 'MUTTON PULAO · SINCE 1930', bg: '#8E2A3A', fg: '#FFF1D6' },
  },
  mylari: {
    wall: '#EFE5D1',
    trim: '#1F4E8C',
    h: 4.4,
    roof: 'tile',
    room: 'warm',
    spec: { title: 'VINAYAKA MYLARI', kn: 'ವಿನಾಯಕ ಮೈಲಾರಿ', sub: 'BUTTER DOSA · SINCE 1938', bg: '#FFF6E5', fg: '#1F4E8C' },
  },
}

const PITCH = 0.42

/** Mangalore-tiled roof, ridge along the street. Local: front wall at z = 0, body to z = d. */
function TileRoof({ id, w, d, y }: { id: string; w: number; d: number; y: number }) {
  const half = d / 2 + 0.45
  const rise = half * Math.tan(PITCH)
  const slope = half / Math.cos(PITCH)
  const tiles = texMat(`roof-mk-${id}`, () => repeated(roofTileTex(), (w + 0.8) / 2, slope / 2), { rough: 0.8 })
  return (
    <>
      <mesh geometry={rbox(w + 0.8, 0.12, slope)} material={tiles} position={[0, y + rise / 2, d / 2 - half / 2]} rotation={[-PITCH, 0, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(w + 0.8, 0.12, slope)} material={tiles} position={[0, y + rise / 2, d / 2 + half / 2]} rotation={[PITCH, 0, 0]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={gable(d, rise, 0.2)} material={mat(CREAM)} position={[s * (w / 2 - 0.1), y, d / 2]} rotation={[0, Math.PI / 2, 0]} castShadow />
      ))}
    </>
  )
}

/** The shop: body behind an open porch, the upper floor carried over the porch on two piers, sign on the fascia. */
function Eatery({ e, children }: { e: Eatery; children?: ReactNode }) {
  const look = LOOKS[e.id]
  const room = useRoom(DARK_IN, look.room)
  const win = useRoom('#3B3A36', look.room)
  const { w, d } = e
  const H = look.h
  const P = 1.25 // porch depth
  const upper = H - 3.1
  const wins = Math.max(2, Math.floor(w / 2.6))
  return (
    // local +z goes away from the street; the front (porch edge) is at local z = 0
    <group position={[e.x, BASE, SHOP_FRONT]}>
      <Box s={[w, H, d - P]} p={[0, H / 2, P + (d - P) / 2]} c={look.wall} />
      {[-1, 1].map((s) => (
        <Box key={s} s={[0.5, 3.1, P]} p={[s * (w / 2 - 0.25), 1.55, P / 2]} c={look.wall} />
      ))}
      <Box s={[w, upper, P]} p={[0, 3.1 + upper / 2, P / 2]} c={look.wall} />
      <Box s={[w + 0.2, 0.22, P + 0.2]} p={[0, 3.1, P / 2]} c={look.trim} />
      {look.roof === 'flat' && (
        <>
          <Box s={[w + 0.2, 0.6, 0.22]} p={[0, H + 0.3, 0.05]} c={look.trim} />
          <Tank p={[w / 2 - 1.5, H, d - 2]} />
          {/* upper-floor windows, lit after dusk */}
          {Array.from({ length: wins }, (_, i) => (
            <group key={i}>
              <Box s={[1.0, 1.25, 0.06]} p={[-w / 2 + (w / wins) * (i + 0.5), 5.62, -0.03]} material={win} shadow={false} />
              <Box s={[1.25, 0.1, 0.3]} p={[-w / 2 + (w / wins) * (i + 0.5), 6.37, -0.12]} c={look.trim} />
            </group>
          ))}
        </>
      )}
      {look.roof === 'tile' && <TileRoof id={e.id} w={w} d={d} y={H} />}
      {/* inside: the lit room and the counter */}
      <Box s={[w - 1.2, 2.8, 0.06]} p={[0, 1.45, P - 0.02]} material={room} shadow={false} />
      <Box s={[w - 1.0, 1.0, 0.5]} p={[0, 0.5, P - 0.27]} c={C.WOOD} rough={0.7} />
      <Box s={[w - 0.9, 0.05, 0.56]} p={[0, 1.02, P - 0.27]} {...STEEL} />
      <Box s={[1.0, 0.08, 0.2]} p={[-w / 4, 2.95, P - 0.5]} material={lampMat()} shadow={false} />
      <Box s={[1.0, 0.08, 0.2]} p={[w / 4, 2.95, P - 0.5]} material={lampMat()} shadow={false} />
      <Sign p={[0, 3.1 + Math.min(upper, 1.7) / 2 + 0.05, -0.06]} r={[0, Math.PI, 0]} w={w - 1.0} h={Math.min(upper, 1.7) - 0.5} spec={look.spec} frame={look.trim} depth={0.07} />
      {look.awning && <Awning p={[0, 2.95, 0]} r={[0, Math.PI, 0]} w={w - 0.6} depth={1.1} a={look.awning[0]} b={look.awning[1]} drop={0.32} />}
      <group position={[0, 1.05, P - 0.27]}>{children}</group>
    </group>
  )
}

function Plate({ p, children }: { p: V3; children?: ReactNode }) {
  return (
    <group position={p}>
      <Cyl rt={0.2} h={0.025} c={C.STEEL} metal={0.8} rough={0.25} grade={false} seg={16} shadow={false} />
      {children}
    </group>
  )
}

/** GTR: masala dose rolled on steel plates, chutney, coffee in tumblers. */
function GtrCounter({ w }: { w: number }) {
  return (
    <>
      {[-3.2, -1.6, 0.4, 2.2].map((x) => (
        <Plate key={x} p={[x, 0.01, 0]}>
          <Cyl rt={0.07} h={0.38} p={[0, 0.08, 0]} r={[0, 0.5, Math.PI / 2]} c="#C7802E" rough={0.6} grade={false} seg={10} />
          <Cyl rt={0.045} h={0.03} p={[0.1, 0.03, 0.1]} c="#F3F0E4" grade={false} seg={10} shadow={false} />
          <Cyl rt={0.045} h={0.03} p={[-0.1, 0.03, 0.1]} c="#7FA65A" grade={false} seg={10} shadow={false} />
        </Plate>
      ))}
      {[-w / 2 + 1.0, -0.6, 1.3, 3.4].map((x) => (
        <group key={x} position={[x, 0, -0.08]}>
          <Cyl rt={0.05} rb={0.04} h={0.12} p={[0, 0.07, 0]} {...STEEL} seg={10} shadow={false} />
          <Cyl rt={0.08} h={0.05} p={[0, 0.03, 0]} {...STEEL} seg={10} shadow={false} />
        </group>
      ))}
    </>
  )
}

/** RRR: meals on banana leaves — rice, the curries in little cups, a papad. */
function RrrCounter() {
  return (
    <>
      {[-2.6, -0.9, 0.8, 2.5].map((x) => (
        <group key={x} position={[x, 0.01, 0]}>
          <Box s={[0.85, 0.012, 0.42]} c="#3F8F3A" rough={0.5} grade={false} shadow={false} />
          <Heap p={[-0.12, 0, 0]} c="#F7F3E6" r={0.13} h={0.08} />
          {['#D98A2B', '#B5352A', '#E8D6A0'].map((c, i) => (
            <Cyl key={c} rt={0.05} rb={0.045} h={0.05} p={[0.2, 0.03, -0.12 + i * 0.12]} c={c} grade={false} seg={10} shadow={false} />
          ))}
          <Cyl rt={0.11} h={0.01} p={[-0.3, 0.02, 0.06]} c="#EFD9A6" grade={false} seg={14} shadow={false} />
        </group>
      ))}
    </>
  )
}

/** Hanumanthu: a big pot of pulao at the counter. */
function HanumanthuCounter() {
  return (
    <>
      <Cyl rt={0.42} rb={0.36} h={0.42} p={[-1.2, 0.21, 0]} c="#A9AEB3" metal={0.7} rough={0.3} grade={false} seg={18} />
      <Heap p={[-1.2, 0.36, 0]} c="#B8844A" r={0.38} h={0.14} />
      {[0.5, 1.4, 2.3].map((x) => (
        <Plate key={x} p={[x, 0.01, 0]}>
          <Heap p={[0, 0.01, 0]} c="#B8844A" r={0.15} h={0.09} />
          <Cyl rt={0.05} h={0.05} p={[0.13, 0.03, 0.1]} c="#7A3A22" grade={false} seg={10} shadow={false} />
        </Plate>
      ))}
    </>
  )
}

/** Mylari: the dosa tawa, soft dosas with butter on top, a bucket of sagu. */
function MylariCounter() {
  return (
    <>
      <Box s={[1.4, 0.18, 0.5]} p={[-0.9, 0.09, 0]} c="#2B2B2B" metal={0.3} rough={0.6} grade={false} />
      <Cyl rt={0.42} h={0.03} p={[-0.9, 0.2, 0]} c="#1E1E1E" metal={0.6} rough={0.45} grade={false} seg={20} />
      {[-1.12, -0.7].map((x, i) => (
        <group key={x}>
          <Cyl rt={0.14} h={0.015} p={[x, 0.225, i ? 0.05 : -0.05]} c="#EBCB8E" grade={false} seg={14} shadow={false} />
          <mesh geometry={sphere(0.035, 8, 6)} material={mat('#FFF8E2', { grade: false })} position={[x, 0.245, i ? 0.05 : -0.05]} />
        </group>
      ))}
      {[0.6, 1.5].map((x) => (
        <Plate key={x} p={[x, 0.01, 0]}>
          {[0, 1].map((k) => (
            <Cyl key={k} rt={0.14} h={0.015} p={[k * 0.02, 0.025 + k * 0.016, 0]} c="#E7C384" grade={false} seg={14} shadow={false} />
          ))}
          <mesh geometry={sphere(0.04, 8, 6)} material={mat('#FFF8E2', { grade: false })} position={[0, 0.07, 0]} />
        </Plate>
      ))}
      <Cyl rt={0.18} rb={0.15} h={0.3} p={[2.2, 0.15, 0.02]} {...STEEL} seg={14} />
    </>
  )
}

/** Hanumanthu's wood fire on the footpath: a brick hearth, two pots of pulao, logs. */
function Hearth() {
  const ember = mat('#FF8A3A', { emissive: '#FF5A1A', emissiveIntensity: 1.3, grade: false })
  return (
    <group position={[POTS.x, BASE, POTS.z]}>
      <Box s={[2.7, 0.6, 1.25]} p={[0, 0.3, 0]} c="#9A4A32" rough={0.95} />
      {[-0.65, 0.65].map((x) => (
        <group key={x}>
          <Box s={[0.7, 0.24, 0.06]} p={[x, 0.3, -0.6]} material={ember} shadow={false} />
          <Cyl rt={0.55} rb={0.42} h={0.62} p={[x, 0.92, 0]} c="#8C8F92" metal={0.6} rough={0.4} grade={false} seg={18} />
          <Cyl rt={0.58} h={0.05} p={[x, 1.24, 0]} c="#6E7276" metal={0.6} rough={0.4} grade={false} seg={18} />
          <mesh geometry={sphere(0.52, 14, 8)} material={mat('#7D8185', { metal: 0.6, rough: 0.4, grade: false })} position={[x, 1.24, 0]} scale={[1, 0.22, 1]} />
        </group>
      ))}
      {[-0.4, 0, 0.4].map((dz, i) => (
        <Cyl key={dz} rt={0.07} h={1.1} p={[1.55 + i * 0.05, 0.08 + (i === 1 ? 0.13 : 0), dz * 0.6]} r={[Math.PI / 2, 0.2 * i, 0]} c="#5A3A22" rough={0.95} seg={8} />
      ))}
    </group>
  )
}

/** Steam off the pots: a few soft puffs rising and thinning, on a loop. */
function Steam({ p }: { p: V3 }) {
  const group = useRef<THREE.Group>(null!)
  const puffs = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        m: new THREE.MeshBasicMaterial({ color: '#F4F1EA', transparent: true, opacity: 0.3, depthWrite: false }),
        off: i / 7,
        dx: (Math.sin(i * 2.3) * 0.5) as number,
      })),
    [],
  )
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.22
    group.current.children.forEach((c, i) => {
      const k = (t + puffs[i].off) % 1
      c.position.set(puffs[i].dx * (0.4 + k), k * 2.4, Math.sin(k * 5 + i) * 0.15)
      c.scale.setScalar(0.2 + k * 0.6)
      ;(puffs[i].m as THREE.MeshBasicMaterial).opacity = 0.2 * Math.sin(k * Math.PI)
    })
  })
  return (
    <group ref={group} position={p}>
      {puffs.map((pf, i) => (
        <mesh key={i} geometry={sphere(0.5, 10, 8)} material={pf.m} />
      ))}
    </group>
  )
}

/** The churumuri cart: puffed rice heaped in a big vessel, the chopped things, the paper cones, an umbrella. */
function ChurumuriCart() {
  return (
    <group position={[CART.x, BASE, CART.z]}>
      <Box s={[2.2, 0.62, 1.1]} p={[0, 0.85, 0]} c="#2E6FA3" rough={0.6} />
      <Box s={[2.3, 0.06, 1.2]} p={[0, 1.19, 0]} c={C.WOOD} rough={0.7} />
      {[-0.6, 0.6].map((z) => (
        <Cyl key={z} rt={0.48} h={0.08} p={[0, 0.48, z]} r={[Math.PI / 2, 0, 0]} c="#3A3A3A" rough={0.7} grade={false} seg={18} />
      ))}
      {[-0.35, 0.35].map((z) => (
        <Cyl key={z} rt={0.03} h={0.9} p={[1.5, 1.0, z]} r={[0, 0, Math.PI / 2 - 0.15]} c={C.WOOD} seg={6} />
      ))}
      <Cyl rt={0.5} rb={0.4} h={0.32} p={[-0.45, 1.38, 0]} c="#B8BDC2" metal={0.7} rough={0.3} grade={false} seg={18} />
      <Heap p={[-0.45, 1.52, 0]} c="#F2E8CF" r={0.48} h={0.32} />
      {[
        ['#C9748A', 0.2, -0.3],
        ['#D2402F', 0.55, -0.3],
        ['#4E8A3E', 0.2, 0.05],
        ['#E07A1F', 0.55, 0.05],
      ].map(([c, x, z]) => (
        <group key={c as string}>
          <Cyl rt={0.14} rb={0.11} h={0.09} p={[x as number, 1.27, z as number]} {...STEEL} seg={12} shadow={false} />
          <Heap p={[x as number, 1.3, z as number]} c={c as string} r={0.12} h={0.06} />
        </group>
      ))}
      {[0.3, 0.42, 0.54].map((x, i) => (
        <mesh key={x} geometry={sphere(0.045, 8, 6)} material={mat('#B9C43A', { grade: false })} position={[x, 1.26, 0.36 + (i % 2) * 0.05]} />
      ))}
      <Cyl rt={0.11} h={0.2} p={[0.85, 1.32, 0.3]} c="#9AA0A6" metal={0.5} rough={0.4} grade={false} seg={10} />
      {[0.8, 0.88, 0.92].map((x, i) => (
        <mesh key={x} geometry={cyl(0.09, 0.005, 0.3, 8)} material={mat('#D8D2C2', { grade: false })} position={[x, 1.52, 0.27 + i * 0.03]} rotation={[Math.PI, 0, 0.1 * i]} />
      ))}
      <Cyl rt={0.03} h={1.6} p={[0.95, 2.0, -0.45]} c="#5A5A5A" seg={6} />
      <mesh geometry={cyl(0.04, 1.15, 0.38, 16)} material={mat('#C4252F', { rough: 0.8 })} position={[0.95, 2.92, -0.45]} castShadow />
      <Box s={[0.14, 0.16, 0.14]} p={[0.95, 2.6, -0.45]} material={lampMat()} shadow={false} />
      <Sign p={[0, 0.85, -0.57]} r={[0, Math.PI, 0]} w={1.5} h={0.48} spec={{ title: 'CHURUMURI', kn: 'ಚುರುಮುರಿ', bg: '#FFF6E5', fg: '#C4252F' }} frame="#2E6FA3" depth={0.04} />
    </group>
  )
}

// --- the rest of the old town -----------------------------------------------------------------------

const HOUSE_WALLS = ['#E9D8B4', '#CFE0D2', '#F1C9A5', '#E3E0D5', '#F3E1A6', '#D9C7E0', '#E8B9A0']
const SHOPS: SignSpec[] = [
  { title: 'SANDAL AGARBATHI', kn: 'ಅಗರಬತ್ತಿ', bg: '#3D2A5C', fg: '#F4E3B0' },
  { title: 'SILK SAREES', kn: 'ರೇಷ್ಮೆ ಸೀರೆ', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
  { title: 'BANGLE STORE', kn: 'ಬಳೆ ಅಂಗಡಿ', bg: '#1F4E8C', fg: '#FFF6E5' },
  { title: 'PROVISION STORES', kn: 'ದಿನಸಿ ಅಂಗಡಿ', bg: '#F3E1A6', fg: '#3A2E25' },
  { title: 'BRASS & COPPER', kn: 'ಹಿತ್ತಾಳೆ ಪಾತ್ರೆ', bg: '#2F6B4F', fg: '#F4D27A' },
]

/** A run of narrow old-town shop-houses. face 1: front at z = front facing +Z; face −1: facing −Z. */
function HouseRow({ x0, x1, front, face, seed }: { x0: number; x1: number; front: number; face: 1 | -1; seed: number }) {
  const r = rng(seed)
  const win = useRoom('#3B3A36', 'warm')
  const houses: { cx: number; w: number; h: number; wall: string; shop: SignSpec | null }[] = []
  let x = x0
  let n = 0
  while (x < x1 - 1) {
    const w = Math.min(5 + r() * 2.5, x1 - x)
    houses.push({ cx: x + w / 2, w, h: 5 + Math.floor(r() * 3) * 1.4, wall: HOUSE_WALLS[Math.floor(r() * HOUSE_WALLS.length)], shop: r() > 0.45 ? SHOPS[(seed + n) % SHOPS.length] : null })
    x += w
    n++
  }
  return (
    <>
      {houses.map((hs, i) => (
        <group key={i} position={[hs.cx, BASE, front]} rotation={[0, face === 1 ? 0 : Math.PI, 0]}>
          <Box s={[hs.w - 0.06, hs.h, 10]} p={[0, hs.h / 2, -5]} c={hs.wall} />
          <Box s={[hs.w, 0.3, 0.34]} p={[0, hs.h, 0.08]} c="#F7F1E3" />
          <Box s={[hs.w, 0.2, 0.5]} p={[0, 3.0, 0.2]} c="#F7F1E3" />
          {hs.shop ? <Shutter p={[0, 1.35, 0.04]} w={hs.w - 1.4} h={2.5} /> : <Box s={[1.1, 2.2, 0.08]} p={[-hs.w / 4, 1.1, 0.04]} c={C.WOOD} />}
          <DoorNo p={hs.shop ? [hs.w / 2 - 0.42, 2.25, 0.012] : [-hs.w / 4 + 0.9, 1.95, 0.012]} text={doorNumber(seed, i)} />
          {hs.shop && <Sign p={[0, 2.68, 0.1]} w={hs.w - 1.2} h={0.5} spec={hs.shop} frame={C.GRILLE} depth={0.05} />}
          {Array.from({ length: hs.h > 6 ? 2 : 1 }, (_, k) => (
            <group key={k}>
              {[-hs.w / 4, hs.w / 4].map((wx) => (
                <group key={wx}>
                  <Box s={[0.95, 1.2, 0.06]} p={[wx, 4.0 + k * 1.4, 0.03]} material={win} shadow={false} />
                  <Box s={[1.2, 0.1, 0.32]} p={[wx, 4.7 + k * 1.4, 0.15]} c="#F7F1E3" />
                </group>
              ))}
            </group>
          ))}
        </group>
      ))}
    </>
  )
}

// --- Chikka Gadiyara: the little clock tower -------------------------------------------------------

const TOWER_CREAM = '#F3E8CF'
const TOWER_TRIM = '#B8503A'
const TOWER_STONE = '#9C958A'
const RECESS = '#5A4A42'
const DIAL_R = 0.62

/** Arched recesses on all four faces of a square storey: w wide, h tall from y, the face `out` from the axis. */
function Arches({ y, w, h, out }: { y: number; w: number; h: number; out: number }) {
  return (
    <>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <Box s={[w, h - w / 2, 0.16]} p={[0, y + (h - w / 2) / 2, out]} c={RECESS} grade={false} shadow={false} />
          <Cyl rt={w / 2} h={0.16} p={[0, y + h - w / 2, out]} r={[Math.PI / 2, 0, 0]} c={RECESS} grade={false} shadow={false} seg={14} />
        </group>
      ))}
    </>
  )
}

/** Dufferin Clock Tower (1886): slimmer and older than Dodda Gadiyara, on a tiled island with a low rail and four lamps.
 *  The hands stand still; the real clock has stopped more than once. */
function ChikkaGadiyara() {
  useFontsReady()
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: dialTexture(), roughness: 0.55 }), [])
  const faceGeo = useMemo(() => new THREE.CircleGeometry(DIAL_R * 0.98, 36), [])
  const kota = mat(KOTA, { rough: 0.85 })
  const DIAL_Y = 9.1
  const DIAL_OUT = 1.06
  return (
    <group position={[CHIKKA.x, 0, CHIKKA.z]}>
      {/* the island: a kerb ring and tiles, at footpath height */}
      <Cyl rt={CHIKKA.r} h={BASE} p={[0, BASE / 2, 0]} c="#BDB6A6" rough={0.8} seg={40} />
      <mesh geometry={cyl(CHIKKA.r - 0.25, CHIKKA.r - 0.25, 0.02, 40)} material={kota} position={[0, BASE + 0.01, 0]} receiveShadow />
      {Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).map((a) => (
        <Cyl key={a} rt={0.05} h={0.7} p={[Math.cos(a) * (CHIKKA.r - 0.3), BASE + 0.35, Math.sin(a) * (CHIKKA.r - 0.3)]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} seg={6} shadow={false} />
      ))}
      <mesh geometry={torus(CHIKKA.r - 0.3, 0.035)} material={mat(C.GRILLE, { metal: 0.4, rough: 0.5, grade: false })} position={[0, BASE + 0.68, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {[0, 1, 2, 3].map((k) => {
        const a = Math.PI / 4 + (k * Math.PI) / 2
        return (
          <group key={k} position={[Math.cos(a) * 2.3, BASE, Math.sin(a) * 2.3]}>
            <Cyl rt={0.05} rb={0.08} h={2.6} p={[0, 1.3, 0]} c="#24262B" metal={0.5} rough={0.5} grade={false} seg={8} />
            <mesh geometry={sphere(0.2, 10, 8)} material={lampMat()} position={[0, 2.75, 0]} />
          </group>
        )
      })}
      <group position={[0, BASE, 0]}>
        {/* plinth and steps */}
        <Box s={[3.0, 0.35, 3.0]} p={[0, 0.175, 0]} c={TOWER_STONE} />
        <Box s={[2.6, 0.35, 2.6]} p={[0, 0.525, 0]} c={TOWER_STONE} />
        {/* base storey, arched on every side */}
        <Box s={[2.2, 3.4, 2.2]} p={[0, 0.7 + 1.7, 0]} c={TOWER_CREAM} />
        <Arches y={0.9} w={1.0} h={2.6} out={1.11} />
        <Box s={[2.5, 0.25, 2.5]} p={[0, 4.2, 0]} c={TOWER_TRIM} />
        {/* the shaft, with slim pilasters at the corners */}
        <Box s={[1.8, 3.2, 1.8]} p={[0, 4.3 + 1.6, 0]} c={TOWER_CREAM} />
        {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Box key={`${i}${j}`} s={[0.22, 3.2, 0.22]} p={[i * 0.86, 5.9, j * 0.86]} c={TOWER_TRIM} />))}
        <Arches y={5.0} w={0.55} h={1.7} out={0.91} />
        <Box s={[2.2, 0.22, 2.2]} p={[0, 7.6, 0]} c={TOWER_TRIM} />
        {/* the clock storey */}
        <Box s={[2.0, 2.2, 2.0]} p={[0, 7.7 + 1.1, 0]} c={TOWER_CREAM} />
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
            <Cyl rt={DIAL_R + 0.1} h={0.1} p={[0, DIAL_Y - BASE, DIAL_OUT - 0.04]} r={[Math.PI / 2, 0, 0]} c={C.PALACE_GOLD} metal={0.5} rough={0.4} grade={false} seg={24} />
            <mesh geometry={faceGeo} material={face} position={[0, DIAL_Y - BASE, DIAL_OUT + 0.02]} />
            {/* stopped at twenty to four (φ: clockwise from twelve, as you face the dial) */}
            {([[1.92, 0.36, 0.06, 0.04], [4.19, 0.52, 0.045, 0.05]] as const).map(([phi, len, wid, out]) => (
              <Box key={phi} s={[wid, len, 0.02]} p={[(Math.sin(phi) * len) / 2, DIAL_Y - BASE + (Math.cos(phi) * len) / 2, DIAL_OUT + out]} r={[0, 0, -phi]} c="#2B2B2B" grade={false} shadow={false} />
            ))}
          </group>
        ))}
        <Box s={[2.3, 0.22, 2.3]} p={[0, 9.9, 0]} c={TOWER_TRIM} />
        {/* an open cupola on four columns, a little dome and a finial */}
        {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Cyl key={`c${i}${j}`} rt={0.09} h={1.3} p={[i * 0.72, 10.65, j * 0.72]} c={TOWER_CREAM} seg={8} />))}
        <Box s={[1.9, 0.18, 1.9]} p={[0, 11.35, 0]} c={TOWER_TRIM} />
        <mesh geometry={sphere(0.82, 16, 10)} material={mat(TOWER_CREAM, { rough: 0.55 })} position={[0, 11.45, 0]} scale={[1, 1.15, 1]} castShadow />
        <Cyl rt={0.03} rb={0.12} h={0.8} p={[0, 12.75, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
      </group>
    </group>
  )
}

// --- Brahmin's Soda Factory (really in Mandi Mohalla, off Old Bank Road) -----------------------------

/** A narrow shop-house: a green counter with a marble top, racks of marble-stoppered bottles, the old blue board. */
function SodaFactory() {
  const dark = useRoom(DARK_IN, 'warm')
  const win = useRoom('#3B3A36', 'warm')
  const glass = useMemo(() => mat('#5E9C7A', { rough: 0.2, metal: 0.1, grade: false }), [])
  const red = useMemo(() => mat('#C4503A', { rough: 0.5, grade: false }), [])
  const { x, w } = SODA
  const h = 6.6
  const bottles: [number, number][] = []
  for (const y of [1.55, 2.05]) for (let i = 0; i < 9; i++) bottles.push([-w / 2 + 0.9 + i * ((w - 1.8) / 8), y])
  return (
    <group position={[x, BASE, SHOP_FRONT + 0.4]} rotation={[0, Math.PI, 0]}>
      <Box s={[w - 0.06, h, 10]} p={[0, h / 2, -5]} c="#CFE0D2" />
      <Box s={[w, 0.3, 0.34]} p={[0, h, 0.08]} c="#F7F1E3" />
      {/* the open shop: a lit room behind the counter */}
      <Box s={[w - 0.9, 2.75, 0.06]} p={[0, 1.38, 0.03]} material={dark} shadow={false} />
      {[-1, 1].map((sx) => (
        <Box key={sx} s={[0.35, 2.75, 0.3]} p={[sx * (w / 2 - 0.27), 1.38, 0.12]} c="#F7F1E3" />
      ))}
      {/* shelves of bottles against the back */}
      {[1.38, 1.88].map((y) => (
        <Box key={y} s={[w - 1.2, 0.05, 0.22]} p={[0, y, 0.12]} c={C.WOOD} shadow={false} />
      ))}
      {bottles.map(([bx, by]) => (
        <group key={`${bx},${by}`} position={[bx, by, 0.14]}>
          <mesh geometry={cyl(0.065, 0.065, 0.26, 8)} material={glass} position={[0, 0.13, 0]} />
          <mesh geometry={cyl(0.03, 0.05, 0.1, 8)} material={glass} position={[0, 0.31, 0]} />
        </group>
      ))}
      {/* the counter: green wood, a marble top, an ice-cream tub and a crate of soda on it */}
      <Box s={[w - 1.0, 1.0, 0.6]} p={[0, 0.5, 0.42]} c="#3F6E5A" />
      <Box s={[w - 0.8, 0.07, 0.76]} p={[0, 1.035, 0.42]} c="#EEEBE4" rough={0.3} />
      <Cyl rt={0.24} h={0.34} p={[-1.4, 1.24, 0.42]} c="#E9E4DA" metal={0.5} rough={0.3} grade={false} seg={14} />
      <Box s={[0.9, 0.22, 0.5]} p={[0.9, 1.18, 0.42]} c="#8C3A2A" />
      {[-0.27, 0, 0.27].flatMap((dx) => [-0.1, 0.1].map((dz) => (
        <group key={`${dx},${dz}`} position={[0.9 + dx, 1.29, 0.42 + dz]}>
          <mesh geometry={cyl(0.055, 0.055, 0.24, 8)} material={glass} position={[0, 0.12, 0]} />
          <mesh geometry={cyl(0.03, 0.03, 0.04, 6)} material={red} position={[0, 0.26, 0]} />
        </group>
      )))}
      <Sign p={[0, 3.3, 0.12]} w={w - 0.5} h={0.8} spec={{ title: 'BRAHMIN’S SODA FACTORY', sub: 'SINCE 1934 · SARSAPARILLA · ICE CREAM', bg: '#1F4E8C', fg: '#FFF6E5' }} frame={C.GRILLE} depth={0.06} />
      <Box s={[w, 0.2, 0.5]} p={[0, 3.85, 0.2]} c="#F7F1E3" />
      {[-w / 4, w / 4].map((wx) => (
        <group key={wx}>
          <Box s={[0.95, 1.2, 0.06]} p={[wx, 4.9, 0.03]} material={win} shadow={false} />
          <Box s={[1.2, 0.1, 0.32]} p={[wx, 5.6, 0.15]} c="#F7F1E3" />
        </group>
      ))}
    </group>
  )
}

// --- the two hostels at the east end (really on Dewans Road) ---------------------------------------

const OCHRE_WALL = '#EBCB8B'
const LIME = '#F7F1E3'
const SHUTTER_GREEN = '#2F6B4F'

/** Roambay Hostels: an old two-storey house, symmetrical, with a red door under a small portico. Faces −Z. */
function Roambay() {
  const { x, w } = ROAMBAY
  const H = 7.4
  const balusters = Math.floor((w - 1.4) / 0.42)
  return (
    <group position={[x, BASE, SHOP_FRONT + 0.4]} rotation={[0, Math.PI, 0]}>
      <Box s={[w - 0.06, H, 10]} p={[0, H / 2, -5]} c={OCHRE_WALL} />
      <Box s={[w, 0.55, 0.3]} p={[0, 0.275, 0.1]} c="#B98F5A" />
      <Box s={[w + 0.1, 0.24, 0.36]} p={[0, 3.6, 0.12]} c={LIME} />
      <Box s={[w + 0.2, 0.32, 0.5]} p={[0, H - 0.1, 0.2]} c={LIME} />
      {/* balustraded parapet with corner pedestals */}
      <Box s={[w, 0.1, 0.24]} p={[0, H + 0.11, 0.05]} c={LIME} />
      {Array.from({ length: balusters }, (_, i) => (
        <Box key={i} s={[0.11, 0.5, 0.11]} p={[-w / 2 + 0.7 + (i + 0.5) * ((w - 1.4) / balusters), H + 0.41, 0.05]} c={LIME} shadow={false} />
      ))}
      <Box s={[w + 0.1, 0.12, 0.3]} p={[0, H + 0.72, 0.05]} c={LIME} />
      {[-1, 1].map((sx) => (
        <Box key={sx} s={[0.55, 0.95, 0.5]} p={[sx * (w / 2 - 0.27), H + 0.4, 0.05]} c={LIME} />
      ))}
      <Box s={[3.0, 0.8, 0.3]} p={[0, H + 1.15, 0.05]} c={LIME} />
      <Box s={[3.3, 0.14, 0.4]} p={[0, H + 1.6, 0.05]} c="#B98F5A" />
      {/* the red door, a step, and the portico over it */}
      <Box s={[2.4, 0.14, 0.6]} p={[0, 0.07, 0.3]} c="#C9B79A" />
      <Door p={[0, 0.14, 0]} w={1.5} h={2.6} c="#A8322B" frame={LIME} />
      {[-1.35, 1.35].map((px) => (
        <group key={px}>
          <Cyl rt={0.15} rb={0.18} h={2.95} p={[px, 1.6, 0.75]} c={LIME} rough={0.6} />
          <Box s={[0.42, 0.14, 0.42]} p={[px, 0.07, 0.75]} c={LIME} />
          <Box s={[0.42, 0.16, 0.42]} p={[px, 3.12, 0.75]} c={LIME} />
        </group>
      ))}
      <Box s={[3.4, 0.24, 1.15]} p={[0, 3.3, 0.5]} c={LIME} />
      <Sign
        p={[0, 4.18, 0.06]}
        w={4.4}
        h={0.74}
        spec={{ title: 'ROAMBAY HOSTELS', sub: 'BACKPACKERS · DORMS · LIBRARY', bg: '#7A2E2A', fg: '#F4E3B0', logo: LOGOS.roambay }}
        frame="#5A3A22"
        depth={0.08}
      />
      {/* tall windows with green shutters, below; plainer ones above */}
      {[-4.4, -2.75, 2.75, 4.4].map((wx) => (
        <group key={wx}>
          <Win p={[wx, 1.85, 0]} w={0.95} h={1.9} frame={LIME} grille shade={false} />
          {[-1, 1].map((sx) => (
            <Box key={sx} s={[0.44, 1.9, 0.05]} p={[wx + sx * 0.78, 1.85, 0.03]} c={SHUTTER_GREEN} shadow={false} />
          ))}
        </group>
      ))}
      {[-4.4, -1.4, 1.4, 4.4].map((wx) => (
        <Win key={wx} p={[wx, 5.45, 0]} w={1.0} h={1.6} frame={LIME} shadeColor="#B98F5A" curtain={wx < 0 ? '#E9E4DA' : null} />
      ))}
      {[-2.15, 2.15].map((px) => (
        <Pot key={px} p={[px, 0, 0.45]} s={1.15} />
      ))}
    </group>
  )
}

/** Xplorest: a plain three-storey block across the lane. Faces +Z. */
function Xplorest() {
  const { x, w } = XPLOREST
  const FH = 3.2
  return (
    <group position={[x, BASE, MARKET_FRONT]}>
      <Box s={[w - 0.06, FH * 3, 10]} p={[0, (FH * 3) / 2, -5]} c="#DCE3E6" />
      {[1, 2].map((f) => (
        <Box key={f} s={[w + 0.16, 0.22, 0.34]} p={[0, f * FH, 0.1]} c={LIME} />
      ))}
      <group position={[0, 0, -5]}>
        <Parapet w={w - 0.06} d={10} wall="#DCE3E6" trim={LIME} y={FH * 3} />
        <Tank p={[w / 2 - 1.5, FH * 3, -3.2]} />
      </group>
      <Door p={[-2.5, 0, 0]} w={1.2} h={2.3} c="#1F4E8C" frame={LIME} />
      <Win p={[1.1, 1.45, 0]} w={3.2} h={1.6} frame="#1F4E8C" shade={false} />
      <Sign p={[0, 2.86, 0.06]} w={6.4} h={0.8} spec={{ title: 'XPLOREST', sub: 'BACKPACKERS HOSTEL', bg: '#FFF6E5', fg: '#1F4E8C', logo: LOGOS.xplorest }} frame={LIME} depth={0.08} />
      {[1, 2].map((f) =>
        [-2, 2].map((wx) => <Win key={`${f}${wx}`} p={[wx, f * FH + 1.65, 0]} w={1.3} h={1.45} frame={LIME} curtain={(f + wx) % 3 === 0 ? '#D9846B' : null} />),
      )}
    </group>
  )
}

function LampPost({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, BASE + 0.02, z]}>
      <Cyl rt={0.07} rb={0.11} h={3.6} p={[0, 1.8, 0]} c="#24262B" metal={0.5} rough={0.5} grade={false} seg={10} />
      <Box s={[0.42, 0.5, 0.42]} p={[0, 3.8, 0]} material={lampMat()} />
      <Box s={[0.56, 0.1, 0.56]} p={[0, 4.1, 0]} c="#24262B" metal={0.5} grade={false} />
    </group>
  )
}

function PostSign({ p, rot, spec, w = 3.2 }: { p: V3; rot: number; spec: SignSpec; w?: number }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {[-1, 1].map((s) => (
        <Box key={s} s={[0.12, 2.3, 0.12]} p={[s * (w / 2 - 0.15), 1.15, -0.06]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} />
      ))}
      <Sign p={[0, 1.8, 0]} w={w} h={1.0} spec={spec} frame={C.WALL_WHITE} depth={0.06} />
    </group>
  )
}

const KERBS: [number, number, number, number][] = [
  [-60, -ROAD - 0.13, 60, -ROAD - 0.13],
  [-60, ROAD + 0.13, 60, ROAD + 0.13],
]

const LAMPS: [number, number][] = [
  [-38, -5.0],
  [-21.8, -5.0],
  [-11, -5.0],
  [4.6, -5.0],
  [17, -5.0],
  [30, -5.0],
  [-28.2, 4.8],
  [-15.4, 4.8],
  [-3.6, 4.8],
  [15.4, 4.8],
  [27, 4.8],
]

export function MarketWorld() {
  const mylari = eatery('mylari')
  return (
    <>
      <StaticMerge>
        <Ground />
        <Market />
        <GuruSweets />
        {STALLS.map(([x, kind]) => (
          <Stall key={x} x={x} kind={kind} />
        ))}
        <Eatery e={eatery('gtr')}>
          <GtrCounter w={eatery('gtr').w} />
        </Eatery>
        <Eatery e={eatery('rrr')}>
          <RrrCounter />
        </Eatery>
        <Eatery e={eatery('hanumanthu')}>
          <HanumanthuCounter />
        </Eatery>
        <Eatery e={mylari}>
          <MylariCounter />
        </Eatery>
        {/* walls in the gaps between the eateries, so the row reads as one frontage */}
        {EATERIES.slice(0, -1).map((a, i) => {
          const b = EATERIES[i + 1]
          const x0 = a.x + a.w / 2
          const x1 = b.x - b.w / 2
          return <Box key={a.id} s={[x1 - x0, 2.4, 0.3]} p={[(x0 + x1) / 2, BASE + 1.2, SHOP_FRONT + 0.55]} c="#E3D9C2" />
        })}
        <Hearth />
        <ChurumuriCart />
        <HouseRow x0={-70} x1={MARKET.x0} front={MARKET_FRONT} face={1} seed={71} />
        <GardenHostel
          p={[RAHEES.x, BASE, MARKET_FRONT - 0.15]}
          w={RAHEES.w - 0.2}
          wall="#F1C9A5"
          accent="#2F6B4F"
          sign={{ title: 'RAHEES BI ROAMBAY', sub: 'RAHEES · BACKPACKER HOSTEL · GARDEN', bg: '#2F6B4F', fg: '#F4E3B0', logo: LOGOS.roambay }}
          seed={781}
        />
        <Xplorest />
        <HouseRow x0={XPLOREST.x + XPLOREST.w / 2} x1={70} front={MARKET_FRONT} face={1} seed={76} />
        <HouseRow x0={-70} x1={PLAZA.x0} front={SHOP_FRONT + 0.4} face={-1} seed={73} />
        <HouseRow x0={mylari.x + mylari.w / 2} x1={SODA.x - SODA.w / 2} front={SHOP_FRONT + 0.4} face={-1} seed={74} />
        <SodaFactory />
        <HouseRow x0={SODA.x + SODA.w / 2} x1={ROAMBAY.x - ROAMBAY.w / 2} front={SHOP_FRONT + 0.4} face={-1} seed={78} />
        <ChikkaGadiyara />
        <Roambay />
        <HouseRow x0={ROAMBAY.x + ROAMBAY.w / 2} x1={70} front={SHOP_FRONT + 0.4} face={-1} seed={77} />
        {ROAMBAY_BIKES.map(([bx, c]) => (
          <Bicycle key={bx} x={bx} z={SHOP_FRONT - 0.5} rot={0} color={c} />
        ))}
        {/* the plaza's back wall, and the houses behind it */}
        <Box s={[PLAZA.x1 - PLAZA.x0, 2.4, 0.4]} p={[(PLAZA.x0 + PLAZA.x1) / 2, BASE + 1.2, SHOP_FRONT + 7.2]} c={CREAM} />
        <Box s={[PLAZA.x1 - PLAZA.x0 + 0.2, 0.18, 0.6]} p={[(PLAZA.x0 + PLAZA.x1) / 2, BASE + 2.45, SHOP_FRONT + 7.2]} c={C.TERRACOTTA} />
        <HouseRow x0={PLAZA.x0} x1={PLAZA.x1} front={SHOP_FRONT + 9} face={-1} seed={75} />
        {SCOOTERS.map(([x, z, c]) => (
          <Scooter key={x} x={x} z={z} rot={0} color={c} />
        ))}
        {LAMPS.map(([x, z]) => (
          <LampPost key={`${x},${z}`} x={x} z={z} />
        ))}
        {MK_TREES.map((t) =>
          t.kind === 'rain' ? <RainTree key={t.seed} p={[t.x, BASE, t.z]} s={t.s} seed={t.seed} room={mkColliders} /> : <Gulmohar key={t.seed} p={[t.x, BASE + 0.05, t.z]} s={t.s} seed={t.seed} room={mkColliders} />,
        )}
        <PostSign p={[-30.5, BASE, 7.4]} rot={Math.PI} spec={{ title: 'SAYYAJI RAO ROAD', kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ', sub: 'DEVARAJA MOHALLA, MYSURU', bg: '#2F6B4F', fg: '#FFF6E5' }} />
        <Background seed={233} hill={[150, 260]} />
      </StaticMerge>
      <Steam p={[POTS.x, BASE + 1.4, POTS.z]} />
      <KerbLines runs={KERBS} />
      <Portal pose={MK_PORTAL} />
    </>
  )
}
