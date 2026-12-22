'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { BASE } from '../../layout'
import { sphere, torus } from '../../geometry'
import { lampMat, mat } from '../../materials'
import { Box, Cyl, Sign, type V3 } from '../kit'

// Dasara and the everyday city (Nammuru Mysuru): the howdah elephant waiting on the maidan, Trin Trin's yellow
// bicycles, red-and-yellow bunting over Albert Victor Road. All static: they go inside StaticMerge.

const HIDE = '#7C7A78'
const HIDE_DARK = '#66625F'
const GOLD = C.PALACE_GOLD

/** The lead Dasara elephant under the Chinnada Ambari, the golden howdah. Local +Z = where it looks. */
export function DasaraElephant({ p, rot = 0, s = 1.2 }: { p: V3; rot?: number; s?: number }) {
  const gold = { c: GOLD, metal: 0.65, rough: 0.32, grade: false }
  return (
    <group position={p} rotation={[0, rot, 0]} scale={s}>
      {/* legs, body, head */}
      {[-0.62, 0.62].flatMap((x) => [-1.0, 1.0].map((z) => <Cyl key={`${x}${z}`} rt={0.42} rb={0.46} h={2.0} p={[x, 1.0, z]} c={HIDE} rough={0.95} seg={12} />))}
      {[-0.62, 0.62].flatMap((x) => [-1.0, 1.0].map((z) => <Cyl key={`a${x}${z}`} rt={0.5} h={0.12} p={[x, 0.06, z]} c={HIDE_DARK} rough={0.95} seg={12} />))}
      <Box s={[2.0, 1.9, 3.3]} p={[0, 2.75, 0]} c={HIDE} radius={0.7} rough={0.95} />
      <Box s={[1.5, 1.55, 1.3]} p={[0, 3.25, 2.05]} c={HIDE} radius={0.5} rough={0.95} />
      {/* ears, wide and flat */}
      {[-1, 1].map((sx) => (
        <Box key={sx} s={[0.12, 1.4, 1.1]} p={[sx * 0.9, 3.2, 1.75]} r={[0, sx * 0.35, 0]} c={HIDE_DARK} radius={0.05} rough={0.95} />
      ))}
      {/* trunk in three segments, curling forward at the tip */}
      <Cyl rt={0.28} rb={0.34} h={1.0} p={[0, 2.35, 2.75]} r={[0.15, 0, 0]} c={HIDE} rough={0.95} seg={10} />
      <Cyl rt={0.2} rb={0.27} h={0.9} p={[0, 1.5, 2.92]} r={[0.1, 0, 0]} c={HIDE} rough={0.95} seg={10} />
      <Cyl rt={0.14} rb={0.19} h={0.5} p={[0, 1.0, 3.12]} r={[-0.9, 0, 0]} c={HIDE} rough={0.95} seg={10} />
      {/* tusks */}
      {[-1, 1].map((sx) => (
        <Cyl key={sx} rt={0.03} rb={0.1} h={0.9} p={[sx * 0.32, 2.45, 2.95]} r={[1.15, 0, 0]} c="#F2ECDD" rough={0.5} grade={false} seg={8} />
      ))}
      {/* forehead plate (mukhapatti): gold, with a pendant down the trunk */}
      <Box s={[1.1, 1.0, 0.08]} p={[0, 3.35, 2.72]} {...gold} />
      <Box s={[0.32, 0.9, 0.06]} p={[0, 2.5, 2.98]} r={[0.15, 0, 0]} {...gold} />
      {/* the jhool: maroon velvet over the back, a gold border, tassels */}
      <Box s={[2.12, 0.12, 2.4]} p={[0, 3.72, -0.1]} c={C.SILK_MAROON} rough={0.85} grade={false} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <Box s={[0.08, 1.25, 2.4]} p={[sx * 1.06, 3.1, -0.1]} c={C.SILK_MAROON} rough={0.85} grade={false} />
          <Box s={[0.1, 0.16, 2.44]} p={[sx * 1.07, 2.47, -0.1]} {...gold} />
        </group>
      ))}
      {/* bells */}
      {[-1.06, 1.06].map((x) => (
        <mesh key={x} geometry={sphere(0.11, 10, 8)} material={mat(GOLD, { metal: 0.7, rough: 0.3, grade: false })} position={[x, 2.3, 0.6]} />
      ))}
      {/* the golden howdah (Chinnada Ambari): a seat, four pillars, a domed canopy */}
      <group position={[0, 3.8, -0.2]}>
        <Box s={[1.5, 0.55, 1.6]} p={[0, 0.28, 0]} {...gold} />
        <Box s={[1.62, 0.12, 1.72]} p={[0, 0.6, 0]} {...gold} />
        {[-0.62, 0.62].flatMap((x) => [-0.68, 0.68].map((z) => <Cyl key={`${x}${z}`} rt={0.06} h={1.2} p={[x, 1.25, z]} {...gold} seg={8} />))}
        <Box s={[1.5, 0.12, 1.6]} p={[0, 1.9, 0]} {...gold} />
        <mesh geometry={sphere(0.68, 16, 10)} material={mat(GOLD, { metal: 0.65, rough: 0.3, grade: false })} position={[0, 2.05, 0]} scale={[1, 0.9, 1.05]} castShadow />
        <Cyl rt={0.03} rb={0.1} h={0.5} p={[0, 2.85, 0]} {...gold} seg={8} />
      </group>
      {/* tail */}
      <Cyl rt={0.03} rb={0.07} h={1.3} p={[0, 2.6, -1.72]} r={[-0.25, 0, 0]} c={HIDE_DARK} rough={0.95} seg={6} />
    </group>
  )
}

/** Trin Trin dock: India's first public bicycle share (Mysuru, 2017), yellow cycles in a row. Local +Z faces the road. */
export function TrinTrinDock({ p, rot = 0, n = 5 }: { p: V3; rot?: number; n?: number }) {
  const yellow = { c: '#F2C230', rough: 0.5, metal: 0.2, grade: false }
  const ink = { c: '#26282E', rough: 0.6, grade: false }
  const tyre = useMemo(() => mat('#1E1F23', { rough: 0.9, grade: false }), [])
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <Box s={[n * 0.75 + 1.2, 0.08, 1.6]} p={[0, BASE + 0.04, 0]} c="#B9B0A0" grade={false} shadow={false} />
      {/* the terminal */}
      <group position={[-(n * 0.75) / 2 - 0.4, BASE, -0.2]}>
        <Box s={[0.5, 1.6, 0.4]} p={[0, 0.8, 0]} c="#2F6B4F" />
        <Box s={[0.36, 0.3, 0.05]} p={[0, 1.25, 0.22]} c="#9FC3CE" grade={false} shadow={false} />
        <Sign p={[0, 2.05, 0]} w={1.4} h={0.55} spec={{ title: 'TRIN TRIN', kn: 'ಟ್ರಿನ್ ಟ್ರಿನ್', sub: 'PUBLIC BICYCLE', bg: '#F2C230', fg: '#22171F' }} frame="#2F6B4F" depth={0.04} />
      </group>
      {Array.from({ length: n }, (_, i) => {
        const x = -((n - 1) * 0.75) / 2 + i * 0.75
        return (
          <group key={i} position={[x, BASE, 0]} rotation={[0, Math.PI / 2, 0]}>
            {/* docking post */}
            <Box s={[0.12, 0.7, 0.12]} p={[-0.85, 0.35, 0]} c="#2F6B4F" />
            {[-0.5, 0.5].map((wz) => (
              <mesh key={wz} geometry={torus(0.32, 0.035)} material={tyre} position={[wz, 0.34, 0]} castShadow />
            ))}
            <Box s={[1.0, 0.05, 0.05]} p={[0, 0.55, 0]} r={[0, 0, -0.1]} {...yellow} />
            <Box s={[0.05, 0.5, 0.05]} p={[-0.1, 0.55, 0]} r={[0, 0, 0.35]} {...yellow} />
            <Box s={[0.05, 0.45, 0.05]} p={[0.45, 0.58, 0]} r={[0, 0, -0.3]} {...yellow} />
            <Box s={[0.24, 0.06, 0.12]} p={[-0.2, 0.84, 0]} {...ink} />
            <Box s={[0.05, 0.05, 0.5]} p={[0.52, 0.86, 0]} {...ink} />
            {/* front basket */}
            <Box s={[0.26, 0.2, 0.3]} p={[0.7, 0.72, 0]} {...yellow} />
          </group>
        )
      })}
    </group>
  )
}

/**
 * Red-and-yellow bunting (the Kannada flag's colours) strung across a street between two points, with a string of
 * bulbs along the same sag that glows after dusk.
 */
export function Bunting({ from, to, y = 6.2, sag = 1.1 }: { from: [number, number]; to: [number, number]; y?: number; sag?: number }) {
  const flags = useMemo(() => {
    const out: { p: V3; rot: number; red: boolean }[] = []
    const n = Math.max(6, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.55))
    const rot = Math.atan2(to[0] - from[0], to[1] - from[1]) - Math.PI / 2
    for (let i = 1; i < n; i++) {
      const t = i / n
      out.push({ p: [from[0] + (to[0] - from[0]) * t, y - sag * 4 * t * (1 - t), from[1] + (to[1] - from[1]) * t], rot, red: i % 2 === 0 })
    }
    return { out, rot }
  }, [from, to, y, sag])
  const tri = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.42, 0], 3))
    g.computeVertexNormals()
    return g
  }, [])
  const red = useMemo(() => new THREE.MeshStandardMaterial({ color: C.KUMKUM, roughness: 0.9, side: THREE.DoubleSide }), [])
  const yel = useMemo(() => new THREE.MeshStandardMaterial({ color: C.TURMERIC, roughness: 0.9, side: THREE.DoubleSide }), [])
  return (
    <>
      {flags.out.map((f, i) => (
        <group key={i} position={f.p} rotation={[0, f.rot, 0]}>
          <mesh geometry={tri} material={f.red ? red : yel} />
          {i % 2 === 0 && <mesh geometry={sphere(0.06, 6, 5)} material={lampMat()} position={[0, 0.03, 0.05]} />}
        </group>
      ))}
    </>
  )
}
