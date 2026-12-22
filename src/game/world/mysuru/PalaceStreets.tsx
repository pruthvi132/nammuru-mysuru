'use client'

import { C } from '@/lib/palette'
import { BASE, BUS_BAYS } from '../../layout'
import { sphere } from '../../geometry'
import { mat } from '../../materials'
import { CIRCLES } from '../../districts/palace/streets'
import { Box, Cyl } from '../kit'

// The Palace Quarter's own street pieces: the statues on its roundabouts and the City Bus Stand.

const BRONZE = '#5E4A33'
const STONE = '#D8D2C8'

/** A figure on a stepped plinth (no likeness: a cast-bronze silhouette). */
function Figure({ y, s = 1 }: { y: number; s?: number }) {
  return (
    <group position={[0, y, 0]} scale={s}>
      <Box s={[1.5, 0.5, 1.5]} p={[0, 0.25, 0]} c={STONE} />
      <Box s={[1.1, 1.2, 1.1]} p={[0, 1.1, 0]} c={C.PALACE_GRANITE} />
      <Cyl rt={0.32} rb={0.42} h={1.5} p={[0, 2.45, 0]} c={BRONZE} metal={0.4} rough={0.5} />
      <mesh geometry={sphere(0.24, 12, 10)} material={mat(BRONZE, { metal: 0.4, rough: 0.5 })} position={[0, 3.4, 0]} castShadow />
    </group>
  )
}

/** An open canopy over a statue: four pillars, a cornice and a small dome (K.R. Circle has a grand one). */
function Canopy({ w, h }: { w: number; h: number }) {
  const o = w / 2 - 0.3
  return (
    <>
      {[
        [-o, -o],
        [o, -o],
        [-o, o],
        [o, o],
      ].map(([x, z]) => (
        <Cyl key={`${x}${z}`} rt={0.24} h={h} p={[x, h / 2, z]} c={STONE} seg={12} />
      ))}
      <Box s={[w + 0.4, 0.6, w + 0.4]} p={[0, h + 0.3, 0]} c={STONE} />
      <Box s={[w - 0.4, 0.4, w - 0.4]} p={[0, h + 0.8, 0]} c={C.PALACE_GRANITE} />
      <mesh geometry={sphere(w * 0.32, 16, 12)} material={mat(C.PALACE_DOME, { rough: 0.55 })} position={[0, h + 1.2, 0]} scale={[1, 1.15, 1]} castShadow />
      <Cyl rt={0.05} rb={0.12} h={0.8} p={[0, h + 1.2 + w * 0.36 + 0.3, 0]} c={C.PALACE_GOLD} metal={0.6} rough={0.35} grade={false} seg={8} />
    </>
  )
}

/** The statues on Krishna Rajendra Circle, New Statue Circle and Gandhi Square. */
export function CircleStatues() {
  return (
    <>
      {CIRCLES.map((c) => (
        <group key={c.id} position={[c.x, BASE, c.z]}>
          {/* a low kerb of flowerbeds round the island */}
          <Cyl rt={c.island - 0.2} h={0.3} p={[0, 0.15, 0]} c={C.WALL_WHITE} seg={32} shadow={false} />
          <Cyl rt={c.island - 0.45} h={0.32} p={[0, 0.17, 0]} c={C.GRASS} seg={32} grade={false} shadow={false} />
          {c.id === 'kr' ? (
            <>
              <Box s={[3.2, 0.6, 3.2]} p={[0, 0.6, 0]} c={STONE} />
              <group position={[0, 0.9, 0]}>
                <Canopy w={3} h={4.2} />
                <Figure y={0} s={0.75} />
              </group>
            </>
          ) : (
            <Figure y={0.3} s={c.id === 'gandhi' ? 0.7 : 0.85} />
          )}
        </group>
      ))}
    </>
  )
}

/** A city bus, waiting at its bay. Local +Z is its nose. */
function Bus({ x, z, rot, w, d, h, color = C.SIGN_RED }: { x: number; z: number; rot: number; w: number; d: number; h: number; color?: string }) {
  const winY = 1.75
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Box s={[w, h - 0.5, d]} p={[0, 0.5 + (h - 0.5) / 2, 0]} c={C.WALL_WHITE} radius={0.18} />
      <Box s={[w + 0.02, 0.9, d + 0.02]} p={[0, 0.95, 0]} c={color} shadow={false} />
      <Box s={[w + 0.03, 0.18, d + 0.03]} p={[0, h - 0.35, 0]} c={color} shadow={false} />
      {/* a band of windows down each side, the windscreen at the nose */}
      {[-1, 1].map((sx) => (
        <Box key={sx} s={[0.02, 0.95, d - 1.6]} p={[sx * (w / 2 + 0.012), winY, -0.2]} c="#2D3640" grade={false} shadow={false} />
      ))}
      <Box s={[w - 0.3, 1.1, 0.02]} p={[0, winY, d / 2 + 0.012]} c="#2D3640" grade={false} shadow={false} />
      {[-1, 1].map((sx) =>
        [-d / 2 + 1.6, d / 2 - 1.8].map((wz) => (
          <Cyl key={`${sx}${wz}`} rt={0.48} h={0.36} p={[sx * (w / 2 - 0.1), 0.48, wz]} r={[0, 0, Math.PI / 2]} c="#22252A" seg={14} shadow={false} />
        )),
      )}
    </group>
  )
}

/** A platform shelter: pillars and a long sloping roof. */
function Shelter({ x, z, rot, w, d, h }: { x: number; z: number; rot: number; w: number; d: number; h: number }) {
  const n = Math.max(2, Math.round(d / 3))
  return (
    <group position={[x, BASE, z]} rotation={[0, rot, 0]}>
      {Array.from({ length: n }, (_, i) => -d / 2 + 0.4 + (i * (d - 0.8)) / (n - 1)).map((pz) => (
        <Cyl key={pz} rt={0.12} h={h - 0.4} p={[-w / 2 + 0.4, (h - 0.4) / 2, pz]} c={C.RAIL_GREEN} seg={8} />
      ))}
      <Box s={[w + 0.8, 0.14, d + 0.4]} p={[0, h - 0.3, 0]} r={[0, 0, -0.08]} c={C.BMTC_BLUE} />
      <Box s={[0.4, 0.45, d - 1]} p={[-w / 2 + 0.9, 0.22, 0]} c={C.CONCRETE_AGED} />
    </group>
  )
}

/** The City Bus Stand, inside its real outline south of Albert Victor Road. */
export function BusStand() {
  return (
    <>
      {BUS_BAYS.map((b, i) => (b.kind === 'bus' ? <Bus key={i} {...b} /> : <Shelter key={i} {...b} />))}
    </>
  )
}
