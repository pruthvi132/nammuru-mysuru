'use client'

import { C } from '@/lib/palette'
import type { SignSpec } from '../textures'
import { Balcony, Box, Cyl, Door, Parapet, Sign, Win, type V3 } from './kit'
import { Bush } from './Trees'

const FH = 3.2

/**
 * A hostel in a house set back behind a low compound wall and a garden, with its name on an arch over the gate
 * (Rahees bi Roambay, Leo Vishroam). Origin: the middle of the compound wall at ground level; local +Z faces the street.
 */
export function GardenHostel({
  p,
  rot = 0,
  w,
  setback = 3.4,
  depth = 9,
  floors = 2,
  wall,
  trim = '#F7F1E3',
  accent,
  sign,
  seed,
}: {
  p: V3
  rot?: number
  w: number
  setback?: number
  depth?: number
  floors?: number
  wall: string
  trim?: string
  accent: string
  sign: SignSpec
  seed: number
}) {
  const H = floors * FH
  const gate = 1.1
  const seg = w / 2 - gate
  const hw = w - 0.6
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {/* the compound wall, the gate posts and the arch with the name */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box s={[seg, 1.1, 0.24]} p={[s * (gate + seg / 2), 0.55, 0]} c={trim} />
          <Box s={[seg + 0.06, 0.12, 0.34]} p={[s * (gate + seg / 2), 1.16, 0]} c={accent} />
          <Box s={[0.46, 1.6, 0.46]} p={[s * gate, 0.8, 0]} c={trim} />
          <Box s={[0.56, 0.12, 0.56]} p={[s * gate, 1.66, 0]} c={accent} />
          <Box s={[0.09, 1.2, 0.09]} p={[s * gate, 2.3, 0]} c={C.GRILLE} metal={0.4} rough={0.5} grade={false} />
        </group>
      ))}
      <Sign p={[0, 2.78, 0]} w={3.3} h={0.64} spec={sign} frame={accent} depth={0.08} />
      {/* the garden: grass either side of a paved path, bushes in flower */}
      {[-1, 1].map((s) => (
        <Box key={s} s={[w / 2 - 1.1, 0.05, setback - 0.35]} p={[s * (w / 4 + 0.55), 0.025, -setback / 2]} c={C.GRASS} rough={0.95} shadow={false} />
      ))}
      <Box s={[1.5, 0.04, setback - 0.2]} p={[0, 0.02, -setback / 2]} c="#C9B79A" shadow={false} />
      <Bush p={[-w / 2 + 1.2, 0.3, -1.1]} s={1.05} seed={seed + 1} flower={C.BOUGAIN} />
      <Bush p={[w / 2 - 1.3, 0.3, -1.4]} s={0.9} seed={seed + 2} />
      <Bush p={[w / 2 - 2.6, 0.3, -setback + 0.7]} s={0.7} seed={seed + 3} flower="#F2C14E" />
      {/* the house */}
      <Box s={[hw, H, depth]} p={[0, H / 2, -setback - depth / 2]} c={wall} />
      {Array.from({ length: floors - 1 }, (_, f) => (
        <Box key={f} s={[hw + 0.2, 0.22, depth + 0.2]} p={[0, (f + 1) * FH, -setback - depth / 2]} c={trim} />
      ))}
      <Door p={[0, 0, -setback]} w={1.2} h={2.4} c={accent} frame={trim} />
      {Array.from({ length: floors }, (_, f) =>
        [-1, 1].map((s) => <Win key={`${f}${s}`} p={[s * (hw / 4 + 0.4), f * FH + 1.65, -setback]} w={1.2} h={1.45} frame={trim} grille={f === 0} curtain={(f + s) % 2 ? '#E9E4DA' : null} />),
      )}
      {floors > 1 && <Balcony p={[0, FH, -setback]} w={2.4} slab={trim} wall={accent} plant curtain="#E9E4DA" cloth={null} />}
      <group position={[0, 0, -setback - depth / 2]}>
        <Parapet w={hw} d={depth} wall={wall} trim={trim} y={H} />
      </group>
      {/* a pergola on the terrace */}
      <group position={[hw / 4, H, -setback - 2.6]}>
        {[
          [-1.3, -1.1],
          [1.3, -1.1],
          [-1.3, 1.1],
          [1.3, 1.1],
        ].map(([x, z]) => (
          <Cyl key={`${x}${z}`} rt={0.06} h={2.2} p={[x, 1.1, z]} c={C.WOOD} rough={0.7} grade={false} />
        ))}
        {[-0.9, 0, 0.9].map((z) => (
          <Box key={z} s={[2.9, 0.08, 0.12]} p={[0, 2.22, z]} c={C.WOOD} rough={0.7} grade={false} />
        ))}
      </group>
    </group>
  )
}
