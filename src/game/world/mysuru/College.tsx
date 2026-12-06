'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import type { ReactElement } from 'react'
import { C } from '@/lib/palette'
import { BASE, boardOf } from '../../layout'
import { gable, sphere } from '../../geometry'
import { glassMat, mat, roomGlassMat } from '../../materials'
import { rng, type SignSpec } from '../../textures'
import { Box, Cyl, Sign, type V3 } from '../kit'

// Mysuru's colleges (Nammuru Mysuru). Four kinds of building, all from the kit:
//   classical  — two tall storeys, arched windows, a columned portico under a pediment (Maharaja's, Maharani's)
//   saracenic  — a verandah of arches, corner chhatris and a domed entrance bay (Mysore Medical College)
//   art        — a heritage block wrapped in a painted mural, sculptures out front (CAVA)
//   modern     — concrete and glass bands, coloured fins, a canopy, the name on the roof (SJCE, NIE, VVCE)
// Local +Z is the street front, like Building.tsx. The layout gives each one a collider footprint.

export type CollegeSpec = {
  id: string
  x: number
  z: number
  rot: number
  w: number
  d: number
  floors: number
  style: 'classical' | 'saracenic' | 'art' | 'modern'
  wall: string
  trim?: string
  accent?: string
  sign: SignSpec
  /** The eye-level name board out front: `lx` along the facade, `bz` out from it, `w` its width. */
  board: { lx: number; bz?: number; w?: number }
}


/** The college name board on two posts, the way every Mysuru campus announces itself at the gate. */
function NameBoard({ s }: { s: CollegeSpec }) {
  const b = boardOf(s)
  return (
    <group position={[b.lx, 0, b.z]}>
      {[-1, 1].map((sx) => (
        <Box key={sx} s={[0.14, 2.5, 0.14]} p={[sx * (b.w / 2 - 0.15), 1.25, -0.06]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} />
      ))}
      <Sign p={[0, 1.95, 0]} w={b.w} h={1.15} spec={s.sign} frame={s.trim ?? C.WALL_WHITE} depth={0.08} />
    </group>
  )
}

const RECESS = '#4E4540'

function ArchWin({ x, y, z, w, h, c = RECESS }: { x: number; y: number; z: number; w: number; h: number; c?: string }) {
  const rect = Math.max(0.2, h - w / 2)
  return (
    <>
      <Box s={[w, rect, 0.16]} p={[x, y + rect / 2, z]} c={c} grade={false} shadow={false} />
      <Cyl rt={w / 2} h={0.16} p={[x, y + rect, z]} r={[Math.PI / 2, 0, 0]} c={c} grade={false} shadow={false} seg={14} />
    </>
  )
}

function SmallDome({ p, r, c = C.PALACE_DOME }: { p: V3; r: number; c?: string }) {
  return (
    <group position={p}>
      <Cyl rt={r * 0.9} h={r * 0.4} p={[0, r * 0.2, 0]} c={C.WALL_WHITE} seg={12} />
      <mesh geometry={sphere(r, 14, 10)} material={mat(c, { rough: 0.55 })} position={[0, r * 0.55, 0]} scale={[1, 1.2, 1]} castShadow />
      <Cyl rt={r * 0.05} rb={r * 0.14} h={r * 0.6} p={[0, r * 1.95, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
    </group>
  )
}

/** A row of arched windows across a face, skipping a central gap. */
function archRow(out: ReactElement[], key: string, w: number, z: number, y: number, h: number, gap: number, step = 2.3, aw = 1.1) {
  const n = Math.floor((w - 1.6) / step)
  for (let i = 0; i < n; i++) {
    const x = -((n - 1) * step) / 2 + i * step
    if (Math.abs(x) < gap) continue
    out.push(<ArchWin key={`${key}${i}`} x={x} y={y} z={z} w={aw} h={h} />)
  }
}

function Heritage({ s }: { s: CollegeSpec }) {
  const { w, d, floors, wall, style } = s
  const trim = s.trim ?? C.WALL_WHITE
  const FL = 4.2
  const H = floors * FL
  const f = d / 2
  const els: ReactElement[] = []
  let k = 0
  els.push(<Box key={k++} s={[w + 0.7, 0.6, d + 0.7]} p={[0, 0.3, 0]} c={C.PALACE_GRANITE} />)
  els.push(<Box key={k++} s={[w, H, d]} p={[0, H / 2, 0]} c={wall} />)
  for (let fl = 1; fl <= floors; fl++) els.push(<Box key={k++} s={[w + 0.5, fl === floors ? 0.5 : 0.3, d + 0.5]} p={[0, fl * FL, 0]} c={trim} />)
  // balustrade along the roof edge
  for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += 0.7) els.push(<Box key={k++} s={[0.22, 0.7, 0.22]} p={[x, H + 0.6, f - 0.1]} c={trim} shadow={false} />)
  els.push(<Box key={k++} s={[w + 0.3, 0.18, 0.4]} p={[0, H + 1.0, f - 0.1]} c={trim} />)
  // corner pilasters
  for (const sx of [-1, 1]) els.push(<Box key={k++} s={[0.7, H, 0.7]} p={[sx * (w / 2 - 0.2), H / 2, f - 0.2]} c={trim} />)

  if (style === 'saracenic') {
    // verandah of arches on the ground floor, windows above, domed entrance bay, chhatris on the corners
    archRow(els, 'g', w, f + 0.02, 0.6, 3.2, 1.8, 2.2, 1.5)
    for (let fl = 1; fl < floors; fl++) archRow(els, `u${fl}`, w, f + 0.02, fl * FL + 0.7, 2.4, 1.8)
    els.push(<Box key={k++} s={[4.2, H + 1.6, 1.4]} p={[0, (H + 1.6) / 2, f + 0.6]} c={wall} />)
    els.push(<Box key={k++} s={[4.6, 0.4, 1.8]} p={[0, H + 1.6, f + 0.6]} c={trim} />)
    els.push(<ArchWin key={k++} x={0} y={0.6} z={f + 1.32} w={2.2} h={3.8} />)
    els.push(<SmallDome key={k++} p={[0, H + 1.8, f + 0.6]} r={1.5} c={s.accent ?? C.PALACE_DOME} />)
    for (const sx of [-1, 1]) els.push(<SmallDome key={k++} p={[sx * (w / 2 - 0.6), H + 0.25, f - 0.6]} r={0.75} c={s.accent ?? C.PALACE_DOME} />)
    els.push(<Sign key={k++} p={[0, H - 1.5, f + 1.34]} w={4.0} h={1.25} spec={s.sign} frame={trim} depth={0.06} />)
  } else {
    // classical and art: arched windows, a two-storey portico with a pediment, the name on the frieze
    const gap = 3.4
    for (let fl = 0; fl < floors; fl++) archRow(els, `w${fl}`, w, f + 0.02, fl * FL + 0.9, 2.7, gap)
    const cols = [-2.4, -0.8, 0.8, 2.4]
    for (const cx of cols) {
      els.push(<Cyl key={k++} rt={0.3} h={H - 0.6} p={[cx, 0.6 + (H - 0.6) / 2, f + 1.6]} c={trim} seg={14} />)
      els.push(<Box key={k++} s={[0.75, 0.3, 0.75]} p={[cx, 0.75, f + 1.6]} c={trim} />)
    }
    els.push(<Box key={k++} s={[6.6, 1.3, 2.3]} p={[0, H + 0.1, f + 1.2]} c={trim} />)
    els.push(<mesh key={k++} geometry={gable(6.9, 1.7, 2.3)} material={mat(trim)} position={[0, H + 0.75, f + 1.2]} castShadow />)
    els.push(<Box key={k++} s={[6.0, 0.4, 2.6]} p={[0, 0.2, f + 1.6]} c={C.PALACE_GRANITE} />)
    els.push(<ArchWin key={k++} x={0} y={0.6} z={f + 0.02} w={1.8} h={3.3} c={C.WOOD} />)
    els.push(<Sign key={k++} p={[0, H + 0.1, f + 2.37]} w={6.2} h={1.12} spec={s.sign} frame={trim} depth={0.05} />)
  }
  return <>{els}</>
}

/** The painted mural around CAVA's ground floor, hand-made shapes in the palette. */
function muralMat(seed: number) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const g = c.getContext('2d')!
  const r = rng(seed)
  g.fillStyle = C.JASMINE
  g.fillRect(0, 0, 1024, 128)
  const cols = [C.SILK_MAROON, C.TURMERIC, '#1F8A70', C.MARIGOLD, C.BMTC_BLUE, C.KUMKUM, C.PALACE_DOME]
  for (let i = 0; i < 26; i++) {
    g.fillStyle = cols[i % cols.length]
    const x = r() * 1024
    const y = r() * 128
    const s = 18 + r() * 40
    g.beginPath()
    if (i % 3 === 0) g.arc(x, y, s, 0, Math.PI * 2)
    else if (i % 3 === 1) g.rect(x - s / 2, y - s, s * 0.7, s * 2)
    else {
      g.moveTo(x - s, 128)
      g.lineTo(x, y - s)
      g.lineTo(x + s, 128)
    }
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })
}

function ArtExtras({ s }: { s: CollegeSpec }) {
  const m = useMemo(() => muralMat(s.x * 7 + s.z), [s.x, s.z])
  const f = s.d / 2
  return (
    <>
      {[-1, 1].map((sx) => (
        <mesh key={sx} material={m} position={[sx * (s.w / 4 + 1.0), 2.0, f + 0.05]}>
          <planeGeometry args={[s.w / 2 - 3.6, 1.2]} />
        </mesh>
      ))}
      {/* sculpture garden by the steps */}
      <group position={[4.0, 0, f + 1.3]}>
        <Box s={[0.9, 0.7, 0.9]} p={[0, 0.35, 0]} c={C.PALACE_GRANITE} />
        <mesh geometry={sphere(0.42, 14, 10)} material={mat(C.KUMKUM, { rough: 0.5, grade: false })} position={[0, 1.12, 0]} castShadow />
        <Box s={[0.36, 0.7, 0.36]} p={[0, 1.85, 0]} r={[0.3, 0.6, 0.2]} c={C.TURMERIC} grade={false} />
      </group>
      <group position={[5.3, 0, f + 1.3]}>
        <Box s={[0.9, 0.7, 0.9]} p={[0, 0.35, 0]} c={C.PALACE_GRANITE} />
        <Cyl rt={0.08} rb={0.4} h={1.6} p={[0, 1.5, 0]} c={'#1F8A70'} grade={false} seg={10} />
      </group>
    </>
  )
}

function Modern({ s }: { s: CollegeSpec }) {
  const { w, d, floors, wall } = s
  const trim = s.trim ?? '#F1EEE8'
  const accent = s.accent ?? C.SILK_MAROON
  const FL = 3.5
  const H = floors * FL
  const f = d / 2
  const els: ReactElement[] = []
  let k = 0
  els.push(<Box key={k++} s={[w, H, d]} p={[0, H / 2, 0]} c={wall} />)
  for (let fl = 0; fl < floors; fl++) {
    // ribbon windows, lit late on the upper floors (labs keep odd hours)
    const glass = fl > 0 && (fl + Math.round(s.x)) % 2 === 0 ? roomGlassMat('tube') : glassMat()
    els.push(<Box key={k++} s={[w - 1.6, 1.5, 0.2]} p={[0, fl * FL + 1.9, f + 0.02]} material={glass} />)
    els.push(<Box key={k++} s={[w - 1.2, 0.18, 0.7]} p={[0, fl * FL + 2.75, f + 0.3]} c={trim} />)
    for (const sx of [-1, 1]) els.push(<Box key={k++} s={[0.2, 1.5, d - 1.6]} p={[sx * (w / 2 + 0.02), fl * FL + 1.9, 0]} material={glassMat()} />)
  }
  // coloured fins
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + 1.4 + (i * (w - 2.8)) / 4
    els.push(<Box key={k++} s={[0.25, H - 0.6, 0.6]} p={[x, H / 2 + 0.3, f + 0.35]} c={i % 2 ? accent : trim} />)
  }
  els.push(<Box key={k++} s={[w + 0.3, 0.5, d + 0.3]} p={[0, H + 0.25, 0]} c={trim} />)
  // entrance canopy on two pillars
  els.push(<Box key={k++} s={[4.6, 0.3, 2.4]} p={[0, 3.2, f + 1.2]} c={trim} />)
  for (const sx of [-1, 1]) els.push(<Box key={k++} s={[0.35, 3.1, 0.35]} p={[sx * 2.0, 1.55, f + 2.1]} c={accent} />)
  els.push(<Box key={k++} s={[2.4, 2.6, 0.2]} p={[0, 1.3, f + 0.03]} material={glassMat()} />)
  // the name, big, on the roof edge
  els.push(<Sign key={k++} p={[0, H + 1.4, f - 0.2]} w={Math.min(w - 0.6, 11)} h={1.6} spec={s.sign} frame={trim} depth={0.1} />)
  return <>{els}</>
}

export function College(s: CollegeSpec) {
  return (
    <group position={[s.x, BASE, s.z]} rotation={[0, s.rot, 0]}>
      {s.style === 'modern' ? <Modern s={s} /> : <Heritage s={s} />}
      {s.style === 'art' && <ArtExtras s={s} />}
      <NameBoard s={s} />
    </group>
  )
}

/**
 * A fingerpost of college boards at the junction: everywhere Mysuru goes to study.
 * `boards` alternate left and right; local +Z faces the street.
 */
export function CollegeSignpost({ x, z, rot = 0, boards }: { x: number; z: number; rot?: number; boards: SignSpec[] }) {
  const levels = Math.ceil(boards.length / 2)
  const top = 2.3 + levels * 0.6
  return (
    <group position={[x, BASE, z]} rotation={[0, rot, 0]}>
      <Cyl rt={0.09} h={top + 0.3} p={[0, (top + 0.3) / 2, 0]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} seg={10} />
      <Box s={[0.5, 0.3, 0.5]} p={[0, 0.15, 0]} c={C.CONCRETE_AGED} />
      {boards.map((b, i) => {
        const side = i % 2 ? -1 : 1
        // the arrow points away from the post, so it flips when read from behind
        const front = { ...b, title: side > 0 ? `${b.title} ›` : `‹ ${b.title}` }
        const back = { ...b, title: side > 0 ? `‹ ${b.title}` : `${b.title} ›` }
        return (
          <group key={b.title} position={[side * 1.45, 2.3 + Math.floor(i / 2) * 0.6, 0]}>
            <Sign p={[0, 0, 0.035]} w={2.7} h={0.46} spec={front} frame={b.bg} depth={0.04} />
            <Sign p={[0, 0, -0.035]} r={[0, Math.PI, 0]} w={2.7} h={0.46} spec={back} frame={b.bg} depth={0.04} />
          </group>
        )
      })}
    </group>
  )
}
