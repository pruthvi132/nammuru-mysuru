'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { cyl, gable } from '../../geometry'
import { mat } from '../../materials'
import { rng } from '../../textures'
import { Box, Cyl } from '../kit'

// Mysuru's horizon (People of Mysuru): silhouettes only, dissolving into the haze (design.md §6.3).
// Chamundi Hill to the south-east with the temple tower on top; St Philomena's twin spires to the north.

/** A long, low ridge: a flattened half-sphere with a few soft bumps, low-poly and flat-shaded. */
function hillGeometry(seed: number) {
  const g = new THREE.SphereGeometry(1, 44, 14, 0, Math.PI * 2, 0, Math.PI / 2)
  const pos = g.attributes.position as THREE.BufferAttribute
  const r = rng(seed)
  const bumps = Array.from({ length: 7 }, () => [r() * 2 - 1, r() * 2 - 1, 0.05 + r() * 0.09, 0.25 + r() * 0.3])
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    let k = 1
    for (const [bx, bz, a, s] of bumps) k += a * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (s * s))
    // the summit sits west of centre, where the temple is
    k += 0.18 * Math.exp(-((x + 0.35) ** 2 + z * z) / 0.12)
    pos.setY(i, y * k)
  }
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  g.dispose()
  return flat
}

/** Gopura: the stepped temple tower, white-washed, with gold kalashas on its crown. Origin = base. */
function Gopura({ s = 1 }: { s?: number }) {
  const tiers = 7
  const WASH = '#EDE4D2'
  return (
    <group scale={s}>
      <Box s={[9, 4, 6.5]} p={[0, 2, 0]} c={WASH} />
      {Array.from({ length: tiers }, (_, i) => {
        const t = i / tiers
        const w = 8.2 * (1 - t * 0.62)
        const d = 5.8 * (1 - t * 0.55)
        return <Box key={i} s={[w, 1.7, d]} p={[0, 4.85 + i * 1.7, 0]} c={i % 2 ? '#E6D9C0' : WASH} />
      })}
      <mesh geometry={cyl(1.15, 1.15, 3.4, 12)} material={mat(WASH)} position={[0, 4 + tiers * 1.7 + 0.9, 0]} rotation={[0, 0, Math.PI / 2]} />
      {[-1.1, 0, 1.1].map((x) => (
        <Cyl key={x} rt={0.12} rb={0.32} h={1.3} p={[x, 4 + tiers * 1.7 + 2.5, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
      ))}
    </group>
  )
}

export const CHAMUNDI = { x: 175, z: -270, rx: 165, ry: 64, rz: 85 }

export function ChamundiHill({ at }: { at?: [number, number] }) {
  const geometry = useMemo(() => hillGeometry(17), [])
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: C.HILL_GREEN, roughness: 1, flatShading: true }), [])
  const { rx, ry, rz } = CHAMUNDI
  const [x, z] = at ?? [CHAMUNDI.x, CHAMUNDI.z]
  return (
    <group position={[x, 0, z]} rotation={[0, -0.35, 0]}>
      <mesh geometry={geometry} material={material} scale={[rx, ry, rz]} receiveShadow />
      {/* a lower spur in front, so it reads as hills and not a dome */}
      <mesh geometry={geometry} material={material} scale={[rx * 0.55, ry * 0.45, rz * 0.6]} position={[rx * 0.55, 0, rz * 0.35]} />
      {/* the temple on the summit */}
      <group position={[-rx * 0.35, ry * 1.17, 0]} rotation={[0, 0.35, 0]}>
        <Gopura s={1.35} />
      </group>
    </group>
  )
}

/** St Philomena's Cathedral: grey neo-Gothic nave, the two spires the whole city navigates by. */
export function StPhilomenas({ x = -40, z = 245 }: { x?: number; z?: number }) {
  const STONE = '#BAB4AA'
  const DARK = '#8E877C'
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      <Box s={[18, 17, 46]} p={[0, 8.5, -23]} c={STONE} />
      {/* pitched roof */}
      <mesh geometry={gable(18.6, 7, 46)} material={mat(DARK)} position={[0, 17, -23]} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 7, 0, 0]}>
          <Box s={[6.5, 32, 6.5]} p={[0, 16, 0]} c={STONE} />
          <Box s={[7.1, 0.6, 7.1]} p={[0, 32, 0]} c={DARK} />
          {/* four-sided spire */}
          <mesh geometry={cyl(0.15, 3.9, 20, 4)} material={mat(DARK)} position={[0, 42.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow />
          {[-1, 1].flatMap((i) => [-1, 1].map((j) => <Cyl key={`${i}${j}`} rt={0.05} rb={0.55} h={4} p={[i * 3, 34.3, j * 3]} c={DARK} seg={4} />))}
        </group>
      ))}
      {/* rose window and the great door */}
      <Cyl rt={2.6} h={0.3} p={[0, 18, 0.05]} r={[Math.PI / 2, 0, 0]} c="#5A5260" grade={false} />
      <Box s={[3.6, 7, 0.3]} p={[0, 3.5, 0.05]} c="#4E463F" grade={false} />
    </group>
  )
}
