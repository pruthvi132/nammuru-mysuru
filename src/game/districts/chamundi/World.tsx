'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { lampMat, mat, texMat } from '../../materials'
import { cyl, plane, rbox, sphere } from '../../geometry'
import { paverTex, repeated, rng } from '../../textures'
import { Box, Cyl, Sign, type V3 } from '../../world/kit'
import { Bush, Gulmohar, RainTree } from '../../world/Trees'
import { Background } from '../../world/Background'
import { StaticMerge } from '../../world/StaticMerge'
import { Portal } from '../../world/Portal'
import { Palace } from '../../world/mysuru/Palace'
import {
  BOULDERS,
  CH_PORTAL,
  FOOT_Z,
  GOPURAM,
  MAHISHASURA,
  MONKEYS,
  NANDI,
  NANDI_STEP,
  RISE,
  RUN,
  SCRUB,
  SHRINE,
  STAIR,
  STALLS,
  STEPS,
  TERRACE,
  TOP_Z,
  VIEW,
  chGround,
  terrainHeight,
} from './layout'

const GRANITE = '#9C968C'
const GRANITE_DARK = '#7F796F'
const WASH = '#EFE0B4' // the gopuram's pale yellow
const WASH_DEEP = '#E2CC8E'
const KN_DIGITS = '೦೧೨೩೪೫೬೭೮೯'
const kn = (n: number) => String(n).replace(/\d/g, (d) => KN_DIGITS[+d])

// --- the hill ------------------------------------------------------------------------------------

/** The hillside: one big low-poly sheet, olive scrub and red earth with granite showing through. */
function Hill() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(260, 200, 130, 100)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i) - 20
      pos.setZ(i, z)
      pos.setY(i, terrainHeight(x, z) - 0.04)
    }
    const flat = g.toNonIndexed()
    g.dispose()
    flat.computeVertexNormals()
    // colour each face by how steep it is: grass on the gentle parts, earth and rock on the steep
    const p = flat.attributes.position as THREE.BufferAttribute
    const n = flat.attributes.normal as THREE.BufferAttribute
    const colors = new Float32Array(p.count * 3)
    const r = rng(41)
    const grass = new THREE.Color('#7E8B4E')
    const dry = new THREE.Color('#A49558')
    const earth = new THREE.Color('#9A6B46')
    const rock = new THREE.Color('#8E8A80')
    const c = new THREE.Color()
    for (let i = 0; i < p.count; i += 3) {
      const up = n.getY(i)
      const k = r()
      if (up < 0.78) c.copy(rock).lerp(earth, k * 0.6)
      else if (up < 0.9) c.copy(earth).lerp(dry, k)
      else c.copy(grass).lerp(dry, k * 0.7)
      for (let j = 0; j < 3; j++) colors.set([c.r, c.g, c.b], (i + j) * 3)
    }
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return flat
  }, [])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), [])
  return <mesh geometry={geometry} material={material} receiveShadow />
}

/** The foot of the hill: a paved forecourt with the stalls, and the plain beyond. */
function Forecourt() {
  const pavers = texMat('ch-pavers', () => repeated(paverTex(), 30, 12), { rough: 0.9 })
  return (
    <>
      <mesh geometry={plane(1400, 1400)} material={mat('#A9A07E', { grade: false })} position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={plane(110, 24)} material={pavers} position={[0, 0.02, FOOT_Z + 12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {/* the retaining wall along the foot, either side of the gateway */}
      {[-1, 1].map((s) => (
        <Box key={s} s={[50, 1.3, 0.8]} p={[s * (STAIR + 0.6 + 25), 0.65, FOOT_Z + 0.1]} c={GRANITE} rough={0.95} />
      ))}
      {[-38, -30, -20, -12, 12, 20, 30, 38].map((x, i) => (
        <Bush key={x} p={[x, 1.1, FOOT_Z - 1.4]} s={1.1} seed={1200 + i} />
      ))}
    </>
  )
}

// --- the steps -----------------------------------------------------------------------------------

/** A painted riser: turmeric yellow with kumkum dots, the way devotees leave the steps. */
function riserTex() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 32
  const g = c.getContext('2d')!
  g.fillStyle = '#E3B227'
  g.fillRect(0, 0, 256, 32)
  g.fillStyle = 'rgba(160, 110, 20, 0.35)'
  for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 256, Math.random() * 32, 2 + Math.random() * 6, 1)
  g.fillStyle = '#C4252F'
  for (let x = 12; x < 256; x += 22) {
    g.beginPath()
    g.arc(x, 16, 4.2, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Steps() {
  const tread = mat(GRANITE, { rough: 0.92 })
  const bare = mat(GRANITE_DARK, { rough: 0.95 })
  const painted = texMat('ch-riser', riserTex, { rough: 0.85 })
  const r = rng(64)
  const width = STAIR * 2
  return (
    <>
      {Array.from({ length: STEPS }, (_, i) => {
        const top = (RISE * (i + 1)) / STEPS
        const zFront = FOOT_Z - i * RUN
        const zc = zFront - RUN / 2
        const h = Math.min(top + 0.6, 2.4)
        const paint = r() < 0.72
        return (
          <group key={i}>
            <mesh geometry={rbox(width, h, RUN + 0.02, 0.02)} material={tread} position={[0, top - h / 2, zc]} receiveShadow castShadow />
            <mesh geometry={plane(width - 0.02, RISE / STEPS)} material={paint ? painted : bare} position={[0, top - RISE / STEPS / 2, zFront + 0.012]} />
          </group>
        )
      })}
    </>
  )
}

/** The low granite walls either side of the stairway, stepped with it, and the lamps along the west one. */
function Parapets() {
  const stone = mat(GRANITE_DARK, { rough: 0.95 })
  const per = 4
  const out = []
  for (let i = 0; i < STEPS; i += per) {
    const z1 = FOOT_Z - i * RUN
    const z0 = FOOT_Z - Math.min(STEPS, i + per) * RUN
    const y = (RISE * Math.min(STEPS, i + per)) / STEPS
    for (const s of [-1, 1]) {
      // the opening onto the Nandi terrace
      if (s > 0 && i + per > NANDI_STEP - 2 && i < NANDI_STEP + 2) continue
      out.push(<mesh key={`${i}${s}`} geometry={rbox(0.5, 1.6, z1 - z0 + 0.02, 0.05)} material={stone} position={[s * (STAIR + 0.6), y - 0.1, (z0 + z1) / 2]} castShadow receiveShadow />)
    }
  }
  return <>{out}</>
}

/** The top of the parapet beside step-height z (the parapets step every four steps). */
function parapetTop(z: number) {
  const i = Math.floor((FOOT_Z - z) / RUN / 4) * 4
  return (RISE * Math.min(STEPS, i + 4)) / STEPS + 0.7
}

function Lamp({ x, z }: { x: number; z: number }) {
  const y = chGround(x - Math.sign(x) * 0.6, z)
  return (
    <group position={[x, y + 0.7, z]}>
      <Cyl rt={0.06} rb={0.09} h={3.4} p={[0, 1.7, 0]} c="#2F3A33" metal={0.4} rough={0.5} grade={false} seg={8} />
      <mesh geometry={sphere(0.24, 12, 8)} material={lampMat()} position={[0, 3.55, 0]} />
    </group>
  )
}

/** Stone markers with the count in Kannada numerals, every hundred real steps. */
function StepMarkers() {
  return (
    <>
      {[100, 200, 300, 400, 500, 600, 800, 900].map((n) => {
        const i = Math.round((n / 1000) * STEPS)
        const z = FOOT_Z - i * RUN - RUN / 2
        const y = (RISE * i) / STEPS
        return (
          <Sign
            key={n}
            p={[-(STAIR + 0.6), y + 1.55, z]}
            r={[0, Math.PI / 2, 0]}
            w={0.9}
            h={0.5}
            spec={{ title: `${n}`, kn: kn(n), sub: '', bg: '#E8DEC6', fg: '#6E1424' }}
            frame={GRANITE_DARK}
          />
        )
      })}
    </>
  )
}

/** The stone gateway at the foot of the steps, with a small tower over it. */
function Gateway() {
  const y = 0
  return (
    <group position={[0, y, FOOT_Z + 1]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (STAIR + 0.7), 0, 0]}>
          <Box s={[0.9, 5.2, 0.9]} p={[0, 2.6, 0]} c={GRANITE} rough={0.9} />
          <Box s={[1.2, 0.3, 1.2]} p={[0, 5.3, 0]} c={GRANITE_DARK} />
        </group>
      ))}
      <Box s={[STAIR * 2 + 2.6, 0.8, 1.2]} p={[0, 5.8, 0]} c={GRANITE} rough={0.9} />
      {/* a little tower: three stepped tiers and a gold kalasha */}
      {[0, 1, 2].map((t) => (
        <Box key={t} s={[4.2 - t * 1.1, 0.7, 1.1 - t * 0.2]} p={[0, 6.55 + t * 0.7, 0]} c={t % 2 ? WASH_DEEP : WASH} />
      ))}
      <Cyl rt={0.08} rb={0.22} h={0.7} p={[0, 8.7, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
      <Sign
        p={[0, 4.6, 0.62]}
        w={4.6}
        h={0.9}
        spec={{ title: 'CHAMUNDI BETTA', kn: 'ಚಾಮುಂಡಿ ಬೆಟ್ಟ', sub: '', bg: C.SILK_MAROON, fg: C.SILK_GOLD }}
        frame={GRANITE_DARK}
      />
    </group>
  )
}

// --- the foot: stalls ------------------------------------------------------------------------------

function Heap({ p, c, r = 0.32, h = 0.4 }: { p: V3; c: string; r?: number; h?: number }) {
  return <mesh geometry={cyl(0.01, r, h, 10)} material={mat(c, { rough: 0.95 })} position={[p[0], p[1] + h / 2, p[2]]} castShadow />
}

function Stall({ x, z, kind }: { x: number; z: number; kind: 'flowers' | 'pooja' | 'kumkum' }) {
  const cloth = kind === 'flowers' ? ['#E07A1F', '#F3E6C8'] : kind === 'pooja' ? ['#2F6B4F', '#F3E6C8'] : ['#C4252F', '#F3E6C8']
  const r = rng(Math.round(x * 7))
  return (
    <group position={[x, 0, z]}>
      <Box s={[4.2, 0.9, 1.6]} p={[0, 0.45, 0]} c={C.WOOD} rough={0.8} />
      <Box s={[4.4, 0.06, 1.8]} p={[0, 0.93, 0]} c={cloth[1]} grade={false} />
      {[-2, 2].map((s) => (
        <Cyl key={s} rt={0.05} rb={0.05} h={2.6} p={[s, 1.3, -0.7]} c="#4B3A2A" seg={6} />
      ))}
      {[-2, 2].map((s) => (
        <Cyl key={`f${s}`} rt={0.05} rb={0.05} h={2.2} p={[s, 1.1, 0.8]} c="#4B3A2A" seg={6} />
      ))}
      {/* striped canopy */}
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} s={[0.55, 0.04, 2.0]} p={[-1.92 + i * 0.55, 2.42, 0.05]} r={[0.18, 0, 0]} c={cloth[i % 2]} grade={false} shadow={false} />
      ))}
      {kind === 'flowers' &&
        Array.from({ length: 9 }, (_, i) => (
          <Heap key={i} p={[-1.7 + (i % 5) * 0.85, 0.96, i < 5 ? 0.3 : -0.3]} c={['#F2A51A', '#E8641C', '#FFF4E0'][i % 3]} r={0.3} h={0.22} />
        ))}
      {kind === 'flowers' &&
        [-1.4, -0.7, 0, 0.7, 1.4].map((xx) => (
          <Cyl key={xx} rt={0.035} rb={0.035} h={1.1} p={[xx, 1.85, 0.85]} c="#FFF7E8" grade={false} seg={6} />
        ))}
      {kind === 'pooja' &&
        Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} geometry={sphere(0.2, 10, 8)} material={mat(i % 2 ? '#7A5A2A' : '#8C6A34', { rough: 0.9 })} position={[-1.5 + (i % 4) * 0.5, 1.15, i < 4 ? 0.35 : -0.15]} castShadow />
        ))}
      {kind === 'pooja' &&
        [0.9, 1.3, 1.7].map((xx) => (
          <Box key={xx} s={[0.12, 0.5, 0.12]} p={[xx, 1.2, 0.3]} r={[0, 0, 0.5]} c="#E8C437" grade={false} />
        ))}
      {kind === 'kumkum' &&
        Array.from({ length: 10 }, (_, i) => (
          <Heap key={i} p={[-1.7 + (i % 5) * 0.85, 0.96, i < 5 ? 0.35 : -0.3]} c={i % 2 ? '#E8B21C' : '#C4252F'} r={0.28} h={0.42 + r() * 0.08} />
        ))}
    </group>
  )
}

// --- the Nandi --------------------------------------------------------------------------------------

// --- shared shapes for the carved landmarks --------------------------------------------------------

/** A turned shape (kalasha, bell, pot) from a profile of [radius, height] points. */
function lathe(points: [number, number][], seg = 18) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  )
}

/** A smooth tube along points (a cobra, a curved sword's edge, a chain). */
function tube(points: V3[], r: number, seg = 40, radial = 10) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, radial, false)
}

/** An ellipsoid: the soft masses of a carved body. */
function blob(r: V3) {
  const g = new THREE.SphereGeometry(1, 28, 20)
  g.scale(r[0], r[1], r[2])
  return g
}

const KALASHA: [number, number][] = [
  [0.0, 0],
  [0.34, 0.02],
  [0.38, 0.12],
  [0.22, 0.2],
  [0.42, 0.42],
  [0.46, 0.6],
  [0.36, 0.78],
  [0.16, 0.86],
  [0.2, 0.96],
  [0.08, 1.1],
  [0.1, 1.24],
  [0.02, 1.5],
  [0.0, 1.52],
]

function Kalasha({ p, s = 1 }: { p: V3; s?: number }) {
  const geo = useMemo(() => lathe(KALASHA, 20), [])
  return <mesh geometry={geo} material={mat(C.PALACE_GOLD, { rough: 0.3, metal: 0.7, grade: false })} position={p} scale={s} castShadow />
}

// --- the Nandi --------------------------------------------------------------------------------------

/**
 * The monolithic Nandi (1659): one black granite boulder, oiled until it shines. Couchant, the left foreleg
 * folded as if about to rise, a heavy hump, a carved saddle-cloth, chains of bells across chest and flank.
 * About 5 m tall and 7.5 m long, as on the hill.
 */
function Nandi() {
  const stone = mat('#232325', { rough: 0.3, metal: 0.18 })
  const sheen = mat('#2E2E31', { rough: 0.42, metal: 0.12 })
  const carved = mat('#38373A', { rough: 0.55, metal: 0.08 })
  const brass = mat('#B8924A', { rough: 0.4, metal: 0.55, grade: false })
  const marigold = mat('#F2A51A', { rough: 0.9, grade: false })
  const jasmine = mat('#FFF7E6', { rough: 0.9, grade: false })
  const kumkum = mat('#C4252F', { rough: 0.7, grade: false })
  const g = useMemo(
    () => ({
      body: blob([1.95, 1.45, 3.3]),
      haunch: blob([1.7, 1.35, 1.5]),
      chest: blob([1.6, 1.5, 1.4]),
      hump: blob([1.05, 1.0, 1.15]),
      neck: blob([1.0, 1.15, 1.1]),
      dewlap: blob([0.38, 0.95, 0.9]),
      head: blob([0.72, 0.78, 1.05]),
      muzzle: blob([0.55, 0.5, 0.55]),
      ear: blob([0.48, 0.16, 0.26]),
      eye: blob([0.12, 0.12, 0.08]),
      leg: blob([0.42, 0.42, 1.05]),
      hoof: blob([0.3, 0.2, 0.36]),
      horn: tube(
        [
          [0, 0, 0],
          [0.12, 0.3, -0.05],
          [0.32, 0.52, -0.12],
          [0.52, 0.62, -0.08],
        ],
        0.1,
        16,
        8,
      ),
      tail: tube(
        [
          [0, 0, 0],
          [0.5, -0.4, -0.3],
          [0.9, -1.1, 0.1],
          [1.0, -1.3, 0.9],
          [0.8, -1.32, 1.6],
        ],
        0.12,
        24,
        8,
      ),
      bell: lathe(
        [
          [0, 0],
          [0.2, 0.02],
          [0.18, 0.12],
          [0.12, 0.28],
          [0.06, 0.34],
          [0.0, 0.36],
        ],
        14,
      ),
    }),
    [],
  )
  // a chain of bells hung along a curve
  const chain = (cx: number, cy: number, cz: number, rx: number, ry: number, n: number, key: string, flank = false) =>
    Array.from({ length: n }, (_, i) => {
      const a = -1 + (i / (n - 1)) * 2
      const x = flank ? cx + a * rx : cx + Math.sin(a * 1.25) * rx
      const z = flank ? cz : cz + Math.cos(a * 1.25) * 0.55
      const y = cy - Math.cos(a * 1.4) * ry
      return <mesh key={`${key}${i}`} geometry={g.bell} material={i % 2 ? brass : carved} position={[x, y - 0.3, z]} rotation={flank ? [0, 0, 0] : [0, a * 0.9, 0]} />
    })
  return (
    <group position={[NANDI.x, TERRACE.y, NANDI.z]} rotation={[0, NANDI.face, 0]}>
      {/* the plinth, moulded, with a kumkum line */}
      <mesh geometry={rbox(4.8, 0.55, 8.2, 0.12)} material={mat(GRANITE, { rough: 0.9 })} position={[0, 0.28, -0.1]} receiveShadow />
      <mesh geometry={rbox(4.4, 0.25, 7.8, 0.08)} material={mat(GRANITE_DARK, { rough: 0.85 })} position={[0, 0.66, -0.1]} receiveShadow />
      <mesh geometry={rbox(4.42, 0.06, 7.82, 0.02)} material={kumkum} position={[0, 0.58, -0.1]} />
      {/* the barrel, haunch and chest: one boulder */}
      <mesh geometry={g.body} material={stone} position={[0, 2.05, -0.4]} castShadow />
      <mesh geometry={g.haunch} material={stone} position={[0, 2.0, -2.6]} castShadow />
      <mesh geometry={g.chest} material={stone} position={[0, 2.2, 1.7]} castShadow />
      <mesh geometry={g.hump} material={sheen} position={[0, 3.55, 1.25]} castShadow />
      {/* the carved saddle-cloth over the back, with a fringe of bells along its edge */}
      <mesh geometry={rbox(3.3, 0.14, 2.8, 0.06)} material={carved} position={[0, 3.45, -0.6]} rotation={[0.06, 0, 0]} />
      {[-1, 1].map((s) => (
        <mesh key={`cl${s}`} geometry={rbox(0.12, 1.3, 2.8, 0.05)} material={carved} position={[s * 1.86, 2.85, -0.6]} rotation={[0, 0, s * 0.18]} />
      ))}
      {[-1, 1].map((s) => <group key={`fr${s}`}>{chain(s * 2.0, 2.3, -0.6, 1.2, 0.05, 7, `fr${s}`, true)}</group>)}
      {/* the neck, the dewlap, the head held up and forward */}
      <mesh geometry={g.neck} material={stone} position={[0, 3.25, 2.55]} rotation={[-0.35, 0, 0]} castShadow />
      <mesh geometry={g.dewlap} material={sheen} position={[0, 2.35, 2.75]} castShadow />
      <mesh geometry={g.head} material={stone} position={[0, 4.15, 3.45]} rotation={[0.55, 0, 0]} castShadow />
      <mesh geometry={g.muzzle} material={sheen} position={[0, 3.55, 4.15]} castShadow />
      {[-1, 1].map((s) => (
        <group key={`h${s}`}>
          {/* horns, short and curved out */}
          <mesh geometry={g.horn} material={sheen} position={[s * 0.38, 4.75, 3.2]} scale={[s, 1, 1]} castShadow />
          {/* ears, broad and set back */}
          <mesh geometry={g.ear} material={stone} position={[s * 0.92, 4.45, 3.15]} rotation={[0.2, s * 0.3, s * 0.35]} castShadow />
          <mesh geometry={g.eye} material={mat('#121213', { rough: 0.2, metal: 0.3 })} position={[s * 0.6, 4.25, 3.75]} />
          {/* the folded forelegs: the left one half-raised, about to get up */}
          <mesh geometry={g.leg} material={stone} position={[s * 1.0, s < 0 ? 1.05 : 0.95, s < 0 ? 2.75 : 2.55]} rotation={[s < 0 ? -0.35 : 0, 0, 0]} castShadow />
          <mesh geometry={g.hoof} material={carved} position={[s * 1.0, s < 0 ? 0.95 : 0.85, s < 0 ? 3.75 : 3.5]} />
          {/* the hind leg tucked under the haunch */}
          <mesh geometry={g.leg} material={stone} position={[s * 1.55, 1.05, -2.0]} rotation={[0, s * 0.25, 0]} castShadow />
        </group>
      ))}
      {/* chains across the chest: two strands of carved bells, one brass-bright from the oil */}
      {chain(0, 2.95, 2.55, 1.35, 0.55, 13, 'c1')}
      {chain(0, 2.45, 2.75, 1.15, 0.45, 11, 'c2')}
      {/* a band round the barrel with a pendant */}
      <mesh geometry={new THREE.TorusGeometry(1.95, 0.08, 8, 40)} material={carved} position={[0, 2.05, 0.6]} scale={[1, 0.76, 1]} />
      {/* this morning's garlands: marigold and jasmine, and kumkum on the brow */}
      {Array.from({ length: 18 }, (_, i) => {
        const a = -1.45 + (i / 17) * 2.9
        return <mesh key={`m${i}`} geometry={sphere(0.14, 10, 8)} material={i % 3 === 2 ? jasmine : marigold} position={[Math.sin(a) * 1.15, 3.25 - Math.cos(a) * 0.35, 3.0 + Math.cos(a) * 0.62]} />
      })}
      <mesh geometry={plane(0.18, 0.42)} material={kumkum} position={[0, 4.48, 4.12]} rotation={[-0.5, 0, 0]} />
      <mesh geometry={g.tail} material={stone} position={[1.4, 2.1, -3.6]} />
    </group>
  )
}

// --- the gopuram ------------------------------------------------------------------------------------

/**
 * The Chamundeshwari temple's rajagopuram: a stone base with the tall doorway, seven plastered tiers in pale
 * yellow, every tier lined with miniature pavilions and figures in their niches, a barrel-vaulted crown and
 * seven gold kalashas on top. About 40 m on the hill; 30 here.
 */
function Gopuram() {
  const tiers = 7
  const baseH = 8.5
  const tierH = 2.55
  const base = mat('#D8CBAA', { rough: 0.9 })
  const baseDark = mat('#B9AC8A', { rough: 0.9 })
  const wash = mat(WASH, { rough: 0.85 })
  const washDeep = mat(WASH_DEEP, { rough: 0.85 })
  const shadow = mat('#7D6A3E', { rough: 0.95 })
  const figure = [mat('#C9727A', { rough: 0.8 }), mat('#5C8DB0', { rough: 0.8 }), mat('#D9B04A', { rough: 0.8 }), mat('#7FA36A', { rough: 0.8 })]
  const kudu = useMemo(() => {
    // a kudu: the little horseshoe arch over each niche
    const s = new THREE.Shape()
    s.moveTo(-0.32, 0)
    s.lineTo(-0.32, 0.25)
    s.absarc(0, 0.25, 0.32, Math.PI, 0, true)
    s.lineTo(0.32, 0)
    s.lineTo(0.22, 0)
    s.lineTo(0.22, 0.25)
    s.absarc(0, 0.25, 0.22, 0, Math.PI, false)
    s.lineTo(-0.22, 0)
    s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 12 })
  }, [])
  const vault = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.5, 1.5, 6.2, 24, 1, false, 0, Math.PI)
    g.rotateZ(Math.PI / 2)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const top = baseH + tiers * tierH
  return (
    <group position={[GOPURAM.x, RISE, GOPURAM.z]}>
      {/* the stone base: plinth mouldings, pilasters, and the doorway */}
      <mesh geometry={rbox(14, 0.8, 8.6, 0.08)} material={baseDark} position={[0, 0.4, 0]} receiveShadow />
      <mesh geometry={rbox(13, baseH - 0.8, 7.6, 0.06)} material={base} position={[0, 0.8 + (baseH - 0.8) / 2, 0]} castShadow receiveShadow />
      {[-5.6, -3.6, 3.6, 5.6].map((x) => (
        <mesh key={x} geometry={rbox(0.5, baseH - 1.6, 0.3, 0.05)} material={baseDark} position={[x, 0.8 + (baseH - 1.6) / 2 + 0.4, 3.85]} />
      ))}
      {[-4.6, 4.6].map((x) => (
        <group key={x}>
          <mesh geometry={rbox(1.1, 1.8, 0.3, 0.05)} material={shadow} position={[x, 4.6, 3.86]} />
          <mesh geometry={blob([0.32, 0.7, 0.18])} material={figure[(x > 0 ? 1 : 0) + 0]} position={[x, 4.5, 3.95]} />
        </group>
      ))}
      {/* the doorway: deep, with silver-plated jambs and the great wooden doors */}
      <mesh geometry={rbox(3.6, 6.4, 1.0, 0.04)} material={mat('#2A1D14', { rough: 0.8 })} position={[0, 0.8 + 3.2, 3.5]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={rbox(1.55, 5.9, 0.16, 0.03)} material={mat('#6B3E22', { rough: 0.6 })} position={[s * 0.82, 0.8 + 2.95, 3.95]} />
          {Array.from({ length: 5 }, (_, i) => (
            <mesh key={i} geometry={sphere(0.07, 8, 6)} material={brassMat()} position={[s * 0.82, 1.6 + i * 1.1, 4.05]} />
          ))}
          <mesh geometry={rbox(0.36, 6.8, 0.4, 0.04)} material={mat('#C9CCD0', { metal: 0.7, rough: 0.3, grade: false })} position={[s * 2.0, 0.8 + 3.4, 3.95]} />
        </group>
      ))}
      <mesh geometry={rbox(4.4, 0.5, 0.5, 0.04)} material={mat('#C9CCD0', { metal: 0.7, rough: 0.3, grade: false })} position={[0, 7.45, 3.95]} />
      <mesh geometry={rbox(14.4, 0.6, 9.0, 0.08)} material={washDeep} position={[0, baseH, 0]} castShadow />
      {/* seven tiers */}
      {Array.from({ length: tiers }, (_, i) => {
        const t = i / tiers
        const w = 12.6 * (1 - t * 0.62)
        const d = 7.0 * (1 - t * 0.5)
        const y = baseH + 0.3 + i * tierH
        const niches = Math.max(3, Math.round(w / 1.35))
        return (
          <group key={i} position={[0, y, 0]}>
            {/* the wall of the tier, recessed */}
            <mesh geometry={rbox(w - 0.6, tierH * 0.72, d - 0.6, 0.05)} material={i % 2 ? washDeep : wash} position={[0, tierH * 0.36, 0]} castShadow />
            {/* the cornice, projecting */}
            <mesh geometry={rbox(w + 0.3, tierH * 0.16, d + 0.3, 0.12)} material={washDeep} position={[0, tierH * 0.8, 0]} castShadow />
            <mesh geometry={rbox(w, tierH * 0.1, d, 0.04)} material={wash} position={[0, tierH * 0.93, 0]} />
            {/* corner pavilions with little domes */}
            {[-1, 1].flatMap((sx) =>
              [-1, 1].map((sz) => (
                <group key={`${sx}${sz}`} position={[sx * (w / 2 - 0.25), 0, sz * (d / 2 - 0.25)]}>
                  <mesh geometry={rbox(0.7, tierH * 0.72, 0.7, 0.04)} material={wash} position={[0, tierH * 0.36, 0]} />
                  <mesh geometry={sphere(0.38, 12, 8)} material={washDeep} position={[0, tierH * 0.92 + 0.1, 0]} scale={[1, 0.8, 1]} />
                </group>
              )),
            )}
            {/* niches with figures, front and back, each under a kudu arch */}
            {[1, -1].map((side) =>
              Array.from({ length: niches }, (_, k) => {
                const x = -w / 2 + 0.75 + ((w - 1.5) / (niches - 1)) * k
                if (Math.abs(x) > w / 2 - 0.7) return null
                return (
                  <group key={`${side}${k}`} position={[x, 0, side * (d / 2 - 0.28)]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
                    <mesh geometry={rbox(0.62, tierH * 0.5, 0.1, 0.03)} material={shadow} position={[0, tierH * 0.34, 0]} />
                    <mesh geometry={blob([0.16, tierH * 0.2, 0.1])} material={figure[(i + k) % 4]} position={[0, tierH * 0.32, 0.06]} />
                    <mesh geometry={sphere(0.1, 8, 6)} material={figure[(i + k + 2) % 4]} position={[0, tierH * 0.56, 0.06]} />
                    <mesh geometry={kudu} material={washDeep} position={[0, tierH * 0.6, 0.02]} />
                  </group>
                )
              }),
            )}
          </group>
        )
      })}
      {/* the crown: a barrel vault with horned ends and the seven kalashas */}
      <mesh geometry={rbox(7.2, 0.5, 3.6, 0.08)} material={washDeep} position={[0, top + 0.25, 0]} />
      <mesh geometry={vault} material={wash} position={[0, top + 0.5, 0]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 3.25, top + 1.7, 0]}>
          <mesh geometry={blob([0.5, 0.9, 1.1])} material={washDeep} />
          <mesh geometry={tube([[0, 0.5, 0], [s * 0.25, 1.1, 0], [s * 0.6, 1.4, 0]], 0.12, 12, 8)} material={washDeep} />
        </group>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Kalasha key={i} p={[-2.4 + i * 0.8, top + 1.95, 0]} s={0.9} />
      ))}
    </group>
  )
}

const brassMat = () => mat('#C8A253', { rough: 0.35, metal: 0.6, grade: false })

/** The temple's compound wall either side of the gopuram, in red and white vertical stripes. */
function CompoundWall() {
  const stripes = texMat(
    'ch-wall-stripes',
    () => {
      const c = document.createElement('canvas')
      c.width = 64
      c.height = 32
      const g = c.getContext('2d')!
      g.fillStyle = '#F1E9DA'
      g.fillRect(0, 0, 64, 32)
      g.fillStyle = '#B23A2A'
      g.fillRect(0, 0, 32, 32)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(12, 1)
      return t
    },
    { rough: 0.9 },
  )
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={rbox(24, 4, 0.8, 0.05)} material={stripes} position={[s * 19, RISE + 2, GOPURAM.z]} castShadow receiveShadow />
          <Box s={[24.4, 0.4, 1.1]} p={[s * 19, RISE + 4.2, GOPURAM.z]} c={WASH_DEEP} />
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} geometry={sphere(0.3, 10, 8)} material={mat(WASH_DEEP)} position={[s * (8 + i * 4), RISE + 4.6, GOPURAM.z]} scale={[1, 0.8, 1]} />
          ))}
        </group>
      ))}
    </>
  )
}

/** A rounded limb between two points (joints in a carved figure). */
function Limb({ a, b, r, m }: { a: V3; b: V3; r: number; m: THREE.Material }) {
  const A = new THREE.Vector3(...a)
  const B = new THREE.Vector3(...b)
  const len = A.distanceTo(B)
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())
  const geo = useMemo(() => blob([r, len / 2 + r * 0.5, r]), [r, len])
  return <mesh geometry={geo} material={m} position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} castShadow />
}

// --- Mahishasura --------------------------------------------------------------------------------------

/**
 * Mahishasura at the top of the hill: a painted giant on a tall pedestal, sword raised in his right hand,
 * a hooded cobra held up in his left. Dark-skinned, with a curled moustache, a mane of curls, a red dhoti
 * with a gold border and gold ornaments.
 */
function Mahishasura() {
  const skin = mat('#2F4A42', { rough: 0.5, metal: 0.05 })
  const skinHi = mat('#3A5A50', { rough: 0.5 })
  const hair = mat('#16130F', { rough: 0.75 })
  const cloth = mat('#B8322A', { rough: 0.65 })
  const gold = mat(C.PALACE_GOLD, { rough: 0.3, metal: 0.65, grade: false })
  const white = mat('#F4EFE4', { rough: 0.5, grade: false })
  const steel = mat('#D5D8DC', { metal: 0.85, rough: 0.22, grade: false })
  const snake = mat('#2E7A3C', { rough: 0.45 })
  const g = useMemo(
    () => ({
      chest: blob([1.15, 1.0, 0.68]),
      belly: blob([0.95, 0.75, 0.62]),
      pec: blob([0.5, 0.36, 0.25]),
      shoulder: blob([0.42, 0.42, 0.42]),
      thigh: blob([0.42, 0.95, 0.46]),
      calf: blob([0.3, 0.85, 0.32]),
      foot: blob([0.3, 0.16, 0.55]),
      head: blob([0.55, 0.66, 0.58]),
      curls: blob([0.78, 0.7, 0.7]),
      nose: blob([0.12, 0.16, 0.14]),
      eye: blob([0.13, 0.09, 0.05]),
      arm: blob([0.26, 0.85, 0.28]),
      hand: blob([0.22, 0.24, 0.2]),
      dhoti: lathe(
        [
          [0.0, 0],
          [0.98, 0.0],
          [1.08, 0.6],
          [1.02, 1.2],
          [0.92, 1.5],
          [0.0, 1.52],
        ],
        24,
      ),
      moustache: tube(
        [
          [-0.62, 0.12, 0],
          [-0.42, -0.04, 0.05],
          [-0.15, 0.02, 0.1],
          [0, 0.06, 0.12],
          [0.15, 0.02, 0.1],
          [0.42, -0.04, 0.05],
          [0.62, 0.12, 0],
        ],
        0.06,
        30,
        8,
      ),
      sword: (() => {
        // a curved talwar: the blade sweeps back from the hilt
        const s = new THREE.Shape()
        s.moveTo(0, 0)
        s.quadraticCurveTo(0.12, 1.4, -0.25, 2.7)
        s.lineTo(-0.36, 2.62)
        s.quadraticCurveTo(-0.04, 1.4, -0.12, 0)
        s.closePath()
        return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 16 })
      })(),
      cobra: tube(
        [
          [0, -1.2, 0.2],
          [0.15, -0.6, -0.1],
          [-0.1, 0, 0.1],
          [0.05, 0.6, 0],
          [0, 1.05, 0.15],
          [0, 1.25, 0.4],
        ],
        0.1,
        40,
        10,
      ),
      hood: blob([0.36, 0.42, 0.1]),
    }),
    [],
  )
  return (
    <group position={[MAHISHASURA.x, RISE, MAHISHASURA.z]} rotation={[0, 0.6, 0]}>
      {/* the pedestal: stepped, painted, with his name */}
      <mesh geometry={rbox(4.2, 0.5, 4.2, 0.08)} material={mat(GRANITE_DARK)} position={[0, 0.25, 0]} receiveShadow />
      <mesh geometry={rbox(3.5, 2.2, 3.5, 0.08)} material={mat('#E6DCC4', { rough: 0.9 })} position={[0, 1.6, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(3.9, 0.35, 3.9, 0.08)} material={mat('#B23A2A', { rough: 0.8 })} position={[0, 2.85, 0]} />
      <group position={[0, 3.0, 0]} scale={1.08}>
        {/* legs planted wide, feet on the pedestal */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh geometry={g.foot} material={skin} position={[s * 0.85, 0.16, 0.2]} />
            <mesh geometry={g.calf} material={skin} position={[s * 0.82, 0.9, 0]} rotation={[0, 0, s * 0.08]} castShadow />
            <mesh geometry={new THREE.TorusGeometry(0.3, 0.06, 8, 20)} material={gold} position={[s * 0.82, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh geometry={g.thigh} material={skin} position={[s * 0.7, 2.25, 0]} rotation={[0, 0, s * 0.12]} castShadow />
          </group>
        ))}
        {/* the dhoti, red with a gold border, and the sash */}
        <mesh geometry={g.dhoti} material={cloth} position={[0, 2.0, 0]} scale={[1, 1, 0.7]} castShadow />
        <mesh geometry={new THREE.TorusGeometry(1.0, 0.07, 8, 32)} material={gold} position={[0, 2.05, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 0.72, 1]} />
        <mesh geometry={new THREE.TorusGeometry(0.95, 0.12, 8, 32)} material={gold} position={[0, 3.45, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.7, 1]} />
        {/* the torso: belly, chest, pectorals */}
        <mesh geometry={g.belly} material={skin} position={[0, 3.9, 0.02]} castShadow />
        <mesh geometry={g.chest} material={skin} position={[0, 4.85, 0]} castShadow />
        {[-1, 1].map((s) => (
          <mesh key={`p${s}`} geometry={g.pec} material={skinHi} position={[s * 0.45, 5.0, 0.48]} />
        ))}
        {/* necklaces */}
        <mesh geometry={new THREE.TorusGeometry(0.7, 0.06, 8, 32, Math.PI)} material={gold} position={[0, 5.5, 0.3]} rotation={[Math.PI, 0, 0]} scale={[1, 0.9, 1]} />
        <mesh geometry={new THREE.TorusGeometry(0.85, 0.05, 8, 32, Math.PI)} material={gold} position={[0, 5.45, 0.32]} rotation={[Math.PI, 0, 0]} scale={[1, 1.3, 1]} />
        {[-1, 1].map((s) => (
          <mesh key={`sh${s}`} geometry={g.shoulder} material={skin} position={[s * 1.25, 5.45, 0]} castShadow />
        ))}
        {/* the head: curls, eyes wide, the moustache curled up */}
        <mesh geometry={g.head} material={skin} position={[0, 6.35, 0.08]} castShadow />
        <mesh geometry={g.curls} material={hair} position={[0, 6.55, -0.28]} castShadow />
        {Array.from({ length: 9 }, (_, i) => {
          const a = -1.5 + (i / 8) * 3
          return <mesh key={`c${i}`} geometry={sphere(0.2, 10, 8)} material={hair} position={[Math.sin(a) * 0.7, 6.05 - Math.cos(a) * 0.15, -0.25 + Math.cos(a) * 0.15]} />
        })}
        <mesh geometry={g.nose} material={skinHi} position={[0, 6.3, 0.68]} />
        {[-1, 1].map((s) => (
          <group key={`e${s}`}>
            <mesh geometry={g.eye} material={white} position={[s * 0.22, 6.48, 0.6]} />
            <mesh geometry={sphere(0.05, 8, 6)} material={hair} position={[s * 0.22, 6.48, 0.65]} />
            <mesh geometry={sphere(0.1, 10, 8)} material={gold} position={[s * 0.56, 6.25, 0.05]} />
          </group>
        ))}
        <mesh geometry={g.moustache} material={hair} position={[0, 6.12, 0.62]} />
        <mesh geometry={new THREE.TorusGeometry(0.45, 0.07, 8, 24)} material={gold} position={[0, 6.85, 0.05]} rotation={[Math.PI / 2 - 0.2, 0, 0]} />
        {/* right arm raised, the sword held high */}
        <Limb a={[1.3, 5.45, 0]} b={[2.05, 6.6, 0.1]} r={0.27} m={skin} />
        <Limb a={[2.05, 6.6, 0.1]} b={[2.3, 7.85, 0.2]} r={0.24} m={skin} />
        <mesh geometry={new THREE.TorusGeometry(0.28, 0.06, 8, 20)} material={gold} position={[1.6, 5.9, 0.04]} rotation={[Math.PI / 2, 0, -0.6]} />
        <mesh geometry={new THREE.TorusGeometry(0.25, 0.05, 8, 20)} material={gold} position={[2.25, 7.55, 0.18]} rotation={[Math.PI / 2, 0, -0.2]} />
        <mesh geometry={g.hand} material={skin} position={[2.32, 8.0, 0.2]} />
        <group position={[2.32, 8.1, 0.22]} rotation={[0, 0, -0.12]}>
          <mesh geometry={rbox(0.6, 0.1, 0.16, 0.03)} material={gold} />
          <mesh geometry={g.sword} material={steel} position={[0.06, 0.06, -0.03]} castShadow />
        </group>
        {/* left arm out, the hooded cobra rising from his fist */}
        <Limb a={[-1.3, 5.4, 0]} b={[-2.05, 4.35, 0.25]} r={0.27} m={skin} />
        <Limb a={[-2.05, 4.35, 0.25]} b={[-2.6, 5.15, 0.6]} r={0.24} m={skin} />
        <mesh geometry={new THREE.TorusGeometry(0.28, 0.06, 8, 20)} material={gold} position={[-1.65, 4.95, 0.1]} rotation={[Math.PI / 2, 0, 0.6]} />
        <mesh geometry={g.hand} material={skin} position={[-2.65, 5.3, 0.62]} />
        <group position={[-2.65, 5.3, 0.62]}>
          <mesh geometry={g.cobra} material={snake} castShadow />
          <mesh geometry={g.hood} material={snake} position={[0, 1.38, 0.42]} rotation={[0.3, 0, 0]} />
          <mesh geometry={sphere(0.05, 6, 6)} material={mat('#F1D04A', { grade: false })} position={[0.1, 1.42, 0.53]} />
          <mesh geometry={sphere(0.05, 6, 6)} material={mat('#F1D04A', { grade: false })} position={[-0.1, 1.42, 0.53]} />
        </group>
      </group>
      <Sign
        p={[0, 1.6, 1.78]}
        w={2.8}
        h={0.8}
        spec={{ title: 'MAHISHASURA', kn: 'ಮಹಿಷಾಸುರ', sub: '', bg: '#E8DEC6', fg: '#6E1424' }}
        frame={GRANITE_DARK}
      />
    </group>
  )
}

/** The cave shrine under an overhanging boulder behind the Nandi, painted in white and ochre stripes. */
function Shrine() {
  const stripes = texMat(
    'ch-shrine-stripes',
    () => {
      const c = document.createElement('canvas')
      c.width = 128
      c.height = 128
      const g = c.getContext('2d')!
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#B4562E' : '#F1E9DA'
        g.fillRect(i * 16, 0, 16, 128)
      }
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(3, 1)
      return t
    },
    { rough: 0.9 },
  )
  const y = TERRACE.y
  return (
    <group position={[SHRINE.x, y, SHRINE.z]}>
      <mesh geometry={rbox(4.0, 2.6, 5.4, 0.9)} material={mat(GRANITE, { rough: 0.95 })} position={[0.6, 1.3, 0]} castShadow receiveShadow />
      <mesh geometry={rbox(5.2, 1.9, 6.6, 1.0)} material={stripes} position={[0.2, 3.4, 0]} rotation={[0, 0, 0.06]} castShadow />
      {/* the dark mouth of the shrine, a lamp inside */}
      <mesh geometry={plane(1.4, 1.6)} material={mat('#1C1612', { rough: 1, grade: false })} position={[-1.42, 1.1, 0]} rotation={[0, -Math.PI / 2, 0]} />
      <mesh geometry={sphere(0.12, 8, 6)} material={lampMat()} position={[-1.3, 0.6, 0]} />
    </group>
  )
}

/** The Nandi terrace: a granite platform off the steps. */
function Terrace() {
  const { x0, x1, z0, z1, y } = TERRACE
  const h = y + 2
  return (
    <>
      <mesh geometry={rbox(x1 - x0 + 0.6, h, z1 - z0, 0.05)} material={mat('#B3AC9F', { rough: 0.92 })} position={[(x0 + x1) / 2 + 0.3, y - h / 2, (z0 + z1) / 2]} receiveShadow />
      {/* low walls round its open sides */}
      <Box s={[x1 - x0, 0.7, 0.4]} p={[(x0 + x1) / 2, y + 0.35, z1 + 0.2]} c={GRANITE_DARK} />
      <Box s={[x1 - x0, 0.7, 0.4]} p={[(x0 + x1) / 2, y + 0.35, z0 - 0.2]} c={GRANITE_DARK} />
      <Sign
        p={[STAIR + 1.7, y + 1.4, z1 + 0.05]}
        r={[0, Math.PI, 0]}
        w={2.4}
        h={0.8}
        spec={{ title: 'NANDI', kn: 'ನಂದಿ', sub: '1659', bg: '#E8DEC6', fg: '#6E1424' }}
        frame={GRANITE_DARK}
      />
    </>
  )
}

// --- the summit ----------------------------------------------------------------------------------

function Summit() {
  const pavers = texMat('ch-summit', () => repeated(paverTex(), 24, 10), { rough: 0.9 })
  const rail = '#2F3A33'
  return (
    <>
      <mesh geometry={plane(62, 28)} material={pavers} position={[0, RISE + 0.02, TOP_Z - 13.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {/* the railing along the edge, open where the steps arrive */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box s={[28, 0.08, 0.08]} p={[s * (STAIR + 14.4), RISE + 1.0, TOP_Z + 0.05]} c={rail} metal={0.4} rough={0.5} grade={false} />
          <Box s={[28, 0.06, 0.06]} p={[s * (STAIR + 14.4), RISE + 0.55, TOP_Z + 0.05]} c={rail} metal={0.4} rough={0.5} grade={false} />
          {Array.from({ length: 15 }, (_, i) => (
            <Box key={i} s={[0.1, 1.05, 0.1]} p={[s * (STAIR + 0.6 + i * 2), RISE + 0.52, TOP_Z + 0.05]} c={rail} metal={0.4} rough={0.5} grade={false} shadow={false} />
          ))}
        </group>
      ))}
      {/* benches at the view, facing the city */}
      {[11, 15.5, 20].map((x) => (
        <group key={x} position={[x, RISE, VIEW.z - 1.6]}>
          <Box s={[2.2, 0.14, 0.6]} p={[0, 0.48, 0]} c={GRANITE} />
          {[-0.8, 0.8].map((s) => (
            <Box key={s} s={[0.3, 0.42, 0.5]} p={[s, 0.21, 0]} c={GRANITE_DARK} />
          ))}
        </group>
      ))}
      <Sign
        p={[VIEW.x, RISE + 1.4, VIEW.z - 3.4]}
        w={3.6}
        h={0.9}
        spec={{ title: 'MYSURU FROM THE HILL', kn: 'ಬೆಟ್ಟದಿಂದ ಮೈಸೂರು', sub: '', bg: '#2F6B4F', fg: '#FFF6E5' }}
        frame={GRANITE_DARK}
      />
      {[-24, -14, 14, 24].map((x) => (
        <group key={x} position={[x, RISE, TOP_Z - 2]}>
          <Cyl rt={0.06} rb={0.09} h={3.4} p={[0, 1.7, 0]} c="#2F3A33" metal={0.4} rough={0.5} grade={false} seg={8} />
          <mesh geometry={sphere(0.24, 12, 8)} material={lampMat()} position={[0, 3.55, 0]} />
        </group>
      ))}
    </>
  )
}

/** A bonnet macaque, sitting, minding everyone's prasadam. */
function Monkey({ p, face }: { p: V3; face: number }) {
  const fur = mat('#7D6A55', { rough: 0.95 })
  const skin = mat('#C9958A', { rough: 0.8 })
  return (
    <group position={p} rotation={[0, face, 0]}>
      <mesh geometry={sphere(0.2, 10, 8)} material={fur} position={[0, 0.2, 0]} scale={[1, 1.15, 0.9]} />
      <mesh geometry={sphere(0.13, 10, 8)} material={fur} position={[0, 0.5, 0.05]} />
      <mesh geometry={sphere(0.08, 8, 6)} material={skin} position={[0, 0.48, 0.14]} />
      <mesh geometry={cyl(0.025, 0.03, 0.6, 6)} material={fur} position={[0, 0.12, -0.3]} rotation={[1.2, 0, 0]} />
    </group>
  )
}

/** Granite boulders on the slopes. */
function Boulders() {
  const m = [mat('#8E8A80', { rough: 1 }), mat('#A29A8B', { rough: 1 }), mat('#7A746A', { rough: 1 })]
  return (
    <>
      {BOULDERS.map(([x, z, s, seed]) => {
        const y = terrainHeight(x, z)
        return <mesh key={seed} geometry={rbox(s * 1.4, s, s * 1.1, s * 0.35)} material={m[seed % 3]} position={[x, y + s * 0.3, z]} rotation={[0, seed, 0.1]} castShadow receiveShadow />
      })}
    </>
  )
}

function Scrub() {
  return (
    <>
      {SCRUB.map(([x, z, s, seed]) => {
        const y = terrainHeight(x, z) - 0.1
        return seed % 3 === 0 ? <Gulmohar key={seed} p={[x, y, z]} s={s} seed={seed} /> : <RainTree key={seed} p={[x, y, z]} s={s * 0.75} seed={seed} detail={2} />
      })}
    </>
  )
}

/** Mysuru below the hill: the far city, and Amba Vilas in the middle distance. */
function CityBelow() {
  return (
    <>
      <Background seed={333} church noHill plainFrom={FOOT_Z + 22} />
      <group position={[10, 0, 80]} rotation={[0, Math.PI, 0]} scale={0.7}>
        <Palace />
      </group>
    </>
  )
}

export function ChamundiWorld() {
  return (
    <>
      <StaticMerge>
        <Hill />
        <Forecourt />
        <Steps />
        <Parapets />
        <StepMarkers />
        <Gateway />
        {STALLS.map(([x, z, k]) => (
          <Stall key={k} x={x} z={z} kind={k} />
        ))}
        <Sign
          p={[-6.5, 2.2, FOOT_Z + 4]}
          w={4.2}
          h={1.4}
          spec={{ title: '1,000 STEPS TO THE TEMPLE', kn: 'ಸಾವಿರ ಮೆಟ್ಟಿಲು', sub: 'LAID IN 1659', bg: '#2F6B4F', fg: '#FFF6E5' }}
        />
        <Cyl rt={0.08} rb={0.08} h={1.6} p={[-8.3, 0.8, FOOT_Z + 4]} c="#2F3A33" seg={6} />
        <Cyl rt={0.08} rb={0.08} h={1.6} p={[-4.7, 0.8, FOOT_Z + 4]} c="#2F3A33" seg={6} />
        <Terrace />
        <Nandi />
        <Shrine />
        <Summit />
        <Gopuram />
        <CompoundWall />
        <Mahishasura />
        {MONKEYS.map(([x, z, f], i) => (
          <Monkey key={i} p={[x, z === TOP_Z + 0.05 ? RISE + 1.05 : parapetTop(z), z]} face={f} />
        ))}
        <Boulders />
        <Scrub />
        <CityBelow />
      </StaticMerge>
      {[-14, -2, 10, 22].map((t) => (
        <Lamp key={t} x={-(STAIR + 0.6)} z={FOOT_Z - 2 - (t + 14) * 1.15} />
      ))}
      <Portal pose={CH_PORTAL} />
    </>
  )
}
