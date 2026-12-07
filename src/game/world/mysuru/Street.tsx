'use client'

import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { C } from '@/lib/palette'
import { BASE, CLOCK_TOWER, MARKET_STALL, TONGA } from '../../layout'
import { cyl, sphere, torus } from '../../geometry'
import { mat } from '../../materials'
import { daylight } from '../../scene/time'
import { fontVar, repeated, rng, stripeTex, useFontsReady } from '../../textures'
import { Box, Cyl, Sign, type V3 } from '../kit'

// The Palace Quarter's street life (Nammuru Mysuru): Dodda Gadiyara, the flower & kumkum stall, the tonga.

// --- Dodda Gadiyara: the Silver Jubilee clock tower ----------------------------------------------

const CREAM = C.HERITAGE_CREAM
const TRIM = C.SANDSTONE
const RECESS = '#5A4A42'
const FACE_Y = 13.4
const FACE_R = 1.05
const FACE_OUT = 1.56 // face plane, from the tower's axis

function TowerArch({ y, w, h, out }: { y: number; w: number; h: number; out: number }) {
  return (
    <>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <Box s={[w, h - w / 2, 0.2]} p={[0, y + (h - w / 2) / 2, out]} c={RECESS} grade={false} shadow={false} />
          <Cyl rt={w / 2} h={0.2} p={[0, y + h - w / 2, out]} r={[Math.PI / 2, 0, 0]} c={RECESS} grade={false} shadow={false} seg={14} />
        </group>
      ))}
    </>
  )
}

const KN_DIGITS = '೦೧೨೩೪೫೬೭೮೯'
const kn = (n: number) => String(n).replace(/\d/g, (d) => KN_DIGITS[+d])

/** The dial, as on the real tower: Kannada numerals (೧ to ೧೨) round a cream face. */
export function dialTexture() {
  const S = 512
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#F4EEDC'
  g.fillRect(0, 0, S, S)
  g.strokeStyle = '#2B2B2B'
  g.lineWidth = 6
  g.beginPath()
  g.arc(S / 2, S / 2, S * 0.47, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#2B2B2B'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `700 ${S * 0.11}px ${fontVar('--font-kannada')}`
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2
    g.fillText(kn(h), S / 2 + Math.sin(a) * S * 0.37, S / 2 - Math.cos(a) * S * 0.37)
  }
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2
    const r0 = m % 5 ? S * 0.44 : S * 0.425
    g.lineWidth = m % 5 ? 3 : 6
    g.beginPath()
    g.moveTo(S / 2 + Math.sin(a) * r0, S / 2 - Math.cos(a) * r0)
    g.lineTo(S / 2 + Math.sin(a) * S * 0.465, S / 2 - Math.cos(a) * S * 0.465)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Static stone of the clock tower (merged with the district). */
export function ClockTower() {
  useFontsReady()
  const face = useMemo(() => new THREE.MeshStandardMaterial({ map: dialTexture(), roughness: 0.55 }), [])
  const faceGeo = useMemo(() => new THREE.CircleGeometry(FACE_R * 0.98, 40), [])
  const { x, z } = CLOCK_TOWER
  return (
    <group position={[x, BASE, z]}>
      {/* plinth and steps */}
      <Box s={[4.2, 0.5, 4.2]} p={[0, 0.25, 0]} c={C.PALACE_GRANITE} />
      <Box s={[3.6, 0.4, 3.6]} p={[0, 0.7, 0]} c={C.PALACE_GRANITE} />
      {/* base storey with arched openings */}
      <Box s={[3.2, 5.6, 3.2]} p={[0, 0.9 + 2.8, 0]} c={CREAM} />
      <TowerArch y={1.2} w={1.4} h={3.6} out={1.61} />
      <Box s={[3.6, 0.35, 3.6]} p={[0, 6.6, 0]} c={TRIM} />
      {/* shaft */}
      <Box s={[2.7, 5.2, 2.7]} p={[0, 6.8 + 2.6, 0]} c={CREAM} />
      <TowerArch y={8.0} w={0.8} h={2.4} out={1.36} />
      <Box s={[3.3, 0.3, 3.3]} p={[0, 12.0, 0]} c={TRIM} />
      {/* clock storey */}
      <Box s={[3.0, 2.9, 3.0]} p={[0, 12.15 + 1.45, 0]} c={CREAM} />
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <Cyl rt={FACE_R + 0.14} h={0.12} p={[0, FACE_Y, FACE_OUT - 0.04]} r={[Math.PI / 2, 0, 0]} c={C.PALACE_GOLD} metal={0.5} rough={0.4} grade={false} seg={24} />
          <Cyl rt={FACE_R} h={0.1} p={[0, FACE_Y, FACE_OUT + 0.01]} r={[Math.PI / 2, 0, 0]} c={C.JASMINE} rough={0.5} grade={false} seg={24} />
          <mesh geometry={faceGeo} material={face} position={[0, FACE_Y, FACE_OUT + 0.065]} />
        </group>
      ))}
      <Box s={[3.5, 0.3, 3.5]} p={[0, 15.2, 0]} c={TRIM} />
      {/* corner pinnacles, drum and the dome */}
      {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Cyl key={`${i}${j}`} rt={0.05} rb={0.22} h={1.1} p={[i * 1.45, 15.9, j * 1.45]} c={TRIM} seg={8} />))}
      <Cyl rt={1.0} h={1.1} p={[0, 15.9, 0]} c={CREAM} seg={8} />
      <mesh geometry={sphere(1.0, 16, 10)} material={mat(C.PALACE_DOME, { rough: 0.55 })} position={[0, 16.75, 0]} scale={[1, 1.35, 1]} castShadow />
      <Cyl rt={0.03} rb={0.22} h={0.9} p={[0, 18.3, 0]} c={C.PALACE_DOME} rough={0.55} seg={10} />
      <Cyl rt={0.04} rb={0.1} h={0.9} p={[0, 19.0, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
    </group>
  )
}

/** The hands keep the city's time (outside the merge: they move). */
export function ClockHands() {
  const hours = useRef<THREE.Group[]>([])
  const minutes = useRef<THREE.Group[]>([])
  const ink = useMemo(() => mat('#2B2B2B', { grade: false }), [])
  const hourGeo = useMemo(() => new THREE.BoxGeometry(0.09, 0.55, 0.03).translate(0, 0.22, 0), [])
  const minGeo = useMemo(() => new THREE.BoxGeometry(0.06, 0.82, 0.03).translate(0, 0.34, 0), [])
  useFrame(() => {
    const h = daylight.hour
    const ha = -((h % 12) / 12) * Math.PI * 2
    const ma = -(h % 1) * Math.PI * 2
    for (const g of hours.current) if (g) g.rotation.z = ha
    for (const g of minutes.current) if (g) g.rotation.z = ma
  })
  const { x, z } = CLOCK_TOWER
  return (
    <group position={[x, BASE, z]}>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
          <group position={[0, FACE_Y, FACE_OUT + 0.12]}>
            <group ref={(g) => void (hours.current[k] = g!)}>
              <mesh geometry={hourGeo} material={ink} />
            </group>
            <group ref={(g) => void (minutes.current[k] = g!)} position={[0, 0, 0.03]}>
              <mesh geometry={minGeo} material={ink} />
            </group>
          </group>
        </group>
      ))}
    </group>
  )
}

// --- Flower & kumkum stall: a corner of Devaraja Market -------------------------------------------

/** Heaped cones of colour powder (kumkum, turmeric, gulal), jasmine, marigolds and bananas under an awning. */
export function MarketStall() {
  const { x, z, rot } = MARKET_STALL
  const awning = useMemo(
    () => new THREE.MeshStandardMaterial({ map: repeated(stripeTex(C.SILK_MAROON, C.JASMINE), 7, 1), roughness: 0.9, side: THREE.DoubleSide }),
    [],
  )
  const cones: { p: V3; c: string; r: number }[] = useMemo(() => {
    const cols = [C.KUMKUM, C.TURMERIC, C.MARIGOLD, '#E2557A', C.AUTO_GREEN, C.KUMKUM, '#8A3FB0', C.TURMERIC]
    return cols.map((c, i) => ({ p: [-1.45 + (i % 4) * 0.62, 0, i < 4 ? -0.25 : 0.25] as V3, c, r: 0.24 + (i % 3) * 0.02 }))
  }, [])
  const flowers = useMemo(() => {
    const r = rng(33)
    const out: { p: V3; c: string; s: number }[] = []
    for (let i = 0; i < 26; i++) out.push({ p: [0.75 + r() * 0.9, 0.98 + r() * 0.12, -0.35 + r() * 0.7], c: r() > 0.35 ? C.MARIGOLD : C.TURMERIC, s: 0.07 + r() * 0.04 })
    return out
  }, [])
  return (
    <group position={[x, BASE, z]} rotation={[0, rot, 0]}>
      {/* table on legs */}
      <Box s={[3.6, 0.1, 1.3]} p={[0, 0.85, 0]} c={C.WOOD} rough={0.8} />
      {[-1.65, 1.65].flatMap((lx) => [-0.55, 0.55].map((lz) => <Box key={`${lx}${lz}`} s={[0.08, 0.85, 0.08]} p={[lx, 0.42, lz]} c={C.WOOD} />))}
      {/* the powder cones on brass plates */}
      {cones.map((k, i) => (
        <group key={i} position={[k.p[0], 0.9, k.p[2]]}>
          <Cyl rt={k.r + 0.06} h={0.03} p={[0, 0.015, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={14} />
          <mesh geometry={cyl(0.01, k.r, 0.42, 14)} material={mat(k.c, { rough: 1, grade: false })} position={[0, 0.24, 0]} castShadow />
        </group>
      ))}
      {/* marigold heap */}
      {flowers.map((f, i) => (
        <mesh key={i} geometry={sphere(f.s, 8, 6)} material={mat(f.c, { rough: 0.9, grade: false })} position={f.p} />
      ))}
      {/* jasmine strings hanging from the awning frame */}
      {[-1.4, -0.9, -0.4, 0.1, 0.6].map((jx) => (
        <Box key={jx} s={[0.08, 0.9, 0.08]} p={[jx, 1.95, 0.62]} c={C.JASMINE} rough={0.9} grade={false} shadow={false} />
      ))}
      {/* banana bunch */}
      <mesh geometry={sphere(0.22, 10, 8)} material={mat('#C9C24A', { rough: 0.8, grade: false })} position={[1.55, 1.0, 0.35]} scale={[1.2, 0.8, 1]} />
      {/* awning on two poles */}
      {[-1.75, 1.75].map((px) => (
        <Box key={px} s={[0.08, 2.5, 0.08]} p={[px, 1.25, 0.6]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} />
      ))}
      <mesh material={awning} position={[0, 2.5, 0.05]} rotation={[0.28, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.9, 0.05, 1.5]} />
      </mesh>
      <Sign p={[0, 2.85, 0.75]} w={2.6} h={0.55} spec={{ title: 'HOOVU · KUMKUMA', kn: 'ಹೂವು · ಕುಂಕುಮ', bg: C.SILK_MAROON, fg: C.SILK_GOLD }} frame={C.WOOD} depth={0.06} />
    </group>
  )
}

// --- Tonga: the horse carriage that still waits by the palace ------------------------------------

function Wheel({ p }: { p: V3 }) {
  return (
    <group position={p} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={torus(0.62, 0.05)} material={mat(C.WOOD, { rough: 0.7, grade: false })} castShadow />
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={i} s={[0.04, 1.22, 0.04]} r={[0, 0, (i / 6) * Math.PI]} c={C.WOOD} grade={false} shadow={false} />
      ))}
      <Cyl rt={0.09} h={0.12} r={[Math.PI / 2, 0, 0]} c={C.GRILLE} metal={0.5} rough={0.4} grade={false} seg={10} />
    </group>
  )
}

/** Local −Z = the horse's nose. */
export function Tonga() {
  const { x, z, rot } = TONGA
  const HORSE = '#7A5236'
  const MANE = '#3A2A20'
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {/* carriage */}
      <Wheel p={[-0.72, 0.64, 0.7]} />
      <Wheel p={[0.72, 0.64, 0.7]} />
      <Box s={[1.25, 0.14, 1.9]} p={[0, 0.95, 0.55]} c={C.SILK_MAROON} rough={0.7} />
      <Box s={[1.25, 0.45, 0.08]} p={[0, 1.2, 1.46]} c={C.SILK_MAROON} rough={0.7} />
      <Box s={[1.1, 0.16, 0.5]} p={[0, 1.16, 0.95]} c={C.SANDAL} rough={0.8} />
      {/* curved canopy on four posts */}
      {[-0.58, 0.58].flatMap((px) => [-0.1, 1.35].map((pz) => <Box key={`${px}${pz}`} s={[0.05, 1.05, 0.05]} p={[px, 1.55, pz]} c={C.PALACE_GOLD} metal={0.5} rough={0.4} grade={false} />))}
      <mesh geometry={cyl(0.66, 0.66, 1.6, 14)} material={mat('#2B2D33', { rough: 0.8, grade: false })} position={[0, 2.08, 0.62]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.42]} castShadow />
      {/* shafts */}
      {[-0.42, 0.42].map((sx) => (
        <Box key={sx} s={[0.06, 0.06, 2.2]} p={[sx, 1.0, -1.0]} r={[-0.08, 0, 0]} c={C.WOOD} grade={false} />
      ))}
      {/* the horse */}
      <group position={[0, 0, -1.75]}>
        <Box s={[0.55, 0.62, 1.45]} p={[0, 1.32, 0]} c={HORSE} radius={0.2} rough={0.7} />
        <Box s={[0.6, 0.1, 0.7]} p={[0, 1.66, 0.05]} c={C.SILK_MAROON} rough={0.8} grade={false} />
        <Box s={[0.34, 0.75, 0.38]} p={[0, 1.82, -0.68]} r={[0.55, 0, 0]} c={HORSE} radius={0.12} rough={0.7} />
        <Box s={[0.28, 0.3, 0.62]} p={[0, 2.12, -1.02]} r={[0.35, 0, 0]} c={HORSE} radius={0.1} rough={0.7} />
        <Box s={[0.08, 0.55, 0.35]} p={[0, 2.02, -0.62]} r={[0.55, 0, 0]} c={MANE} grade={false} shadow={false} />
        {[-0.15, 0.15].map((ex) => (
          <Box key={ex} s={[0.06, 0.16, 0.06]} p={[ex, 2.36, -0.86]} c={HORSE} grade={false} shadow={false} />
        ))}
        {/* plume, like the palace tongas wear */}
        <Box s={[0.05, 0.3, 0.05]} p={[0, 2.45, -0.8]} c={C.KUMKUM} grade={false} shadow={false} />
        {[-0.18, 0.18].flatMap((lx) => [-0.5, 0.5].map((lz) => <Box key={`${lx}${lz}`} s={[0.13, 1.05, 0.13]} p={[lx, 0.52, lz]} c={HORSE} radius={0.05} />))}
        <Box s={[0.1, 0.6, 0.1]} p={[0, 1.18, 0.78]} r={[-0.35, 0, 0]} c={MANE} grade={false} shadow={false} />
      </group>
    </group>
  )
}
