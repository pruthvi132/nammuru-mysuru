'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { BASE } from '../../layout'
import { lampMat, mat, texMat } from '../../materials'
import { plane, rbox, sphere } from '../../geometry'
import { asphaltTex, grassTex, paverTex, repeated, rng, stripeTex } from '../../textures'
import { Box, Cyl, Sign, type V3 } from '../../world/kit'
import { Gulmohar, RainTree } from '../../world/Trees'
import { Background } from '../../world/Background'
import { College } from '../../world/mysuru/College'
import { StaticMerge } from '../../world/StaticMerge'
import { Portal } from '../../world/Portal'
import { KerbLines } from '../gokulam/World'
import { GardenHostel } from '../../world/GardenHostel'
import { Coworks } from '../../world/mysuru/Cowork'
import { coworksIn } from '../../coworking'
import { LOGOS } from '../../logos'
import { ROW_ST, SIDE_POST, SIDE_ST, mgColliders, GREEN, LEO, BENCHES, BUND, CANTEEN, DRIVE, GATE_Z, MG_COLLEGES, MG_PORTAL, MG_TREES, ROAD, SHORE, STORKS } from './layout'

const EXT = 120
const KOTA = '#CFC6B4'
const GRANITE = C.PALACE_GRANITE

function slab(x0: number, x1: number, z0: number, z1: number, m: THREE.Material, y = BASE) {
  return <mesh geometry={rbox(x1 - x0, y, z1 - z0, 0.03)} material={m} position={[(x0 + x1) / 2, y / 2, (z0 + z1) / 2]} receiveShadow />
}

function Ground() {
  const road = texMat('asphalt', () => repeated(asphaltTex(), (EXT * 2) / 10, (EXT * 2) / 10), { rough: 0.92, vary: true })
  const walk = texMat('mg-pavers', () => repeated(paverTex(), EXT, EXT / 2), { rough: 0.9 })
  const lawn = texMat('mg-lawn', () => repeated(grassTex(), 40, 20), { rough: 0.95 })
  const paint = mat(C.ROAD_PAINT, { rough: 0.9, grade: false })
  const dashes: number[] = []
  for (let x = -EXT; x < EXT; x += 6) if (Math.abs(x) > 6) dashes.push(x)
  // centre lines down the side street and along the co-working row: [x, z, w, l]
  const sideDashes: [number, number, number, number][] = []
  for (let z = ROAD + 2.5; z < SIDE_ST.z1 - 1; z += 4) sideDashes.push([(SIDE_ST.x0 + SIDE_ST.x1) / 2, z, 0.14, 2.2])
  for (let x = SIDE_ST.x1 + 2.5; x < EXT; x += 4) sideDashes.push([x, (ROW_ST.z0 + ROW_ST.z1) / 2, 2.2, 0.14])
  return (
    <>
      <mesh geometry={plane(1400, 1400)} material={mat('#AFA787', { grade: false })} position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={plane(EXT * 2, ROAD * 2)} material={road} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      <mesh geometry={plane(DRIVE * 2, 40)} material={road} position={[0, 0.001, ROAD + 20]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {dashes.map((x) => (
        <mesh key={x} geometry={plane(3, 0.16)} material={paint} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}
      {/* south: footpath, then the campus lawns; east of the drive, the side street past SJCE and the co-working row */}
      {slab(-EXT, -DRIVE, ROAD, ROAD + 4, walk)}
      {slab(DRIVE, SIDE_ST.x0, ROAD, ROAD + 4, walk)}
      {slab(SIDE_ST.x1, EXT, ROAD, ROAD + 4, walk)}
      {slab(-EXT, -DRIVE, ROAD + 4, EXT, lawn)}
      {slab(DRIVE, SIDE_ST.x0, ROAD + 4, EXT, lawn)}
      {slab(SIDE_ST.x1, EXT, ROAD + 4, ROW_ST.z0, lawn)}
      {slab(ROW_ST.x0, EXT, ROW_ST.z1, ROW_ST.walk, walk)}
      {slab(ROW_ST.x0, EXT, ROW_ST.walk, EXT, lawn)}
      <mesh geometry={plane(SIDE_ST.x1 - SIDE_ST.x0, SIDE_ST.z1 - ROAD)} material={road} position={[(SIDE_ST.x0 + SIDE_ST.x1) / 2, 0.001, (ROAD + SIDE_ST.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      <mesh geometry={plane(EXT - ROW_ST.x0, ROW_ST.z1 - ROW_ST.z0)} material={road} position={[(EXT + ROW_ST.x0) / 2, 0.001, (ROW_ST.z0 + ROW_ST.z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {sideDashes.map(([x, z, w, l], i) => (
        <mesh key={`s${i}`} geometry={plane(w, l)} material={paint} position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}
      {/* north: grass verge under the rain trees, then the bund's stone walk */}
      {slab(-EXT, EXT, BUND.z1, -ROAD, lawn)}
      {slab(-EXT, EXT, SHORE, BUND.z1, mat(KOTA, { rough: 0.85 }), BASE + 0.02)}
    </>
  )
}

/** Kukkarahalli Lake: still water to the horizon, stone pitching at the edge, an island of trees. */
function Lake() {
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2A6A73', roughness: 0.42, metalness: 0.02, envMapIntensity: 0.55 }), [])
  return (
    <>
      <mesh geometry={plane(600, 320)} material={water} position={[0, -0.32, SHORE - 160]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      {/* the stone-pitched slope of the bund going down into the water */}
      <Box s={[400, 0.5, 1.6]} p={[0, -0.12, SHORE - 0.6]} r={[0.42, 0, 0]} c={GRANITE} grade={false} />
      {/* island */}
      <mesh geometry={sphere(1, 20, 10)} material={mat('#6E7F4E', { rough: 1 })} position={[-22, -0.9, -50]} scale={[12, 2.2, 8]} />
      <RainTree p={[-24, 0.9, -50]} s={1.2} seed={531} detail={2} />
      <RainTree p={[-17, 0.6, -48]} s={0.9} seed={532} detail={2} />
      <RainTree p={[-28, 0.5, -46]} s={0.8} seed={533} detail={2} />
      {/* old posts sticking out of the water, a perch for the birds */}
      {[
        [10, -22],
        [13, -26],
        [-9, -24],
      ].map(([x, z]) => (
        <Cyl key={`${x}${z}`} rt={0.12} rb={0.16} h={1.6} p={[x, 0.3, z]} c={C.TRUNK} rough={0.9} grade={false} seg={8} />
      ))}
    </>
  )
}

/** A painted stork, wading: white body, black wing band, the pink of the tertials, yellow bill. */
function Stork({ p, face }: { p: V3; face: number }) {
  const white = mat('#F2EFE8', { rough: 0.8, grade: false })
  return (
    <group position={p} rotation={[0, face, 0]}>
      <mesh geometry={sphere(0.32, 12, 8)} material={white} position={[0, 1.05, 0]} scale={[0.8, 0.75, 1.3]} castShadow />
      <Box s={[0.5, 0.08, 0.5]} p={[0, 1.02, -0.18]} c="#2B2B2B" grade={false} shadow={false} />
      <Box s={[0.42, 0.06, 0.28]} p={[0, 1.05, -0.45]} c="#E58AA4" grade={false} shadow={false} />
      <Cyl rt={0.05} rb={0.07} h={0.5} p={[0, 1.38, 0.32]} r={[0.5, 0, 0]} c="#F2EFE8" grade={false} seg={6} />
      <mesh geometry={sphere(0.11, 10, 8)} material={mat('#E9B49A', { grade: false })} position={[0, 1.62, 0.44]} />
      <Cyl rt={0.015} rb={0.045} h={0.36} p={[0, 1.55, 0.66]} r={[1.25, 0, 0]} c={C.TURMERIC} grade={false} seg={6} />
      {[-0.08, 0.08].map((x) => (
        <Cyl key={x} rt={0.018} h={0.8} p={[x, 0.4, 0]} c="#C98A86" grade={false} seg={5} shadow={false} />
      ))}
    </group>
  )
}

function StoneBench({ x }: { x: number }) {
  return (
    <group position={[x, BASE + 0.02, -11.3]}>
      {[-0.8, 0.8].map((lx) => (
        <Box key={lx} s={[0.28, 0.42, 0.5]} p={[lx, 0.21, 0]} c={GRANITE} />
      ))}
      <Box s={[2.2, 0.14, 0.62]} p={[0, 0.49, 0]} c={C.PALACE_GRANITE_DARK} />
    </group>
  )
}

/** Heritage lamp post along the bund: black iron, a lantern that glows after dusk. */
function LampPost({ x }: { x: number }) {
  return (
    <group position={[x, BASE + 0.02, -12.2]}>
      <Cyl rt={0.07} rb={0.11} h={3.4} p={[0, 1.7, 0]} c="#24262B" metal={0.5} rough={0.5} grade={false} seg={10} />
      <Box s={[0.42, 0.5, 0.42]} p={[0, 3.6, 0]} material={lampMat()} />
      <Box s={[0.56, 0.1, 0.56]} p={[0, 3.9, 0]} c="#24262B" metal={0.5} grade={false} />
    </group>
  )
}

/** The campus gate over the drive: two pillars, a beam, the university's name both ways. */
function Gate() {
  const CREAM = '#EFE6D3'
  const spec = { title: 'MANASAGANGOTRI', kn: 'ಮಾನಸಗಂಗೋತ್ರಿ', sub: 'UNIVERSITY OF MYSORE · 1916', bg: C.SILK_MAROON, fg: C.SILK_GOLD }
  return (
    <group position={[0, BASE, GATE_Z]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (DRIVE + 0.8), 0, 0]}>
          <Box s={[1.2, 6.2, 1.2]} p={[0, 3.1, 0]} c={CREAM} />
          <Box s={[1.5, 0.3, 1.5]} p={[0, 6.3, 0]} c={GRANITE} />
          <mesh geometry={sphere(0.55, 14, 10)} material={mat(C.PALACE_DOME, { rough: 0.55 })} position={[0, 6.75, 0]} scale={[1, 1.25, 1]} castShadow />
        </group>
      ))}
      <Box s={[DRIVE * 2 + 2.8, 1.5, 0.9]} p={[0, 5.4, 0]} c={CREAM} />
      <Sign p={[0, 5.4, -0.5]} r={[0, Math.PI, 0]} w={DRIVE * 2 + 1.6} h={1.2} spec={spec} frame={GRANITE} depth={0.08} />
      <Sign p={[0, 5.4, 0.5]} w={DRIVE * 2 + 1.6} h={1.2} spec={spec} frame={GRANITE} depth={0.08} />
    </group>
  )
}

/** The canteen: a counter under a striped awning, steel stools, the board everyone reads. */
function Canteen() {
  const { x, z, w, d } = CANTEEN
  const awning = useMemo(
    () => new THREE.MeshStandardMaterial({ map: repeated(stripeTex(C.AUTO_GREEN, C.JASMINE), 6, 1), roughness: 0.9, side: THREE.DoubleSide }),
    [],
  )
  const r = rng(77)
  return (
    <group position={[x, BASE, z]}>
      <Box s={[w, 2.6, d]} p={[0, 1.3, d / 2]} c={C.WALL_BUTTER} />
      <Box s={[w + 0.3, 0.2, d + 0.3]} p={[0, 2.7, d / 2]} c={C.TERRACOTTA} />
      <Box s={[w - 0.6, 1.0, 0.5]} p={[0, 0.5, -0.25]} c={C.WOOD} rough={0.8} />
      <mesh material={awning} position={[0, 2.45, -0.75]} rotation={[0.3, 0, 0]} castShadow>
        <boxGeometry args={[w + 0.4, 0.05, 1.6]} />
      </mesh>
      <Sign p={[0, 3.25, 0.02]} r={[0, Math.PI, 0]} w={w - 0.4} h={0.9} spec={{ title: 'GANGOTRI CANTEEN', kn: 'ಗಂಗೋತ್ರಿ ಕ್ಯಾಂಟೀನ್', sub: 'CHAI · FILTER COFFEE · MASALA PURI', bg: C.AUTO_GREEN, fg: '#FFF6E5' }} frame={C.WOOD} depth={0.06} />
      {/* steel tumblers on the counter, stools in front */}
      {[-1.4, -0.9, 0.7, 1.3].map((tx) => (
        <Cyl key={tx} rt={0.05} rb={0.04} h={0.12} p={[tx, 1.06, -0.3]} c={C.STEEL} metal={0.8} rough={0.25} grade={false} seg={10} shadow={false} />
      ))}
      {[-1.8, -0.6, 0.6, 1.8].map((sx) => (
        <Cyl key={sx} rt={0.2} rb={0.16} h={0.45} p={[sx + (r() - 0.5) * 0.2, 0.22, -1.6 - r() * 0.4]} c={r() > 0.5 ? C.KUMKUM : C.BMTC_BLUE} rough={0.5} grade={false} seg={12} />
      ))}
    </group>
  )
}

function PostSign({ p, rot, spec, w = 2.8 }: { p: V3; rot: number; spec: Parameters<typeof Sign>[0]['spec']; w?: number }) {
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
  [-60, ROAD + 0.13, -DRIVE, ROAD + 0.13],
  [DRIVE, ROAD + 0.13, SIDE_ST.x0 - 0.13, ROAD + 0.13],
  [SIDE_ST.x1 + 0.13, ROAD + 0.13, 60, ROAD + 0.13],
  // the side street and the co-working row
  [SIDE_ST.x0 - 0.13, ROAD, SIDE_ST.x0 - 0.13, ROW_ST.z1 + 0.13],
  [SIDE_ST.x1 + 0.13, ROAD, SIDE_ST.x1 + 0.13, ROW_ST.z0 - 0.13],
  [SIDE_ST.x1 + 0.13, ROW_ST.z0 - 0.13, 60, ROW_ST.z0 - 0.13],
  [SIDE_ST.x0 - 0.13, ROW_ST.z1 + 0.13, 60, ROW_ST.z1 + 0.13],
  [-DRIVE - 0.13, ROAD, -DRIVE - 0.13, 24],
  [DRIVE + 0.13, ROAD, DRIVE + 0.13, 24],
]

export function ManasagangotriWorld() {
  return (
    <>
      <StaticMerge>
        <Ground />
        <Lake />
        {BENCHES.map((x) => (
          <StoneBench key={x} x={x} />
        ))}
        {[-40, -28, -16, -4, 8, 20, 32, 44].map((x) => (
          <LampPost key={x} x={x} />
        ))}
        {/* the railing between the walk and the water */}
        <Box s={[240, 0.08, 0.08]} p={[0, BASE + 1.0, SHORE]} c="#2F3A33" metal={0.4} rough={0.5} grade={false} />
        <Box s={[240, 0.06, 0.06]} p={[0, BASE + 0.55, SHORE]} c="#2F3A33" metal={0.4} rough={0.5} grade={false} />
        {Array.from({ length: 61 }, (_, i) => -60 + i * 2).map((x) => (
          <Box key={x} s={[0.1, 1.05, 0.1]} p={[x, BASE + 0.52, SHORE]} c="#2F3A33" metal={0.4} rough={0.5} grade={false} shadow={false} />
        ))}
        {STORKS.map(([x, z, f], i) => (
          <Stork key={i} p={[x, -0.32, z]} face={f} />
        ))}
        <Stork p={[10, 1.0, -22]} face={0.8} />
        <Gate />
        <GardenHostel
          p={[LEO.x, BASE, LEO.wall]}
          rot={Math.PI}
          w={LEO.w}
          setback={LEO.setback}
          depth={LEO.depth}
          wall="#E3E0D5"
          accent="#3D2A5C"
          sign={{ title: 'LEO VISHROAM', sub: 'HOSTEL · GARDEN · WORK DESKS', bg: '#3D2A5C', fg: '#F4E3B0', logo: LOGOS.leovishroam }}
          seed={791}
        />
        {/* the Green Hotel: whitewashed, green shutters; the Malgudi Coffee Shop inside */}
        <GardenHostel
          p={[GREEN.x, BASE, GREEN.wall]}
          rot={Math.PI}
          w={GREEN.w}
          setback={GREEN.setback}
          depth={GREEN.depth}
          wall="#F7F4EC"
          accent="#2F6B4F"
          sign={{ title: 'THE GREEN HOTEL', sub: 'MALGUDI COFFEE SHOP · CHITTARANJAN PALACE', bg: '#F7F4EC', fg: '#2F6B4F', logo: LOGOS.greenhotel }}
          seed={792}
        />
        <Canteen />
        <Coworks list={coworksIn('manasagangotri')} />
        <PostSign
          p={[SIDE_POST.x, BASE, SIDE_POST.z]}
          rot={Math.PI}
          w={3.2}
          spec={{ title: 'SARASWATHIPURAM', kn: 'ಸರಸ್ವತಿಪುರಂ', sub: 'CO-WORKING · KUVEMPUNAGAR · TK LAYOUT', bg: C.BMTC_BLUE, fg: '#FFF6E5' }}
        />
        {MG_COLLEGES.map((c) => (
          <College key={c.id} {...c} />
        ))}
        {MG_TREES.map((t) =>
          t.kind === 'rain' ? <RainTree key={t.seed} p={[t.x, BASE, t.z]} s={t.s} seed={t.seed} room={mgColliders} /> : <Gulmohar key={t.seed} p={[t.x, BASE + 0.05, t.z]} s={t.s} seed={t.seed} room={mgColliders} />,
        )}
        <PostSign
          p={[-6, BASE, -7.6]}
          rot={0}
          w={3.4}
          spec={{ title: 'KUKKARAHALLI KERE', kn: 'ಕುಕ್ಕರಹಳ್ಳಿ ಕೆರೆ', sub: 'WALKERS 6–9 AM · 4–7 PM', bg: '#2F6B4F', fg: '#FFF6E5' }}
        />
        <PostSign
          p={[16, BASE, -7.6]}
          rot={0}
          w={3.4}
          spec={{ title: 'BIRDS OF THE LAKE', kn: 'ಕೆರೆಯ ಹಕ್ಕಿಗಳು', sub: 'PAINTED STORKS · OPENBILLS · PELICANS', bg: C.BMTC_BLUE, fg: '#FFF6E5' }}
        />
        <PostSign
          p={[-7.2, BASE, 6.6]}
          rot={Math.PI}
          w={3.0}
          spec={{ title: 'UNIVERSITY ROAD', kn: 'ವಿಶ್ವವಿದ್ಯಾನಿಲಯ ರಸ್ತೆ', sub: 'MANASAGANGOTRI, MYSURU', bg: '#2F6B4F', fg: '#FFF6E5' }}
        />
        <Background seed={171} church={false} hill={[170, 240]} lake />
      </StaticMerge>
      <KerbLines runs={KERBS} />
      <Portal pose={MG_PORTAL} />
    </>
  )
}
