'use client'

import * as THREE from 'three'
import { useMemo } from 'react'
import { C } from '@/lib/palette'
import { BASE, FH } from '../../layout'
import { glassMat, roomGlassMat } from '../../materials'
import { plane } from '../../geometry'
import { logoTexture, signTexture, useFontsReady } from '../../textures'
import { ACUnit, Box, Parapet, Sign, Tank, Win } from '../kit'
import type { Cowork } from '../../coworking'

const TRIM = '#F7F4EC'
const ALU = '#2B2F33'

/** Dark lettering on a light colour, cream on a dark one. */
function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return l > 0.62 ? '#1E1E1E' : '#FFF6E5'
}

/** The board on the roof: the space's own logo, or its name painted on when it has none. */
function RoofBoard({ c, H }: { c: Cowork; H: number }) {
  useFontsReady()
  // an icon-only logo gets the name lettered beside it, so its board is as wide as a wordmark's
  const aspect = c.logo ? (c.logo.ink ? 3.4 : c.logo.aspect) : 0
  let bw = Math.min(c.w - 0.6, 7.6)
  let bh = c.logo ? bw / aspect : 1.5
  if (c.logo) {
    if (bh > 2.3) {
      bh = 2.3
      bw = bh * aspect
    } else if (bh < 1.15) bh = 1.15
  }
  const material = useMemo(() => {
    const map = c.logo
      ? logoTexture(c.logo, c.name, bw, bh)
      : signTexture({ title: c.name.toUpperCase(), sub: 'CO-WORKING', bg: c.board!.bg, fg: c.board!.fg }, bw, bh)
    return new THREE.MeshStandardMaterial({ map, roughness: 0.6 })
  }, [c, bw, bh])
  const lift = 1.15
  const y = H + lift + bh / 2
  const z = c.d / 2 - 0.45
  return (
    <group>
      {[-1, 1].map((s) => (
        <Box key={s} s={[0.12, lift + bh * 0.6, 0.12]} p={[s * bw * 0.34, H + (lift + bh * 0.6) / 2, z - 0.25]} c={ALU} metal={0.4} rough={0.5} grade={false} />
      ))}
      <Box s={[bw + 0.16, bh + 0.16, 0.12]} p={[0, y, z]} c={ALU} metal={0.3} rough={0.5} grade={false} />
      <mesh geometry={plane(bw, bh)} material={material} position={[0, y, z + 0.065]} />
    </group>
  )
}

/**
 * A co-working building, Mysuru style: a painted concrete block with a glass shopfront, ribbon windows on the
 * floors above, white floor bands, a tank on the roof and the space's board up top. Local +Z is the front.
 */
export function CoworkBuilding({ c }: { c: Cowork }) {
  const { x, z, rot, w, d, floors, wall, accent } = c
  const H = floors * FH
  const front = d / 2
  const office = useMemo(() => roomGlassMat('tube'), [])
  const bays = Math.max(2, Math.round((w - 1) / 1.35))
  const ribbon = w - 0.9
  const panes = Math.max(2, Math.round((w - 1.2) / 1.6))

  return (
    <group position={[x, BASE, z]} rotation={[0, rot, 0]}>
      <Box s={[w, H, d]} p={[0, H / 2, 0]} c={wall} />
      <Box s={[w + 0.3, 0.2, d + 0.3]} p={[0, 0.1, 0]} c="#CFC6B4" grade={false} />
      {Array.from({ length: floors - 1 }, (_, i) => (
        <Box key={i} s={[w + 0.2, 0.22, d + 0.2]} p={[0, (i + 1) * FH, 0]} c={TRIM} />
      ))}

      {/* shopfront: glass, aluminium frames, the door on the left, a step */}
      <mesh geometry={plane(w - 1.2, 2.3)} material={office} position={[0, 1.45, front + 0.015]} />
      {Array.from({ length: panes + 1 }, (_, i) => (
        <Box key={i} s={[0.09, 2.3, 0.1]} p={[-(w - 1.2) / 2 + (i * (w - 1.2)) / panes, 1.45, front + 0.05]} c={ALU} metal={0.4} rough={0.45} grade={false} shadow={false} />
      ))}
      <Box s={[w - 1.1, 0.1, 0.12]} p={[0, 2.62, front + 0.05]} c={ALU} metal={0.4} rough={0.45} grade={false} shadow={false} />
      <Box s={[w - 1.1, 0.1, 0.12]} p={[0, 0.3, front + 0.05]} c={ALU} metal={0.4} rough={0.45} grade={false} shadow={false} />
      <Box s={[1.25, 2.1, 0.04]} p={[-(w - 1.2) / 2 + 0.9, 1.35, front + 0.03]} c={accent} rough={0.5} grade={false} shadow={false} />
      <mesh geometry={plane(1.05, 1.9)} material={glassMat()} position={[-(w - 1.2) / 2 + 0.9, 1.35, front + 0.055]} />
      <Box s={[2.2, 0.14, 0.9]} p={[-(w - 1.2) / 2 + 0.9, 0.07, front + 0.45]} c="#CFC6B4" grade={false} />

      {/* the fascia over the shopfront: its name, and where it really is */}
      <Sign
        p={[0, 2.95, front + 0.04]}
        w={w - 0.9}
        h={0.58}
        spec={{ title: c.name.toUpperCase(), sub: c.sub, bg: accent, fg: inkOn(accent) }}
        frame={ALU}
        depth={0.08}
      />

      {/* the floors above: a ribbon of glass, mullions, a sill and a thin sunshade */}
      {Array.from({ length: floors - 1 }, (_, i) => {
        const y = (i + 1) * FH + 1.55
        return (
          <group key={i}>
            <mesh geometry={plane(ribbon, 1.75)} material={i % 2 ? glassMat() : office} position={[0, y, front + 0.015]} />
            {Array.from({ length: bays + 1 }, (_, j) => (
              <Box key={j} s={[0.08, 1.75, 0.1]} p={[-ribbon / 2 + (j * ribbon) / bays, y, front + 0.05]} c={ALU} metal={0.4} rough={0.45} grade={false} shadow={false} />
            ))}
            <Box s={[ribbon + 0.2, 0.1, 0.28]} p={[0, y - 0.92, front + 0.14]} c={TRIM} grade={false} />
            <Box s={[ribbon + 0.4, 0.08, 0.55]} p={[0, y + 1.02, front + 0.27]} c={accent} rough={0.6} grade={false} />
          </group>
        )
      })}

      {/* side windows */}
      {Array.from({ length: floors }, (_, f) =>
        [-1, 1].map((s) => (
          <Win key={`${f}${s}`} p={[(s * w) / 2, f * FH + 1.65, -d * 0.15]} r={[0, (s * Math.PI) / 2, 0]} w={1.2} shadeColor={TRIM} grille={f === 0} />
        )),
      )}

      {/* roof: parapet, tank, AC units, the board */}
      <Parapet w={w} d={d} wall={wall} trim={TRIM} y={H} />
      <Tank p={[w / 2 - 1.2, H, -d / 2 + 1.3]} />
      <ACUnit p={[-w / 2 + 1.1, H + 0.3, -d / 2 + 1.0]} />
      <RoofBoard c={c} H={H} />
      <Box s={[w * 0.6, 0.04, 0.04]} p={[0, H + 0.02, -d / 2 + 2.4]} c={C.GRILLE} grade={false} shadow={false} />
    </group>
  )
}

/** Every co-working building in a district. */
export function Coworks({ list }: { list: Cowork[] }) {
  return (
    <>
      {list.map((c) => (
        <CoworkBuilding key={c.id} c={c} />
      ))}
    </>
  )
}
